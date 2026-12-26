import type { Place } from './programs.ts';

export type LadderKind = 'sube' | 'piramide' | 'baja';

export const LADDERS: { id: LadderKind; label: string; hint: string }[] = [
  { id: 'sube', label: 'Sube', hint: 'Una repetición más en cada escalón. La mejor para empezar.' },
  { id: 'piramide', label: 'Sube y baja', hint: 'Subes hasta arriba y vuelves a bajar. Más repeticiones en total.' },
  { id: 'baja', label: 'Baja', hint: 'Empiezas por lo difícil y cada escalón es más fácil.' },
];

/** Van bien en escalera: se empiezan y se dejan al instante, sin cargar nada. */
const LADDER_IDS = ['flexion', 'flexion-inclinada', 'flexion-pared', 'flexion-declinada', 'remo-mesa', 'dominadas', 'sentadilla-libre', 'puente-gluteo', 'crunch'];
export const ladderExercises = (place: Place) => LADDER_IDS.filter((id) => id !== 'dominadas' || place === 'gym');

export const RUNG_REST = 20;
export const ROUND_REST = 120;

/**
 * Escalones según las repeticiones que hace seguidas con buena técnica. El más alto es la mitad de ese máximo,
 * para acumular repeticiones sin llegar al fallo. Es una pauta de entrenadores, no sale de un estudio.
 */
export function ladderFor(max: number, kind: LadderKind): { rungs: number[]; rounds: number; total: number } {
  const top = Math.min(10, Math.max(1, Math.round(max / 2)));
  const up = Array.from({ length: top }, (_, i) => i + 1);
  const down = [...up].reverse();
  const rungs = kind === 'sube' ? up : kind === 'baja' ? down : [...up, ...down.slice(1)];
  const rounds = kind === 'piramide' ? 2 : 3;
  return { rungs, rounds, total: rounds * rungs.reduce((n, r) => n + r, 0) };
}
