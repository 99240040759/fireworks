#pragma once
// Copy to secrets.h and replace each value with actual classroom configuration.
// Never commit secrets.h. Node IDs must match the registered backend/MQTT users.
#define WIFI_SSID ""
#define WIFI_PASSWORD ""
#define MQTT_HOST ""
#define MQTT_PORT 1883
#define WORKER_NODE_ID "worker-01"
#define WORKER_MQTT_PASSWORD ""
#define ENV_NODE_ID "eco-01"
#define ENV_MQTT_PASSWORD ""
#define MUSTER_NODE_ID "muster-01"
#define MUSTER_MQTT_PASSWORD ""
// Use an instructor-approved isolated local network. Enable TLS for regular LAN use.
#define MQTT_TLS 0
// For TLS: set MQTT_PORT to your TLS listener, MQTT_TLS to 1,
// set NTP_SERVER to an approved time source and paste the trusted CA certificate.
#define NTP_SERVER ""
#define MQTT_CA_CERT ""
