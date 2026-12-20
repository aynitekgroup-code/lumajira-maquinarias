'use strict';

// One-computer experimental USB monitor. Credentials live only in memory.
const http = require('node:http');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const { createTelegramAlerts } = require('./lumasense-telegram');

function validSample(value) {
  return value && value.type === 'telemetry' &&
    typeof value.rms_a_unverified === 'number' &&
    Number.isFinite(value.rms_a_unverified) && value.rms_a_unverified >= 0 &&
    typeof value.adc_rail_warning === 'boolean' &&
    Number.isSafeInteger(value.missed_samples) && value.missed_samples >= 0;
}

async function handleSample(alerts, sample, now = new Date()) {
  if (!validSample(sample)) return { status: 'invalid_sample' };
  const timestamp = now.toISOString();
  const record = { ...sample, recorded_at: timestamp, received_at: timestamp };
  const input = { deviceId: 'lumaretrofit-01', sample: record, maxAgeMs: 10000 };
  const quality = await alerts.quality(input);
  const current = await alerts.current({ ...input, thresholdA: 0.3 });
  return { status: 'checked', quality, current };
}

function startMonitor({ token, chatId, port = 'COM5' }) {
  if (!/^COM[1-9][0-9]*$/i.test(port)) throw new Error('Puerto inválido');
  const alerts = createTelegramAlerts({ token, chatId, cooldownMs: 300000 });
  const script = `$p=New-Object System.IO.Ports.SerialPort '${port}',115200,'None',8,'One'; $p.ReadTimeout=1000; try {$p.Open(); while($true){try {$line=$p.ReadLine(); if($line){[Console]::WriteLine($line)}} catch [TimeoutException] {}}} catch {[Console]::Error.WriteLine('No se pudo leer el puerto; puede estar ocupado o desconectado.')} finally {if($p.IsOpen){$p.Close()}; $p.Dispose()}`;
  const serial = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { windowsHide: true });
  let buffer = '', busy = false;
  serial.stdout.setEncoding('utf8');
  serial.stdout.on('data', chunk => {
    buffer += chunk;
    if (buffer.length > 65536) buffer = buffer.slice(-8192);
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines) {
      let value;
      try { value = JSON.parse(line); } catch { continue; }
      if (!validSample(value) || busy) continue;
      busy = true;
      handleSample(alerts, value).then(result => {
        const q = result.quality?.sent ? 'enviado' : result.quality?.reason;
        const c = result.current?.sent ? 'enviado' : result.current?.reason;
        console.log(`Avisos: calidad=${q}; umbral_0.3A=${c}.`);
      }).catch(() => console.error('No se pudo procesar la lectura.'))
        .finally(() => { busy = false; });
    }
  });
  serial.stderr.on('data', () => console.error(`No se pudo leer ${port}; revisa la conexión y cierra otras aplicaciones que usen el puerto.`));
  serial.on('exit', () => { console.error('Monitor detenido: puerto USB cerrado.'); process.exitCode = 1; });
  serial.on('error', () => { console.error('No se pudo iniciar el lector USB.'); process.exitCode = 1; });
  return serial;
}

function bootstrap() {
  const nonce = crypto.randomBytes(32).toString('hex');
  const server = http.createServer((req, res) => {
    if (req.method !== 'POST' || req.url !== `/${nonce}` || req.headers.origin) {
      res.writeHead(404).end(); return;
    }
    let body = '';
    req.on('data', chunk => { body += chunk; if (body.length > 4096) req.destroy(); });
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        startMonitor({ token: data.token, chatId: String(data.chatId), port: process.env.LUMASENSE_SERIAL_PORT || 'COM5' });
        res.writeHead(200, { 'content-type': 'application/json' }).end('{"ok":true}');
        server.close();
        console.log('Monitor experimental iniciado. Umbral: 0,3 A sin calibrar; aviso de calidad activo.');
      } catch {
        res.writeHead(400).end();
        console.error('Configuración privada inválida; no se inició el monitor.');
      }
    });
  });
  server.listen(0, '127.0.0.1', () => {
    console.log(`BOOTSTRAP ${server.address().port} ${nonce}`);
  });
  setTimeout(() => server.close(), 120000).unref();
}

if (require.main === module) bootstrap();
module.exports = { validSample, handleSample };
