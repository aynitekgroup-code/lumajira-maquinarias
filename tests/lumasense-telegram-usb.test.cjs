'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { validSample, handleSample } = require('../server/lumasense-telegram-usb');

test('requires complete USB quality fields', () => {
  assert.equal(validSample({ type: 'telemetry', rms_a_unverified: 0.4, adc_rail_warning: false, missed_samples: 0 }), true);
  assert.equal(validSample({ type: 'telemetry', rms_a_unverified: 0.4, adc_rail_warning: false }), false);
});

test('dispatches threshold 0.3 and retains quality for alert classifier', async () => {
  const calls = [];
  const alerts = {
    quality: async v => { calls.push(v); return { sent: false }; },
    current: async v => { calls.push(v); return { sent: false }; },
  };
  await handleSample(alerts, { type: 'telemetry', rms_a_unverified: 0.4, adc_rail_warning: true, missed_samples: 2 }, new Date('2026-12-19T00:00:00Z'));
  assert.equal(calls[1].thresholdA, 0.3);
  assert.equal(calls[1].sample.adc_rail_warning, true);
  assert.equal(calls[1].sample.missed_samples, 2);
});
