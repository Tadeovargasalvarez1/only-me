import type { Focus, Place } from './programs.ts';
import { FOCUS } from './programs.ts';
import type { Level, Profile } from './profile.ts';

export type HiitVariant = 'suave' | 'media' | 'fuerte';
export type HiitOptions = { variant: HiitVariant; joints: boolean; jumps: boolean };

/** Segundos de trabajo y de descanso, y vueltas a los 4 ejercicios. */
export const HIIT: Record<HiitVariant, { work: number; rest: number; rounds: number; effort: string }> = {
  suave: { work: 30, rest: 60, rounds: 2, effort: 'Ve a un ritmo en el que aún puedas decir frases cortas.' },
  media: { work: 30, rest: 30, rounds: 3, effort: 'Ve a un ritmo en el que te cueste hablar.' },
  fuerte: { work: 40, rest: 20, rounds: 4, effort: 'Ve a un ritmo en el que te cueste hablar.' },
};
const WARMUP_S = 180, COOLDOWN_S = 120;
const MARCH = 'marcha-rodillas';

export const hiitAvailable = ({ place, focus }: { place?: Place; focus: Focus }) => place === 'libre' && focus !== 'salud';
export const usesHiit = (p: { focus: Focus; place?: Place; hiit?: Profile['hiit'] }) => !!p.hiit?.on && hiitAvailable(p);

/** Los cortes de IMC y edad son un criterio prudente propio, no salen de un estudio. */
export function variantFor({ level, kg, heightCm, age, joints }: { level: Level; kg: number; heightCm: number; age: number | null; joints: boolean }): HiitVariant {
  if (level === 'principiante' || joints || age === null || age >= 65 || kg / (heightCm / 100) ** 2 >= 30) return 'suave';
  return level === 'avanzado' ? 'fuerte' : 'media';
}

export function hiitExercises({ variant, joints, jumps }: HiitOptions): string[] {
  if (variant === 'suave') return [MARCH, joints ? 'puente-gluteo' : 'sentarse-pararse', 'boxeo-aire', 'flexion-pared'];
  const jump = jumps && !joints;
  return [jump ? 'saltos-tijera' : 'paso-lateral', jump ? 'sentadilla-salto' : 'sentadilla-libre', 'escaladores', 'flexion-inclinada'];
}

/** En los descansos, `exercise` es el que viene después. */
export type HiitStep = { phase: 'calentamiento' | 'trabajo' | 'descanso' | 'calma'; exercise: string; seconds: number; round: number };

const roundsOf = (variant: HiitVariant, adapted: boolean) => HIIT[variant].rounds - (adapted ? 1 : 0);

export function hiitSteps(options: HiitOptions, adapted: boolean): HiitStep[] {
  const { work, rest } = HIIT[options.variant];
  const ids = hiitExercises(options);
  const all = Array.from({ length: roundsOf(options.variant, adapted) }, () => ids).flat();
  return [
    { phase: 'calentamiento', exercise: MARCH, seconds: WARMUP_S, round: 1 },
    ...all.flatMap((exercise, i): HiitStep[] => {
      const round = Math.floor(i / ids.length) + 1;
      return [{ phase: 'trabajo', exercise, seconds: work, round }, { phase: 'descanso', exercise: all[i + 1] ?? MARCH, seconds: rest, round }];
    }),
    { phase: 'calma', exercise: MARCH, seconds: COOLDOWN_S, round: roundsOf(options.variant, adapted) },
  ];
}

export const totalSeconds = (steps: HiitStep[]) => steps.reduce((n, s) => n + s.seconds, 0);
export const hiitMinutes = (variant: HiitVariant, adapted = false) => Math.round(totalSeconds(hiitSteps({ variant, joints: false, jumps: false }, adapted)) / 60);

/** Días de la semana (0 = domingo) en los que el HIIT sustituye a la caminata. */
export function hiitDays(focus: Focus, level: Level): number[] {
  const walks = FOCUS[focus].week.flatMap((d, i) => (Array.isArray(d) ? [i] : []));
  // Al bajar de peso, el gasto de las caminatas importa: se cambia solo una.
  return level === 'principiante' || focus === 'grasa' || walks.length === 1 ? walks.slice(0, 1) : [walks[0], walks[walks.length - 1]];
}

/** Sesión en curso. Todo sale de la hora de inicio, así sigue exacta con el teléfono bloqueado. */
export type HiitRun = { session: number; options: HiitOptions; adapted: boolean; startedAt: number; pausedAt: number | null };

export const elapsedOf = (run: HiitRun, now: number) => Math.max(0, ((run.pausedAt ?? now) - run.startedAt) / 1000);
export const pauseRun = (run: HiitRun, now: number): HiitRun => (run.pausedAt === null ? { ...run, pausedAt: now } : run);
export const resumeRun = (run: HiitRun, now: number): HiitRun => (run.pausedAt === null ? run : { ...run, startedAt: run.startedAt + now - run.pausedAt, pausedAt: null });

/** En qué intervalo va y cuántos segundos le quedan. null: terminó. */
export function positionAt(steps: HiitStep[], elapsed: number): { index: number; step: HiitStep; left: number } | null {
  let end = 0;
  for (const [index, step] of steps.entries()) {
    end += step.seconds;
    if (elapsed < end) return { index, step, left: end - elapsed };
  }
  return null;
}

/** Minutos hechos. Una sesión olvidada no pasa de su duración. */
export const runMinutes = (run: HiitRun, now: number) =>
  Math.max(1, Math.round(Math.min(elapsedOf(run, now), totalSeconds(hiitSteps(run.options, run.adapted))) / 60));

export const HIIT_REST_MS = 48 * 3_600_000;

export const HIIT_SOURCES = [
  { title: 'HIIT y ejercicio continuo en sobrepeso y obesidad, revisión de 2017', url: 'https://pubmed.ncbi.nlm.nih.gov/28401638/' },
  { title: 'Cuántas veces por semana, Consejo Americano de Ejercicio, 2025', url: 'https://www.acefitness.org/continuing-education/certified/june-2025/8891/ask-ace-how-to-maximize-your-high-intensity-interval-training-workouts/' },
  { title: 'Descansos para quien empieza, Equinox, 2026', url: 'https://www.equinox.com/articles/2026/09/hiit-benefits-protocol' },
];
