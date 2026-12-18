#include <Arduino.h>
#include <esp_task_wdt.h>
#include <freertos/FreeRTOS.h>
#include <freertos/queue.h>
#include "quality.h"

namespace {
QueueHandle_t frames;

// Integration points only: no bus, pins, registers, or fabricated samples.
HardwareStatus readVibrationFifoStub() { return HardwareStatus::NotInstalled; }
HardwareStatus readDs18b20Stub() { return HardwareStatus::NotInstalled; }
HardwareStatus readSct013Stub() { return HardwareStatus::NotInstalled; }
void wifiTransportStub(const StatusFrame&) {}  // Disabled; no credentials.
void sdStorageStub(const StatusFrame&) {}      // Disabled; no filesystem.

const char* statusName(HardwareStatus s) {
  switch (s) {
    case HardwareStatus::NotInstalled: return "not_installed";
    case HardwareStatus::Unavailable: return "unavailable";
    case HardwareStatus::Ready: return "ready";
  }
  return "unavailable";
}

const char* qualityName(Quality q) {
  switch (q) {
    case Quality::NotInstalled: return "not_installed";
    case Quality::Unavailable: return "unavailable";
    case Quality::Loss: return "loss";
    case Quality::Good: return "good";
  }
  return "unavailable";
}

void producer(void*) {
  // Uses the watchdog already configured by the Arduino core, if available.
  const bool watched = esp_task_wdt_add(nullptr) == ESP_OK;
  uint32_t sequence = 0;
  uint32_t drops = 0;
  for (;;) {
    StatusFrame frame{kFrameVersion, sequence++, millis(), drops,
                      readVibrationFifoStub(), readDs18b20Stub(), readSct013Stub()};
    if (xQueueSend(frames, &frame, 0) != pdTRUE) ++drops;
    if (watched) esp_task_wdt_reset();
    vTaskDelay(pdMS_TO_TICKS(1000));
  }
}

void consumer(void*) {
  const bool watched = esp_task_wdt_add(nullptr) == ESP_OK;
  uint32_t expected = 0;
  StatusFrame frame{};
  for (;;) {
    if (xQueueReceive(frames, &frame, pdMS_TO_TICKS(500)) == pdTRUE) {
      const uint32_t missing = missingFrames(expected, frame.sequence);
      expected = frame.sequence + 1;
      Serial.printf(
          "{\"version\":%lu,\"sequence\":%lu,\"uptime_ms\":%lu,"
          "\"queue_drops_total\":%lu,\"missing_frames\":%lu,"
          "\"vibration\":{\"status\":\"%s\",\"quality\":\"%s\"},"
          "\"temperature\":{\"status\":\"%s\",\"quality\":\"%s\"},"
          "\"current\":{\"status\":\"%s\",\"quality\":\"%s\"}}\n",
          static_cast<unsigned long>(frame.version), static_cast<unsigned long>(frame.sequence),
          static_cast<unsigned long>(frame.uptime_ms),
          static_cast<unsigned long>(frame.queue_drops_total), static_cast<unsigned long>(missing),
          statusName(frame.vibration), qualityName(classifyQuality(frame.vibration, missing != 0)),
          statusName(frame.temperature), qualityName(classifyQuality(frame.temperature, missing != 0)),
          statusName(frame.current), qualityName(classifyQuality(frame.current, missing != 0)));
      wifiTransportStub(frame);
      sdStorageStub(frame);
    }
    if (watched) esp_task_wdt_reset();
  }
}
}  // namespace

void setup() {
  Serial.begin(115200);
  frames = xQueueCreate(8, sizeof(StatusFrame));
  if (!frames) {
    Serial.println("{\"error\":\"queue_creation_failed\"}");
    return;
  }
  if (xTaskCreate(consumer, "diagnostic", 4096, nullptr, 1, nullptr) != pdPASS) {
    Serial.println("{\"error\":\"consumer_creation_failed\"}");
    return;
  }
  if (xTaskCreate(producer, "status", 3072, nullptr, 1, nullptr) != pdPASS) {
    Serial.println("{\"error\":\"producer_creation_failed\"}");
  }
}

void loop() { delay(1000); }
