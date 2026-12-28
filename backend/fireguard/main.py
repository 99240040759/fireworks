"""FastAPI API and same-origin static host for FireGuard."""
import asyncio
import collections
import contextlib
import csv
import datetime as dt
import io
import json
import os
import secrets
import time
from pathlib import Path
from fastapi import FastAPI, Request, Response, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from .db import Store, check_password, digest, now, uid, until
from .domain import (
    PERMS,
    Reject,
    apply_command,
    get,
    require,
    safe_token,
    snapshot,
    text,
    transact_event,
)
from .mqtt_bridge import Bridge
from .nodes import FRAME_LOCK, FRAMES, ingest, task

COOKIE = "fg_session"


def create_app(store=None, mqtt=True, static=True):
    store = store or Store()
    bridge = Bridge(store)

    @contextlib.asynccontextmanager
    async def lifespan(app):
        if mqtt:
            bridge.start()

        async def purge_frames():
            while True:
                await asyncio.sleep(3)
                with store.tx(False) as c:
                    active = {
                        i["id"]
                        for i in Store.all(c, "inspections")
                        if i["status"] == "active"
                    }
                with FRAME_LOCK:
                    for key, e in list(FRAMES.items()):
                        elapsed = (
                            dt.datetime.now(dt.timezone.utc)
                            - dt.datetime.fromisoformat(e[3].replace("Z", "+00:00"))
                        ).total_seconds()
                        if e[1] not in active or elapsed >= 30:
                            FRAMES.pop(key, None)

        cleaner = asyncio.create_task(purge_frames())
        try:
            yield
        finally:
            cleaner.cancel()
            with contextlib.suppress(asyncio.CancelledError):
                await cleaner
            bridge.stop()

    app = FastAPI(title="FireGuard API", version="2.0", lifespan=lifespan)
    app.state.store = store

    trusted = {x.strip().rstrip("/") for x in os.environ.get("FIREGUARD_ORIGINS", "").split(",") if x.strip()}
    secure = os.environ.get("FIREGUARD_SECURE_COOKIE", "1") != "0"
    default_samesite = "none" if (trusted and secure) else "lax"
    cookie_samesite = os.environ.get("FIREGUARD_COOKIE_SAMESITE", default_samesite).lower()
    if cookie_samesite not in {"lax", "strict", "none"}:
        cookie_samesite = default_samesite

    attempts = collections.defaultdict(collections.deque)

    @app.exception_handler(Reject)
    async def rejected(req, e):
        return JSONResponse({"detail": e.detail}, status_code=e.status)

    def forwarded_origin(headers, fallback):
        host = (headers.get("x-forwarded-host") or headers.get("host") or "").split(",")[0].strip()
        proto = (headers.get("x-forwarded-proto") or "").split(",")[0].strip()
        if host and proto:
            return f"{proto}://{host}".rstrip("/")
        return fallback.rstrip("/")

    @app.middleware("http")
    async def protect(req: Request, call_next):
        if req.url.path.startswith("/api/"):
            if req.method == "POST":
                if not req.url.path.startswith("/api/vision/") and not req.url.path.startswith("/api/nodes/"):
                    origin = req.headers.get("origin")
                    own = forwarded_origin(req.headers, str(req.base_url))
                    if origin and origin.rstrip("/") not in trusted and origin.rstrip("/") != own:
                        return JSONResponse({"detail": "Untrusted origin."}, 403)
                    if (
                        req.headers.get("x-fireguard-client") != "web"
                        or "application/json" not in req.headers.get("content-type", "")
                    ):
                        return JSONResponse({"detail": "JSON client request required."}, 403)
            if req.headers.get("content-length"):
                try:
                    if int(req.headers["content-length"]) > 800000:
                        return JSONResponse({"detail": "Request too large."}, 413)
                except ValueError:
                    return JSONResponse({"detail": "Invalid content length."}, 400)

        r = await call_next(req)
        if req.url.path.startswith("/api/"):
            r.headers["Cache-Control"] = "no-store"
        r.headers["X-Content-Type-Options"] = "nosniff"
        r.headers["Referrer-Policy"] = "no-referrer"
        return r

    # Register CORSMiddleware AFTER protect so it wraps the outer boundary (including 4xx responses and OPTIONS).
    if trusted:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=list(trusted),
            allow_credentials=True,
            allow_methods=["GET", "POST", "OPTIONS"],
            allow_headers=["Content-Type", "Idempotency-Key", "X-FireGuard-Client"],
        )

    async def body(req: Request):
        raw = await req.body()
        require(len(raw) <= 800000, "Request too large.", 413)
        try:
            b = json.loads(raw)
            require(isinstance(b, dict), "Object required.")
            return b
        except (UnicodeDecodeError, ValueError):
            raise Reject("Invalid JSON.")

    def account(req: Request):
        with store.tx(False) as c:
            u = Store.session(c, req.cookies.get(COOKIE))
        require(u, "Sign in to the FireGuard backend.", 401)
        return u

    def auth_node(req: Request):
        h = req.headers.get("authorization", "")
        require(h.startswith("Bearer ") and len(h) > 7, "Device token required.", 401)
        return h[7:]

    @app.get("/api/health")
    def health():
        return {"status": "available", "schema_version": 1}

    @app.post("/api/auth/login")
    async def login(req: Request):
        b = await body(req)
        username = text(b, "username", 64).lower()
        password = b.get("password")
        require(isinstance(password, str) and 0 < len(password) <= 128, "Invalid password.", 401)

        key = req.client.host if req.client else "unknown"
        m = time.monotonic()
        if len(attempts) > 1000:
            for k in list(attempts.keys()):
                if not attempts[k] or m - attempts[k][-1] > 60:
                    del attempts[k]
        attempt = attempts[key]
        while attempt and m - attempt[0] > 60:
            attempt.popleft()
        require(len(attempt) < 10, "Too many login attempts. Try again later.", 429)
        attempt.append(m)

        with store.tx() as c:
            r = c.execute("SELECT * FROM users WHERE username=?", (username,)).fetchone()
            require(r and check_password(password, r["password_hash"]), "Invalid username or password.", 401)
            if r["role"] == "worker":
                w = Store.get(c, "workers", r["worker_id"])
                require(w and w["active"], "Inactive account.", 403)
            old = req.cookies.get(COOKIE)
            if old:
                c.execute("DELETE FROM sessions WHERE token_hash=?", (digest(old),))
            c.execute("DELETE FROM sessions WHERE expires_at<=?", (now(),))
            token = secrets.token_urlsafe(32)
            c.execute("INSERT INTO sessions VALUES(?,?,?)", (digest(token), r["id"], until(8 * 3600)))

        response = JSONResponse({"status": "signed_in"})
        response.set_cookie(
            COOKIE,
            token,
            httponly=True,
            secure=secure,
            samesite=cookie_samesite,
            max_age=8 * 3600,
            path="/",
        )
        return response

    @app.post("/api/auth/logout")
    async def logout(req: Request):
        token = req.cookies.get(COOKIE)
        if token:
            with store.tx() as c:
                c.execute("DELETE FROM sessions WHERE token_hash=?", (digest(token),))
        res = JSONResponse({"status": "signed_out"})
        res.delete_cookie(COOKIE, path="/", secure=secure, httponly=True, samesite=cookie_samesite)
        return res

    @app.get("/api/dashboard/snapshot")
    def read(req: Request, hours: int = 1):
        require(hours in {1, 6, 24, 168}, "Invalid history window.")
        return snapshot(store, account(req), hours)

    @app.post("/api/qr/resolve")
    async def resolve(req: Request):
        u = account(req)
        require("qr.write" in PERMS[u["role"]], "Permission denied.", 403)
        b = await body(req)
        with store.tx() as c:
            p = c.execute(
                "SELECT record_id FROM qr_tokens WHERE hash=? AND kind='package'",
                (safe_token(text(b, "package_token")),),
            ).fetchone()
            s = c.execute(
                "SELECT record_id FROM qr_tokens WHERE hash=? AND kind='station'",
                (safe_token(text(b, "station_token")),),
            ).fetchone()
            require(p and s, "Unrecognized QR token.", 404)
            pkg = get(c, "packages", p["record_id"])
            st = get(c, "stations", s["record_id"])
            assigned = get(c, "stations", pkg["assigned_station_id"])
            require(pkg["active"] and st["active"], "Inactive token.", 409)
            rid = uid()
            exp = until(120)
            c.execute("DELETE FROM resolutions WHERE expires_at<=?", (now(),))
            c.execute("INSERT INTO resolutions VALUES(?,?,?,?,?,0)", (rid, u["id"], pkg["id"], st["id"], exp))
            return {
                "resolution_id": rid,
                "package_id": pkg["id"],
                "package_display_id": pkg["display_id"],
                "assigned_station_label": assigned["label"],
                "station_id": st["id"],
                "station_label": st["label"],
                "matches": pkg["assigned_station_id"] == st["id"],
                "expires_at": exp,
            }

    paths = [
        ("/workers", "worker.enroll", None),
        ("/workers/{worker_id}/update", "worker.update", "worker_id"),
        ("/workers/{worker_id}/account", "worker.account", "worker_id"),
        ("/users", "user.create", None),
        ("/policy", "policy.set", None),
        ("/shifts", "shift.open", None),
        ("/shifts/{shift_id}/close", "shift.close", "shift_id"),
        ("/shifts/{shift_id}/checklist", "checklist.answer", "shift_id"),
        ("/inspections", "inspection.start", None),
        ("/inspections/{inspection_id}/review", "inspection.review", "inspection_id"),
        ("/inspections/{inspection_id}/cancel", "inspection.cancel", "inspection_id"),
        ("/incidents", "incident.create", None),
        ("/incidents/{incident_id}/ack", "incident.ack", "incident_id"),
        ("/incidents/{incident_id}/resolve", "incident.resolve", "incident_id"),
        ("/incidents/{incident_id}/assign", "incident.assign", "incident_id"),
        ("/drills", "drill.start", None),
        ("/drills/{drill_id}/confirmations", "drill.confirm", "drill_id"),
        ("/drills/{drill_id}/close", "drill.close", "drill_id"),
        ("/qr/stations", "station.register", None),
        ("/qr/stations/{station_id}/toggle", "station.toggle", "station_id"),
        ("/qr/packages", "package.register", None),
        ("/qr/packages/{package_id}/toggle", "package.toggle", "package_id"),
        ("/qr/observations", "qr.observe", None),
        ("/qr/observations/{observation_id}/review", "qr.review", "observation_id"),
        ("/qr/packages/{package_id}/correct", "package.correct", "package_id"),
        ("/devices/{device_id}/reconnect", "device.reconnect", "device_id"),
        ("/devices/{device_id}/update", "device.update", "device_id"),
    ]

    def handler(command, key):
        async def route(req: Request):
            u = account(req)
            b = await body(req)
            require(b.get("type") == command, "Command type does not match route.")
            require(not key or req.path_params[key] == b.get(key), "Path and payload identifier mismatch.")
            require(
                req.headers.get("idempotency-key") == b.get("event_id") and b.get("event_id"),
                "Matching idempotency key required.",
            )
            return transact_event(store, u["id"], b, lambda c: apply_command(c, u, b))

        route.__name__ = command.replace(".", "_")
        return route

    for path, cmd, key in paths:
        app.add_api_route("/api" + path, handler(cmd, key), methods=["POST"])

    @app.get("/api/exports/{kind}")
    def export(
        kind: str,
        req: Request,
        hours: int = 1,
        source: str = "",
        node: str = "",
        metric: str = "",
        station: str = "",
        status: str = "",
        category: str = "",
    ):
        u = account(req)
        require("export" in PERMS[u["role"]], "Permission denied.", 403)
        require(hours in {1, 6, 24, 168}, "Invalid window.")
        s = snapshot(store, u, hours)
        mapping = {
            "workers": "workers",
            "environment": "telemetry",
            "drills": "drills",
            "qr": "qr_observations",
            "incidents": "incidents",
            "audit": "audit",
        }
        require(kind in mapping, "Unknown export.", 404)
        require(kind != "audit" or "audit.read" in PERMS[u["role"]], "Permission denied.", 403)
        rows = s[mapping[kind]]

        if kind == "environment":
            rows = [
                r
                for r in rows
                if (not source or r["source"] == source)
                and (not node or r["node_id"] == node)
                and (not metric or r["metric"] == metric)
            ]
        if kind == "qr":
            rows = [
                r
                for r in rows
                if (station in {"", "all"} or r["station_id"] == station)
                and (status in {"", "all"} or r["outcome"] == status)
            ]
        if kind == "incidents":
            category = req.query_params.get("kind", category)
            rows = [
                r
                for r in rows
                if (status in {"", "all"} or r["status"] == status)
                and (category in {"", "all"} or r["kind"] == category)
            ]

        keys = sorted({k for r in rows for k in r}) or ["id"]

        def cell(v):
            if isinstance(v, (list, dict)):
                v = json.dumps(v, ensure_ascii=False)
            if isinstance(v, str) and v.lstrip().startswith(("=", "+", "-", "@", "\t", "\r")):
                v = "'" + v
            return v

        f = io.StringIO()
        w = csv.DictWriter(f, fieldnames=keys)
        w.writeheader()
        for r in rows:
            w.writerow({k: cell(v) for k, v in r.items()})
        with store.tx() as c:
            Store.add_audit(c, u["alias"], f"export.{kind}", "export", uid(), "Authorized CSV export.")
        return Response(
            f.getvalue(),
            media_type="text/csv",
            headers={"Content-Disposition": f'attachment; filename="fireguard-{kind}.csv"'},
        )

    @app.websocket("/ws/events")
    async def ws(socket: WebSocket):
        origin = socket.headers.get("origin", "").rstrip("/")
        raw_own = str(socket.url).replace("wss:", "https:").replace("ws:", "http:").split("/ws/events")[0]
        own = forwarded_origin(socket.headers, raw_own)
        if origin and origin not in trusted and origin != own:
            await socket.close(1008)
            return

        token = socket.cookies.get(COOKIE)
        with store.tx(False) as c:
            u = Store.session(c, token)
        if not u:
            await socket.close(1008)
            return

        await socket.accept()
        previous = socket.query_params.get("cursor")
        loop = asyncio.get_running_loop()
        wake = asyncio.Event()
        on_commit = lambda: loop.call_soon_threadsafe(wake.set)
        store.add_listener(on_commit)

        try:
            while True:
                with store.tx(False) as c:
                    u = Store.session(c, token)
                    cursor = Store.setting(c, "cursor") or "empty-database"
                if not u:
                    await socket.close(1008)
                    return
                if cursor != previous:
                    await socket.send_json({"type": "committed", "cursor": cursor})
                    previous = cursor
                wake.clear()
                wait_wake = asyncio.create_task(wake.wait())
                wait_recv = asyncio.create_task(socket.receive())
                done, pending = await asyncio.wait(
                    {wait_wake, wait_recv}, timeout=25, return_when=asyncio.FIRST_COMPLETED
                )
                for p in pending:
                    p.cancel()
                    with contextlib.suppress(asyncio.CancelledError):
                        await p
                if wait_recv in done:
                    message = wait_recv.result()
                    if message["type"] == "websocket.disconnect":
                        return
        except WebSocketDisconnect:
            return
        finally:
            store.remove_listener(on_commit)

    @app.get("/api/vision/task/{node_id}")
    def vision_task(node_id: str, req: Request):
        return task(store, node_id, auth_node(req))

    @app.post("/api/vision/events/{node_id}")
    async def vision_event(node_id: str, req: Request):
        b = await body(req)
        return ingest(store, node_id, b, auth_node(req))

    @app.post("/api/nodes/events/{node_id}")
    async def node_event(node_id: str, req: Request):
        b = await body(req)
        return ingest(store, node_id, b, auth_node(req))

    @app.get("/api/vision/frame/{node_id}/{frame_id}")
    def frame(node_id: str, frame_id: str, req: Request):
        u = account(req)
        require(u["role"] in {"supervisor", "operator"}, "Permission denied.", 403)
        with FRAME_LOCK:
            entry = FRAMES.get(node_id)
        require(entry and entry[0] == frame_id, "Frame unavailable.", 404)
        with store.tx(False) as c:
            i = Store.get(c, "inspections", entry[1])
        require(
            i and i["status"] == "active" and i["camera_id"] == node_id,
            "Inspection session unavailable.",
            404,
        )
        require(
            (dt.datetime.now(dt.timezone.utc) - dt.datetime.fromisoformat(entry[3].replace("Z", "+00:00"))).total_seconds()
            < 30,
            "Frame expired.",
            404,
        )
        return Response(entry[2], media_type="image/jpeg", headers={"Cache-Control": "no-store"})

    if static:
        dist = Path(__file__).resolve().parents[2] / "dist"
        if dist.is_dir():
            @app.get("/portal")
            def portal_spa():
                return FileResponse(dist / "index.html")

            app.mount("/", StaticFiles(directory=dist, html=True), name="web")

    return app


app = create_app()
