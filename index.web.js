// expo-sqlite síncrono exige una página aislada (SharedArrayBuffer), que depende de dos cabeceras del servidor.
// El servidor de desarrollo las envía en todas las rutas menos en /: se carga desde /index y luego se restaura
// la ruta pedida. GitHub Pages nunca: las añade sw.js, y por eso la primera visita se recarga una vez.

import 'expo'; // En desarrollo, instala lo que descarga los import() de abajo.

const BASE = process.env.EXPO_BASE_URL ?? '';
const RELOADED = 'onlyme-recargada';
const fromIndex = location.pathname === '/index';
const message = (text) => {
  document.getElementById('root').innerHTML = `<p style="margin:auto;padding:28px;color:#F5F7F1;font:17px/1.5 -apple-system,sans-serif">${text}</p>`;
};
const unsupported = (e) => {
  console.error(e);
  message('onlyme no puede guardar datos en este navegador. Ábrela en Safari, fuera del modo privado, con iOS 17 o posterior.');
};
// La página anterior puede seguir en memoria con la base de datos abierta. El navegador la descarta al primer intento fallido.
async function insist(open) {
  for (let left = 10; ; left--) {
    try {
      return await open();
    } catch (e) {
      if (!left) throw e;
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }
}
// Reinicio único pedido el 2026-12-26: borra lo guardado por las versiones anteriores, antes de abrirlo.
// La marca vive junto a la base de datos: si el sistema borra una, borra las dos. No quitarla ni cambiarle el nombre: volvería a borrar todo.
async function startFresh() {
  const files = await navigator.storage.getDirectory();
  const missing = (e) => { if (e.name !== 'NotFoundError') throw e; };
  if (await files.getDirectoryHandle('onlyme-reinicio-1').catch(missing)) return;
  await files.removeEntry('expo-sqlite', { recursive: true }).catch(missing);
  await new Promise((resolve, reject) => {
    const photos = indexedDB.deleteDatabase('forma85-fotos');
    photos.onsuccess = resolve;
    photos.onerror = photos.onblocked = () => reject(new Error('Las fotos siguen abiertas en otra pestaña'));
  });
  await caches.delete('avisos-locales');
  await files.getDirectoryHandle('onlyme-reinicio-1', { create: true });
}
const registered = __DEV__ ? undefined : navigator.serviceWorker?.register(`${BASE}/sw.js`);
registered?.catch((e) => console.warn('Sin modo sin conexión', e));

if (window.crossOriginIsolated || fromIndex) {
  sessionStorage.removeItem(RELOADED);
  if (fromIndex) history.replaceState(null, '', new URLSearchParams(location.search).get('ruta') ?? '/');
  // Al importarse, expo-sqlite ya crea sus archivos: si se recargara la página a medias, quedarían incompletos.
  (__DEV__ ? Promise.resolve() : insist(startFresh))
    .then(() => import('expo-sqlite'))
    .then((sqlite) => insist(() => sqlite.openDatabaseAsync(':memory:')))
    .then(() => import('expo-router/entry'), unsupported);
} else if (__DEV__) {
  location.replace(`/index?ruta=${encodeURIComponent(location.pathname + location.search)}`);
} else if (!registered || sessionStorage.getItem(RELOADED)) {
  unsupported(new Error('La página no quedó aislada'));
} else {
  message('Preparando onlyme…');
  registered.then(() => navigator.serviceWorker.ready).then(() => {
    sessionStorage.setItem(RELOADED, '1');
    // Sin reload(): el navegador guardaría esta página en memoria y «Hoy» volvería a ella, ya congelada.
    location.replace(location.href);
  }, () => message('No se pudo descargar onlyme. Revisa tu conexión y vuelve a abrirla.'));
}

// Pide al sistema que no borre los registros si falta espacio.
if (!__DEV__) navigator.storage?.persist?.().catch(() => {});
