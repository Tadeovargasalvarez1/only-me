import { toKey } from './dates';
import { getProfile, sessionsBetween } from './db';
import type { PermissionState } from './notifications';
import { fulfills, planFor } from './plan';
import { upcomingAll } from './reminders';
import { restNotice } from './workout';

// Safari no deja programar avisos dentro del iPhone: el servicio de avisos/ lo despierta a cada hora pedida.
// Allí solo van las horas. Los textos se quedan aquí, donde sw.js los busca al llegar el aviso.
const API = process.env.EXPO_PUBLIC_AVISOS; // La pone scripts/publicar-web.sh.
/** En iPhone solo existe si la app se abrió desde la pantalla de inicio. */
export const canNotify = !!API && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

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
  const r = await fetch(`${API}${path}`, { ...init, signal: AbortSignal.timeout(10_000) });
  if (!r.ok) throw new Error(`Avisos: ${r.status}`);
  return r.json();
}

/** La clave solo se comprueba una vez por visita: el aviso del descanso sale justo antes de bloquear el iPhone y no puede esperar. */
let checked = false;

async function send(test: boolean) {
  const { pushManager } = await navigator.serviceWorker.ready;
  let sub = await pushManager.getSubscription();
  const p = getProfile();
  if (!(p.reminders.on || p.prefs.restAlert) || Notification.permission !== 'granted') {
    // Funciona sin conexión: al anularse aquí, Apple rechaza los envíos y el servicio borra la lista.
    await sub?.unsubscribe();
    return;
  }
  if (!sub || !checked) {
    const { clave } = await api<{ clave: string }>('/clave');
    if (sub && localStorage.getItem(KEY) !== clave) {
      await sub.unsubscribe();
      sub = null;
    }
    sub ??= await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: clave });
    localStorage.setItem(KEY, clave);
    checked = true;
  }

  const now = new Date();
  const today = toKey(now);
  const doneToday = sessionsBetween(today, today).some((s) => s.status !== 'activa' && fulfills(planFor(today, p), s.kind));
  const list: { title: string; body: string; url: string; date: Date; tag?: string }[] = p.reminders.on ? upcomingAll(p, now, doneToday) : [];
  const rest = p.prefs.restAlert && restNotice();
  if (rest) list.push(rest);
  if (test) list.push({ title: 'Los avisos funcionan', body: 'Así te llegarán los recordatorios de onlyme.', url: '/', date: now });
  const avisos = list.map(({ date, ...n }) => ({ at: date.getTime(), ...n }));
  // Conserva los textos recién vencidos y los de un descanso cambiado a última hora: pueden estar todavía de camino.
  const local = await caches.open('avisos-locales');
  const before: typeof avisos = (await (await local.match(LIST))?.json()) ?? [];
  const recent = before.filter((a) => a.at > now.getTime() - 2 * 3_600_000 && a.at < now.getTime() + 10 * 60_000 && !avisos.some((b) => b.at === a.at));
  await local.put(LIST, Response.json([...recent, ...avisos]));
  await api('/', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ subscription: sub.toJSON(), horas: avisos.map((a) => a.at) }) });
}

let queue: Promise<unknown> = Promise.resolve();

/** Pone al día la lista del servicio de avisos. Devuelve false si no se pudo; se reintenta al volver a abrir la app. */
export function syncReminders(test = false): Promise<boolean> {
  if (!canNotify) return Promise.resolve(false);
  const run = queue.then(() => send(test)).then(() => true, (e) => { console.warn('No se pudieron actualizar los recordatorios', e); return false; });
  queue = run;
  return run;
}
