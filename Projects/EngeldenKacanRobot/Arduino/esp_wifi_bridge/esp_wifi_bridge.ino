/**
 * @file esp_wifi_bridge.ino
 * @brief EK ROBOT - Wi-Fi kartı (ESP32) UART köprüsü
 *
 * [Android / iOS / Desktop / JavaForm]
 *        <-> Wi-Fi TCP 8080  veya USB seri
 *   [ Wi-Fi kartı ESP32 ]
 *        <-> UART 115200 (D21 RX <- ana kart pin 1 TX,
 *                         D22 TX -> ana kart pin 0 RX, GND ortak)
 * [ Ana kart Arduino Uno ]
 *
 * USB veya TCP üzerinden:
 *   WIFI:SET:<SSID>:<PASS>
 *   WIFI:GET
 *   WIFI:CLEAR
 * Diğer satırlar Arduino'ya iletilir.
 *
 * Ilk acilista NVS'te kullanici kaydi yoksa wifi_sta_defaults.h
 * icindeki varsayilan STA agi kullanilir. WIFI:SET kaydi bunu ezer.
 */

#include <WiFi.h>
#include <Preferences.h>

#if defined(__has_include)
#  if __has_include("wifi_sta_defaults.h")
#    include "wifi_sta_defaults.h"
#  endif
#endif

#ifndef DEFAULT_STA_SSID
#define DEFAULT_STA_SSID ""
#endif
#ifndef DEFAULT_STA_PASS
#define DEFAULT_STA_PASS ""
#endif

static const char* AP_SSID = "EKRobot_WiFi";
static const char* AP_PASS = "12345678";
static const int TCP_PORT = 8080;

static const int ESP_RX_PIN = 21;
static const int ESP_TX_PIN = 22;
static const uint32_t UART_BAUD_RATE = 115200;
static const uint32_t WIFI_CONNECT_TIMEOUT_MS = 15000;

static const int MAX_TCP_CLIENTS = 8;
WiFiServer tcpServer(TCP_PORT);
WiFiClient connectedClients[MAX_TCP_CLIENTS];
HardwareSerial RobotSerial(2);
Preferences prefs;

String staSsid;
String staPass;
bool staFromUser = false;
String lastTelemetryJson;
unsigned long lastPacketTime = 0;
uint32_t packetCount = 0;
bool tcpStarted = false;

String jsonEscape(const String& in) {
    String out;
    out.reserve(in.length() + 4);
    for (size_t i = 0; i < in.length(); i++) {
        char c = in[i];
        if (c == '"' || c == '\\') out += '\\';
        out += c;
    }
    return out;
}

String currentIp() {
    if (WiFi.status() == WL_CONNECTED) return WiFi.localIP().toString();
    return WiFi.softAPIP().toString();
}

String wifiStatusJson() {
    bool sta = WiFi.status() == WL_CONNECTED;
    String ssid = sta ? WiFi.SSID() : String(AP_SSID);
    int rssi = sta ? WiFi.RSSI() : 0;
    String json = "{\"wifi_status\":\"";
    json += sta ? "CONNECTED" : "AP_MODE";
    json += "\",\"ssid\":\"" + jsonEscape(ssid) + "\"";
    json += ",\"ip\":\"" + currentIp() + "\"";
    json += ",\"port\":8080";
    json += ",\"rssi\":" + String(rssi);
    json += ",\"robot_packets\":" + String(packetCount);
    json += ",\"robot_age_ms\":" + String(lastPacketTime > 0 ? (millis() - lastPacketTime) : 99999);
    json += ",\"uart_rx\":21";
    json += ",\"uart_tx\":22";
    json += ",\"uart_baud\":115200";
    json += "}";
    return json;
}

void applyDefaultCredentials() {
    staSsid = DEFAULT_STA_SSID;
    staPass = DEFAULT_STA_PASS;
    staFromUser = false;
}

void loadCredentials() {
    prefs.begin("ekrobot", true);
    String savedSsid = prefs.getString("ssid", "");
    String savedPass = prefs.getString("pass", "");
    prefs.end();

    if (savedSsid.length() > 0) {
        staSsid = savedSsid;
        staPass = savedPass;
        staFromUser = true;
        return;
    }

    applyDefaultCredentials();
}

void saveCredentials(const String& ssid, const String& pass) {
    prefs.begin("ekrobot", false);
    prefs.putString("ssid", ssid);
    prefs.putString("pass", pass);
    prefs.end();
    staSsid = ssid;
    staPass = pass;
    staFromUser = true;
}

void clearCredentials() {
    prefs.begin("ekrobot", false);
    prefs.clear();
    prefs.end();
    staSsid = "";
    staPass = "";
    staFromUser = false;
}

void startTcpServer() {
    if (tcpStarted) {
        tcpServer.stop();
        delay(50);
    }
    tcpServer.begin();
    tcpServer.setNoDelay(true);
    tcpStarted = true;
    Serial.printf("[TCP] Port %d dinlemede. IP: %s\n", TCP_PORT, currentIp().c_str());
}

bool connectSta(const String& ssid, const String& pass) {
    if (ssid.length() == 0) return false;

    Serial.printf("[Wi-Fi STA] '%s' agina baglaniliyor...\n", ssid.c_str());
    WiFi.mode(WIFI_STA);
    WiFi.begin(ssid.c_str(), pass.c_str());

    unsigned long start = millis();
    while (WiFi.status() != WL_CONNECTED && (millis() - start) < WIFI_CONNECT_TIMEOUT_MS) {
        delay(250);
        Serial.print(".");
    }
    Serial.println();

    if (WiFi.status() == WL_CONNECTED) {
        Serial.printf("[Wi-Fi STA] Baglandi. IP: %s\n", WiFi.localIP().toString().c_str());
        return true;
    }

    Serial.println("[Wi-Fi STA] Baglanti kurulamadi.");
    return false;
}

void startAp() {
    WiFi.mode(WIFI_AP);
    WiFi.softAP(AP_SSID, AP_PASS);
    Serial.printf("[Wi-Fi AP] SSID: %s  IP: %s\n", AP_SSID, WiFi.softAPIP().toString().c_str());
}

void bringUpNetwork() {
    if (connectSta(staSsid, staPass)) {
        startTcpServer();
        return;
    }
    startAp();
    startTcpServer();
}

void dropDeadClients() {
    for (int i = 0; i < MAX_TCP_CLIENTS; i++) {
        if (connectedClients[i] && !connectedClients[i].connected()) {
            connectedClients[i].stop();
        }
    }
}

void broadcastToClients(const String& data) {
    for (int i = 0; i < MAX_TCP_CLIENTS; i++) {
        if (connectedClients[i] && connectedClients[i].connected()) {
            connectedClients[i].println(data);
        }
    }
}

void replyTo(WiFiClient* client, const String& data) {
    if (client && client->connected()) {
        client->println(data);
    } else {
        Serial.println(data);
    }
}

String mapRobotCommand(String cmd) {
    String upper = cmd;
    upper.toUpperCase();
    if (upper == "ESTOP" || upper == "EMERGENCY") return "STOP";
    return cmd;
}

void applyWifiSet(const String& payload, WiFiClient* client) {
    int split = payload.indexOf(':');
    String newSsid = split >= 0 ? payload.substring(0, split) : payload;
    String newPass = split >= 0 ? payload.substring(split + 1) : "";
    newSsid.trim();
    newPass.trim();

    if (newSsid.length() == 0) {
        replyTo(client, "{\"wifi_status\":\"FAILED\",\"reason\":\"EMPTY_SSID\"}");
        return;
    }

    Serial.printf("[Wi-Fi Config] SSID='%s'\n", newSsid.c_str());
    replyTo(client, "{\"wifi_status\":\"CONNECTING\",\"ssid\":\"" + jsonEscape(newSsid) + "\"}");

    saveCredentials(newSsid, newPass);
    WiFi.disconnect(true);
    delay(200);

    if (connectSta(staSsid, staPass)) {
        startTcpServer();
        String ok = wifiStatusJson();
        broadcastToClients(ok);
        Serial.println(ok);
    } else {
        startAp();
        startTcpServer();
        String fail = "{\"wifi_status\":\"FAILED\",\"ssid\":\"" + jsonEscape(newSsid) + "\",\"ip\":\"" + currentIp() + "\"}";
        broadcastToClients(fail);
        Serial.println(fail);
    }
}

void handleCommand(String cmd, WiFiClient* client) {
    cmd.trim();
    if (cmd.length() == 0) return;

    String upper = cmd;
    upper.toUpperCase();

    if (upper.startsWith("WIFI:SET:")) {
        applyWifiSet(cmd.substring(9), client);
        return;
    }
    if (upper == "WIFI:GET" || upper == "WIFI:STATUS") {
        replyTo(client, wifiStatusJson());
        return;
    }
    if (upper == "WIFI:CLEAR") {
        clearCredentials();
        WiFi.disconnect(true);
        delay(150);
        startAp();
        startTcpServer();
        replyTo(client, wifiStatusJson());
        return;
    }

    String robotCmd = mapRobotCommand(cmd);
    RobotSerial.println(robotCmd);
    Serial.printf("[Kopru -> Robot] %s\n", robotCmd.c_str());
}

void setup() {
    Serial.begin(115200);
    delay(300);
    Serial.println("\n==========================================");
    Serial.println("  EK ROBOT - Wi-Fi kartı (ESP32) UART köprüsü");
    Serial.println("==========================================");

    RobotSerial.begin(UART_BAUD_RATE, SERIAL_8N1, ESP_RX_PIN, ESP_TX_PIN);
    RobotSerial.setTimeout(25);
    Serial.setTimeout(25);
    Serial.printf("[Ana kart UART] Wi-Fi kartı RX=D%d TX=D%d baud=%lu (ESP32)\n", ESP_RX_PIN, ESP_TX_PIN, UART_BAUD_RATE);

    loadCredentials();
    if (staFromUser) {
        Serial.printf("[NVS] Kayitli ag: %s\n", staSsid.c_str());
    } else if (staSsid.length() > 0) {
        Serial.printf("[NVS] Kullanici kaydi yok. Varsayilan ag: %s\n", staSsid.c_str());
    } else {
        Serial.println("[NVS] Kayitli Wi-Fi yok. USB veya AP uzerinden WIFI:SET bekleniyor.");
    }

    bringUpNetwork();
    Serial.println("[Hazir] WIFI:SET:<SSID>:<SIFRE>  |  WIFI:GET");
}

void loop() {
    dropDeadClients();

    if (tcpServer.hasClient()) {
        WiFiClient newClient = tcpServer.available();
        bool accepted = false;
        for (int i = 0; i < MAX_TCP_CLIENTS; i++) {
            if (!connectedClients[i] || !connectedClients[i].connected()) {
                connectedClients[i] = newClient;
                connectedClients[i].setTimeout(25);
                connectedClients[i].println(wifiStatusJson());
                if (lastTelemetryJson.length() > 0 && lastPacketTime > 0 && (millis() - lastPacketTime) < 2000) {
                    connectedClients[i].println(lastTelemetryJson);
                }
                accepted = true;
                break;
            }
        }
        if (!accepted) newClient.stop();
    }

    for (int i = 0; i < MAX_TCP_CLIENTS; i++) {
        if (connectedClients[i] && connectedClients[i].connected()) {
            while (connectedClients[i].available()) {
                String cmd = connectedClients[i].readStringUntil('\n');
                handleCommand(cmd, &connectedClients[i]);
            }
        }
    }

    while (RobotSerial.available()) {
        String line = RobotSerial.readStringUntil('\n');
        line.trim();
        if (line.startsWith("{") && line.endsWith("}") && line.indexOf("\"front\"") >= 0) {
            lastTelemetryJson = line;
            lastPacketTime = millis();
            packetCount++;
            broadcastToClients(line);
        }
    }

    while (Serial.available()) {
        String usbCmd = Serial.readStringUntil('\n');
        handleCommand(usbCmd, nullptr);
    }

    static unsigned long lastStatusPrint = 0;
    if (millis() - lastStatusPrint >= 3000) {
        lastStatusPrint = millis();
        int activeClients = 0;
        for (int i = 0; i < MAX_TCP_CLIENTS; i++) {
            if (connectedClients[i] && connectedClients[i].connected()) activeClients++;
        }
        Serial.printf("[Bridge Status] Wi-Fi: %s (%s) | Istemciler: %d | Paketler: %u | Son Veri: %lu ms once\n",
            (WiFi.status() == WL_CONNECTED) ? "STA" : "AP",
            currentIp().c_str(),
            activeClients,
            packetCount,
            (lastPacketTime > 0) ? (millis() - lastPacketTime) : 99999);
    }
}
