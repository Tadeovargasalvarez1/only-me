// expo-sqlite síncrono exige una página aislada (SharedArrayBuffer). El servidor de desarrollo solo envía esas
// cabeceras en /index.html: se carga desde ahí y luego se restaura la ruta pedida. nginx las envía siempre.
import { openDatabaseAsync } from 'expo-sqlite';

const fromIndex = location.pathname === '/index.html';
if (!window.crossOriginIsolated && !fromIndex) {
  location.replace(`/index.html?ruta=${encodeURIComponent(location.pathname + location.search)}`);
} else {
  if (fromIndex) history.replaceState(null, '', new URLSearchParams(location.search).get('ruta') ?? '/');
  openDatabaseAsync(':memory:').then(
    () => import('expo-router/entry'),
    (e) => {
      console.error(e);
      document.getElementById('root').innerHTML =
        '<p style="margin:auto;padding:28px;color:#F5F7F1;font:17px/1.5 -apple-system,sans-serif">onlyme no puede guardar datos en este navegador. Ábrela en Safari, fuera del modo privado, con iOS 17 o posterior.</p>';
    },
  );
}

if (!__DEV__) {
  navigator.serviceWorker?.register('/sw.js').catch((e) => console.warn('Sin modo sin conexión', e));
  // Pide al sistema que no borre los registros si falta espacio.
  navigator.storage?.persist?.().catch(() => {});
}
