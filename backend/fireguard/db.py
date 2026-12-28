"""Durable transactional record store, credential helpers, and commit notifications."""
import contextlib
import datetime as dt
import hashlib
import hmac
import json
import os
import secrets
import sqlite3
import threading
import uuid
from pathlib import Path


def now():
    return (
        dt.datetime.now(dt.timezone.utc)
        .isoformat(timespec="milliseconds")
        .replace("+00:00", "Z")
    )


def until(seconds):
    return (
        (dt.datetime.now(dt.timezone.utc) + dt.timedelta(seconds=seconds))
        .isoformat(timespec="milliseconds")
        .replace("+00:00", "Z")
    )


def ago(seconds):
    return (
        (dt.datetime.now(dt.timezone.utc) - dt.timedelta(seconds=seconds))
        .isoformat(timespec="milliseconds")
        .replace("+00:00", "Z")
    )


def uid():
    return str(uuid.uuid4())


def encode(value):
    return json.dumps(
        value, separators=(",", ":"), sort_keys=True, ensure_ascii=False, allow_nan=False
    )


def digest(value):
    return hashlib.sha256(value.encode()).hexdigest()


def hash_password(password):
    salt = secrets.token_hex(16)
    return (
        salt
        + ":"
        + hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), 600000).hex()
    )


def check_password(password, hashed):
    try:
        salt, wanted = hashed.split(":")
        actual = hashlib.pbkdf2_hmac(
            "sha256", password.encode(), bytes.fromhex(salt), 600000
        ).hex()
        return hmac.compare_digest(actual, wanted)
    except (ValueError, AttributeError):
        return False


class Store:
    def __init__(self, path=None):
        default_path = Path(__file__).resolve().parents[1] / "data" / "fireguard.sqlite3"
        self.path = Path(path or os.environ.get("FIREGUARD_DB", str(default_path)))
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self._listeners_lock = threading.Lock()
        self._listeners = set()
        self._last_prune = 0.0

        with contextlib.closing(self.connect()) as c:
            c.executescript(
                """
                PRAGMA journal_mode=WAL;
                CREATE TABLE IF NOT EXISTS records(
                    collection TEXT NOT NULL,
                    id TEXT NOT NULL,
                    data TEXT NOT NULL,
                    PRIMARY KEY(collection, id)
                );
                CREATE INDEX IF NOT EXISTS records_collection ON records(collection);
                CREATE TABLE IF NOT EXISTS events(
                    event_id TEXT PRIMARY KEY,
                    actor TEXT NOT NULL,
                    request_hash TEXT NOT NULL,
                    receipt TEXT NOT NULL,
                    event_kind TEXT NOT NULL DEFAULT 'command',
                    created_at TEXT NOT NULL DEFAULT ''
                );
                CREATE TABLE IF NOT EXISTS users(
                    id TEXT PRIMARY KEY,
                    username TEXT UNIQUE NOT NULL,
                    alias TEXT NOT NULL,
                    role TEXT NOT NULL,
                    password_hash TEXT NOT NULL,
                    worker_id TEXT UNIQUE REFERENCES workers_identity(id)
                );
                CREATE TABLE IF NOT EXISTS workers_identity(
                    id TEXT PRIMARY KEY,
                    tag_hash TEXT UNIQUE NOT NULL
                );
                CREATE TABLE IF NOT EXISTS sessions(
                    token_hash TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL REFERENCES users(id),
                    expires_at TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS qr_tokens(
                    hash TEXT PRIMARY KEY,
                    kind TEXT NOT NULL,
                    record_id TEXT NOT NULL UNIQUE
                );
                CREATE TABLE IF NOT EXISTS resolutions(
                    id TEXT PRIMARY KEY,
                    actor TEXT NOT NULL,
                    package_id TEXT NOT NULL,
                    station_id TEXT NOT NULL,
                    expires_at TEXT NOT NULL,
                    used INTEGER NOT NULL DEFAULT 0
                );
                CREATE TABLE IF NOT EXISTS nodes(
                    id TEXT PRIMARY KEY,
                    secret_hash TEXT NOT NULL,
                    kind TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS settings(
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL
                );
                CREATE TABLE IF NOT EXISTS observations(
                    id TEXT PRIMARY KEY,
                    node_id TEXT NOT NULL,
                    observed_at TEXT NOT NULL,
                    data TEXT NOT NULL
                );
                CREATE INDEX IF NOT EXISTS observations_time ON observations(observed_at);
                CREATE INDEX IF NOT EXISTS observations_node_time ON observations(node_id, observed_at);
                """
            )
            # Migrate legacy events table if created before event_kind / created_at existed.
            cols = {r["name"] for r in c.execute("PRAGMA table_info(events)").fetchall()}
            if "event_kind" not in cols:
                c.execute("ALTER TABLE events ADD COLUMN event_kind TEXT NOT NULL DEFAULT 'command'")
            if "created_at" not in cols:
                c.execute("ALTER TABLE events ADD COLUMN created_at TEXT NOT NULL DEFAULT ''")
            c.execute("CREATE INDEX IF NOT EXISTS events_kind_time ON events(event_kind, created_at)")
            c.commit()

    def connect(self):
        c = sqlite3.connect(self.path, timeout=8, isolation_level=None)
        c.row_factory = sqlite3.Row
        c.execute("PRAGMA foreign_keys=ON")
        c.execute("PRAGMA busy_timeout=8000")
        return c

    def add_listener(self, callback):
        with self._listeners_lock:
            self._listeners.add(callback)

    def remove_listener(self, callback):
        with self._listeners_lock:
            self._listeners.discard(callback)

    def notify(self):
        with self._listeners_lock:
            callbacks = list(self._listeners)
        for cb in callbacks:
            try:
                cb()
            except Exception:
                pass

    @contextlib.contextmanager
    def tx(self, write=True):
        c = self.connect()
        try:
            c.execute("BEGIN IMMEDIATE" if write else "BEGIN")
            before_cursor = None
            if write:
                row = c.execute("SELECT value FROM settings WHERE key='cursor'").fetchone()
                before_cursor = row["value"] if row else None
            yield c
            changed = False
            if write:
                row = c.execute("SELECT value FROM settings WHERE key='cursor'").fetchone()
                changed = (row["value"] if row else None) != before_cursor
            c.commit()
            if changed:
                self.notify()
        except Exception:
            c.rollback()
            raise
        finally:
            c.close()

    def maybe_prune_ephemeral_events(self, c):
        import time

        m = time.monotonic()
        if m - self._last_prune < 300:
            return
        self._last_prune = m
        cutoff = ago(24 * 3600)
        c.execute(
            "DELETE FROM events WHERE event_kind IN ('telemetry', 'heartbeat') AND created_at != '' AND created_at < ?",
            (cutoff,),
        )

    @staticmethod
    def all(c, collection):
        return [
            json.loads(r["data"])
            for r in c.execute(
                "SELECT data FROM records WHERE collection=? ORDER BY rowid", (collection,)
            )
        ]

    @staticmethod
    def get(c, collection, id):
        r = c.execute(
            "SELECT data FROM records WHERE collection=? AND id=?", (collection, id)
        ).fetchone()
        return json.loads(r["data"]) if r else None

    @staticmethod
    def put(c, collection, row):
        c.execute(
            "INSERT INTO records VALUES(?,?,?) ON CONFLICT(collection,id) DO UPDATE SET data=excluded.data",
            (collection, row["id"], encode(row)),
        )

    @staticmethod
    def setting(c, key):
        r = c.execute("SELECT value FROM settings WHERE key=?", (key,)).fetchone()
        return json.loads(r["value"]) if r else None

    @staticmethod
    def set(c, key, value):
        c.execute(
            "INSERT INTO settings VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
            (key, encode(value)),
        )

    @staticmethod
    def add_audit(c, actor, action, entity, entity_id, description, event_id=None):
        Store.put(
            c,
            "audit",
            {
                "id": uid(),
                "at": now(),
                "actor": actor,
                "action": action,
                "entity": entity,
                "entity_id": entity_id,
                "description": description,
                "event_id": event_id,
            },
        )
        Store.set(c, "cursor", uid())

    @staticmethod
    def session(c, token):
        if not token:
            return None
        r = c.execute(
            "SELECT u.* FROM users u JOIN sessions s ON s.user_id=u.id WHERE s.token_hash=? AND s.expires_at>?",
            (digest(token), now()),
        ).fetchone()
        if not r:
            return None
        if r["role"] == "worker":
            worker = Store.get(c, "workers", r["worker_id"])
            if not worker or not worker["active"]:
                return None
        return dict(r)
