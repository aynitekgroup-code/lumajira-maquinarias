import { analyzeSignal, fftHann, harmonicMarkers, rms } from './signal';
import { SCENARIOS, simulateMotor } from './simulator';

test('RMS y amplitud Hann de una senoide centrada en bin', () => {
  const samples = Array.from({ length: 1024 }, (_, i) => 2 * Math.sin(2 * Math.PI * 32 * i / 1024));
  expect(rms(samples)).toBeCloseTo(Math.SQRT2, 10);
  const spectrum = fftHann(samples, 1024);
  expect(spectrum[32].frequency).toBe(32);
  expect(spectrum[32].amplitude).toBeCloseTo(2, 10);
  expect(spectrum[31].amplitude).toBeCloseTo(1, 10);
  expect(rms([])).toBeNull();
});

test('DC y Nyquist no se duplican en el espectro unilateral', () => {
  expect(fftHann(Array(16).fill(3), 16)[0].amplitude).toBeCloseTo(3);
  expect(fftHann(Array.from({ length: 16 }, (_, i) => i % 2 ? -2 : 2), 16)[8].amplitude).toBeCloseTo(2);
});

test('valida entradas y limita marcadores a Nyquist', () => {
  expect(() => fftHann([1, 2, 3], 100)).toThrow();
  expect(() => fftHann([1, 2, NaN, 4], 100)).toThrow();
  expect(() => fftHann([1, 2, 3, 4], 0)).toThrow();
  const spectrum = fftHann(Array(128).fill(0), 128);
  expect(harmonicMarkers(spectrum, 1800).map(item => item.label)).toEqual(['1X', '2X']);
  expect(harmonicMarkers(spectrum, 0)).toEqual([]);
});

test('simulación determinista con ejes y desconexión explícita', () => {
  SCENARIOS.forEach(scenario => {
    const result = simulateMotor({ scenario, seed: 42 });
    expect(result).toEqual(simulateMotor({ scenario, seed: 42 }));
    expect(result.demo).toBe(true);
    if (scenario === 'desconexión') {
      expect(result.connected).toBe(false);
      expect(result.axes).toBeNull();
      expect(result.temperature).toBeNull();
    } else {
      expect(Object.keys(result.axes)).toEqual(['x', 'y', 'z']);
      expect(result.axes.x).toHaveLength(1024);
    }
  });
  expect(simulateMotor({ seed: 1 }).axes.x).not.toEqual(simulateMotor({ seed: 2 }).axes.x);
  expect(() => simulateMotor({ scenario: 'otro' })).toThrow();
});

test('los escenarios sintéticos modifican los indicadores previstos', () => {
  const healthy = simulateMotor();
  const imbalance = simulateMotor({ scenario: 'desbalance' });
  const misalignment = simulateMotor({ scenario: 'desalineación' });
  const loose = simulateMotor({ scenario: 'holgura' });
  const bearing = simulateMotor({ scenario: 'rodamiento' });
  const amplitude = (result, bin) => fftHann(result.axes.x, result.sampleRate)[bin].amplitude;
  expect(amplitude(imbalance, 30)).toBeGreaterThan(amplitude(healthy, 30));
  expect(amplitude(misalignment, 60)).toBeGreaterThan(amplitude(healthy, 60));
  expect(amplitude(loose, 90)).toBeGreaterThan(amplitude(healthy, 90));
  expect(rms(bearing.axes.x)).toBeGreaterThan(rms(healthy.axes.x));
  expect(simulateMotor({ scenario: 'temperatura' }).temperature).toBeGreaterThan(healthy.temperature);
  expect(simulateMotor({ scenario: 'corriente' }).current).toBeGreaterThan(healthy.current);
  expect(analyzeSignal(healthy.axes.x, healthy.sampleRate, healthy.rpm).markers).toHaveLength(3);
});
