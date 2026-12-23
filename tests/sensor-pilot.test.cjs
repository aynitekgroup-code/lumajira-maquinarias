const test = require('node:test');
const assert = require('node:assert/strict');
const { summarize, classifyActivity } = require('../public/pilot-utils.js');

test('resumen conserva avisos de muestras no calibradas o perdidas', () => {
  const rows = [
    { rms_a_unverified: 1, adc_rail_warning: false, missed_samples: 0, calibrated: false },
    { rms_a_unverified: 3, adc_rail_warning: true, missed_samples: 2, calibrated: false },
    { rms_a_unverified: 2, adc_rail_warning: false, missed_samples: 0, calibrated: true }
  ];
  assert.deepEqual(summarize(rows), { count: 3, flagged: 2, min: 1, max: 3, mean: 2 });
});
test('sin valores medibles no inventa promedio', () => {
  assert.deepEqual(summarize([{ rms_a_unverified: null }]), { count: 0, flagged: 0 });
});
test('clasificación requiere calidad, cobertura, frescura y umbral', () => {
  const now = Date.parse('2026-12-23T12:02:00Z');
  const rows = Array.from({ length: 13 }, (_, i) => ({
    recorded_at: new Date(now - 120000 + i * 10000).toISOString(),
    rms_a_unverified: 2, adc_rail_warning: false, missed_samples: 0, calibrated: true
  }));
  assert.equal(classifyActivity(rows, 1, now).status, 'active');
  assert.equal(classifyActivity(rows, 3, now).status, 'inactive');
  assert.equal(classifyActivity(rows, null, now).status, 'unknown');
  assert.equal(classifyActivity(rows.map(r => ({...r, calibrated:false})), 1, now).status, 'unknown');
  assert.equal(classifyActivity(rows.map(r => ({...r, missed_samples:1})), 1, now).status, 'unknown');
  assert.equal(classifyActivity(rows.map(r => ({...r, adc_rail_warning:true})), 1, now).status, 'unknown');
  assert.equal(classifyActivity(rows.slice(0, -4), 1, now).status, 'unknown');
  assert.equal(classifyActivity(rows.filter((_, i) => i < 5 || i > 8), 1, now).status, 'unknown');
  assert.equal(classifyActivity(Array(1000).fill(rows[0]), 1, now).status, 'unknown');
});
