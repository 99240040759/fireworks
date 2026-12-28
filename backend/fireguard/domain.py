"""Authoritative FireGuard workflow rules. Every write and receipt is atomic."""
import datetime as dt
import json
import re
import sqlite3
import uuid as uuid_lib
from .db import Store, digest, hash_password, now, uid, encode

PERMS = {
    "supervisor": (
        "workers.write shifts.write inspections.write reviews.write "
        "incidents.write drills.write qr.write qr.review devices.write export audit.read"
    ).split(),
    "coordinator": "shifts.write incidents.write drills.write export".split(),
    "operator": "shifts.write inspections.write incidents.write qr.write".split(),
    "viewer": [],
    "worker": ["shifts.write", "incidents.write", "inspections.write"],
}

COMMAND_PERM = {
    "worker.enroll": "workers.write",
    "worker.update": "workers.write",
    "worker.account": "workers.write",
    "user.create": "workers.write",
    "policy.set": "workers.write",
    "shift.open": "shifts.write",
    "shift.close": "shifts.write",
    "checklist.answer": "shifts.write",
    "inspection.start": "inspections.write",
    "inspection.cancel": "inspections.write",
    "inspection.review": "reviews.write",
    "incident.create": "incidents.write",
    "incident.ack": "incidents.write",
    "incident.resolve": "incidents.write",
    "incident.assign": "incidents.write",
    "drill.start": "drills.write",
    "drill.confirm": "drills.write",
    "drill.close": "drills.write",
    "station.register": "qr.write",
    "station.toggle": "qr.write",
    "package.register": "qr.write",
    "package.toggle": "qr.write",
    "qr.observe": "qr.write",
    "qr.review": "qr.review",
    "package.correct": "qr.review",
    "device.reconnect": "devices.write",
    "device.update": "devices.write",
}

UNITS = {
    "pm1": "µg/m³",
    "pm25": "µg/m³",
    "pm10": "µg/m³",
    "temperature": "°C",
    "humidity": "%",
    "sound_amplitude": "relative amplitude",
}

QUALITY = {"valid", "uncertain", "missing", "invalid", "warming_up"}

COLLECTIONS = (
    "workers",
    "shifts",
    "inspections",
    "cameras",
    "devices",
    "incidents",
    "drills",
    "stations",
    "packages",
    "qr_observations",
    "audit",
)


class Reject(Exception):
    def __init__(self, detail, status=422):
        self.detail = detail
        self.status = status
        super().__init__(detail)


def require(condition, detail, status=422):
    if not condition:
        raise Reject(detail, status)


def text(body, key, limit=200, optional=False):
    v = body.get(key)
    if optional and v is None:
        return None
    require(isinstance(v, str) and 0 < len(v.strip()) <= limit, f"Invalid {key}.")
    return v.strip()


def enum(b, k, values):
    v = text(b, k)
    require(v in values, f"Invalid {k}.")
    return v


def timestamp(v):
    require(isinstance(v, str), "Timestamp required.")
    try:
        date = dt.datetime.fromisoformat(v.replace("Z", "+00:00"))
        require(date.tzinfo is not None, "UTC offset required.")
        require(
            abs((date - dt.datetime.now(dt.timezone.utc)).total_seconds()) < 86400 * 7,
            "Timestamp outside allowed seven-day window.",
        )
        return (
            date.astimezone(dt.timezone.utc)
            .isoformat(timespec="milliseconds")
            .replace("+00:00", "Z")
        )
    except ValueError:
        raise Reject("Invalid timestamp.")


def get(c, collection, id):
    row = Store.get(c, collection, id)
    require(row is not None, f"{collection} record not found.", 404)
    return row


def active_shift(c, worker_id):
    return next(
        (s for s in Store.all(c, "shifts") if s["worker_id"] == worker_id and s["closed_at"] is None),
        None,
    )


def active_drill(c):
    return next((r for r in Store.all(c, "drills") if r["status"] == "active"), None)


def check_worker_scope(user, shift):
    require(
        user["role"] != "worker" or shift["worker_id"] == user.get("worker_id"),
        "Only your own session can be updated.",
        403,
    )


def create_incident(c, title, description, kind, actor, reference_id=None, source="manual"):
    t = now()
    row = {
        "id": uid(),
        "title": title,
        "kind": kind,
        "status": "open",
        "source": source,
        "created_at": t,
        "updated_at": t,
        "owner": None,
        "description": description,
        "reference_id": reference_id,
        "notes": [{"actor": actor, "at": t, "note": "Report received."}],
        "reporter_id": actor,
    }
    Store.put(c, "incidents", row)
    return row


def open_shift(c, worker_id):
    w = get(c, "workers", worker_id)
    require(w["active"], "Worker is inactive.", 409)
    old = active_shift(c, worker_id)
    if old:
        return old, False
    policy = Store.setting(c, "policy")
    require(
        policy and policy.get("items"),
        "Supervisor must configure a safety checklist policy first (Settings → Checklist policy).",
        409,
    )
    s = {
        "id": uid(),
        "worker_id": worker_id,
        "opened_at": now(),
        "closed_at": None,
        "policy_version": policy["version"],
        "checklist": [
            {"item_id": i["id"], "label": i["label"], "answer": "pending", "answered_at": None}
            for i in policy["items"]
        ],
    }
    Store.put(c, "shifts", s)
    return s, True


def close_shift(c, s, reason):
    if s["closed_at"]:
        return False
    s["closed_at"] = now()
    s["close_reason"] = reason
    Store.put(c, "shifts", s)
    for i in Store.all(c, "inspections"):
        if i["shift_id"] == s["id"] and i["status"] == "active":
            i["status"] = "cancelled"
            Store.put(c, "inspections", i)
    return True


def confirm_roster(c, d, worker_id, actor, method, reason):
    require(d["status"] == "active", "Drill is closed.", 409)
    r = next((r for r in d["roster"] if r["worker_id"] == worker_id), None)
    require(r is not None, "Worker not on expected roster.", 409)
    if r["confirmed_at"]:
        return False
    r.update(confirmed_at=now(), method=method, confirmed_by=actor, reason=reason)
    Store.put(c, "drills", d)
    return True


def safe_token(value):
    require(
        6 <= len(value) <= 200 and not any(x.isspace() for x in value) and "://" not in value,
        "Use a unique opaque token (6–200 chars), not a URL or whitespace.",
    )
    return digest(value)


def validate_password(p):
    require(isinstance(p, str) and 12 <= len(p) <= 128, "Password must be 12–128 characters.")
    return hash_password(p)


def add_worker_account(c, worker_id, username, password):
    w = get(c, "workers", worker_id)
    require(w["active"], "Inactive worker.", 409)
    require(
        re.fullmatch(r"[A-Za-z0-9_.-]{3,64}", username) is not None,
        "Username must be 3–64 letters, digits, _, . or -.",
    )
    hashed = validate_password(password)
    try:
        c.execute(
            "INSERT INTO users VALUES(?,?,?,?,?,?)",
            (uid(), username.lower(), w["alias"], "worker", hashed, worker_id),
        )
    except sqlite3.IntegrityError:
        raise Reject("Username or worker account already exists.", 409)


def apply_command(c, user, b):
    t = b["type"]
    actor = user["id"]
    role = user["role"]
    wid = user.get("worker_id")

    require(t in COMMAND_PERM and COMMAND_PERM[t] in PERMS[role], "Permission denied.", 403)
    if role == "worker":
        require(
            t in {"checklist.answer", "incident.create", "inspection.cancel"},
            "Worker account cannot perform supervisory actions.",
            403,
        )

    status = "recorded"
    message = "Committed."
    entity = t.split(".")[0]
    rid = ""

    if t == "worker.enroll":
        alias = text(b, "alias")
        tag = text(b, "credential_token")
        lang = enum(b, "language", {"en", "ta", "te", "hi", "kn"})
        rid = uid()
        row = {"id": rid, "alias": alias, "active": True, "language": lang, "registered_at": now()}
        try:
            c.execute("INSERT INTO workers_identity VALUES(?,?)", (rid, digest(tag.upper())))
        except sqlite3.IntegrityError:
            raise Reject("RFID token already enrolled.", 409)
        Store.put(c, "workers", row)
        message = "Worker enrolled."

    elif t == "worker.update":
        rid = text(b, "worker_id")
        w = get(c, "workers", rid)
        alias = text(b, "alias")
        lang = enum(b, "language", {"en", "ta", "te", "hi", "kn"})
        active = b.get("active")
        require(isinstance(active, bool), "Active flag must be boolean.")
        new_tag = text(b, "credential_token", optional=True)
        if new_tag:
            try:
                c.execute(
                    "UPDATE workers_identity SET tag_hash=? WHERE id=?",
                    (digest(new_tag.upper()), rid),
                )
            except sqlite3.IntegrityError:
                raise Reject("RFID token is already assigned to another worker.", 409)
        w.update(alias=alias, language=lang, active=active)
        Store.put(c, "workers", w)
        c.execute("UPDATE users SET alias=? WHERE worker_id=?", (alias, rid))
        if not active:
            sh = active_shift(c, rid)
            if sh:
                close_shift(c, sh, "Worker deactivated")
        message = "Worker profile updated."

    elif t == "worker.account":
        rid = text(b, "worker_id")
        add_worker_account(c, rid, text(b, "username", 64), b.get("password"))
        message = "Worker portal account created."

    elif t == "user.create":
        require(role == "supervisor", "Only supervisors may create staff accounts.", 403)
        username = text(b, "username", 64)
        require(
            re.fullmatch(r"[A-Za-z0-9_.-]{3,64}", username) is not None,
            "Username must be 3–64 letters, digits, _, . or -.",
        )
        alias = text(b, "alias")
        staff_role = enum(b, "role", {"supervisor", "coordinator", "operator", "viewer"})
        hashed = validate_password(b.get("password"))
        rid = uid()
        try:
            c.execute(
                "INSERT INTO users VALUES(?,?,?,?,?,NULL)",
                (rid, username.lower(), alias, staff_role, hashed),
            )
        except sqlite3.IntegrityError:
            raise Reject("Username already exists.", 409)
        message = f"Staff account created ({staff_role})."

    elif t == "policy.set":
        require(role == "supervisor", "Only supervisors may update checklist policies.", 403)
        version = text(b, "version", 100)
        raw_items = text(b, "items_text", 4000)
        lines = [line.strip() for line in raw_items.splitlines() if line.strip()]
        require(1 <= len(lines) <= 20, "Provide 1 to 20 checklist questions.")
        items = []
        for idx, line in enumerate(lines, start=1):
            require(len(line) <= 200, f"Checklist item {idx} exceeds 200 characters.")
            items.append({"id": f"item-{idx}", "label": line})
        Store.set(c, "policy", {"version": version, "items": items})
        rid = version
        message = f"Checklist policy {version} saved ({len(items)} items)."

    elif t == "shift.open":
        s, created = open_shift(c, text(b, "worker_id"))
        rid = s["id"]
        status = "recorded" if created else "already_recorded"
        message = "Shift opened." if created else "Worker already checked in."

    elif t == "shift.close":
        s = get(c, "shifts", text(b, "shift_id"))
        rid = s["id"]
        changed = close_shift(c, s, text(b, "reason", 2000))
        status = "recorded" if changed else "already_recorded"
        message = "Shift closed."

    elif t == "checklist.answer":
        s = get(c, "shifts", text(b, "shift_id"))
        check_worker_scope(user, s)
        require(not s["closed_at"], "Shift closed.", 409)
        item = next((i for i in s["checklist"] if i["item_id"] == text(b, "item_id")), None)
        require(item is not None, "Unknown checklist item.", 404)
        item.update(answer=enum(b, "answer", {"yes", "no", "not_applicable"}), answered_at=now())
        Store.put(c, "shifts", s)
        rid = s["id"]
        message = "Checklist answer recorded."

    elif t == "inspection.start":
        s = get(c, "shifts", text(b, "shift_id"))
        require(not s["closed_at"], "Shift closed.", 409)
        method = enum(b, "method", {"camera", "manual"})
        consent = method == "camera"
        require(
            not any(
                i["status"] == "active" and i["shift_id"] == s["id"]
                for i in Store.all(c, "inspections")
            ),
            "Shift already has an active inspection.",
            409,
        )
        cam = None
        if method == "camera":
            cam = next((x for x in Store.all(c, "cameras") if x["purpose"] == "ppe"), None)
            require(cam, "Register a PPE camera service first.", 409)
            require(
                not any(
                    i["status"] == "active" and i["camera_id"] == cam["id"]
                    for i in Store.all(c, "inspections")
                ),
                "PPE camera is already in a session.",
                409,
            )
        rid = uid()
        Store.put(
            c,
            "inspections",
            {
                "id": rid,
                "shift_id": s["id"],
                "camera_id": cam["id"] if cam else None,
                "consent": method == "camera",
                "status": "active",
                "method": method,
                "observed_at": None,
                "model_version": None,
                "quality": "missing",
                "observations": [],
                "decision": "pending",
                "reviewed_by": None,
                "reason": None,
                "reviewed_at": None,
            },
        )
        message = "Inspection session opened."

    elif t == "inspection.cancel":
        require(user["role"] != "worker", "Mandatory PPE camera inspection cannot be withdrawn by employees.", 403)
        i = get(c, "inspections", text(b, "inspection_id"))
        s = get(c, "shifts", i["shift_id"])
        check_worker_scope(user, s)
        require(i["status"] == "active", "Inspection is not active.", 409)
        i.update(status="cancelled", consent=False, reason=text(b, "reason", 2000))
        Store.put(c, "inspections", i)
        rid = i["id"]
        message = "Inspection cancelled."
        if i["camera_id"]:
            cam = get(c, "cameras", i["camera_id"])
            for k in ("frame_path", "frame_at", "frame_height", "frame_width", "inspection_id"):
                cam[k] = None
            Store.put(c, "cameras", cam)

    elif t == "inspection.review":
        i = get(c, "inspections", text(b, "inspection_id"))
        require(i["status"] != "cancelled", "Inspection cancelled.", 409)
        i.update(
            status="completed",
            decision=enum(b, "decision", {"observed", "not_observed", "uncertain", "manual_review"}),
            reviewed_by=user["alias"],
            reason=text(b, "reason", 2000),
            reviewed_at=now(),
        )
        Store.put(c, "inspections", i)
        rid = i["id"]
        message = "Human review recorded."

    elif t == "incident.create":
        k = enum(b, "kind", {"worker_concern", "other"})
        if role == "worker":
            require(k == "worker_concern", "Worker accounts may report worker concerns.", 403)
        r = create_incident(
            c,
            text(b, "title"),
            text(b, "description", 2000),
            k,
            actor,
            wid if role == "worker" else None,
        )
        rid = r["id"]
        message = "Concern received."

    elif t in {"incident.ack", "incident.resolve", "incident.assign"}:
        r = get(c, "incidents", text(b, "incident_id"))
        require(r["status"] != "resolved", "Incident already resolved.", 409)
        note = text(b, "note", 2000)
        if t.endswith(".ack"):
            r["status"] = "acknowledged"
        elif t.endswith(".resolve"):
            r["status"] = "resolved"
        else:
            owner = text(b, "owner")
            u = c.execute("SELECT id FROM users WHERE id=? AND role!='worker'", (owner,)).fetchone()
            require(u, "Unknown staff account ID.", 404)
            r["owner"] = owner
        r["notes"].append({"actor": user["alias"], "at": now(), "note": note})
        r["updated_at"] = now()
        Store.put(c, "incidents", r)
        rid = r["id"]
        message = "Incident updated."

    elif t == "drill.start":
        require(not active_drill(c), "An active drill already exists.", 409)
        roster = []
        for w in Store.all(c, "workers"):
            if w["active"] and active_shift(c, w["id"]):
                roster.append(
                    {
                        "worker_id": w["id"],
                        "alias": w["alias"],
                        "confirmed_at": None,
                        "method": None,
                        "confirmed_by": None,
                        "reason": None,
                    }
                )
        require(roster, "Open at least one worker shift first.", 409)
        rid = uid()
        Store.put(
            c,
            "drills",
            {
                "id": rid,
                "title": text(b, "title"),
                "status": "active",
                "started_at": now(),
                "closed_at": None,
                "roster": roster,
                "count": None,
                "close_note": None,
            },
        )
        message = "Drill roster frozen."

    elif t == "drill.confirm":
        d = get(c, "drills", text(b, "drill_id"))
        rid = d["id"]
        changed = confirm_roster(
            c, d, text(b, "worker_id"), user["alias"], "manual", text(b, "reason", 2000)
        )
        status = "recorded" if changed else "already_recorded"
        message = "Roster confirmation recorded."

    elif t == "drill.close":
        r = get(c, "drills", text(b, "drill_id"))
        require(r["status"] == "active", "Drill already closed.", 409)
        r.update(status="closed", closed_at=now(), close_note=text(b, "note", 2000))
        Store.put(c, "drills", r)
        rid = r["id"]
        message = "Drill closed with reconciliation note."

    elif t in {"station.register", "package.register"}:
        rid = uid()
        token = safe_token(text(b, "token"))
        kind = "station" if t.startswith("station") else "package"
        try:
            c.execute("INSERT INTO qr_tokens VALUES(?,?,?)", (token, kind, rid))
        except sqlite3.IntegrityError:
            raise Reject("QR token already registered.", 409)
        if kind == "station":
            Store.put(c, "stations", {"id": rid, "label": text(b, "label"), "active": True})
        else:
            st = get(c, "stations", text(b, "assigned_station_id"))
            require(st["active"], "Station inactive.", 409)
            Store.put(
                c,
                "packages",
                {
                    "id": rid,
                    "display_id": text(b, "display_id"),
                    "assigned_station_id": st["id"],
                    "active": True,
                    "revision": 1,
                    "registered_at": now(),
                },
            )
        message = "QR label registered."

    elif t == "station.toggle":
        st = get(c, "stations", text(b, "station_id"))
        active = b.get("active")
        require(isinstance(active, bool), "Active flag required.")
        st["active"] = active
        Store.put(c, "stations", st)
        rid = st["id"]
        message = f"Workstation {'activated' if active else 'deactivated'}."

    elif t == "package.toggle":
        p = get(c, "packages", text(b, "package_id"))
        active = b.get("active")
        require(isinstance(active, bool), "Active flag required.")
        p["active"] = active
        Store.put(c, "packages", p)
        rid = p["id"]
        message = f"Package {'reactivated' if active else 'retired'}."

    elif t == "qr.observe":
        require(b.get("confirmed") is True, "Explicit pair confirmation required.")
        resolution = c.execute(
            "SELECT * FROM resolutions WHERE id=? AND actor=?",
            (text(b, "resolution_id"), actor),
        ).fetchone()
        require(
            resolution and not resolution["used"] and resolution["expires_at"] > now(),
            "Resolution expired, used, or unavailable.",
            409,
        )
        p = get(c, "packages", resolution["package_id"])
        st = get(c, "stations", resolution["station_id"])
        require(p["active"] and st["active"], "Inactive label.", 409)
        source = enum(b, "source", {"live", "manual"})
        reason = text(b, "reason", 2000) if source == "manual" else ""
        outcome = "recorded" if p["assigned_station_id"] == st["id"] else "needs_review"
        rid = uid()
        Store.put(
            c,
            "qr_observations",
            {
                "id": rid,
                "event_id": b["event_id"],
                "package_id": p["id"],
                "station_id": st["id"],
                "actor": user["alias"],
                "observed_at": now(),
                "outcome": outcome,
                "reviewed_at": None,
                "reviewed_by": None,
                "review_note": None,
                "source": source,
                "reason": reason,
            },
        )
        c.execute("UPDATE resolutions SET used=1 WHERE id=?", (resolution["id"],))
        if outcome == "needs_review":
            create_incident(
                c,
                "QR discrepancy",
                "Observed workstation differs from recorded assignment.",
                "qr",
                actor,
                rid,
                source,
            )
        status = outcome
        message = (
            "Observation recorded."
            if outcome == "recorded"
            else "Observation recorded; human review required."
        )

    elif t == "qr.review":
        r = get(c, "qr_observations", text(b, "observation_id"))
        require(r["outcome"] == "needs_review" and not r["reviewed_at"], "No pending QR review.", 409)
        dec = enum(b, "decision", {"accept_observation", "request_correction"})
        r.update(
            reviewed_at=now(),
            reviewed_by=user["alias"],
            review_note=text(b, "note", 2000),
            review_decision=dec,
        )
        Store.put(c, "qr_observations", r)
        rid = r["id"]
        message = "QR review recorded."

    elif t == "package.correct":
        p = get(c, "packages", text(b, "package_id"))
        s = get(c, "stations", text(b, "station_id"))
        require(s["active"], "Inactive station.", 409)
        reason = text(b, "reason", 2000)
        old = p["assigned_station_id"]
        p.update(assigned_station_id=s["id"], revision=p["revision"] + 1)
        Store.put(c, "packages", p)
        rid = p["id"]
        message = f"Assignment corrected from {old} to {s['id']}: {reason}"

    elif t == "device.reconnect":
        row = get(c, "devices", text(b, "device_id"))
        rid = row["id"]
        require(
            row["kind"] in {"worker", "environment", "muster"},
            "Only ESP32 connection retries are supported.",
            409,
        )
        Store.set(
            c,
            f"reconnect:{rid}",
            {"at": now(), "actor": actor, "event_id": b["event_id"]},
        )
        message = "Software reconnect request queued."

    elif t == "device.update":
        row = get(c, "devices", text(b, "device_id"))
        rid = row["id"]
        name = text(b, "name")
        row["name"] = name
        Store.put(c, "devices", row)
        if row["kind"] == "camera":
            cam = Store.get(c, "cameras", rid)
            if cam:
                cam["name"] = name
                Store.put(c, "cameras", cam)
        message = "Device name updated."

    Store.add_audit(c, user["alias"], t, entity, rid, message, b["event_id"])
    return status, message


def transact_event(store, actor, b, fn, event_kind="command"):
    require(isinstance(b, dict), "JSON object required.")
    event_id = text(b, "event_id", 80)
    require(b.get("schema_version") == 1, "Schema version 1 required.")
    try:
        parsed_uuid = uuid_lib.UUID(event_id)
        require(str(parsed_uuid) == event_id, "Canonical event UUID required.")
    except ValueError:
        raise Reject("Canonical event UUID required.")

    rh = digest(encode(b))
    with store.tx() as c:
        r = c.execute("SELECT * FROM events WHERE event_id=?", (event_id,)).fetchone()
        if r:
            require(
                r["actor"] == actor and r["request_hash"] == rh,
                "Conflicting event ID reuse.",
                409,
            )
            old = json.loads(r["receipt"])
            return {**old, "status": "already_recorded"}

        status, message = fn(c)
        ts = now()
        receipt = {
            "event_id": event_id,
            "status": status,
            "message": message,
            "committed_at": ts,
        }
        c.execute(
            "INSERT INTO events(event_id, actor, request_hash, receipt, event_kind, created_at) VALUES(?,?,?,?,?,?)",
            (event_id, actor, rh, encode(receipt), event_kind, ts),
        )
        store.maybe_prune_ephemeral_events(c)
        return receipt


def snapshot(store, user, hours):
    until_t = now()
    start = (
        (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=hours))
        .isoformat(timespec="milliseconds")
        .replace("+00:00", "Z")
    )
    with store.tx(False) as c:
        data = {k: Store.all(c, k) for k in COLLECTIONS}
        limit = 25000
        tele = [
            json.loads(r["data"])
            for r in c.execute(
                "SELECT data FROM observations WHERE observed_at>=? AND observed_at<=? ORDER BY observed_at DESC LIMIT ?",
                (start, until_t, limit + 1),
            )
        ]
        complete = len(tele) <= limit
        tele = tele[:limit]
        cursor = Store.setting(c, "cursor") or "empty-database"
        perms = PERMS[user["role"]]
        if "audit.read" not in perms:
            data["audit"] = []
        role = user["role"]
        policy = None if role == "worker" else Store.setting(c, "policy")

        if role == "worker":
            wid = user["worker_id"]
            data["workers"] = [w for w in data["workers"] if w["id"] == wid]
            data["shifts"] = [s for s in data["shifts"] if s["worker_id"] == wid]
            ids = {s["id"] for s in data["shifts"]}
            data["inspections"] = [i for i in data["inspections"] if i["shift_id"] in ids]
            data["incidents"] = [
                i
                for i in data["incidents"]
                if i.get("reporter_id") == user["id"] or i["reference_id"] == wid
            ]
            data["drills"] = [
                {
                    **d,
                    "roster": [r for r in d["roster"] if r["worker_id"] == wid],
                    "count": None,
                    "close_note": None,
                }
                for d in data["drills"]
                if any(r["worker_id"] == wid for r in d["roster"])
            ]
            for k in ("cameras", "devices", "stations", "packages", "qr_observations", "audit"):
                data[k] = []
            tele = [t for t in tele if t["source"] == "live"]

        data["telemetry"] = tele
        for inc in data["incidents"]:
            inc.pop("reporter_id", None)
        for camera in data["cameras"]:
            if not camera.get("inspection_id") or not any(
                i["id"] == camera["inspection_id"] and i["status"] == "active"
                for i in data["inspections"]
            ):
                for k in ("frame_path", "frame_at", "frame_width", "frame_height", "inspection_id"):
                    camera[k] = None

        return {
            "schema_version": 1,
            "snapshot_at": until_t,
            "cursor": cursor,
            "session": {
                "actor_id": user["id"],
                "alias": user["alias"],
                "role": role,
                "worker_id": user.get("worker_id"),
                "permissions": perms,
            },
            **data,
            "policy": policy,
            "telemetry_window": {"from": start, "to": until_t, "complete": complete},
            "audit_complete": role == "supervisor",
        }
