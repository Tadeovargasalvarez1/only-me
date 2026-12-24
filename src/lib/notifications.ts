import * as Notifications from 'expo-notifications';
import { toKey } from './dates';
import { getProfile, sessionsBetween } from './db';
import { fulfills, planFor } from './plan';
import { parseTime, recurring, upcomingTraining } from './reminders';

export const canNotify = true;
const { DATE, DAILY, WEEKLY } = Notifications.SchedulableTriggerInputTypes;

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

export type PermissionState = 'concedido' | 'denegado' | 'sin-preguntar' | 'no-disponible';

function toState(p: Notifications.NotificationPermissionsStatus): PermissionState {
  // eslint-disable-next-line import/namespace -- existe; el linter no lee los enum compilados
  if (p.granted || p.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL) return 'concedido';
  return p.canAskAgain ? 'sin-preguntar' : 'denegado';
}

export async function permissionState(): Promise<PermissionState> {
  return toState(await Notifications.getPermissionsAsync());
}

// Android agrupa los avisos en canales y no muestra el permiso hasta que existe uno. En iOS no hace nada.
const channelId = 'recordatorios';
// eslint-disable-next-line import/namespace -- existe: el analizador no sigue el enum compilado
const createChannel = () => Notifications.setNotificationChannelAsync(channelId, { name: 'Recordatorios', importance: Notifications.AndroidImportance.HIGH });

export async function askPermission(): Promise<PermissionState> {
  await createChannel();
  return toState(await Notifications.requestPermissionsAsync());
}

async function reschedule() {
  await Notifications.cancelAllScheduledNotificationsAsync();
  const p = getProfile();
  const r = p.reminders;
  if (!r.on || (await permissionState()) !== 'concedido') return;

  await createChannel();
  const now = new Date();
  const today = toKey(now);
  const doneToday = sessionsBetween(today, today).some((s) => s.status !== 'activa' && fulfills(planFor(today, p), s.kind));
  const add = (title: string, body: string, url: string, trigger: Notifications.SchedulableNotificationTriggerInput) =>
    Notifications.scheduleNotificationAsync({ content: { title, body, data: { url } }, trigger });

  for (const n of upcomingTraining(p, now, doneToday)) await add(n.title, n.body, n.url, { type: DATE, date: n.date, channelId });
  for (const n of recurring(p)) {
    // expo-notifications cuenta los días desde 1 = domingo.
    await add(n.title, n.body, n.url, n.weekday === undefined ? { type: DAILY, ...parseTime(n.time), channelId } : { type: WEEKLY, weekday: n.weekday + 1, ...parseTime(n.time), channelId });
  }
}

let queue: Promise<unknown> = Promise.resolve();

/** Reprograma todos los avisos según el perfil. En cola, para que dos cambios seguidos no se dupliquen. `_test` solo se usa en la versión web. */
export function syncReminders(_test = false): Promise<boolean> {
  const run = queue.then(reschedule).then(() => true, (e) => { console.warn('No se pudieron programar los recordatorios', e); return false; });
  queue = run;
  return run;
}
