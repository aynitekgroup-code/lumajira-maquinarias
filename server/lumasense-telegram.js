'use strict';

// This module has no scheduler, database access, or HTTP endpoint.
function classifySample(sample, { now = Date.now(), maxAgeMs } = {}) {
  if (!Number.isFinite(now) || !Number.isFinite(maxAgeMs) || maxAgeMs <= 0) {
    throw new TypeError('now and positive maxAgeMs are required');
  }
  const time = typeof sample?.recorded_at === 'string' &&
    /(?:Z|[+-]\d\d:\d\d)$/i.test(sample.recorded_at)
    ? Date.parse(sample.recorded_at) : NaN;
  if (!Number.isFinite(time) || time > now || now - time > maxAgeMs) {
    return { category: 'SENSOR', quality: 'stale_or_invalid_time', usable: false };
  }
  if (sample.adc_rail_warning !== false ||
      !Number.isSafeInteger(sample.missed_samples) || sample.missed_samples !== 0 ||
      typeof sample.rms_a_unverified !== 'number' ||
      !Number.isFinite(sample.rms_a_unverified) || sample.rms_a_unverified < 0) {
    return { category: 'SENSOR', quality: 'invalid', usable: false };
  }
  return { category: 'SENSOR', quality: 'usable_unverified', usable: true };
}

function createTelegramAlerts({
  token = process.env.TELEGRAM_BOT_TOKEN,
  chatId = process.env.TELEGRAM_CHAT_ID,
  fetch: fetchImpl = globalThis.fetch,
  timeoutMs = 5000,
  cooldownMs = 300000,
  now = Date.now,
} = {}) {
  if (typeof token !== 'string' || !/^\d+:[A-Za-z0-9_-]+$/.test(token) ||
      typeof chatId !== 'string' || !/^-?\d+$/.test(chatId) ||
      typeof fetchImpl !== 'function' || typeof now !== 'function' ||
      !Number.isFinite(timeoutMs) || timeoutMs <= 0 ||
      !Number.isFinite(cooldownMs) || cooldownMs < 0) {
    throw new TypeError('Invalid Telegram alert configuration');
  }
  const sent = new Map();
  const pending = new Set();

  async function send(key, text) {
    const current = now();
    if (!Number.isFinite(current)) throw new TypeError('Invalid clock');
    if (pending.has(key) || (sent.has(key) && current - sent.get(key) < cooldownMs)) {
      return { sent: false, reason: 'cooldown' };
    }
    pending.add(key);
    const controller = new AbortController();
    let timer;
    try {
      const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => {
          controller.abort();
          reject(new Error('timeout'));
        }, timeoutMs);
      });
      const response = await Promise.race([
        fetchImpl(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ chat_id: chatId, text }),
          signal: controller.signal,
          redirect: 'error',
        }),
        timeout,
      ]);
      if (!response?.ok) return { sent: false, reason: 'delivery_failed' };
      const body = await Promise.race([response.json(), timeout]);
      if (body?.ok !== true) return { sent: false, reason: 'delivery_failed' };
      sent.set(key, now());
      return { sent: true };
    } catch {
      // Never return or log network errors: they may contain the token-bearing URL.
      return { sent: false, reason: 'delivery_failed' };
    } finally {
      clearTimeout(timer);
      pending.delete(key);
    }
  }

  function validDevice(deviceId) {
    return typeof deviceId === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(deviceId);
  }

  return {
    async quality({ deviceId, sample, maxAgeMs }) {
      if (!validDevice(deviceId)) return { sent: false, reason: 'invalid_input' };
      const current = now();
      const received = typeof sample?.received_at === 'string' &&
        /(?:Z|[+-]\d\d:\d\d)$/i.test(sample.received_at) ? Date.parse(sample.received_at) : NaN;
      if (!Number.isFinite(current) || !Number.isFinite(received) || received > current ||
          !Number.isFinite(maxAgeMs) || maxAgeMs <= 0 || current - received > maxAgeMs) {
        return { sent: false, reason: 'stale_or_invalid_time' };
      }
      const adcInvalid = sample.adc_rail_warning !== false;
      const lostInvalid = !Number.isSafeInteger(sample.missed_samples) || sample.missed_samples < 0;
      const missed = lostInvalid ? 'desconocidas' : String(sample.missed_samples);
      if (!adcInvalid && !lostInvalid && sample.missed_samples === 0) {
        return { sent: false, reason: 'no_quality_warning' };
      }
      return send(`${deviceId}:quality`, `SENSOR: ${deviceId}, calidad de lectura insuficiente. ADC: ${adcInvalid ? 'aviso o estado desconocido' : 'sin aviso'}; muestras perdidas: ${missed}. No interpretar la corriente como confiable; no es un diagnóstico.`);
    },
    async offline({ deviceId, lastSeenAt, offlineAfterMs }) {
      const current = now();
      const lastSeen = typeof lastSeenAt === 'string' &&
        /(?:Z|[+-]\d\d:\d\d)$/i.test(lastSeenAt) ? Date.parse(lastSeenAt) : NaN;
      if (!validDevice(deviceId) || !Number.isFinite(current) ||
          !Number.isFinite(lastSeen) || lastSeen > current ||
          !Number.isFinite(offlineAfterMs) || offlineAfterMs <= 0) {
        return { sent: false, reason: 'invalid_input' };
      }
      if (current - lastSeen <= offlineAfterMs) return { sent: false, reason: 'online' };
      return send(`${deviceId}:offline`, `SENSOR: dispositivo ${deviceId} sin comunicación desde ${lastSeenAt}.`);
    },
    async current({ deviceId, sample, maxAgeMs, thresholdA }) {
      if (!validDevice(deviceId) || typeof thresholdA !== 'number' ||
          !Number.isFinite(thresholdA) || thresholdA < 0) {
        return { sent: false, reason: 'invalid_input' };
      }
      let quality;
      try {
        quality = classifySample(sample, { now: now(), maxAgeMs });
      } catch {
        return { sent: false, reason: 'invalid_input' };
      }
      if (!quality.usable) return { sent: false, reason: quality.quality };
      if (sample.rms_a_unverified <= thresholdA) return { sent: false, reason: 'below_threshold' };
      return send(`${deviceId}:current`, `SENSOR: dispositivo ${deviceId}, corriente no calibrada ${sample.rms_a_unverified} A supera el umbral configurado ${thresholdA} A. Lectura experimental; no es un diagnóstico.`);
    },
  };
}

module.exports = { classifySample, createTelegramAlerts };
