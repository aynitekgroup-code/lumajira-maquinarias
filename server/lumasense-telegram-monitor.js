'use strict';

// Local experimental runner for the existing single-admin Retrofit table.
// It is not an endpoint and must not run with a public Supabase service key.
const { createTelegramAlerts } = require('./lumasense-telegram');

async function checkOnce({ url, anonKey, userToken, deviceId, alerts, offlineAfterMs, thresholdA, fetchImpl = globalThis.fetch }) {
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url) ||
      !anonKey || !userToken || !/^[A-Za-z0-9_-]{1,128}$/.test(deviceId)) {
    throw new Error('Configuración de Supabase inválida.');
  }
  const query = new URL('/rest/v1/sensor_telemetry', url);
  query.searchParams.set('select', 'recorded_at,received_at,rms_a_unverified,adc_rail_warning,missed_samples');
  query.searchParams.set('device_id', `eq.${deviceId}`);
  query.searchParams.set('source', 'eq.wifi');
  query.searchParams.set('order', 'received_at.desc');
  query.searchParams.set('limit', '1');
  let response;
  try {
    response = await fetchImpl(query, {
      headers: { apikey: anonKey, Authorization: `Bearer ${userToken}` },
      signal: AbortSignal.timeout(10000),
      redirect: 'error',
    });
  } catch {
    throw new Error('No se pudo consultar Supabase.');
  }
  if (!response.ok) throw new Error(`Consulta de Supabase falló (${response.status}).`);
  const rows = await response.json();
  if (!Array.isArray(rows) || !rows.length) return { status: 'no_readings' };
  const latest = rows[0];
  const offline = await alerts.offline({ deviceId, lastSeenAt: latest.received_at, offlineAfterMs });
  const quality = await alerts.quality({ deviceId, sample: latest, maxAgeMs: offlineAfterMs });
  let current = { sent: false, reason: 'disabled' };
  if (thresholdA !== undefined) {
    current = await alerts.current({ deviceId, sample: latest, thresholdA, maxAgeMs: offlineAfterMs });
  }
  return { status: 'checked', offline, quality, current };
}

async function run() {
  const { SUPABASE_URL: url, SUPABASE_ANON_KEY: anonKey, SUPABASE_USER_JWT: userToken,
    LUMASENSE_DEVICE_ID: deviceId } = process.env;
  const offlineAfterMs = Number(process.env.LUMASENSE_OFFLINE_AFTER_MS || 300000);
  const intervalMs = Number(process.env.LUMASENSE_CHECK_INTERVAL_MS || 60000);
  const thresholdA = process.env.LUMASENSE_CURRENT_THRESHOLD_A
    ? Number(process.env.LUMASENSE_CURRENT_THRESHOLD_A) : undefined;
  if (!Number.isFinite(offlineAfterMs) || offlineAfterMs < 60000 ||
      !Number.isFinite(intervalMs) || intervalMs < 10000 ||
      (thresholdA !== undefined && (!Number.isFinite(thresholdA) || thresholdA < 0))) {
    throw new Error('Intervalos o umbral inválidos.');
  }
  const alerts = createTelegramAlerts();
  for (;;) {
    try {
      const result = await checkOnce({ url, anonKey, userToken, deviceId, alerts, offlineAfterMs, thresholdA });
      console.log(`Monitor experimental: ${result.status}; desconexión=${result.offline?.reason || (result.offline?.sent ? 'enviado' : '—')}; calidad=${result.quality?.reason || (result.quality?.sent ? 'enviado' : '—')}`);
    } catch (error) {
      // Do not expose request URLs, credentials, or network error details.
      console.error(`Monitor experimental: ${error.message}`);
    }
    await new Promise(resolve => setTimeout(resolve, intervalMs));
  }
}

if (require.main === module) {
  run().catch(() => { console.error('No se pudo iniciar el monitor; revisa su configuración privada.'); process.exitCode = 1; });
}

module.exports = { checkOnce };
