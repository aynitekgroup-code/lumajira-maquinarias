import { bearingFrequencies } from './bearing';

test('calcula frecuencias ideales con geometría y RPM medida', () => {
  const result = bearingFrequencies({
    rpm: 1800, rpmSource: 'measured', rollingElements: 8,
    ballDiameter: 10, pitchDiameter: 50, contactAngleDeg: 0,
  });
  expect(result.status).toBe('theoretical');
  expect(result.frequenciesHz.bpfo).toBeCloseTo(96);
  expect(result.frequenciesHz.bpfi).toBeCloseTo(144);
  expect(result.frequenciesHz.bsf).toBeCloseTo(72);
  expect(result.frequenciesHz.ftf).toBeCloseTo(12);
});

test('se abstiene si no hay velocidad medida o geometría', () => {
  const result = bearingFrequencies({ rpm: 1800, rpmSource: 'nominal' });
  expect(result.status).toBe('insufficient_data');
  expect(result.frequenciesHz).toBeNull();
  expect(result.missing).toContain('RPM medida');
});

test('rechaza una geometría físicamente inválida', () => {
  expect(bearingFrequencies({
    rpm: 1800, rpmSource: 'measured', rollingElements: 8,
    ballDiameter: 50, pitchDiameter: 50, contactAngleDeg: 0,
  }).status).toBe('insufficient_data');
});
