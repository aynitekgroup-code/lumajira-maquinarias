(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LumaPilot = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  function summarize(rows) {
    const values = [];
    let flagged = 0;
    for (const row of rows) {
      if (!Number.isFinite(row.rms_a_unverified) || row.rms_a_unverified < 0) continue;
      values.push(row.rms_a_unverified);
      if (row.adc_rail_warning !== false || !Number.isSafeInteger(row.missed_samples) ||
          row.missed_samples !== 0 || row.calibrated !== true) flagged++;
    }
    if (!values.length) return { count: 0, flagged: 0 };
    return {
      count: values.length,
      flagged,
      min: Math.min(...values),
      max: Math.max(...values),
      mean: values.reduce((sum, value) => sum + value, 0) / values.length
    };
  }
  return { summarize };
});
