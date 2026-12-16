#pragma once
#include <stdint.h>
#include <math.h>

// Online variance eliminates the DC component without storing the waveform.
class SignalStats {
 public:
  void reset() {
    n_ = 0; missed_ = 0; mean_ = 0; m2_ = 0;
    min_ = 4095; max_ = 0; rail_ = false;
  }
  void add(int raw, uint32_t millivolts) {
    ++n_;
    if (raw < min_) min_ = raw;
    if (raw > max_) max_ = raw;
    if (raw <= 20 || raw >= 4075) rail_ = true;
    const double delta = millivolts - mean_;
    mean_ += delta / n_;
    m2_ += delta * (millivolts - mean_);
  }
  void markLate(uint32_t count) { missed_ += count; }
  uint32_t count() const { return n_; }
  uint32_t missed() const { return missed_; }
  int rawMin() const { return min_; }
  int rawMax() const { return max_; }
  bool railWarning() const { return rail_; }
  double meanMillivolts() const { return mean_; }
  double rmsMillivolts() const { return n_ ? sqrt(m2_ / n_) : 0; }
 private:
  uint32_t n_ = 0, missed_ = 0;
  int min_ = 4095, max_ = 0;
  double mean_ = 0, m2_ = 0;
  bool rail_ = false;
};
