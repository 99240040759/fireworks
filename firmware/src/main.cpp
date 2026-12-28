/*
 * FireGuard web-first ESP32 firmware.
 * Three PlatformIO environments; no OLED or display libraries.
 * Only buttons, RFID, ambient sensors, and an LED. No actuator control.
 */
#include <Arduino.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <MQTT.h>
#include <ArduinoJson.h>
#include <Preferences.h>
#include <SPI.h>
#include <MFRC522.h>
#include <Wire.h>
#include <Adafruit_SHT31.h>
#include <time.h>
#include <esp_system.h>

#if __has_include("secrets.h")
#include "secrets.h"
#else
#include "secrets.example.h"
#endif

#if defined(NODE_WORKER)
const char* NODE_ID = WORKER_NODE_ID;
const char* NODE_PASS = WORKER_MQTT_PASSWORD;
#elif defined(NODE_ENVIRONMENT)
const char* NODE_ID = ENV_NODE_ID;
const char* NODE_PASS = ENV_MQTT_PASSWORD;
#elif defined(NODE_MUSTER)
const char* NODE_ID = MUSTER_NODE_ID;
const char* NODE_PASS = MUSTER_MQTT_PASSWORD;
#else
#error Select worker, environment or muster PlatformIO environment.
#endif

constexpr int LED_PIN = 14;
constexpr int RFID_SS = 27;
constexpr int RFID_RST = 26;
constexpr int BTN_IN = 32;
constexpr int BTN_OUT = 33;
constexpr int BTN_CONCERN = 25;
constexpr int PMS_RX = 16;
constexpr int PMS_TX = 17;

#if MQTT_TLS
WiFiClientSecure net;
#else
WiFiClient net;
#endif

MQTTClient mqtt(3072);
Preferences prefs;
String baseTopic;
String pending;
String pendingId;
String actionMode = "worker.check_in";

uint32_t lastWifi = 0;
uint32_t lastMqtt = 0;
uint32_t lastPublish = 0;
uint32_t lastHeartbeat = 0;
uint32_t lastSample = 0;
uint32_t feedbackAt = 0;
uint32_t resetHoldStart = 0;

enum Feedback { IDLE, LED_PENDING, ACCEPTED, REJECTED, MODE_IN, MODE_OUT, MODE_CONCERN };
Feedback feedback = IDLE;
bool configured = false;
bool reconnectRequested = false;

MFRC522 rfid(RFID_SS, RFID_RST);
Adafruit_SHT31 sht = Adafruit_SHT31();
bool shtReady = false;
HardwareSerial pms(2);
uint8_t pmsBuf[32];
size_t pmsPos = 0;
bool pmsValid = false;
uint16_t pm1 = 0;
uint16_t pm25 = 0;
uint16_t pm10 = 0;
uint32_t lastPms = 0;
uint32_t bootAt = 0;
uint32_t lastShtRetry = 0;

String uuid4() {
  uint8_t raw[16];
  esp_fill_random(raw, 16);
  raw[6] = (raw[6] & 0x0F) | 0x40;
  raw[8] = (raw[8] & 0x3F) | 0x80;
  char s[37];
  snprintf(
      s,
      sizeof(s),
      "%02x%02x%02x%02x-%02x%02x-%02x%02x-%02x%02x-%02x%02x%02x%02x%02x%02x",
      raw[0], raw[1], raw[2], raw[3],
      raw[4], raw[5], raw[6], raw[7],
      raw[8], raw[9], raw[10], raw[11],
      raw[12], raw[13], raw[14], raw[15]);
  return String(s);
}

void ledFeedback(Feedback f) {
  feedback = f;
  feedbackAt = millis();
}

void updateLED() {
  uint32_t elapsed = millis() - feedbackAt;
  bool on = false;
  if (!pending.isEmpty() && feedback != ACCEPTED && feedback != REJECTED) {
    feedback = LED_PENDING;
  }
  switch (feedback) {
    case LED_PENDING:
      on = (elapsed / 450) % 2 == 0;
      break;
    case ACCEPTED:
      on = elapsed < 1500;
      if (elapsed >= 1500) feedback = IDLE;
      break;
    case REJECTED:
      on = elapsed < 1500 && (elapsed / 150) % 2 == 0;
      if (elapsed >= 1500) feedback = IDLE;
      break;
    case MODE_IN:
    case MODE_OUT:
    case MODE_CONCERN: {
      uint32_t count = feedback == MODE_IN ? 1 : feedback == MODE_OUT ? 2 : 3;
      on = elapsed < count * 420 && (elapsed / 210) % 2 == 0;
      if (elapsed >= count * 420) feedback = IDLE;
      break;
    }
    default:
      on = false;
  }
  digitalWrite(LED_PIN, on ? HIGH : LOW);
}

void envelope(JsonDocument& doc, const char* type) {
  doc["schema_version"] = 1;
  doc["node_id"] = NODE_ID;
  doc["event_id"] = uuid4();
  doc["event_type"] = type;
  doc["source"] = "live";
  doc["uptime_ms"] = millis();
  time_t t = time(nullptr);
  if (t > 1700000000) {
    struct tm tm;
    gmtime_r(&t, &tm);
    char date[28];
    strftime(date, sizeof(date), "%Y-%m-%dT%H:%M:%SZ", &tm);
    doc["observed_at"] = date;
  }
  doc["payload"].to<JsonObject>();
}

bool publishDoc(const char* suffix, JsonDocument& doc) {
  if (!mqtt.connected()) return false;
  String data;
  serializeJson(doc, data);
  return mqtt.publish(baseTopic + "/" + suffix, data, false, 1);
}

void clearPending() {
  prefs.remove("pending");
  pending = "";
  pendingId = "";
}

void savePending(const String& value, const String& id) {
  if (prefs.putString("pending", value) == 0) {
    Serial.println("Could not save pending action to NVS.");
    ledFeedback(REJECTED);
    return;
  }
  pending = value;
  pendingId = id;
  lastPublish = 0;
  ledFeedback(LED_PENDING);
}

void onMessage(String& topic, String& data) {
  JsonDocument doc;
  if (deserializeJson(doc, data)) return;
  if (topic == baseTopic + "/ack" && !pending.isEmpty()) {
    const char* id = doc["event_id"] | "";
    if (pendingId != id) return;
    bool accepted = doc["accepted"] | false;
    clearPending();
    ledFeedback(accepted ? ACCEPTED : REJECTED);
    Serial.println(accepted ? "Committed by backend." : "Rejected by backend. Consult the supervisor.");
  } else if (topic == baseTopic + "/control" && String(doc["type"] | "") == "reconnect") {
    reconnectRequested = true;
  }
}

void network() {
  if (!configured) return;
  uint32_t now = millis();
  if (WiFi.status() != WL_CONNECTED) {
    if (now - lastWifi >= 10000) {
      lastWifi = now;
      WiFi.disconnect(false, false);
      WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
    }
    return;
  }
  if (reconnectRequested) {
    reconnectRequested = false;
    mqtt.disconnect();
    lastMqtt = 0;
  }
  if (!mqtt.connected()) {
    if (now - lastMqtt >= 2000) {
      lastMqtt = now;
      if (mqtt.connect(NODE_ID, NODE_ID, NODE_PASS)) {
        mqtt.subscribe(baseTopic + "/ack", 1);
        mqtt.subscribe(baseTopic + "/control", 1);
        lastHeartbeat = 0;
        lastPublish = 0;
      }
    }
    return;
  }
  mqtt.loop();
  if (!pending.isEmpty() && (lastPublish == 0 || now - lastPublish >= 2500)) {
    lastPublish = now;
    mqtt.publish(baseTopic + "/event", pending, false, 1);
  }
  if (lastHeartbeat == 0 || now - lastHeartbeat >= 10000) {
    lastHeartbeat = now;
    JsonDocument d;
    envelope(d, "device.heartbeat");
    d["payload"]["firmware"] = FIREGUARD_FW_VERSION;
    d["payload"]["status"] = "online";
    publishDoc("status", d);
  }
}

#if defined(NODE_WORKER) || defined(NODE_MUSTER)
bool lastButtons[3] = {HIGH, HIGH, HIGH};
uint32_t lastButton = 0;

void buttons() {
#if defined(NODE_WORKER)
  // Operator recovery: hold Check-in + Check-out together for 4 seconds to clear a stuck pending item.
  if (!pending.isEmpty()) {
    if (digitalRead(BTN_IN) == LOW && digitalRead(BTN_OUT) == LOW) {
      if (resetHoldStart == 0) {
        resetHoldStart = millis();
      } else if (millis() - resetHoldStart >= 4000) {
        resetHoldStart = 0;
        clearPending();
        ledFeedback(REJECTED);
        Serial.println("Pending action cleared by operator hold-combo.");
      }
    } else {
      resetHoldStart = 0;
    }
    return;
  }

  const int pins[] = {BTN_IN, BTN_OUT, BTN_CONCERN};
  const char* modes[] = {"worker.check_in", "worker.check_out", "worker.concern"};
  const Feedback fb[] = {MODE_IN, MODE_OUT, MODE_CONCERN};
  for (int i = 0; i < 3; i++) {
    bool curr = digitalRead(pins[i]);
    if (lastButtons[i] == HIGH && curr == LOW && millis() - lastButton > 180) {
      lastButton = millis();
      actionMode = modes[i];
      ledFeedback(fb[i]);
      Serial.println("Action selected. Tap credential.");
    }
    lastButtons[i] = curr;
  }
#endif
}

String tagUID() {
  String out;
  char part[3];
  for (byte i = 0; i < rfid.uid.size; i++) {
    snprintf(part, sizeof(part), "%02X", rfid.uid.uidByte[i]);
    out += part;
  }
  return out;
}

void scanRFID() {
  if (!pending.isEmpty()) return;
  if (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) return;
  String tag = tagUID();
#ifdef NODE_MUSTER
  const char* type = "muster.confirm";
#else
  const char* type = actionMode.c_str();
#endif
  JsonDocument d;
  envelope(d, type);
  d["payload"]["credential_token"] = tag;
  String payload;
  serializeJson(d, payload);
  String id = String(d["event_id"].as<const char*>());
  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();
  savePending(payload, id);
  actionMode = "worker.check_in";
}
#endif

#if defined(NODE_ENVIRONMENT)
uint16_t read16(size_t i) {
  return (uint16_t(pmsBuf[i]) << 8) | pmsBuf[i + 1];
}

void parsePMS() {
  while (pms.available() > 0) {
    uint8_t x = pms.read();
    if (pmsPos == 0 && x != 0x42) continue;
    if (pmsPos == 1 && x != 0x4D) {
      pmsPos = (x == 0x42) ? 1 : 0;
      pmsBuf[0] = 0x42;
      continue;
    }
    pmsBuf[pmsPos++] = x;
    if (pmsPos == 32) {
      uint16_t sum = 0;
      for (size_t i = 0; i < 30; i++) sum += pmsBuf[i];
      if (read16(2) == 28 && sum == read16(30)) {
        pm1 = read16(10);
        pm25 = read16(12);
        pm10 = read16(14);
        lastPms = millis();
        pmsValid = true;
      } else {
        pmsValid = false;
      }
      pmsPos = 0;
    }
  }
}

void metric(JsonArray& a, const char* name, const char* unit, float val, const char* quality) {
  JsonObject x = a.add<JsonObject>();
  x["metric"] = name;
  x["unit"] = unit;
  x["quality"] = quality;
  if (isfinite(val) && strcmp(quality, "valid") == 0) {
    x["value"] = val;
  } else {
    x["value"] = nullptr;
  }
}

void telemetry() {
  parsePMS();
  uint32_t now = millis();
  if (now - lastSample < 5000) return;
  lastSample = now;

  if (!shtReady && now - lastShtRetry >= 10000) {
    lastShtRetry = now;
    shtReady = sht.begin(0x44);
  }
  if (!mqtt.connected()) {
    ledFeedback(LED_PENDING);
    return;
  }

  JsonDocument d;
  envelope(d, "environment.telemetry");
  JsonArray a = d["payload"]["metrics"].to<JsonArray>();
  bool warm = now - bootAt < 30000;
  bool valid = pmsValid && now - lastPms < 10000 && !warm;
  const char* q = warm ? "warming_up" : valid ? "valid" : "missing";

  metric(a, "pm1", "µg/m³", valid ? pm1 : NAN, q);
  metric(a, "pm25", "µg/m³", valid ? pm25 : NAN, q);
  metric(a, "pm10", "µg/m³", valid ? pm10 : NAN, q);

  float temp = shtReady ? sht.readTemperature() : NAN;
  float hum = shtReady ? sht.readHumidity() : NAN;
  metric(a, "temperature", "°C", temp, isfinite(temp) ? "valid" : shtReady ? "invalid" : "missing");
  metric(
      a,
      "humidity",
      "%",
      hum,
      isfinite(hum) && hum >= 0 && hum <= 100 ? "valid" : shtReady ? "invalid" : "missing");

  if (publishDoc("telemetry", d)) {
    ledFeedback(IDLE);
  } else {
    ledFeedback(LED_PENDING);
  }
}
#endif

void setup() {
  Serial.begin(115200);
  bootAt = millis();
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW);

  configured = strlen(WIFI_SSID) > 0 && strlen(MQTT_HOST) > 0 && strlen(NODE_PASS) > 0;
  if (!configured) {
    Serial.println("Configure firmware/include/secrets.h before flashing.");
    ledFeedback(REJECTED);
  }

  prefs.begin("fireguard", false);
  pending = prefs.getString("pending", "");
  if (!pending.isEmpty()) {
    JsonDocument d;
    if (!deserializeJson(d, pending)) {
      pendingId = String(d["event_id"] | "");
    }
    if (pendingId.isEmpty()) {
      Serial.println("Corrupt pending record in NVS cleared on boot.");
      clearPending();
      ledFeedback(REJECTED);
    } else {
      ledFeedback(LED_PENDING);
    }
  }

#if defined(NODE_WORKER) || defined(NODE_MUSTER)
  SPI.begin(18, 19, 23, RFID_SS);
  rfid.PCD_Init();
#ifdef NODE_WORKER
  pinMode(BTN_IN, INPUT_PULLUP);
  pinMode(BTN_OUT, INPUT_PULLUP);
  pinMode(BTN_CONCERN, INPUT_PULLUP);
#endif
#else
  Wire.begin(21, 22);
  shtReady = sht.begin(0x44);
  pms.begin(9600, SERIAL_8N1, PMS_RX, PMS_TX);
#endif

  if (configured) {
#if MQTT_TLS
    net.setCACert(MQTT_CA_CERT);
#endif
    WiFi.mode(WIFI_STA);
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
    if (strlen(NTP_SERVER) > 0) {
      configTime(0, 0, NTP_SERVER);
    }
    baseTopic = String("fireguard/v1/node/") + NODE_ID;
    mqtt.begin(MQTT_HOST, MQTT_PORT, net);
    mqtt.onMessage(onMessage);
    mqtt.setKeepAlive(30);
  }
}

void loop() {
  network();
  updateLED();
  if (configured) {
#if defined(NODE_WORKER) || defined(NODE_MUSTER)
    buttons();
    scanRFID();
#else
    telemetry();
#endif
  }
  delay(5);
}
