#include <Arduino.h>

// Forward declarations
void setRelay(bool on);
void sendStatus();
void handleCommand(String cmd);

// Arduino sketch: LDR digital D2, Relay D3, Serial JSON/status, commands: ON/OFF/READ/AUTO

const int LDR_PIN = 2;         // LDR DIGITAL pin (module với DO)
const int RELAY_PIN = 3;       // Relay control pin
const bool RELAY_ACTIVE_LOW = false; // true nếu module relay active LOW

const unsigned long STATUS_INTERVAL = 2000; // ms gửi status định kỳ

enum Mode {
  AUTO,   // Tự động theo cảm biến
  MANUAL  // Điều khiển từ web
};

unsigned long lastStatusMillis = 0;
bool relayState = false;
String serialBuf = "";
Mode currentMode = AUTO; // Mặc định chế độ AUTO

void setup() {
  pinMode(LDR_PIN, INPUT);   // Chân LDR là INPUT
  pinMode(RELAY_PIN, OUTPUT);
  setRelay(relayState);
  Serial.begin(115200);
}

void loop() {
  // đọc serial đầu vào (các lệnh kết thúc bằng newline)
  while (Serial.available()) {
    char c = (char)Serial.read();
    if (c == '\n' || c == '\r') {
      if (serialBuf.length() > 0) {
        handleCommand(serialBuf);
        serialBuf = "";
      }
    } else {
      serialBuf += c;
    }
  }

  // Chế độ AUTO: điều khiển theo cảm biến
  if (currentMode == AUTO) {
    int lightState = digitalRead(LDR_PIN); // HIGH = tối, LOW = sáng (tùy module)
    bool shouldBeOn = (lightState == HIGH); // Nếu HIGH = tối → bật đèn
    if (shouldBeOn != relayState) {
      relayState = shouldBeOn;
      setRelay(relayState);
      sendStatus(); // Gửi ngay khi thay đổi
    }
  }

  // gửi status định kỳ
  if (millis() - lastStatusMillis >= STATUS_INTERVAL) {
    sendStatus();
    lastStatusMillis = millis();
  }
}

void handleCommand(String cmd) {
  cmd.trim();
  cmd.toUpperCase();
  if (cmd == "ON") {
    currentMode = MANUAL; // Chuyển sang chế độ thủ công
    relayState = true;
    setRelay(relayState);
    sendStatus();
  } else if (cmd == "OFF") {
    currentMode = MANUAL; // Chuyển sang chế độ thủ công
    relayState = false;
    setRelay(relayState);
    sendStatus();
  } else if (cmd == "AUTO") {
    currentMode = AUTO; // Chuyển về chế độ tự động
    sendStatus();
  } else if (cmd == "READ" || cmd == "STATUS") {
    sendStatus();
  } else {
    // không hợp lệ: phản hồi ngắn
    Serial.print("ERR:"); Serial.println(cmd);
  }
}

void setRelay(bool on) {
  if (RELAY_ACTIVE_LOW) {
    digitalWrite(RELAY_PIN, on ? LOW : HIGH);
  } else {
    digitalWrite(RELAY_PIN, on ? HIGH : LOW);
  }
}

void sendStatus() {
  int lightState = digitalRead(LDR_PIN); // 0 (LOW) hoặc 1 (HIGH)
  // Gửi JSON với giá trị 0/1
  Serial.print("{\"state\":\"");
  Serial.print(relayState ? "ON" : "OFF");
  Serial.print("\",\"light\":");
  Serial.print(lightState); // 0 = sáng, 1 = tối (hoặc ngược lại tùy module)
  Serial.println("}");
}