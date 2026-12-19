'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { checkOnce } = require('../server/lumasense-telegram-monitor');

const config = {
  url: 'https://example.supabase.co', anonKey: 'public-key', userToken: 'user-token',
  deviceId: 'device-1', offlineAfterMs: 300000,
};

test('consulta solo el dispositivo y no activa alerta de corriente por defecto', async () => {
  let seen;
  const calls = [];
  const result = await checkOnce({
    ...config,
    alerts: {
      offline: async value => { calls.push(value); return { sent: false, reason: 'online' }; },
      quality: async () => ({ sent: false, reason: 'no_quality_warning' }),
      current: async () => { throw new Error('current debe estar deshabilitada'); },
    },
    fetchImpl: async url => {
      seen = new URL(url);
      return { ok: true, json: async () => [{ received_at: '2026-01-01T00:00:00Z' }] };
    },
  });
  assert.equal(seen.searchParams.get('device_id'), 'eq.device-1');
  assert.equal(seen.searchParams.get('source'), 'eq.wifi');
  assert.equal(calls.length, 1);
  assert.equal(result.current.reason, 'disabled');
});

test('no inventa lectura si no existen datos', async () => {
  const result = await checkOnce({
    ...config, alerts: { offline: () => { throw new Error('no debe llamarse'); } },
    fetchImpl: async () => ({ ok: true, json: async () => [] }),
  });
  assert.equal(result.status, 'no_readings');
});

test('no expone detalles de errores de red que pudieran contener credenciales', async () => {
  await assert.rejects(checkOnce({
    ...config, alerts: {}, fetchImpl: async () => { throw new Error('token secreto'); },
  }), { message: 'No se pudo consultar Supabase.' });
});
