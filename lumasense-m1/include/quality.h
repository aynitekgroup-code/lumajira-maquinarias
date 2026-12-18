#pragma once
#include <stdint.h>

// Version 1 is a diagnostic status frame, not a measurement schema.
constexpr uint32_t kFrameVersion = 1;
enum class HardwareStatus : uint8_t { NotInstalled, Unavailable, Ready };
enum class Quality : uint8_t { NotInstalled, Unavailable, Loss, Good };

inline Quality classifyQuality(HardwareStatus status, bool loss) {
  if (status == HardwareStatus::NotInstalled) return Quality::NotInstalled;
  if (status != HardwareStatus::Ready) return Quality::Unavailable;
  return loss ? Quality::Loss : Quality::Good;
}

// Unsigned subtraction handles sequence wrap; initial baseline is sequence zero.
inline uint32_t missingFrames(uint32_t expected, uint32_t received) {
  return received - expected;
}

struct StatusFrame {
  uint32_t version;
  uint32_t sequence;
  uint32_t uptime_ms;
  uint32_t queue_drops_total;
  HardwareStatus vibration;
  HardwareStatus temperature;
  HardwareStatus current;
};
