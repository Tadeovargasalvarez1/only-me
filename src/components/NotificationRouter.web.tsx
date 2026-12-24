import { router, type Href } from 'expo-router';
import { useEffect } from 'react';

/** Si la app ya estaba abierta, sw.js le indica a qué pantalla ir al tocar un aviso. */
export function NotificationRouter() {
  useEffect(() => {
    const go = (e: MessageEvent) => typeof e.data?.ruta === 'string' && router.navigate(e.data.ruta as Href);
    navigator.serviceWorker?.addEventListener('message', go);
    return () => navigator.serviceWorker?.removeEventListener('message', go);
  }, []);
  return null;
}
