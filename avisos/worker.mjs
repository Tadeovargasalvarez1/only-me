// Despierta a cada teléfono a las horas que pidió, por el servicio push de Apple, Google o Mozilla.
// Por privacidad solo conoce horas: el texto de cada aviso vive en el teléfono y lo pone sw.js.
import { DurableObject } from 'cloudflare:workers';
import * as webpush from 'web-push';

const MAX_BODY = 64 * 1024;
const LATE_MS = 60 * 60 * 1000; // Un aviso con más de una hora de retraso ya no sirve.
// Solo servicios push conocidos: si no, cualquiera podría usar este servicio para llamar a otra dirección.
const HOSTS = ['web.push.apple.com', 'fcm.googleapis.com', 'updates.push.services.mozilla.com', '.notify.windows.com'];

const text = (v, max) => typeof v === 'string' && v.length > 0 && v.length <= max;
const known = (endpoint, testHost) => {
  if (!text(endpoint, 2000) || !URL.canParse(endpoint)) return false;
  const u = new URL(endpoint);
  if (testHost) return u.host === testHost;
  return u.protocol === 'https:' && !u.port && HOSTS.some((h) => (h.startsWith('.') ? u.hostname.endsWith(h) : u.hostname === h));
};
const valid = (b, testHost) => known(b?.subscription?.endpoint, testHost) && text(b.subscription.keys?.p256dh, 200) && text(b.subscription.keys?.auth, 100)
  && Array.isArray(b.horas) && b.horas.length <= 400 && b.horas.every(Number.isSafeInteger);

/** Un objeto por teléfono: guarda su lista de horas y pone una alarma para la siguiente. */
export class Telefono extends DurableObject {
  async guardar(sub, horas) {
    await this.ctx.storage.put({ sub, horas });
    await this.programar(horas);
  }

  async programar(horas) {
    if (horas.length) return this.ctx.storage.setAlarm(Math.max(horas[0], Date.now()));
    await this.ctx.storage.deleteAlarm();
    await this.ctx.storage.deleteAll();
  }

  async alarm() {
    const now = Date.now();
    const sub = await this.ctx.storage.get('sub');
    const due = ((await this.ctx.storage.get('horas')) ?? []).filter((h) => h <= now);
    const done = new Set();
    let retry = false;
    for (const at of due) {
      const result = now - at > LATE_MS ? 'tarde' : await this.enviar(sub, at);
      console.log(result);
      if (result === 'baja') return this.programar([]);
      if (result === 'reintentar') { retry = true; break; }
      done.add(at);
    }
    // La lista pudo cambiar mientras se enviaba: se quita de la actual.
    const horas = ((await this.ctx.storage.get('horas')) ?? []).filter((h) => !done.has(h));
    await this.ctx.storage.put('horas', horas);
    if (retry) await this.ctx.storage.setAlarm(Date.now() + 60_000);
    else await this.programar(horas);
  }

  async enviar(sub, at) {
    try {
      const { endpoint, method, headers, body } = webpush.generateRequestDetails(sub, JSON.stringify({ at }), {
        TTL: LATE_MS / 1000, urgency: 'high', vapidDetails: { subject: this.env.CONTACTO, ...JSON.parse(this.env.VAPID) },
      });
      const r = await fetch(endpoint, { method, headers, body, signal: AbortSignal.timeout(10_000) });
      if (r.ok) return 'enviado';
      // 404 y 410: el teléfono anuló la suscripción o borró la app.
      if (r.status === 404 || r.status === 410) return 'baja';
      console.error('No se pudo enviar', r.status, (await r.text()).slice(0, 200));
    } catch (e) {
      console.error('No se pudo enviar', e.message);
    }
    return 'reintentar';
  }
}

export default {
  async fetch(req, env) {
    const cors = { 'access-control-allow-origin': env.ORIGEN, vary: 'origin' };
    const reply = (status, value) => Response.json(value, { status, headers: cors });
    const { pathname } = new URL(req.url);
    if (req.headers.get('origin') !== env.ORIGEN) return reply(403, { error: 'Origen no permitido' });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...cors, 'access-control-allow-methods': 'GET, PUT', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400' } });
    if (req.method === 'GET' && pathname === '/clave') return reply(200, { clave: JSON.parse(env.VAPID).publicKey });
    if (req.method !== 'PUT' || pathname !== '/') return reply(404, { error: 'No existe' });
    const raw = await req.text();
    let b;
    try { b = raw.length <= MAX_BODY && JSON.parse(raw); } catch {}
    if (!valid(b, env.HOST_PRUEBA)) return reply(400, { error: 'Datos no válidos' });
    const { endpoint, keys } = b.subscription;
    const horas = [...new Set(b.horas)].sort((x, y) => x - y);
    await env.TELEFONOS.getByName(endpoint).guardar({ endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } }, horas);
    return reply(200, { guardadas: horas.length });
  },
};
