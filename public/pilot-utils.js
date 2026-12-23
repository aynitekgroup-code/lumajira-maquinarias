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
  function classifyActivity(rows, threshold, now) {
    if (!Array.isArray(rows) || rows.length === 0)
      return { status: 'unknown', reason: 'No hay lecturas recientes del sensor.' };
    if (rows.length >= 1000)
      return { status: 'unknown', reason: 'La consulta alcanzó su límite; no se conoce toda la ventana.' };
    const samples = rows.map(row => ({ ...row, time: Date.parse(row.recorded_at) }))
      .filter(row => Number.isFinite(row.time) && row.time >= now - 120000 && row.time <= now)
      .sort((a, b) => a.time - b.time);
    if (samples.length < 10 || samples[samples.length - 1].time < now - 30000 ||
        samples[samples.length - 1].time - samples[0].time < 90000)
      return { status: 'unknown', reason: 'No hay cobertura suficiente y reciente en los últimos dos minutos.' };
    if (samples.some((row, i) => i > 0 && row.time - samples[i - 1].time > 30000))
      return { status: 'unknown', reason: 'Hay un intervalo sin datos durante la ventana.' };
    const data = summarize(samples);
    if (data.count !== samples.length || data.flagged > 0)
      return { status: 'unknown', reason: 'La ventana contiene saturación, pérdidas o lecturas sin calibrar.' };
    if (!Number.isFinite(threshold) || threshold <= 0)
      return { status: 'unknown', reason: 'Configura un umbral validado para esta máquina.' };
    return { status: data.mean >= threshold ? 'active' : 'inactive', mean: data.mean, count: data.count };
  }
  return { summarize, classifyActivity };
});
