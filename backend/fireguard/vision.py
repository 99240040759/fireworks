"""Real local phone-stream vision worker. Runs during active mandatory PPE inspections.
Requires actual model files; uses a dedicated frame-grabber thread to prevent OpenCV buffer lag.
"""
import argparse
import base64
import hashlib
import logging
import os
import threading
import time
from pathlib import Path
from .db import now, uid


class FrameGrabber:
    """Continuously drains VideoCapture so inference always processes the newest frame."""

    def __init__(self, source):
        import cv2

        self.cap = cv2.VideoCapture(int(source) if str(source).isdigit() else source)
        self.cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)
        self._lock = threading.Lock()
        self._frame = None
        self._ok = False
        self._stop = threading.Event()
        self._thread = threading.Thread(target=self._run, daemon=True)
        self._thread.start()

    def _run(self):
        while not self._stop.is_set():
            ok, frame = self.cap.read()
            with self._lock:
                self._ok = ok
                self._frame = frame if ok else None
            if not ok:
                time.sleep(0.1)

    def read(self):
        with self._lock:
            if not self._ok or self._frame is None:
                return False, None
            return True, self._frame.copy()

    def release(self):
        self._stop.set()
        self._thread.join(timeout=2)
        self.cap.release()


def main():
    import cv2
    import requests
    from ultralytics import YOLO

    p = argparse.ArgumentParser()
    p.add_argument("--node", required=True)
    p.add_argument("--purpose", choices=["ppe", "count"], required=True)
    p.add_argument("--stream", required=True, help="Authorized local phone stream URL or camera index.")
    p.add_argument("--model", required=True, help="Actual local .pt checkpoint.")
    p.add_argument("--api", default="http://127.0.0.1:8000/api")
    p.add_argument("--interval", type=float, default=1.5)
    p.add_argument("--min-confidence", type=float, default=0.5)
    p.add_argument("--blur-threshold", type=float, default=50)
    a = p.parse_args()

    secret = os.environ.get("FIREGUARD_VISION_TOKEN")
    if not secret:
        raise SystemExit("Set FIREGUARD_VISION_TOKEN to the provisioned camera node secret.")

    checkpoint = Path(a.model)
    if not checkpoint.is_file():
        raise SystemExit("Provide an actual local .pt checkpoint; no fallback model is loaded.")
    if a.interval < 0.5:
        raise SystemExit("Use at least 0.5 seconds between observations.")

    model = YOLO(str(checkpoint))
    version = f"{checkpoint.name}:{hashlib.sha256(checkpoint.read_bytes()).hexdigest()[:16]}"

    if a.purpose == "count":
        person = [int(k) for k, v in model.names.items() if str(v).lower() == "person"]
        if not person:
            raise SystemExit("Counting checkpoint must have a person class.")
    else:
        if not model.names:
            raise SystemExit("PPE checkpoint must have configured class names.")

    session = requests.Session()
    session.headers["Authorization"] = "Bearer " + secret
    grabber = None
    active = None
    heartbeat = 0.0

    def send(event, payload):
        body = {
            "schema_version": 1,
            "event_id": uid(),
            "node_id": a.node,
            "event_type": event,
            "source": "live",
            "observed_at": now(),
            "payload": payload,
        }
        r = session.post(f"{a.api.rstrip('/')}/vision/events/{a.node}", json=body, timeout=10)
        if r.status_code >= 400:
            raise RuntimeError(f"Backend rejected event: {r.status_code} {r.text[:180]}")

    try:
        while True:
            try:
                response = session.get(f"{a.api.rstrip('/')}/vision/task/{a.node}", timeout=8)
                response.raise_for_status()
                task_data = response.json()
                key = "inspection_id" if a.purpose == "ppe" else "drill_id"
                current = task_data.get(key)

                if not current:
                    if grabber is not None:
                        grabber.release()
                        grabber = None
                        active = None
                    if time.monotonic() - heartbeat > 10:
                        send("vision.heartbeat", {"firmware": f"vision-{version[:60]}", "status": "online"})
                        heartbeat = time.monotonic()
                    time.sleep(1)
                    continue

                if grabber is None or active != current:
                    if grabber is not None:
                        grabber.release()
                    grabber = FrameGrabber(a.stream)
                    active = current
                    time.sleep(0.25)

                ok, frame = grabber.read()
                if not ok or frame is None:
                    grabber.release()
                    grabber = None
                    if time.monotonic() - heartbeat > 5:
                        send("vision.heartbeat", {"firmware": f"vision-{version[:60]}", "status": "offline"})
                        heartbeat = time.monotonic()
                    time.sleep(2)
                    continue

                h, w = frame.shape[:2]
                scale = min(1, 640 / max(h, w))
                if scale < 1:
                    frame = cv2.resize(frame, (max(1, int(w * scale)), max(1, int(h * scale))))
                h, w = frame.shape[:2]

                blur = float(cv2.Laplacian(cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY), cv2.CV_64F).var())
                quality = "uncertain" if blur < a.blur_threshold else "valid"

                if a.purpose == "count":
                    result = model.predict(frame, classes=person, conf=a.min_confidence, verbose=False)[0]
                    send(
                        "vision.count",
                        {"drill_id": current, "value": len(result.boxes), "quality": quality, "model_version": version},
                    )
                else:
                    result = model.predict(frame, conf=a.min_confidence, verbose=False)[0]
                    obs = []
                    for box in result.boxes:
                        xy = box.xyxyn[0].tolist()
                        x1, y1, x2, y2 = [min(1, max(0, float(v))) for v in xy]
                        obs.append(
                            {
                                "label": str(model.names[int(box.cls.item())]),
                                "score": float(box.conf.item()),
                                "quality": quality,
                                "box": [x1, y1, max(0, x2 - x1), max(0, y2 - y1)],
                            }
                        )
                    ok_jpg, jpeg = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 70])
                    payload = {
                        "inspection_id": current,
                        "model_version": version,
                        "quality": quality,
                        "observations": obs[:100],
                    }
                    if ok_jpg:
                        payload.update(
                            jpeg_base64=base64.b64encode(jpeg.tobytes()).decode(),
                            frame_width=w,
                            frame_height=h,
                        )
                    send("vision.inspection", payload)

                heartbeat = time.monotonic()
                time.sleep(a.interval)
            except Exception as e:
                if grabber is not None:
                    grabber.release()
                    grabber = None
                logging.warning("Vision input/API unavailable: %s", type(e).__name__)
                time.sleep(3)
    except KeyboardInterrupt:
        pass
    finally:
        if grabber is not None:
            grabber.release()


if __name__ == "__main__":
    main()
