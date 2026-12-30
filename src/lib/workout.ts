import { useSyncExternalStore } from 'react';
import { live } from '../../modules/entreno-en-curso';
import { activeSession, getProfile, hiitRun, lastSets, saveHiitRun, saveSet, setsOf, subscribe, type Session } from './db';
import { exerciseById, type Exercise } from './exercises';
import { pauseRun, resumeRun } from './hiit';
import { addTime, hiitSegments, nextTurn, restFor, strengthSegments, turnLabel, type Load, type Rest } from './live';
import { advise } from './loads';
import { setsFor } from './plan';
import { isStrength, programOf, routineExercises } from './programs';

// Lo que la sesión y la pantalla de bloqueo comparten: descanso, ejercicio a la vista y carga elegida. Vive aquí y no en
// las pantallas porque los botones de la notificación funcionan sin que React dibuje. Las series y el HIIT están en db.ts.

let rest: Rest | null = null;
let current: string | undefined;
let jump = false;
const picks = new Map<string, Load>();
const listeners = new Set<() => void>();
const listen = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
const keyOf = (s: Session, e: Exercise) => `${s.id}/${e.id}`;

export function setRest(next: Rest | null) {
  rest = next;
  listeners.forEach((l) => l());
  syncLive();
}
export const startRest = (s: Session, seconds: number) => setRest(restFor(seconds, s.id));
export function useRest(s: Session | null): Rest | null {
  const r = useSyncExternalStore(listen, () => rest, () => rest);
  return s && r?.session === s.id ? r : null;
}

export function setCurrent(exerciseId: string) {
  current = exerciseId;
  syncLive();
}

/** Peso y repeticiones para la próxima serie: lo elegido, lo de la serie anterior o lo sugerido. */
export function chosen(s: Session, e: Exercise): Load {
  const p = getProfile();
  // Manda el lugar de esta sesión: en el gimnasio no valen las mancuernas de casa.
  const here = { ...p, place: programOf(s.plan, p.level).place };
  return picks.get(keyOf(s, e)) ?? setsOf(s.id).filter((r) => r.exercise_id === e.id).at(-1) ?? advise(e, lastSets(e.id, s.id), here, s.adapted === 1);
}
export function pick(s: Session, e: Exercise, load: Load) {
  picks.set(keyOf(s, e), load);
  syncLive();
}

/** Guarda una serie y, si está activado, empieza el descanso. Desde la app y desde la notificación. */
export function markSet(s: Session, e: Exercise, setNo: number, load: Load) {
  current = e.id;
  saveSet(s.id, e.id, setNo, load.reps, load.kg);
  if (getProfile().prefs.autoRest) startRest(s, e.restSec);
}

export function sessionPlan(s: Session): { exercise: Exercise; sets: number }[] {
  if (!isStrength(s.kind)) return [];
  const { level } = getProfile();
  return routineExercises(s.kind, programOf(s.plan, level)).map((exercise) => ({ exercise, sets: setsFor(exercise, level, s.adapted === 1) }));
}
const turnOf = (s: Session) => nextTurn(sessionPlan(s), setsOf(s.id), current);

/** Si se marcó una serie desde el bloqueo, el ejercicio que toca al volver a la app. Solo una vez. */
export function takeJump(s: Session): string | undefined {
  if (!jump) return undefined;
  jump = false;
  return turnOf(s)?.exercise.id;
}

/** El aviso de fin de descanso para la web, o null si no hace falta. */
export function restNotice() {
  const s = activeSession();
  if (!s || !rest || rest.session !== s.id || rest.muted || rest.endsAt <= Date.now()) return null;
  const turn = turnOf(s);
  return { title: 'Descanso terminado', body: turn ? turnLabel(turn) : 'Ábrelo para terminar', url: '/sesion', tag: 'descanso', date: new Date(rest.endsAt) };
}

// --- Pantalla de bloqueo de Android ---
function segments() {
  const s = activeSession();
  if (s?.kind === 'hiit') return hiitSegments(hiitRun(s));
  if (!s || !isStrength(s.kind)) return null;
  const turn = turnOf(s);
  return strengthSegments(turn, turn && chosen(s, turn.exercise), rest?.session === s.id && rest.endsAt > Date.now() ? rest : null);
}

let sent = '';
/** Pone la notificación al día. `force`: aunque no haya cambios, por si Android la quitó. Nunca falla: es un extra. */
export function syncLive(force = false) {
  if (!live) return;
  try {
    const list = segments();
    const { haptics } = getProfile().prefs;
    const state = JSON.stringify([list, haptics]);
    if (state === sent && !force) return;
    sent = state;
    if (list) live.show(list, haptics);
    else live.hide();
  } catch (e) {
    console.warn('No se pudo actualizar la pantalla de bloqueo', e);
  }
}

const DOUBLE_TAP_MS = 1500;
/** Un botón de la notificación. Los id los pone live.ts. */
function act(id: string) {
  const s = activeSession();
  if (!s) return;
  const [what, exerciseId, set] = id.split('/');
  const now = Date.now();
  if (what === 'pausar') saveHiitRun(pauseRun(hiitRun(s), now));
  if (what === 'seguir') saveHiitRun(resumeRun(hiitRun(s), now));
  if (what === 'mas15' && rest && rest.endsAt > now) setRest(addTime(rest));
  if (what === 'saltar') setRest(null);
  if (what === 'hecha') {
    const e = sessionPlan(s).find((x) => x.exercise.id === exerciseId)?.exercise ?? exerciseById(exerciseId);
    const done = setsOf(s.id);
    // Un segundo toque muy seguido es el mismo gesto, aunque el botón ya sea el de la serie siguiente.
    if (!e || done.some((r) => (r.exercise_id === e.id && r.set_no === Number(set)) || now - r.done_at < DOUBLE_TAP_MS)) return;
    jump = true;
    markSet(s, e, Number(set), chosen(s, e));
  }
}

if (live) {
  subscribe(() => syncLive());
  live.addListener('onAction', ({ id }) => {
    try {
      act(id);
    } catch (e) {
      console.error(e);
    }
    syncLive(true);
  });
}
