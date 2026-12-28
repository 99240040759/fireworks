"""Real MQTT and authenticated vision events. No source data synthesis."""
import base64
import hmac
import math
import threading
from .db import Store, digest, encode, now, uid
from .domain import (
    QUALITY,
    UNITS,
    Reject,
    active_drill,
    active_shift,
    close_shift,
    confirm_roster,
    create_incident,
    enum,
    get,
    open_shift,
    require,
    text,
    timestamp,
    transact_event,
)

FRAMES = {}
FRAME_LOCK = threading.Lock()


def register_node(c, node_id, name, kind, secret):
    require(
        kind in {"worker", "environment", "muster", "camera_ppe", "camera_count", "scanner", "other"},
        "Unknown node kind.",
    )
    require(len(secret) >= 16, "Use a random secret at least 16 characters long.")
    require(c.execute("SELECT 1 FROM nodes WHERE id=?", (node_id,)).fetchone() is None, "Node already exists.", 409)

    c.execute("INSERT INTO nodes VALUES(?,?,?)", (node_id, digest(secret), kind))
    Store.put(
        c,
        "devices",
        {
            "id": node_id,
            "name": name,
            "kind": "camera" if kind.startswith("camera") else kind,
            "firmware": None,
            "last_seen": None,
            "reported_status": "unknown",
            "last_sample_at": None,
            "sample_quality": None,
            "ip": None,
        },
    )
    if kind.startswith("camera"):
        Store.put(
            c,
            "cameras",
            {
                "id": node_id,
                "name": name,
                "purpose": "ppe" if kind == "camera_ppe" else "count",
                "status": "unknown",
                "last_seen": None,
                "frame_path": None,
                "frame_at": None,
                "frame_width": None,
                "frame_height": None,
                "inspection_id": None,
                "drill_id": None,
                "model_version": None,
            },
        )
    Store.add_audit(c, "local administrator", "device.register", "device", node_id, "Device explicitly registered.")


def node_auth(c, id, secret=None):
    n = c.execute("SELECT * FROM nodes WHERE id=?", (id,)).fetchone()
    require(n, "Unregistered device.", 404)
    if secret is not None:
        require(hmac.compare_digest(n["secret_hash"], digest(secret)), "Invalid device credential.", 401)
    return dict(n)


def _worker_by_tag(c, tag):
    r = c.execute("SELECT id FROM workers_identity WHERE tag_hash=?", (digest(tag.upper()),)).fetchone()
    require(r, "Credential not enrolled.", 404)
    w = get(c, "workers", r["id"])
    require(w["active"], "Worker inactive.", 409)
    return w


def ingest(store, node_id, b, secret=None):
    require(isinstance(b, dict) and b.get("node_id") == node_id, "Device identity mismatch.")
    with store.tx(False) as c:
        node = node_auth(c, node_id, secret)

    payload = b.get("payload")
    require(isinstance(payload, dict), "Payload object required.")
    kind = node["kind"]
    event = text(b, "event_type")
    actor = f"device:{node_id}"
    require(b.get("source") == "live", "Device messages must be live observations.")
    observed = timestamp(b["observed_at"]) if b.get("observed_at") else now()

    event_kind = (
        "telemetry"
        if event == "environment.telemetry"
        else "heartbeat"
        if event in {"device.heartbeat", "vision.heartbeat"}
        else "command"
    )

    def apply(c):
        d = get(c, "devices", node_id)
        d["last_seen"] = now()
        d["reported_status"] = "online"
        status = "recorded"
        require(
            event
            in {
                "device.heartbeat",
                "worker.check_in",
                "worker.check_out",
                "worker.concern",
                "muster.confirm",
                "environment.telemetry",
                "vision.heartbeat",
                "vision.inspection",
                "vision.count",
            },
            "Unknown device event.",
        )
        message = "Device event committed."

        if event in {"device.heartbeat", "vision.heartbeat"}:
            fw = text(payload, "firmware", 100, optional=True)
            d["firmware"] = fw
            d["reported_status"] = enum(payload, "status", {"online", "offline", "unknown"})
            if kind.startswith("camera"):
                cam = get(c, "cameras", node_id)
                cam["status"] = d["reported_status"]
                cam["last_seen"] = now()
                Store.put(c, "cameras", cam)

        elif event.startswith("worker."):
            require(kind == "worker", "Wrong node kind.", 403)
            w = _worker_by_tag(c, text(payload, "credential_token"))
            if event == "worker.check_in":
                s, created = open_shift(c, w["id"])
                status = "recorded" if created else "already_recorded"
                message = "Check-in recorded." if created else "Already checked in."
            elif event == "worker.check_out":
                s = active_shift(c, w["id"])
                require(s, "No active shift.", 409)
                close_shift(c, s, "RFID checkout at kiosk")
                message = "Check-out recorded."
            else:
                create_incident(
                    c,
                    "Kiosk concern",
                    "Worker requested supervisor follow-up using the physical concern button.",
                    "worker_concern",
                    actor,
                    w["id"],
                    "live",
                )
                message = "Concern received; supervisor review requested."

        elif event == "muster.confirm":
            require(kind == "muster", "Wrong node kind.", 403)
            w = _worker_by_tag(c, text(payload, "credential_token"))
            dr = active_drill(c)
            require(dr, "No active drill.", 409)
            changed = confirm_roster(c, dr, w["id"], node_id, "badge", None)
            status = "recorded" if changed else "already_recorded"
            message = "Roster confirmation recorded."

        elif event == "environment.telemetry":
            require(kind == "environment", "Wrong node kind.", 403)
            metrics = payload.get("metrics")
            require(isinstance(metrics, list) and 1 <= len(metrics) <= 6, "Invalid telemetry list.")
            used = set()
            qualities = []
            for m in metrics:
                require(isinstance(m, dict), "Invalid metric.")
                metric = enum(m, "metric", set(UNITS))
                require(metric not in used, "Duplicate metric.")
                used.add(metric)
                q = enum(m, "quality", QUALITY)
                v = m.get("value")
                require(m.get("unit") == UNITS[metric], "Unexpected measurement unit.")
                require(
                    v is None or (isinstance(v, (int, float)) and not isinstance(v, bool) and math.isfinite(v)),
                    "Invalid measurement.",
                )
                require(q != "valid" or v is not None, "Valid measurement must have a value.")
                if v is not None:
                    require(
                        not (metric == "humidity" and not 0 <= v <= 100)
                        and not (metric.startswith("pm") and v < 0)
                        and not (metric == "sound_amplitude" and v < 0),
                        "Measurement outside valid physical range.",
                    )
                row = {
                    "id": uid(),
                    "node_id": node_id,
                    "observed_at": observed,
                    "received_at": now(),
                    "source": "live",
                    "metric": metric,
                    "value": v,
                    "unit": UNITS[metric],
                    "quality": q,
                }
                c.execute(
                    "INSERT INTO observations VALUES(?,?,?,?)",
                    (row["id"], node_id, observed, encode(row)),
                )
                qualities.append(q)
            d["last_sample_at"] = observed
            d["sample_quality"] = (
                "valid"
                if all(q == "valid" for q in qualities)
                else "uncertain"
                if any(q == "valid" for q in qualities)
                else qualities[0]
            )
            message = "Telemetry samples committed."

        elif event == "vision.inspection":
            require(kind == "camera_ppe", "Wrong device kind.", 403)
            i = get(c, "inspections", text(payload, "inspection_id"))
            require(
                i["status"] == "active" and i["camera_id"] == node_id,
                "Invalid or closed PPE inspection.",
                409,
            )
            q = enum(payload, "quality", QUALITY)
            model = text(payload, "model_version")
            obs = payload.get("observations")
            require(isinstance(obs, list) and len(obs) <= 100, "Invalid observations.")
            results = []
            for o in obs:
                require(isinstance(o, dict), "Invalid observation.")
                score = o.get("score")
                box = o.get("box")
                require(
                    isinstance(score, (int, float)) and not isinstance(score, bool) and 0 <= score <= 1,
                    "Invalid confidence.",
                )
                require(
                    box is None
                    or (
                        isinstance(box, list)
                        and len(box) == 4
                        and all(isinstance(x, (float, int)) and not isinstance(x, bool) and 0 <= x <= 1 for x in box)
                        and box[0] + box[2] <= 1.001
                        and box[1] + box[3] <= 1.001
                    ),
                    "Invalid normalized box.",
                )
                results.append(
                    {"label": text(o, "label"), "score": score, "quality": enum(o, "quality", QUALITY), "box": box}
                )
            i.update(observed_at=observed, model_version=model, quality=q, observations=results)
            Store.put(c, "inspections", i)

            cam = get(c, "cameras", node_id)
            cam.update(
                status="online",
                last_seen=now(),
                inspection_id=i["id"],
                model_version=model,
                frame_path=None,
                frame_at=None,
                frame_width=None,
                frame_height=None,
            )
            jpeg = payload.get("jpeg_base64")
            if jpeg is not None:
                require(isinstance(jpeg, str) and len(jpeg) <= 700000, "Frame exceeds limit.")
                try:
                    frame = base64.b64decode(jpeg, validate=True)
                except Exception:
                    raise Reject("Invalid frame encoding.")
                require(frame.startswith(b"\xff\xd8") and frame.endswith(b"\xff\xd9"), "Frame is not JPEG.")
                w = payload.get("frame_width")
                h = payload.get("frame_height")
                require(type(w) is int and type(h) is int and 0 < w <= 1920 and 0 < h <= 1080, "Invalid frame dimensions.")
                frame_id = uid()
                cam.update(
                    frame_at=observed,
                    frame_width=w,
                    frame_height=h,
                    frame_path=f"/api/vision/frame/{node_id}/{frame_id}",
                )
                with FRAME_LOCK:
                    FRAMES[node_id] = (frame_id, i["id"], frame, now())
            Store.put(c, "cameras", cam)
            message = "PPE observation recorded."

        elif event == "vision.count":
            require(kind == "camera_count", "Wrong device kind.", 403)
            r = get(c, "drills", text(payload, "drill_id"))
            require(r["status"] == "active", "Drill closed.", 409)
            val = payload.get("value")
            require(type(val) is int and 0 <= val <= 10000, "Invalid count.")
            r["count"] = {
                "value": val,
                "observed_at": observed,
                "quality": enum(payload, "quality", QUALITY),
                "model_version": text(payload, "model_version"),
            }
            Store.put(c, "drills", r)
            cam = get(c, "cameras", node_id)
            cam.update(
                status="online",
                last_seen=now(),
                drill_id=r["id"],
                model_version=r["count"]["model_version"],
            )
            Store.put(c, "cameras", cam)
            message = "Independent anonymous count recorded."

        Store.put(c, "devices", d)
        if event in {"environment.telemetry", "device.heartbeat", "vision.heartbeat", "vision.count", "vision.inspection"}:
            Store.set(c, "cursor", uid())
        else:
            Store.add_audit(c, actor, event, "device", node_id, message, b["event_id"])
        return status, message

    return transact_event(store, actor, b, apply, event_kind=event_kind)


def task(store, node_id, secret):
    with store.tx(False) as c:
        node = node_auth(c, node_id, secret)
        if node["kind"] == "camera_ppe":
            i = next(
                (
                    i
                    for i in Store.all(c, "inspections")
                    if i["camera_id"] == node_id and i["status"] == "active"
                ),
                None,
            )
            return {"inspection_id": i["id"] if i else None}
        if node["kind"] == "camera_count":
            d = active_drill(c)
            return {"drill_id": d["id"] if d else None}
        raise Reject("Not a vision node.", 403)
