#include <Arduino.h>
#include "signal_stats.h"

// Experimental acquisition only: this firmware never controls actuators.
constexpr int SENSOR_PIN = 34;
constexpr uint32_t SAMPLE_PERIOD_US = 250; // Nominal 4 kHz
constexpr uint32_t WINDOW_SAMPLES = 800;   // Nominal 200 ms
constexpr float AMPS_PER_VOLT = 30.0f;     // SCT-013-030 nominal, calibrate
constexpr float FILTER_ALPHA = 0.25f;

SignalStats window;
uint32_t nextSampleUs;
uint32_t windowStartMs;
float filteredAmps = 0.0f;
bool hasFiltered = false;

void setup() {
  Serial.begin(115200);
  analogReadResolution(12);
  analogSetPinAttenuation(SENSOR_PIN, ADC_11db);
  window.reset();
  windowStartMs = millis();
  nextSampleUs = micros();
  Serial.println("{\"type\":\"boot\",\"source\":\"real\",\"calibrated\":false}");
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
  // Calibrated millivolts where supported by the ESP32 Arduino core.
  const uint32_t millivolts = analogReadMilliVolts(SENSOR_PIN);
  window.add(raw, millivolts);

  if (window.count() < WINDOW_SAMPLES) return;
  const float rms = window.rmsMillivolts() * AMPS_PER_VOLT / 1000.0f;
  filteredAmps = hasFiltered ? FILTER_ALPHA * rms + (1.0f - FILTER_ALPHA) * filteredAmps : rms;
  hasFiltered = true;
  const uint32_t elapsedMs = millis() - windowStartMs;
  Serial.printf(
      "{\"type\":\"telemetry\",\"source\":\"real\",\"uptime_ms\":%lu,"
      "\"duration_ms\":%lu,\"samples\":%lu,\"missed_samples\":%lu,"
      "\"raw_min\":%d,\"raw_max\":%d,\"dc_mv\":%.1f,"
      "\"rms_a_unverified\":%.3f,\"filtered_a_unverified\":%.3f,"
      "\"adc_rail_warning\":%s,\"calibrated\":false}\n",
      static_cast<unsigned long>(millis()), static_cast<unsigned long>(elapsedMs),
      static_cast<unsigned long>(window.count()), static_cast<unsigned long>(window.missed()),
      window.rawMin(), window.rawMax(), window.meanMillivolts(), rms, filteredAmps,
      window.railWarning() ? "true" : "false");
  window.reset();
  windowStartMs = millis();
}
