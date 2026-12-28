# FireGuard — Production & Integration Guide
**Version 2.0**

FireGuard is a web-first safety operations platform combining RFID employee attendance, a mobile employee PWA portal, environmental sensing, mandatory PPE inspection computer vision (Phone A), browser QR package traceability (Phone B), and RFID-verified emergency drill reconciliation.

> **Important boundary:** FireGuard is a human-supervised monitoring and record-keeping platform. Ordinary consumer electronics and uncertified sensors are not approved for hazardous or explosive zones and do not substitute for certified safety hardware or regulatory compliance.

---

## 1. Architecture Overview

```
Employee phone PWA / browser          Supervisor browser (Firebase / LAN)
                └──────────── HTTPS / WSS ────────────┘
                     FastAPI Backend + SQLite WAL
                ┌────────────────┴────────────────┐
          Mosquitto MQTT                    Camera Allocation
  Employee / Eco / Muster ESP32      Phone A (PPE) / Phone B (QR Scanner)
```

### Key components
- **Frontend PWA (`src/`, `public/`, `vercel.json`)**: React 19, TypeScript, Vite, Zod contract validation, Recharts, `jsqr`. Built with a precaching Service Worker (`dist/sw.js`) so the app shell loads offline while API/WebSocket data remains network-only.
- **Backend (`backend/fireguard/`)**: FastAPI, Uvicorn, SQLite WAL with atomic transactions, `PBKDF2-HMAC-SHA256` passwords, `HttpOnly` session cookies, instant WebSocket push notifications, and Paho MQTT bridge.
- **Firmware (`firmware/src/main.cpp`)**: Single PlatformIO codebase for `worker`, `environment`, and `muster` ESP32 nodes with NVS pending-action persistence and operator hold-combo recovery.
- **Vision (`backend/fireguard/vision.py`)**: Threaded OpenCV `FrameGrabber` + Ultralytics YOLO inference on Phone A for active mandatory PPE inspections. Phone B runs FireGuard's in-browser `jsQR` scanner on `/#/qr` so evacuation headcount stays cleanly grounded in RFID Muster taps + coordinator confirmation.

---

## 2. Deploying the Frontend to Vercel

1. Set the Vercel project root directory to `Web` (or deploy from `Web/`).
2. `vercel.json` is already configured for Vite (`npm run build` -> `dist/`), SPA rewrites, and `Service-Worker-Allowed` / `no-cache` headers for `/sw.js`.
3. Optionally set the Vercel environment variable:
   ```
   VITE_FIREGUARD_API_BASE=https://your-backend-domain.com/api
   ```
   *(If left unset, users can enter their HTTPS backend URL anytime in **Settings → Live data connection**).*
4. **On your backend server**, set `FIREGUARD_ORIGINS` to your exact Vercel URL so CORS, Origin checks, WebSockets, and `SameSite=None; Secure` cookies work across origins:
   ```sh
   export FIREGUARD_ORIGINS="https://your-app.vercel.app"
   export FIREGUARD_SECURE_COOKIE=1
   ```
   *(The backend must be served over HTTPS—for example behind Caddy, Nginx, or a secure tunnel—for cross-origin browser cookies and camera/QR `getUserMedia` access).*

---

## 3. Running Locally (Single-Origin Laptop Setup)

Prerequisites: Node 22.12+ (or 24 LTS), Python 3.11+, Eclipse Mosquitto, PlatformIO Core (for flashing ESP32s).

```sh
npm ci
npm run build

cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

# Create the initial supervisor account
python -m fireguard.cli create-admin supervisor --alias "Site Supervisor"
```

Start the backend (loopback HTTP development only):
```sh
export FIREGUARD_SECURE_COOKIE=0
uvicorn fireguard.main:app --host 127.0.0.1 --port 8000
```
Open `http://127.0.0.1:8000`, sign in, and configure your pre-shift checklist right from **Settings → Supervisor configuration** (or via `python -m fireguard.cli policy ...`).

---

## 4. MQTT Broker & ESP32 Firmware

Register each physical node on the backend:
```sh
python -m fireguard.cli register-node worker-01 worker --name "Employee kiosk"
python -m fireguard.cli register-node eco-01 environment --name "Environmental node"
python -m fireguard.cli register-node muster-01 muster --name "Muster kiosk"
python -m fireguard.cli register-node phone-ppe camera_ppe --name "PPE camera (Phone A)"
```

Configure Mosquitto using `mqtt/mosquitto.conf.example` and `mqtt/acl.example`, then set:
```sh
export FIREGUARD_MQTT_HOST=127.0.0.1
export FIREGUARD_MQTT_PORT=1883
export FIREGUARD_MQTT_USER=fireguard-backend
export FIREGUARD_MQTT_PASSWORD="<broker-password>"
```

Copy `firmware/include/secrets.example.h` to `firmware/include/secrets.h`, fill in Wi-Fi & MQTT credentials, and flash each target:
```sh
cd firmware
pio run -e worker -t upload
pio run -e environment -t upload
pio run -e muster -t upload
```

Use `firmware/tools/read_rfid_uid.ino` temporarily to read card UIDs when enrolling workers. On `worker-01`, holding Check-in + Check-out buttons together for 4 seconds clears a stuck pending NVS action.

---

## 5. Vision Workers

```sh
cd backend
pip install -r requirements-vision.txt
export FIREGUARD_VISION_TOKEN="<phone-ppe-node-secret>"
python -m fireguard.vision --node phone-ppe --purpose ppe --stream "<rtsp-or-mjpeg-url>" --model "<path-to-ppe.pt>"
```

Phone B uses the FireGuard web browser (`/#/qr` + `jsQR`) directly as the workstation QR scanner, while RFID badge taps on `muster-01` handle evacuation drill headcount.

---

## 6. Build Verification

```sh
# TypeScript typecheck + production Vite PWA build
npm run build
```
