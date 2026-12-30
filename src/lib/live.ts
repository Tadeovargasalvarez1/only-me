import { clock } from './dates.ts';
import { exerciseById, type Exercise } from './exercises.ts';
import { elapsedOf, hiitSteps, positionAt, type HiitRun } from './hiit.ts';
import { fmt } from './profile.ts';

// Qué dicen la notificación de Android y el aviso de fin de descanso del iPhone. Solo calcula: quien guarda y envía es workout.ts.

/** Un momento del entrenamiento. Con `until` (hora en ms) hay cuenta atrás y, al llegar, Android pasa solo al siguiente. */
export type Segment = { until: number | null; title: string; text: string; actions: { id: string; label: string }[] };
/** `muted`: ya no hace falta avisar, porque la app está a la vista. */
export type Rest = { endsAt: number; total: number; session?: number; muted?: boolean };
export type Load = { reps: number; kg: number | null };
export type Turn = { exercise: Exercise; set: number; total: number };

export const restFor = (seconds: number, session?: number): Rest => ({ endsAt: Date.now() + seconds * 1000, total: seconds, session });
export const addTime = (r: Rest): Rest => ({ ...r, endsAt: r.endsAt + 15_000, total: r.total + 15, muted: false });

/** La serie que toca: del ejercicio a la vista o, si está completo, del siguiente con series pendientes. null: todo hecho. */
export function nextTurn(plan: { exercise: Exercise; sets: number }[], done: { exercise_id: string; set_no: number }[], current?: string): Turn | null {
  const from = Math.max(0, plan.findIndex((x) => x.exercise.id === current));
  for (const { exercise, sets } of [...plan.slice(from), ...plan.slice(0, from)]) {
    for (let set = 1; set <= sets; set++) if (!done.some((d) => d.exercise_id === exercise.id && d.set_no === set)) return { exercise, set, total: sets };
  }
  return null;
}

export const turnLabel = (t: Turn) => `${t.exercise.name}, serie ${t.set} de ${t.total}`;

export function strengthSegments(turn: Turn | null, load: Load | null, rest: Rest | null): Segment[] {
  if (!turn || !load) return [{ until: null, title: 'Entrenamiento listo', text: 'Ábrelo para terminar', actions: [] }];
  const { exercise: e, set, total } = turn;
  const amount = `${load.reps} ${e.unit === 'seg' ? 'segundos' : 'repeticiones'}${e.perSide ? ` ${e.perSide}` : ''}${load.kg !== null ? ` con ${fmt(load.kg, 2)} kg` : ''}`;
  const work: Segment = { until: null, title: e.name, text: `Serie ${set} de ${total} · ${amount}`, actions: [{ id: `hecha/${e.id}/${set}`, label: 'Hecha' }] };
  if (!rest) return [work];
  return [{ until: rest.endsAt, title: 'Descanso', text: `Después: ${turnLabel(turn)}`, actions: [{ id: 'mas15', label: '+15 s' }, { id: 'saltar', label: 'Saltar' }] }, work];
}

const nameOf = (id: string) => exerciseById(id)!.name;

/** Todos los intervalos con su hora de fin: en segundo plano, Android detiene los temporizadores de JavaScript. */
export function hiitSegments(run: HiitRun): Segment[] {
  const steps = hiitSteps(run.options, run.adapted);
  const rounds = steps[steps.length - 1].round;
  const done: Segment = { until: null, title: 'HIIT completo', text: 'Ábrelo para terminar', actions: [] };
  const label = (i: number) => {
    const { phase, exercise, round } = steps[i];
    if (phase === 'calentamiento') return { title: 'Calentamiento', text: `Marcha suave. Después: ${nameOf(steps[i + 1].exercise)}` };
    if (phase === 'trabajo') return { title: nameOf(exercise), text: `Vuelta ${round} de ${rounds}` };
    if (phase === 'descanso') return { title: 'Descanso', text: steps[i + 1].phase === 'trabajo' ? `Sigue: ${nameOf(exercise)}` : 'Sigue: marcha suave' };
    return { title: 'Vuelta a la calma', text: 'Marcha suave en el sitio' };
  };
  if (run.pausedAt !== null) {
    const at = positionAt(steps, elapsedOf(run, run.pausedAt));
    return at ? [{ until: null, title: 'En pausa', text: `${label(at.index).title}, quedan ${clock(Math.ceil(at.left))}`, actions: [{ id: 'seguir', label: 'Seguir' }] }] : [done];
  }
  let until = run.startedAt;
  return [...steps.map((s, i): Segment => ({ until: (until += s.seconds * 1000), ...label(i), actions: [{ id: 'pausar', label: 'Pausar' }] })), done];
}
