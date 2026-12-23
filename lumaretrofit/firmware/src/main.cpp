#include <Arduino.h>
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <time.h>
#include <esp_adc_cal.h>
#include <freertos/FreeRTOS.h>
#include <freertos/task.h>
#include <freertos/queue.h>
#include "signal_stats.h"
#include "secrets.h"

// Experimental acquisition only: this firmware never controls actuators.
// Wi-Fi credentials and the device token live in secrets.h (excluded from Git).
constexpr int SENSOR_PIN = 34;
constexpr uint32_t SAMPLE_PERIOD_US = 250; // Nominal 4 kHz
constexpr uint32_t WINDOW_SAMPLES = 800;   // Nominal 200 ms
// Nominal only for an actual 50 A / 1 V RMS voltage-output SCT-013,
// with one primary turn and no additional signal attenuation.
constexpr float AMPS_PER_VOLT = 50.0f;     // Verify sensor/circuit and calibrate
constexpr float FILTER_ALPHA = 0.25f;

constexpr size_t QUEUE_LENGTH = 240;
constexpr size_t BATCH_MAX = 60; // Below the server limit of 100 records
constexpr uint32_t BATCH_PERIOD_MS = 4000;
constexpr uint32_t RETRY_DELAY_MS = 3000;

struct TelemetrySample {
  uint32_t uptimeMs;
  uint32_t samples;
  uint32_t missedSamples;
  float rmsAmps;
  float filteredAmps;
  bool railWarning;
};

struct SerialSample {
  uint32_t uptimeMs;
  uint32_t durationMs;
  uint32_t samples;
  uint32_t missedSamples;
  int rawMin;
  int rawMax;
  float dcMillivolts;
  float rmsAmps;
  float filteredAmps;
  bool railWarning;
  uint32_t droppedWindows;
};

SignalStats window;
esp_adc_cal_characteristics_t adcCharacteristics;
QueueHandle_t telemetryQueue = nullptr;
QueueHandle_t serialQueue = nullptr;
uint32_t nextSampleUs;
uint32_t windowStartMs;
float filteredAmps = 0.0f;
bool hasFiltered = false;
volatile uint32_t droppedQueueSamples = 0;
uint32_t droppedSerialWindows = 0;

// Formatting and USB transmission must not block the ADC sampling loop.
static void serialTask(void* parameter) {
  (void)parameter;
  SerialSample sample;
  for (;;) {
    if (xQueueReceive(serialQueue, &sample, portMAX_DELAY) != pdTRUE) continue;
    Serial.printf(
        "{\"type\":\"telemetry\",\"source\":\"real\",\"uptime_ms\":%lu,"
        "\"duration_ms\":%lu,\"samples\":%lu,\"missed_samples\":%lu,"
        "\"raw_min\":%d,\"raw_max\":%d,\"dc_mv\":%.1f,"
        "\"rms_a_unverified\":%.3f,\"filtered_a_unverified\":%.3f,"
        "\"adc_rail_warning\":%s,\"calibrated\":false,"
        "\"serial_dropped_windows\":%lu}\n",
        static_cast<unsigned long>(sample.uptimeMs),
        static_cast<unsigned long>(sample.durationMs),
        static_cast<unsigned long>(sample.samples),
        static_cast<unsigned long>(sample.missedSamples),
        sample.rawMin, sample.rawMax, sample.dcMillivolts, sample.rmsAmps,
        sample.filteredAmps, sample.railWarning ? "true" : "false",
        static_cast<unsigned long>(sample.droppedWindows));
  }
}

static void isoUtc(time_t value, char* out, size_t outSize) {
  struct tm tmUtc;
  gmtime_r(&value, &tmUtc);
  strftime(out, outSize, "%Y-%m-%dT%H:%M:%SZ", &tmUtc);
}

static int postBatch(const TelemetrySample* batch, size_t count, time_t nowEpoch) {
  String body;
  body.reserve(4200 + count * 220);
  body += "{\"p_device_id\":\"";
  body += LUMACONTROL_DEVICE_ID;
  body += "\",\"p_token\":\"";
  body += LUMACONTROL_DEVICE_TOKEN;
  body += "\",\"p_batch\":[";

  const uint32_t sendUptime = millis();
  for (size_t i = 0; i < count; ++i) {
    if (i > 0) body += ',';
    body += "{\"uptime_ms\":";
    body += String(static_cast<unsigned long>(batch[i].uptimeMs));
    body += ",\"samples\":";
    body += String(static_cast<unsigned long>(batch[i].samples));
    body += ",\"missed_samples\":";
    body += String(static_cast<unsigned long>(batch[i].missedSamples));
    body += ",\"rms_a_unverified\":";
    body += String(batch[i].rmsAmps, 4);
    body += ",\"filtered_a_unverified\":";
    body += String(batch[i].filteredAmps, 4);
    body += ",\"adc_rail_warning\":";
    body += batch[i].railWarning ? "true" : "false";
    if (nowEpoch > 0) {
      const time_t recorded = nowEpoch -
          static_cast<time_t>((sendUptime - batch[i].uptimeMs) / 1000UL);
      char iso[24];
      isoUtc(recorded, iso, sizeof(iso));
      body += ",\"recorded_at\":\"";
      body += iso;
      body += '"';
    }
    body += '}';
  }
  body += "]}";

  WiFiClientSecure client;
  client.setCACert(LUMACONTROL_ROOT_CA);

  HTTPClient http;
  http.setConnectTimeout(10000);
  http.setTimeout(12000);
  String url = String(LUMACONTROL_SUPABASE_URL) + "/rest/v1/rpc/sensor_ingest";
  if (!http.begin(client, url)) return -1;
  http.addHeader("apikey", LUMACONTROL_SUPABASE_PUBLISHABLE_KEY);
  http.addHeader("Authorization",
                 String("Bearer ") + LUMACONTROL_SUPABASE_PUBLISHABLE_KEY);
  http.addHeader("Content-Type", "application/json");
  const int code = http.POST(body);
  http.end();
  return code;
}

static void networkTask(void* parameter) {
  (void)parameter;
  WiFi.mode(WIFI_STA);
  WiFi.setSleep(false);
  uint32_t lastAttemptMs = 0;
  bool ntpStarted = false;

  for (;;) {
    if (WiFi.status() != WL_CONNECTED) {
      const uint32_t nowMs = millis();
      if (lastAttemptMs == 0 || nowMs - lastAttemptMs >= 10000) {
        lastAttemptMs = nowMs;
        WiFi.disconnect();
        WiFi.begin(LUMACONTROL_WIFI_SSID, LUMACONTROL_WIFI_PASS);
        Serial.println("{\"type\":\"wifi\",\"status\":\"connecting\"}");
      }
      ntpStarted = false;
      vTaskDelay(pdMS_TO_TICKS(250));
      continue;
    }

    if (!ntpStarted) {
      configTime(0, 0, "pool.ntp.org", "time.google.com");
      ntpStarted = true;
      Serial.println("{\"type\":\"wifi\",\"status\":\"connected\"}");
    }

    TelemetrySample batch[BATCH_MAX];
    size_t count = 0;
    const uint32_t batchStartMs = millis();
    while (count < BATCH_MAX && millis() - batchStartMs < BATCH_PERIOD_MS) {
      TelemetrySample sample;
      if (xQueueReceive(telemetryQueue, &sample, pdMS_TO_TICKS(200)) == pdTRUE) {
        batch[count++] = sample;
      }
    }
    if (count == 0) continue;

    const time_t nowEpoch = time(nullptr);
    const bool timeValid = nowEpoch >= 1700000000; // 2023-11 or later
    const int code = postBatch(batch, count, timeValid ? nowEpoch : 0);
    if (code == 200) {
      Serial.printf(
          "{\"type\":\"wifi\",\"ok\":true,\"http\":200,\"sent\":%u,\"dropped\":%lu}\n",
          static_cast<unsigned>(count),
          static_cast<unsigned long>(droppedQueueSamples));
    } else {
      for (size_t i = count; i > 0; --i) {
        if (xQueueSendToFront(telemetryQueue, &batch[i - 1], 0) != pdTRUE) {
          ++droppedQueueSamples;
        }
      }
      Serial.printf(
          "{\"type\":\"wifi\",\"ok\":false,\"http\":%d,\"requeued\":%u,\"dropped\":%lu}\n",
          code, static_cast<unsigned>(count),
          static_cast<unsigned long>(droppedQueueSamples));
      vTaskDelay(pdMS_TO_TICKS(RETRY_DELAY_MS));
    }
    // A full queue can keep receive/send loops continuously runnable.
    // Let the idle task run even when the backlog is being drained.
    vTaskDelay(pdMS_TO_TICKS(20));
  }
}

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);
  analogSetPinAttenuation(SENSOR_PIN, ADC_11db);
  // GPIO34 uses ADC1. ADC characterization does not calibrate the sensor.
  esp_adc_cal_characterize(ADC_UNIT_1, ADC_ATTEN_DB_12, ADC_WIDTH_BIT_12,
                           1100, &adcCharacteristics);
  window.reset();
  windowStartMs = millis();
  nextSampleUs = micros();
  telemetryQueue = xQueueCreate(QUEUE_LENGTH, sizeof(TelemetrySample));
  serialQueue = xQueueCreate(32, sizeof(SerialSample));
  if (serialQueue == nullptr ||
      xTaskCreatePinnedToCore(serialTask, "lumacontrol_usb", 4096, nullptr,
                              tskIDLE_PRIORITY, nullptr, 0) != pdPASS) {
    serialQueue = nullptr;
    Serial.println("{\"type\":\"error\",\"message\":\"usb_logger_unavailable\"}");
  }
  if (telemetryQueue != nullptr) {
    // TLS can be CPU intensive. Share core 0 with IDLE0 rather than starving
    // its watchdog while connecting or retrying; acquisition remains on core 1.
    xTaskCreatePinnedToCore(networkTask, "lumacontrol_net", 16384, nullptr, tskIDLE_PRIORITY,
                            nullptr, 0);
  }
  Serial.println("{\"type\":\"boot\",\"source\":\"real\",\"calibrated\":false,"
                 "\"transport\":\"wifi\"}");
}

void loop() {
  const uint32_t now = micros();
  if (static_cast<int32_t>(now - nextSampleUs) < 0) {
    delayMicroseconds(20);
    return;
  }
  const uint32_t lateness = now - nextSampleUs;
  // Do not manufacture samples to catch up after a delay.
  if (lateness >= SAMPLE_PERIOD_US) {
    window.markLate(lateness / SAMPLE_PERIOD_US);
    nextSampleUs = now;
  }
  nextSampleUs += SAMPLE_PERIOD_US;
  const int raw = analogRead(SENSOR_PIN);
  // Convert the same raw sample, avoiding a second physical acquisition.
  const uint32_t millivolts = esp_adc_cal_raw_to_voltage(raw, &adcCharacteristics);
  window.add(raw, millivolts);

  if (window.count() < WINDOW_SAMPLES) return;
  const float rms = window.rmsMillivolts() * AMPS_PER_VOLT / 1000.0f;
  filteredAmps = hasFiltered ? FILTER_ALPHA * rms + (1.0f - FILTER_ALPHA) * filteredAmps : rms;
  hasFiltered = true;
  const uint32_t elapsedMs = millis() - windowStartMs;
  const bool railWarning = window.railWarning();
  const uint32_t uptimeMs = millis();

  if (serialQueue != nullptr) {
    SerialSample serialSample{uptimeMs, elapsedMs, window.count(), window.missed(),
                              window.rawMin(), window.rawMax(),
                              static_cast<float>(window.meanMillivolts()), rms,
                              filteredAmps, railWarning, droppedSerialWindows};
    if (xQueueSend(serialQueue, &serialSample, 0) != pdTRUE) {
      ++droppedSerialWindows;
    }
  }

  if (telemetryQueue != nullptr) {
    TelemetrySample sample{uptimeMs, window.count(), window.missed(), rms,
                           filteredAmps, railWarning};
    if (xQueueSend(telemetryQueue, &sample, 0) != pdTRUE) {
      ++droppedQueueSamples;
    }
  }

  window.reset();
  windowStartMs = millis();
}
