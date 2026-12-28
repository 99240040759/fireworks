"""MQTT transport bridge. Broker ACL must restrict each node to its own topic namespace."""
import json
import logging
import os
import threading
from .domain import Reject
from .nodes import ingest

log = logging.getLogger(__name__)


class Bridge:
    def __init__(self, store):
        self.store = store
        self.client = None
        self.stop_event = threading.Event()
        self.thread = None

    def start(self):
        host = os.environ.get("FIREGUARD_MQTT_HOST")
        if not host:
            log.info("MQTT not configured; device bridge disabled.")
            return

        import paho.mqtt.client as mqtt

        self.client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id="fireguard-backend")
        user = os.environ.get("FIREGUARD_MQTT_USER")
        pw = os.environ.get("FIREGUARD_MQTT_PASSWORD")
        if not user or not pw:
            raise RuntimeError("MQTT requires backend username and password.")
        self.client.username_pw_set(user, pw)
        if os.environ.get("FIREGUARD_MQTT_CA"):
            self.client.tls_set(ca_certs=os.environ["FIREGUARD_MQTT_CA"])

        def on_connect(client, userdata, flags, reason, properties):
            if reason == 0:
                for suffix in ("event", "telemetry", "status"):
                    client.subscribe(f"fireguard/v1/node/+/{suffix}", qos=1)

        def on_message(client, userdata, msg):
            parts = msg.topic.split("/")
            if len(parts) != 5 or len(msg.payload) > 60000:
                return
            node = parts[3]
            channel = parts[4]
            b = None
            try:
                b = json.loads(msg.payload)
                r = ingest(self.store, node, b)
                if channel != "event":
                    # Telemetry and heartbeats do not expect an application-level ACK.
                    return
                ack = {**r, "accepted": True}
            except Reject as e:
                ack = {
                    "event_id": b.get("event_id") if isinstance(b, dict) else None,
                    "accepted": False,
                    "reason": e.detail,
                }
            except Exception:
                log.exception("MQTT device event rejected; check server logs.")
                return
            client.publish(f"fireguard/v1/node/{node}/ack", json.dumps(ack), qos=1, retain=False)

        self.client.on_connect = on_connect
        self.client.on_message = on_message
        self.client.connect_async(host, int(os.environ.get("FIREGUARD_MQTT_PORT", "1883")), keepalive=30)
        self.client.loop_start()

        def send_controls():
            while not self.stop_event.wait(2):
                if not self.client.is_connected():
                    continue
                try:
                    with self.store.tx() as c:
                        rows = list(c.execute("SELECT key,value FROM settings WHERE key LIKE 'reconnect:%'"))
                        for row in rows:
                            node = row["key"].split(":", 1)[1]
                            event = json.loads(row["value"])
                            msg = self.client.publish(
                                f"fireguard/v1/node/{node}/control",
                                json.dumps({"type": "reconnect", "event_id": event["event_id"]}),
                                qos=1,
                            )
                            if msg.rc == 0:
                                c.execute("DELETE FROM settings WHERE key=?", (row["key"],))
                except Exception:
                    log.exception("Software reconnect request not sent.")

        self.thread = threading.Thread(target=send_controls, daemon=True)
        self.thread.start()

    def stop(self):
        self.stop_event.set()
        if self.thread:
            self.thread.join(timeout=3)
        if self.client:
            self.client.disconnect()
            self.client.loop_stop()
