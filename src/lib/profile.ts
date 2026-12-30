import type { DayKey } from './dates.ts';
import { healthyRange } from './goals.ts';
import type { MuscleId } from './exercises.ts';
import type { HiitVariant } from './hiit.ts';
import type { Focus, Place } from './programs.ts';

export type Level = 'principiante' | 'intermedio' | 'avanzado';

export type Reminders = {
  on: boolean;
  training: { on: boolean; time: string };
  walk: { on: boolean; time: string };
  /** weekday: 0 = domingo, como Date.getDay(). */
  weight: { on: boolean; time: string; weekday: number };
  meals: { on: boolean; times: string[] };
  water: { on: boolean; times: string[] };
};

export type Profile = {
  onboarded: boolean;
  name: string;
  startKg: number;
  goalKg: number;
  heightCm: number;
  /** De aquí sale la edad. null en los perfiles anteriores a la 1.3, hasta que la escriban. */
  born: DayKey | null;
  level: Level;
  focus: Focus;
  place: Place;
  /** Músculos que quiere ver crecer más, hasta dos: suman ejercicios a las Rutinas A y B. */
  priorities: MuscleId[];
  /** HIIT sin equipo. `joints`: molestias en rodillas, cadera o tobillos. `variant` no se elige: la calcula getProfile. */
  hiit: { on: boolean; joints: boolean; jumps: boolean; variant: HiitVariant };
  /** Las de casa. En el gimnasio no se usan. */
  dumbbells: number[];
  /** Gimnasio: lo que pesa la barra sola y de cuánto en cuánto suben las máquinas. */
  barKg: number;
  machineStep: number;
  /** Peso inicial elegido, por ejercicio. Sin él se sugiere uno (loads.ts). */
  startLoads: Record<string, number>;
  /** Las metas se calculan solas (goals.ts). Si es false, valen las escritas a mano. */
  autoGoals: boolean;
  proteinMin: number;
  proteinMax: number;
  waterMl: number;
  /** Texto libre informado por el usuario. La app nunca lo interpreta. */
  medication: string;
  programStart: string;
  /** Lo que ya toma. `scoopG`: proteína por medida; `scoops`: medidas al día. */
  supplements: { powder: boolean; scoopG: number; scoops: number; creatine: boolean; creatineG: number };
  prefs: { haptics: boolean; keepAwake: boolean; autoRest: boolean; /** Solo en la web. */ restAlert: boolean };
  reminders: Reminders;
};

export const defaultProfile = (today: string): Profile => ({
  onboarded: false,
  name: '',
  startKg: 80,
  goalKg: 72,
  heightCm: 170,
  born: null,
  level: 'principiante',
  focus: 'recomponer',
  place: 'casa',
  priorities: [],
  hiit: { on: false, joints: false, jumps: false, variant: 'suave' },
  dumbbells: [],
  barKg: 20,
  machineStep: 5,
  startLoads: {},
  autoGoals: true,
  proteinMin: 130,
  proteinMax: 150,
  waterMl: 2500,
  medication: '',
  programStart: today,
  supplements: { powder: false, scoopG: 24, scoops: 1, creatine: false, creatineG: 5 },
  prefs: { haptics: true, keepAwake: true, autoRest: true, restAlert: false },
  reminders: {
    on: false,
    training: { on: true, time: '18:30' },
    walk: { on: true, time: '18:30' },
    weight: { on: true, time: '07:30', weekday: 1 },
    meals: { on: true, times: ['08:30', '13:00', '20:00'] },
    water: { on: true, times: ['10:30', '15:30', '18:00'] },
  },
});

/** Acepta coma o punto decimal. Devuelve null si no es un número simple. */
export function parseDecimal(text: string): number | null {
  const t = text.trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : null;
}

/** "5, 7.5, 10" o "5 7,5 10" -> [5, 7.5, 10]. null si algo no es válido. */
export function parseDumbbells(text: string): number[] | null {
  const parts = text.trim().split(/[;\s]+|,\s+/).map((p) => p.replace(/,$/, '')).filter(Boolean);
  const nums = parts.map(parseDecimal);
  if (nums.some((n) => n === null || n <= 0 || n > 100)) return null;
  return [...new Set(nums as number[])].sort((a, b) => a - b);
}

export type ProfileForm = Record<'name' | 'age' | 'startKg' | 'goalKg' | 'heightCm' | 'dumbbells' | 'barKg' | 'machineStep' | 'proteinMin' | 'proteinMax' | 'waterL' | 'medication', string>;

/** Al empezar, los datos personales van vacíos: un valor de ejemplo daría metas de otra persona. */
export const formFromProfile = (p: Profile, age: number | null): ProfileForm => ({
  name: p.name,
  age: age === null ? '' : String(age),
  startKg: p.onboarded ? fmt(p.startKg) : '',
  goalKg: p.onboarded ? fmt(p.goalKg) : '',
  heightCm: p.onboarded ? fmt(p.heightCm) : '',
  dumbbells: p.dumbbells.map((d) => fmt(d, 2)).join('  '),
  barKg: fmt(p.barKg, 2),
  machineStep: fmt(p.machineStep, 2),
  proteinMin: fmt(p.proteinMin),
  proteinMax: fmt(p.proteinMax),
  waterL: fmt(p.waterMl / 1000, 2),
  medication: p.medication,
});

export type FormErrors = Partial<Record<keyof ProfileForm, string>>;

/**
 * `lose`: el plan elegido es para bajar de peso, así que el objetivo debe ser menor.
 * Solo se revisa y se guarda lo que se pregunta: mancuernas en casa, barra y máquinas en el gimnasio, y las metas si son a mano.
 */
export function validateProfile(f: ProfileForm, { lose, place, auto }: { lose: boolean; place: Place; auto: boolean }): { errors: FormErrors; values: Partial<Profile>; age: number } {
  const errors: FormErrors = {};
  const num = (key: keyof ProfileForm, min: number, max: number, unit: string) => {
    const n = parseDecimal(f[key]);
    if (n === null || n < min || n > max) errors[key] = `Escribe un valor entre ${fmt(min)} y ${fmt(max)} ${unit}.`;
    return n ?? 0;
  };
  const age = num('age', 18, 100, 'años');
  if (!errors.age && !Number.isInteger(age)) errors.age = 'Escribe tu edad en años cumplidos.';
  const startKg = num('startKg', 40, 300, 'kg');
  const goalKg = num('goalKg', 40, 300, 'kg');
  const heightCm = num('heightCm', 120, 230, 'cm');
  const gear: Partial<Profile> = {};
  if (place === 'casa') {
    const dumbbells = parseDumbbells(f.dumbbells);
    if (dumbbells) gear.dumbbells = dumbbells;
    else errors.dumbbells = 'Escribe los pesos en kg separados por espacios. Ejemplo: 5 7,5 10';
  } else if (place === 'gym') {
    gear.barKg = num('barKg', 5, 30, 'kg');
    gear.machineStep = num('machineStep', 0.5, 25, 'kg');
  }
  const goals: Partial<Profile> = {};
  if (!auto) {
    goals.proteinMin = num('proteinMin', 40, 300, 'g');
    goals.proteinMax = num('proteinMax', 40, 300, 'g');
    goals.waterMl = Math.round(num('waterL', 1, 5, 'litros') * 1000);
    if (!errors.proteinMax && !errors.proteinMin && goals.proteinMax < goals.proteinMin) errors.proteinMax = 'El máximo no puede ser menor que el mínimo.';
  }
  if (lose && !errors.goalKg && !errors.startKg && goalKg >= startKg) errors.goalKg = 'El objetivo debe ser menor que el peso inicial.';
  if (!errors.goalKg && !errors.heightCm) {
    const [healthyMin] = healthyRange(heightCm);
    if (goalKg < healthyMin) errors.goalKg = `Para tu estatura, elige ${healthyMin} kg o más.`;
  }
  return {
    errors,
    age,
    values: { name: f.name.trim(), startKg, goalKg, heightCm, autoGoals: auto, ...gear, ...goals, medication: f.medication.trim() },
  };
}

/** Número en español: 97.5 -> "97,5" */
export function fmt(n: number, decimals = 1): string {
  return String(Number(n.toFixed(decimals))).replace('.', ',');
}
