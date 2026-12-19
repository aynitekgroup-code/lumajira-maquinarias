'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { createTelegramAlerts, classifySample } = require('../server/lumasense-telegram');

const time = Date.parse('2026-12-17T12:00:00Z');
const sample = { recorded_at: '2026-12-17T12:00:00Z', adc_rail_warning: false, missed_samples: 0, rms_a_unverified: 5 };
const ok = async () => ({ ok: true, json: async () => ({ ok: true }) });
function setup(fetch = ok, options = {}) {
  return createTelegramAlerts({ token: '123:fake_token', chatId: '-123', fetch, now: () => time, ...options });
}

test('classifies sensor quality and rejects stale, future and missing flags', () => {
  assert.equal(classifySample(sample, { now: time, maxAgeMs: 1000 }).usable, true);
  for (const changes of [
    { recorded_at: '2026-12-17T11:59:58Z' }, { recorded_at: '2026-12-17T12:00:01Z' },
    { adc_rail_warning: true }, { adc_rail_warning: undefined },
    { missed_samples: 1 }, { missed_samples: undefined }, { rms_a_unverified: NaN },
  ]) {
    assert.equal(classifySample({ ...sample, ...changes }, { now: time, maxAgeMs: 1000 }).usable, false);
  }
});

test('current requires explicit threshold and fresh clean sample', async () => {
  let calls = 0;
  const alerts = setup(async (...args) => { calls++; return ok(...args); });
  const base = { deviceId: 'motor-1', sample, maxAgeMs: 1000 };
  assert.equal((await alerts.current(base)).reason, 'invalid_input');
  assert.equal((await alerts.current({ ...base, thresholdA: 5 })).reason, 'below_threshold');
  for (const changes of [{ adc_rail_warning: true }, { missed_samples: 1 }, { recorded_at: '2026-12-17T11:59:00Z' }]) {
    assert.equal((await alerts.current({ ...base, sample: { ...sample, ...changes }, thresholdA: 1 })).sent, false);
  }
  assert.equal(calls, 0);
  assert.equal((await alerts.current({ ...base, thresholdA: 1 })).sent, true);
  assert.equal((await alerts.current({ ...base, thresholdA: 1 })).reason, 'cooldown');
  assert.equal(calls, 1);
});

test('offline uses last communication, separately from sample quality', async () => {
  const alerts = setup();
  assert.equal((await alerts.offline({ deviceId: 'd1', lastSeenAt: '2026-12-17T11:59:00Z', offlineAfterMs: 30000 })).sent, true);
  assert.equal((await alerts.offline({ deviceId: 'd2', lastSeenAt: '2026-12-17T12:00:00Z', offlineAfterMs: 30000 })).reason, 'online');
  assert.equal((await alerts.offline({ deviceId: 'd2', lastSeenAt: 'bad', offlineAfterMs: 30000 })).reason, 'invalid_input');
});

test('quality alerts require recent data and avoid repeats', async () => {
  const messages = [];
  const alerts = setup(async (_url, options) => { messages.push(JSON.parse(options.body).text); return ok(); });
  const base = { deviceId: 'd1', sample: { ...sample, received_at: sample.recorded_at }, maxAgeMs: 1000 };
  assert.equal((await alerts.quality(base)).reason, 'no_quality_warning');
  assert.equal((await alerts.quality({ ...base, sample: { ...base.sample, received_at: '2026-12-17T11:00:00Z', adc_rail_warning: true } })).reason, 'stale_or_invalid_time');
  assert.equal((await alerts.quality({ ...base, sample: { ...base.sample, adc_rail_warning: true, missed_samples: 532 } })).sent, true);
  assert.match(messages[0], /calidad de lectura insuficiente/);
  assert.match(messages[0], /532/);
  assert.equal((await alerts.quality({ ...base, sample: { ...base.sample, missed_samples: 1 } })).reason, 'cooldown');
  assert.equal(messages.length, 1);
});

test('delivery payload is experimental; errors and timeouts do not expose secrets or consume cooldown', async () => {
  let attempts = 0;
  const alerts = setup(async (_url, options) => {
    attempts++;
    assert.match(JSON.parse(options.body).text, /experimental.*no es un diagnóstico/);
    if (attempts === 1) throw new Error('secret 123:fake_token');
    return ok();
  });
  const input = { deviceId: 'd1', sample, maxAgeMs: 1000, thresholdA: 1 };
  assert.deepEqual(await alerts.current(input), { sent: false, reason: 'delivery_failed' });
  assert.equal((await alerts.current(input)).sent, true);
  const hung = setup(() => new Promise(() => {}), { timeoutMs: 5 });
  assert.deepEqual(await hung.current(input), { sent: false, reason: 'delivery_failed' });
});

test('failed Telegram response and concurrent sends are handled', async () => {
  const fail = setup(async () => ({ ok: true, json: async () => ({ ok: false }) }));
  const input = { deviceId: 'd1', sample, maxAgeMs: 1000, thresholdA: 1 };
  assert.equal((await fail.current(input)).reason, 'delivery_failed');
  let finish;
  const alerts = setup(() => new Promise(resolve => { finish = resolve; }));
  const first = alerts.current(input);
  assert.equal((await alerts.current(input)).reason, 'cooldown');
  finish(await ok());
  assert.equal((await first).sent, true);
});
