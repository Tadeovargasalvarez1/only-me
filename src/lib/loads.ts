import type { Exercise } from './exercises.ts';
import { referenceKg } from './goals.ts';
import { MAX_KG, nextWeight, setsFor } from './plan.ts';
import { fmt, parseDecimal, type Profile } from './profile.ts';
import { routineExercises, type Focus } from './programs.ts';

export type LoadProfile = Pick<Profile, 'startKg' | 'heightCm' | 'level' | 'place' | 'dumbbells' | 'barKg' | 'machineStep' | 'startLoads'>;

const BAR = ['sentadilla-barra', 'peso-muerto', 'hip-thrust', 'press-banca'];
const MACHINE = ['prensa', 'curl-femoral', 'extension-cuadriceps', 'triceps-polea', 'jalon-pecho', 'remo-polea', 'curl-femoral-sentado'];

// Parte del peso corporal con la que empieza un principiante. Son valores prudentes elegidos para
// la app, no salen de un estudio: sirven para la primera serie, y desde ahí mandan los registros.
const FIRST: Record<string, number> = {
  prensa: 0.5, 'jalon-pecho': 0.3, 'remo-polea': 0.3, 'extension-cuadriceps': 0.2, 'curl-femoral': 0.15, 'curl-femoral-sentado': 0.15, 'triceps-polea': 0.13,
  'sentadilla-goblet': 0.13, 'remo-mancuerna': 0.13, 'peso-muerto-rumano': 0.13, pullover: 0.1, 'press-suelo': 0.08, 'press-inclinado': 0.08, 'extension-triceps': 0.08,
  'press-hombros': 0.07, 'curl-biceps': 0.07, 'curl-martillo': 0.07, 'zancada-atras': 0.05, 'sentadilla-bulgara': 0.05, aperturas: 0.05, 'curl-inclinado': 0.05, 'elevaciones-laterales': 0.04, pajaros: 0.04,
};

const isMachine = (e: Exercise) => MACHINE.includes(e.id);
const stepFor = (e: Exercise, p: LoadProfile) => (p.place !== 'gym' ? 1 : isMachine(e) ? p.machineStep : 2.5);
/** Las mancuernas del usuario son las de su casa: en el gimnasio hay de todas. */
const owned = (p: LoadProfile) => (p.place === 'gym' ? [] : p.dumbbells);

export const changeLoad = (e: Exercise, kg: number | null, dir: 1 | -1, p: LoadProfile) => nextWeight(kg, dir, owned(p), stepFor(e, p));

/** Peso para la primera vez: el que eligió el usuario o, si empieza de cero, uno prudente. */
export function startLoad(e: Exercise, p: LoadProfile): number | null {
  if (!e.usesWeight) return null;
  if (p.startLoads[e.id] !== undefined) return p.startLoads[e.id];
  // Quien ya entrena conoce sus pesos: una cifra inventada solo estorbaría.
  if (p.level !== 'principiante') return null;
  if (BAR.includes(e.id)) return p.barKg;
  const target = FIRST[e.id] * referenceKg(p.startKg, p.heightCm);
  const list = owned(p);
  if (list.length) return list.filter((d) => d <= target).pop() ?? list[0];
  const step = stepFor(e, p);
  return Math.max(step, Math.floor(target / step) * step);
}

export type Advice = { kind: 'inicio' | 'sube' | 'igual' | 'baja'; kg: number | null; reps: number; text: string };

/**
 * Qué hacer hoy según la última sesión con este ejercicio. Sube al completar todas las series con el máximo
 * de repeticiones; si el salto pasa del 10 %, pide dos más. Baja si ninguna serie se acercó al mínimo.
 */
export function advise(e: Exercise, last: { kg: number | null; reps: number }[], p: LoadProfile, easy = false): Advice {
  const planned = setsFor(e, p.level, false);
  const best = Math.max(0, ...last.map((s) => s.reps));
  if (!e.usesWeight) {
    if (!last.length) return { kind: 'inicio', kg: null, reps: e.repsMin, text: '' };
    const full = last.length >= planned && last.every((s) => s.reps >= e.repsMax);
    return { kind: 'igual', kg: null, reps: best, text: full && !easy ? `Ya haces ${e.repsMax}${e.unit === 'seg' ? ' segundos' : ''} en todas las series. ${e.unit === 'seg' ? 'Suma 5 segundos.' : 'Suma una repetición o baja más despacio.'}` : '' };
  }
  const weighted = last.filter((s) => s.kg !== null);
  if (!weighted.length) {
    const kg = startLoad(e, p);
    const text = kg === null ? 'Anota el peso que ya usas. Desde la próxima sesión te diré cuándo subirlo.'
      : p.startLoads[e.id] !== undefined ? `Tu peso inicial. Termina cada serie pudiendo hacer 2 o 3 repeticiones más.`
      : `Prueba con ${fmt(kg, 2)} kg${BAR.includes(e.id) ? ', la barra sola' : ''}. Si al terminar podrías hacer más de 4 repeticiones extra, sube; si pierdes la técnica, baja.`;
    return { kind: 'inicio', kg, reps: e.repsMin, text };
  }
  const kg = Math.max(...weighted.map((s) => s.kg!));
  const top = weighted.filter((s) => s.kg === kg);
  const reps = Math.max(...top.map((s) => s.reps));
  if (easy) return { kind: 'igual', kg, reps: Math.min(reps, e.repsMin), text: `Hoy, sin subir: usa ${fmt(kg, 2)} kg o menos.` };
  const down = changeLoad(e, kg, -1, p);
  if (down > 0 && down < kg && top.every((s) => s.reps < e.repsMin - 2)) return { kind: 'baja', kg: down, reps: e.repsMin, text: `La última vez costó demasiado. Baja a ${fmt(down, 2)} kg y cuida la técnica.` };
  const up = changeLoad(e, kg, 1, p);
  if (up <= kg) return { kind: 'igual', kg, reps, text: `${fmt(kg, 2)} kg es lo más pesado que tienes. Suma repeticiones o baja más despacio.` };
  const goal = up > kg * 1.1 ? e.repsMax + 2 : e.repsMax;
  if (top.length >= planned && top.every((s) => s.reps >= goal)) return { kind: 'sube', kg: up, reps: e.repsMin, text: `Hiciste ${goal} o más en todas las series con ${fmt(kg, 2)} kg. Sube a ${fmt(up, 2)} kg.` };
  return { kind: 'igual', kg, reps, text: `Repite ${fmt(kg, 2)} kg. Cuando hagas ${goal} repeticiones en las ${planned} series, sube a ${fmt(up, 2)} kg.` };
}

/** Ejercicios con peso de las Rutinas A y B, sin repetir. */
export function weightedExercises(p: Pick<Profile, 'place' | 'level'> & { focus: Focus; priorities?: Profile['priorities'] }): Exercise[] {
  const list = [...routineExercises('A', p), ...routineExercises('B', p)].filter((e) => e.usesWeight);
  return list.filter((e, i) => list.findIndex((x) => x.id === e.id) === i);
}

export function loadError(text: string): string | undefined {
  const kg = parseDecimal(text);
  return text.trim() !== '' && (kg === null || kg > MAX_KG) ? `Escribe un peso entre 0 y ${MAX_KG} kg.` : undefined;
}

/** Aplica lo que se escribió; un campo vacío vuelve al peso sugerido. null si hay algún error. */
export function mergeLoads(saved: Record<string, number>, texts: Record<string, string>): Record<string, number> | null {
  const out = { ...saved };
  for (const [id, text] of Object.entries(texts)) {
    if (loadError(text)) return null;
    const kg = parseDecimal(text);
    if (kg === null) delete out[id];
    else out[id] = kg;
  }
  return out;
}
