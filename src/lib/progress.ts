import type { DayKey } from './dates.ts';
import { fmt } from './profile.ts';

export type Point = { date: DayKey; value: number };

/** Fracción recorrida entre el peso inicial y el objetivo, de 0 a 1. Sirve para bajar y para subir. */
export function progressFraction(start: number, goal: number, current: number): number {
  if (start === goal) return 1;
  return Math.min(1, Math.max(0, (start - current) / (start - goal)));
}

/** Kilos que faltan para el objetivo, en la dirección que toque. Cero o menos: cumplido. */
export const kgLeft = (start: number, goal: number, current: number) => (goal > start ? goal - current : current - goal);

/** Resumen del cambio de peso para la pantalla Progreso. */
export function weightSummary(start: number, goal: number, current: number): string {
  const change = current - start;
  if (goal === start) return change === 0 ? 'Mismo peso que al inicio.' : `Has ${change < 0 ? 'bajado' : 'subido'} ${fmt(Math.abs(change))} kg desde el inicio.`;
  if (change === 0) return 'Mismo peso que al inicio.';
  const gaining = goal > start;
  if (change > 0 === gaining) return `Has ${gaining ? 'subido' : 'bajado'} ${fmt(Math.abs(change))} kg, el ${Math.round(progressFraction(start, goal, current) * 100)} % del camino.`;
  return `Estás ${fmt(Math.abs(change))} kg por ${gaining ? 'debajo' : 'encima'} del inicio. Es normal que varíe: mira la tendencia de varias semanas.`;
}

export type Milestone = { id: string; title: string; date: DayKey | null };

export function milestones(input: {
  startKg: number;
  goalKg: number;
  weights: Point[];
  /** Fechas de sesiones completadas, en orden ascendente. */
  strength: DayKey[];
  walks: DayKey[];
  proteinDays: DayKey[];
  waterDays: DayKey[];
}): Milestone[] {
  const { startKg, goalKg, weights } = input;
  const span = startKg - goalKg;
  const targets = [...new Set([0.25, 0.5, 0.75].map((f) => Math.round(startKg - span * f)))].filter((t) => t > Math.min(startKg, goalKg) && t < Math.max(startKg, goalKg));
  const reached = (kg: number) => weights.find((w) => (span < 0 ? w.value >= kg : w.value <= kg))?.date ?? null;
  const nth = (list: DayKey[], n: number) => list[n - 1] ?? null;
  return [
    { id: 'fuerza-1', title: 'Primer entrenamiento de fuerza', date: nth(input.strength, 1) },
    { id: 'caminata-1', title: 'Primera caminata', date: nth(input.walks, 1) },
    { id: 'proteina-7', title: '7 días cumpliendo la proteína', date: nth(input.proteinDays, 7) },
    { id: 'agua-7', title: '7 días cumpliendo el agua', date: nth(input.waterDays, 7) },
    { id: 'fuerza-10', title: '10 entrenamientos de fuerza', date: nth(input.strength, 10) },
    ...targets.map((kg) => ({ id: `peso-${kg}`, title: `Llegar a ${fmt(kg)} kg`, date: reached(kg) })),
    { id: 'fuerza-25', title: '25 entrenamientos de fuerza', date: nth(input.strength, 25) },
    ...(span === 0 ? [] : [{ id: 'objetivo', title: `Objetivo: ${fmt(goalKg)} kg`, date: reached(goalKg) }]),
  ];
}
