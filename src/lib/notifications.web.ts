import { toKey } from './dates';
import { getProfile, sessionsBetween } from './db';
import type { PermissionState } from './notifications';
import { fulfills, planFor } from './plan';
import { upcomingAll } from './reminders';

// Safari no deja programar avisos dentro del iPhone: el mini PC (deploy/avisos) lo despierta a cada hora pedida.
// Al mini PC solo van las horas. Los textos se quedan aquí, donde sw.js los busca al llegar el aviso.
/** En iPhone solo existe si la app se abrió desde la pantalla de inicio. En GitHub Pages no hay quien envíe los avisos. */
export const canNotify = !process.env.EXPO_BASE_URL && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

const STATES = { granted: 'concedido', denied: 'denegado', default: 'sin-preguntar' } as const;

export async function permissionState(): Promise<PermissionState> {
  return canNotify ? STATES[Notification.permission] : 'no-disponible';
}

export async function askPermission(): Promise<PermissionState> {
  return canNotify ? STATES[await Notification.requestPermission()] : 'no-disponible';
}

const KEY = 'forma85-clave-avisos';
const LIST = '/avisos-locales.json';

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  // Sin Tailscale la petición quedaría colgada.
  const r = await fetch(`/api/avisos${path}`, { ...init, signal: AbortSignal.timeout(10_000) });
  if (!r.ok) throw new Error(`Avisos: ${r.status}`);
  return r.json();
}

async function send(test: boolean) {
  const { pushManager } = await navigator.serviceWorker.ready;
  let sub = await pushManager.getSubscription();
  const p = getProfile();
  if (!p.reminders.on || Notification.permission !== 'granted') {
    // Funciona sin conexión con el mini PC: al anularse aquí, Apple rechaza los envíos y el servidor borra la lista.
    await sub?.unsubscribe();
    return;
  }
  const { clave } = await api<{ clave: string }>('/clave');
  if (sub && localStorage.getItem(KEY) !== clave) {
    await sub.unsubscribe();
    sub = null;
  }
  sub ??= await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: clave });
  localStorage.setItem(KEY, clave);

  const now = new Date();
  const today = toKey(now);
  const doneToday = sessionsBetween(today, today).some((s) => s.status !== 'activa' && fulfills(planFor(today, p), s.kind));
  const list = upcomingAll(p, now, doneToday);
  if (test) list.push({ title: 'Los avisos funcionan', body: 'Así te llegarán los recordatorios de onlyme.', url: '/', date: now });
  const avisos = list.map(({ date, ...n }) => ({ at: date.getTime(), ...n }));
  // Conserva los recién vencidos: pueden estar todavía de camino.
  const local = await caches.open('avisos-locales');
  const before: typeof avisos = (await (await local.match(LIST))?.json()) ?? [];
  const recent = before.filter((a) => a.at <= now.getTime() && a.at > now.getTime() - 2 * 60 * 60 * 1000);
  await local.put(LIST, Response.json([...recent, ...avisos]));
  await api('', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ subscription: sub.toJSON(), horas: avisos.map((a) => a.at) }) });
}

let queue: Promise<unknown> = Promise.resolve();

/** Pone al día la lista del mini PC. Devuelve false si no se pudo; se reintenta al volver a abrir la app. */
export function syncReminders(test = false): Promise<boolean> {
  if (!canNotify) return Promise.resolve(false);
  const run = queue.then(() => send(test)).then(() => true, (e) => { console.warn('No se pudieron actualizar los recordatorios', e); return false; });
  queue = run;
  return run;
}
