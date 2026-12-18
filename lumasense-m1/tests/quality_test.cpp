#include "../include/quality.h"
#include <cassert>
#include <stdint.h>

int main() {
  assert(classifyQuality(HardwareStatus::NotInstalled, false) == Quality::NotInstalled);
  assert(classifyQuality(HardwareStatus::NotInstalled, true) == Quality::NotInstalled);
  assert(classifyQuality(HardwareStatus::Unavailable, true) == Quality::Unavailable);
  assert(classifyQuality(HardwareStatus::Ready, false) == Quality::Good);
  assert(classifyQuality(HardwareStatus::Ready, true) == Quality::Loss);
  assert(missingFrames(0, 0) == 0);
  assert(missingFrames(2, 5) == 3);
  assert(missingFrames(UINT32_MAX, 1) == 2);
}
