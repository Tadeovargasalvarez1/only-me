import { addDays, daysBetween, fromKey, mondayOf, type DayKey } from './dates.ts';
import type { Exercise, RoutineId, StrengthId } from './exercises.ts';
import type { Level, Profile } from './profile.ts';
import { FOCUS, routineExercises, type Program } from './programs.ts';

export type SessionKind = StrengthId | 'caminata';
export type DayPlan =
  | { kind: RoutineId; title: string }
  | { kind: 'caminata'; title: string; minutes: [number, number] }
  | { kind: 'descanso'; title: string };

type Schedule = Pick<Profile, 'programStart' | 'focus'>;

/** Las rutinas se alternan sin cortes. Con 3 días de fuerza: A-B-A, la semana siguiente B-A-B. Con 4: A-B-A-B. */
export function planFor(day: DayKey, { programStart, focus }: Schedule): DayPlan {
  const weekday = fromKey(day).getDay();
  const days = FOCUS[focus].week;
  const today = days[weekday];
  if (!today) return { kind: 'descanso', title: 'Descanso' };
  if (today !== 'F') return { kind: 'caminata', title: 'Caminata', minutes: today };
  const week = Math.round(daysBetween(mondayOf(programStart), mondayOf(day)) / 7);
  const strengthDays = days.filter((d) => d === 'F').length;
  // El domingo siempre es descanso, así que contar desde el índice 0 equivale a contar desde el lunes.
  const nth = week * strengthDays + days.slice(0, weekday).filter((d) => d === 'F').length;
  const routine: RoutineId = Math.abs(nth) % 2 === 1 ? 'B' : 'A';
  return { kind: routine, title: `Rutina ${routine}` };
}

/** ¿Una sesión de este tipo cumple lo previsto? Hacer B en día de A también cuenta. */
export const fulfills = (plan: DayPlan, kind: SessionKind) => plan.kind !== 'descanso' && (plan.kind === 'caminata') === (kind === 'caminata');

export function weekPlan(day: DayKey, schedule: Schedule) {
  const monday = mondayOf(day);
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i);
    return { date, plan: planFor(date, schedule) };
  });
}

/** El nivel ajusta el volumen; una sesión adaptada quita una serie por ejercicio. */
export function setsFor(e: Exercise, level: Level, adapted: boolean): number {
  const base = level === 'avanzado' ? e.sets + 1 : level === 'intermedio' ? Math.max(3, e.sets) : e.sets;
  return Math.max(1, base - (adapted ? 1 : 0));
}

const WARMUP_MIN = 5;

export function routineMinutes(routine: StrengthId, program: Program, adapted = false): number {
  const seconds = routineExercises(routine, program).reduce((sum, e) => {
    const work = (e.unit === 'seg' ? e.repsMax : e.repsMax * 4) * (e.perSide ? 2 : 1);
    return sum + setsFor(e, program.level, adapted) * (work + e.restSec);
  }, 0);
  return WARMUP_MIN + Math.round(seconds / 60);
}

export function durationLabel(plan: DayPlan, program: Program): string {
  if (plan.kind === 'descanso') return 'Día libre';
  if (plan.kind === 'caminata') return `${plan.minutes[0]}-${plan.minutes[1]} min`;
  return `${routineMinutes(plan.kind, program)} min`;
}

/** Si la sesión quedó abierta más de 30 min tras la última serie, cuenta solo hasta esa serie. */
export function sessionMinutes(startedAt: number, lastSetAt: number | null, now: number): number {
  const end = lastSetAt !== null && now - lastSetAt > 30 * 60_000 ? lastSetAt : now;
  return Math.max(1, Math.round((end - startedAt) / 60_000));
}

export const MAX_KG = 400;

/** Sube o baja por las mancuernas del usuario; sin lista, de `step` en `step` kilos. */
export function nextWeight(kg: number | null, dir: 1 | -1, dumbbells: number[], step = 0.5): number {
  const now = kg ?? 0;
  if (dumbbells.length === 0) return Math.min(MAX_KG, Math.max(0, now + dir * step));
  const options = dir === 1 ? dumbbells.filter((d) => d > now) : dumbbells.filter((d) => d < now);
  return (dir === 1 ? options[0] : options[options.length - 1]) ?? now;
}
