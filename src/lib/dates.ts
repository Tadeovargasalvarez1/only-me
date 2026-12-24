/** Fechas locales como texto 'AAAA-MM-DD'. Nunca se usa UTC: el "día" es el del iPhone. */
export type DayKey = string;

export const DAYS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export function toKey(d: Date): DayKey {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Mediodía local, para que un cambio de horario no mueva el día. */
export function fromKey(key: DayKey): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export function addDays(key: DayKey, n: number): DayKey {
  const d = fromKey(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

export function daysBetween(a: DayKey, b: DayKey): number {
  return Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 86_400_000);
}

export function mondayOf(key: DayKey): DayKey {
  return addDays(key, -((fromKey(key).getDay() + 6) % 7));
}

export function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "Miércoles 23 de diciembre" */
export function longDate(key: DayKey): string {
  const d = fromKey(key);
  return `${capitalize(DAYS[d.getDay()])} ${d.getDate()} de ${MONTHS[d.getMonth()]}`;
}

/** "23 dic" */
export function shortDate(key: DayKey): string {
  const d = fromKey(key);
  return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`;
}

export function relativeDate(key: DayKey, today: DayKey): string {
  const diff = daysBetween(key, today);
  return diff === 0 ? 'Hoy' : diff === 1 ? 'Ayer' : longDate(key);
}

/** 125 -> "2:05" */
export function clock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
