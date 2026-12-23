const test = require('node:test');
const assert = require('node:assert/strict');
const { summarize } = require('../public/pilot-utils.js');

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
