// Despierta a cada iPhone a las horas que pidió, por el servicio push de Apple.
// Por privacidad solo conoce horas: el texto de cada aviso vive en el iPhone y lo pone sw.js.
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { setDefaultAutoSelectFamilyAttemptTimeout } from 'node:net';
import * as webpush from 'web-push';

// Node abandona cada intento de conexión a los 250 ms, y desde Bolivia llegar a Apple tarda unos 340.
setDefaultAutoSelectFamilyAttemptTimeout(5000);

const FILE = `${process.env.DATOS ?? '/datos'}/avisos.json`;
const MAX_BODY = 256 * 1024;
const MAX_DEVICES = 10;
const LATE_MS = 60 * 60 * 1000; // Un aviso con más de una hora de retraso ya no sirve.
// Solo servicios push conocidos: si no, cualquiera en la red podría usar este servidor para llamar a otra dirección.
const HOSTS = process.env.HOSTS_PRUEBA ? [process.env.HOSTS_PRUEBA] : ['web.push.apple.com', 'fcm.googleapis.com', 'updates.push.services.mozilla.com', '.notify.windows.com'];

const data = existsSync(FILE) ? JSON.parse(readFileSync(FILE, 'utf8')) : { vapid: webpush.generateVAPIDKeys(), devices: {} };
function save() {
  writeFileSync(`${FILE}.tmp`, JSON.stringify(data), { mode: 0o600 });
  renameSync(`${FILE}.tmp`, FILE);
}
save();

const text = (v, max) => typeof v === 'string' && v.length > 0 && v.length <= max;
const known = (endpoint) => {
  if (!text(endpoint, 2000) || !URL.canParse(endpoint)) return false;
  const u = new URL(endpoint);
  return u.protocol === 'https:' && HOSTS.some((h) => (h.startsWith('.') ? u.hostname.endsWith(h) : u.host === h));
};
const valid = (b) => known(b?.subscription?.endpoint) && text(b.subscription.keys?.p256dh, 200) && text(b.subscription.keys?.auth, 100)
  && Array.isArray(b.horas) && b.horas.length <= 400 && b.horas.every(Number.isSafeInteger);

async function body(req) {
  let size = 0;
  const parts = [];
  for await (const part of req) {
    if ((size += part.length) > MAX_BODY) return null;
    parts.push(part);
  }
  try { return JSON.parse(Buffer.concat(parts).toString()); } catch { return null; }
}

createServer(async (req, res) => {
  const reply = (code, value) => res.writeHead(code, { 'content-type': 'application/json' }).end(JSON.stringify(value));
  try {
    if (req.method === 'GET' && req.url === '/api/avisos/clave') return reply(200, { clave: data.vapid.publicKey });
    if (req.method !== 'PUT' || req.url !== '/api/avisos') return reply(404, { error: 'No existe' });
    // Exigir JSON impide que otra web abierta en el mismo navegador escriba aquí.
    if (req.headers['content-type'] !== 'application/json') return reply(415, { error: 'Se espera JSON' });
    const b = await body(req);
    if (!valid(b)) return reply(400, { error: 'Datos no válidos' });
    const { endpoint, keys } = b.subscription;
    if (!data.devices[endpoint] && Object.keys(data.devices).length >= MAX_DEVICES) return reply(409, { error: 'Demasiados dispositivos' });
    data.devices[endpoint] = { keys: { p256dh: keys.p256dh, auth: keys.auth }, horas: [...new Set(b.horas)].sort((x, y) => x - y) };
    retryAt.delete(endpoint);
    save();
    reply(200, { guardadas: b.horas.length });
  } catch (e) {
    console.error(e);
    if (!res.headersSent) reply(500, { error: 'Error interno' });
  }
}).listen(Number(process.env.PUERTO ?? 8080));

async function send(endpoint, at) {
  const { keys } = data.devices[endpoint];
  try {
    await webpush.sendNotification({ endpoint, keys }, JSON.stringify({ at }), { TTL: LATE_MS / 1000, urgency: 'high', timeout: 10_000, vapidDetails: { subject: 'mailto:avisos@example.com', ...data.vapid } });
    return 'enviado';
  } catch (e) {
    // 404 y 410: el iPhone anuló la suscripción o borró la app.
    if (e.statusCode === 404 || e.statusCode === 410) return 'baja';
    console.error('No se pudo enviar', e.statusCode ?? e.code, e.body ?? e.message);
    return 'reintentar';
  }
}

const retryAt = new Map();

async function tick() {
  const now = Date.now();
  for (const endpoint of Object.keys(data.devices)) {
    if (retryAt.get(endpoint) > now) continue;
    for (const at of data.devices[endpoint].horas.filter((h) => h <= now)) {
      const result = now - at > LATE_MS ? 'tarde' : await send(endpoint, at);
      if (result === 'reintentar') { retryAt.set(endpoint, now + 60_000); break; }
      console.log(new Date().toISOString(), result);
      if (result === 'baja') { delete data.devices[endpoint]; save(); break; }
      // La lista pudo cambiar mientras se enviaba: se quita de la actual.
      const d = data.devices[endpoint];
      d.horas = d.horas.filter((h) => h !== at);
      save();
    }
  }
}
const loop = () => tick().catch((e) => console.error(e)).finally(() => setTimeout(loop, Number(process.env.CADA_MS ?? 10_000)));
loop();
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => process.exit(0));
