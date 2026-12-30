// Genera dist-web/ y su service worker, que guarda todos los archivos para abrir la app sin conexión.
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const OUT = 'dist-web';
const BASE = process.env.BASE_URL ? `/${process.env.BASE_URL}` : '';
rmSync(OUT, { recursive: true, force: true });
execSync(`npx expo export -p web --output-dir ${OUT}`, { stdio: 'inherit' });

if (BASE) {
  // Expo solo añade la subcarpeta a lo que genera, no a los archivos de public/.
  const fix = (f, re) => writeFileSync(`${OUT}/${f}`, readFileSync(`${OUT}/${f}`, 'utf8').replace(re, `$1${BASE}/`));
  fix('index.html', /(href=")\/(?=manifest|icono)/g);
  fix('manifest.json', /("(?:id|start_url|scope|src)": ")\//g);
}

const files = readdirSync(OUT, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && f.name !== 'metadata.json')
  .map((f) => `${f.parentPath}/${f.name}`.replaceAll('\\', '/').slice(OUT.length))
  .sort();
const hash = createHash('sha256');
for (const f of files) hash.update(f).update(readFileSync(OUT + f));
// La misma forma que usa el navegador al pedirlos: encodeURI cambiaría los corchetes de [id].
const urls = files.map((f) => new URL(BASE + f, 'http://x').pathname);

writeFileSync(`${OUT}/sw.js`, `const CACHE = 'forma85-${hash.digest('hex').slice(0, 12)}';
const FILES = ${JSON.stringify(urls)};
// Sin skipWaiting: una versión nueva entra al cerrar y volver a abrir, nunca a mitad de un entrenamiento.
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('forma85-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const wanted = e.request.mode === 'navigate' ? '${BASE}/index.html' : e.request;
  e.respondWith(caches.open(CACHE).then((c) => c.match(wanted, { ignoreSearch: true })).then((r) => r ?? fetch(e.request)).then(isolate));
});
// SQLite necesita estas cabeceras y no todos los servidores las envían (ver index.web.js).
function isolate(r) {
  if (!r.ok || r.headers.has('Cross-Origin-Embedder-Policy')) return r;
  const headers = new Headers(r.headers);
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers });
}
// El servicio de avisos solo manda una hora; el texto se busca aquí, en la lista que dejó la app (notifications.web.ts).
// iOS retira el permiso si llega un push y no se muestra nada: siempre hay un texto de reserva.
async function show(data) {
  let found = [];
  try {
    const { at } = data.json();
    const saved = await caches.match('/avisos-locales.json', { cacheName: 'avisos-locales' });
    found = (await saved.json()).filter((a) => a.at === at);
  } catch {}
  if (!found.length) found = [{ title: 'onlyme', body: 'Tienes un recordatorio.', url: '/' }];
  // Se cierra el del descanso anterior: si se reemplazara, el nuevo podría llegar sin sonar.
  for (const { tag } of found) if (tag) for (const n of await self.registration.getNotifications({ tag })) n.close();
  await Promise.all(found.map((a) => self.registration.showNotification(a.title, { body: a.body, icon: '${BASE}/icono-512.png', lang: 'es', tag: a.tag, data: { url: a.url } })));
}
self.addEventListener('push', (e) => e.waitUntil(show(e.data)));
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const { url } = e.notification.data;
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(([open]) => {
    if (!open) return self.clients.openWindow('${BASE}' + url);
    open.postMessage({ ruta: url });
    return open.focus();
  }));
});
`);
// GitHub Pages muestra 404.html en las rutas que no son archivos.
if (BASE) copyFileSync(`${OUT}/index.html`, `${OUT}/404.html`);
console.log(`${files.length} archivos listos en ${OUT}/`);
