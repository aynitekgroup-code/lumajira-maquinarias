#include "../firmware/src/signal_stats.h"
#include <cassert>
#include <cmath>

int main() {
  SignalStats s;
  s.reset();
  for (int i = 0; i < 800; ++i) s.add(2048, 1650);
  assert(s.count() == 800 && s.rmsMillivolts() == 0);
  assert(!s.railWarning());
  s.reset();
  for (int i = 0; i < 800; ++i) s.add(2048, i % 2 ? 1750 : 1550);
  assert(std::abs(s.meanMillivolts() - 1650) < 0.001);
  assert(std::abs(s.rmsMillivolts() - 100) < 0.001);
  s.add(4095, 3100);
  s.markLate(3);
  assert(s.railWarning() && s.missed() == 3);
  s.reset();
  assert(s.count() == 0 && !s.railWarning());
}
