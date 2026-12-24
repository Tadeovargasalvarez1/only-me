// Prueba el servicio completo en esta computadora, con un servicio push de mentira. Tarda poco más de un minuto por el reintento.
import assert from 'node:assert/strict';
import { createECDH, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import * as webpush from 'web-push';
import { unstable_startWorker } from 'wrangler';

const ece = createRequire(import.meta.resolve('web-push'))('http_ece');
const ORIGEN = 'https://tadeovargasalvarez1.github.io';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ec = createECDH('prime256v1');
ec.generateKeys();
const auth = randomBytes(16);
const got = {};
let caido = true;
const push = createServer(async (q, r) => {
  const parts = [];
  for await (const p of q) parts.push(p);
  (got[q.url] ??= []).push(JSON.parse(ece.decrypt(Buffer.concat(parts), { version: 'aes128gcm', privateKey: ec, authSecret: auth.toString('base64url') })).at);
  r.writeHead(q.url === '/borrado' ? 410 : q.url === '/caido' && caido ? 500 : 201).end();
  if (q.url === '/caido') caido = false;
}).listen(0);
const host = `localhost:${push.address().port}`;
const vapid = webpush.generateVAPIDKeys();
const start = (extra) => unstable_startWorker({
  config: 'wrangler.jsonc', bindings: { VAPID: { type: 'plain_text', value: JSON.stringify(vapid) }, ...extra },
  dev: { persist: false, watch: false, inspector: false, logLevel: 'error', server: { port: 0 } },
});
const worker = await start({ HOST_PRUEBA: { type: 'plain_text', value: host } });
const sub = (path) => ({ endpoint: `http://${host}${path}`, keys: { p256dh: ec.getPublicKey('base64url'), auth: auth.toString('base64url') } });
const put = (subscription, horas, w = worker) => w.fetch('http://x/', { method: 'PUT', headers: { origin: ORIGEN, 'content-type': 'application/json' }, body: JSON.stringify({ subscription, horas }) });
let code = 0;
try {
  const clave = await worker.fetch('http://x/clave', { headers: { origin: ORIGEN } });
  assert.deepEqual([await clave.json(), clave.headers.get('access-control-allow-origin')], [{ clave: vapid.publicKey }, ORIGEN]);
  assert.equal((await worker.fetch('http://x/clave', { headers: { origin: 'https://otra.web' } })).status, 403);
  assert.equal((await worker.fetch('http://x/', { method: 'OPTIONS', headers: { origin: ORIGEN } })).status, 204);
  assert.equal((await put(sub('/a'), ['mañana'])).status, 400);
  assert.equal((await put({ ...sub('/a'), endpoint: 'https://otra.web/x' }, [1])).status, 400);
  console.log('OK rechaza lo que no debe');

  const now = Date.now();
  const lejos = now + 86_400_000;
  await Promise.all([
    put(sub('/a'), [lejos, now + 4000, now, now, now - 2 * 3_600_000]),
    put(sub('/cambia'), [now + 5000]).then(() => put(sub('/cambia'), [lejos])),
    put(sub('/borrado'), [now, now + 3000]),
    put(sub('/caido'), [now]),
  ]);
  await wait(2000);
  assert.deepEqual(got['/a'], [now]);
  await wait(6000);
  assert.deepEqual(got['/a'], [now, now + 4000]);
  assert.equal(got['/cambia'], undefined);
  assert.deepEqual(got['/borrado'], [now]);
  console.log('OK envía a su hora, sin repetir, sin atrasados, y respeta cambios y bajas');
  await wait(56_000);
  assert.deepEqual(got['/caido'], [now, now]);
  console.log('OK reintenta si el servicio push falla');
} catch (e) { console.error('FALLO', e.message, got); code = 1; }
await worker.dispose();
const real = await start({});
const ok = (await put({ ...sub('/a'), endpoint: 'https://web.push.apple.com/x' }, [Date.now() + 86_400_000], real)).status;
const no = await Promise.all(['http://web.push.apple.com/x', 'https://web.push.apple.com.otra.web/x', 'https://web.push.apple.com:8443/x'].map((endpoint) => put({ ...sub('/a'), endpoint }, [1], real).then((r) => r.status)));
console.log('direcciones reales', ok, no.join());
if (ok !== 200 || no.some((s) => s !== 400)) code = 1;
await real.dispose();
process.exit(code);
