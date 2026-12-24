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
  level: Level;
  focus: Focus;
  place: Place;
  dumbbells: number[];
  proteinMin: number;
  proteinMax: number;
  waterMl: number;
  /** Texto libre informado por el usuario. La app nunca lo interpreta. */
  medication: string;
  programStart: string;
  prefs: { haptics: boolean; keepAwake: boolean; autoRest: boolean };
  reminders: Reminders;
};

export const defaultProfile = (today: string): Profile => ({
  onboarded: false,
  name: '',
  startKg: 80,
  goalKg: 72,
  heightCm: 170,
  level: 'principiante',
  focus: 'recomponer',
  place: 'casa',
  dumbbells: [],
  proteinMin: 130,
  proteinMax: 150,
  waterMl: 2500,
  medication: '',
  programStart: today,
  prefs: { haptics: true, keepAwake: true, autoRest: true },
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

export type ProfileForm = Record<'name' | 'startKg' | 'goalKg' | 'heightCm' | 'dumbbells' | 'proteinMin' | 'proteinMax' | 'waterL' | 'medication', string>;

export const formFromProfile = (p: Profile): ProfileForm => ({
  name: p.name,
  startKg: fmt(p.startKg),
  goalKg: fmt(p.goalKg),
  heightCm: fmt(p.heightCm),
  dumbbells: p.dumbbells.map(fmt).join('  '),
  proteinMin: fmt(p.proteinMin),
  proteinMax: fmt(p.proteinMax),
  waterL: fmt(p.waterMl / 1000),
  medication: p.medication,
});

export type FormErrors = Partial<Record<keyof ProfileForm, string>>;

/** `lose`: el plan elegido es para bajar de peso, así que el objetivo debe ser menor. */
export function validateProfile(f: ProfileForm, lose = true): { errors: FormErrors; values: Partial<Profile> } {
  const errors: FormErrors = {};
  const num = (key: keyof ProfileForm, min: number, max: number, unit: string) => {
    const n = parseDecimal(f[key]);
    if (n === null || n < min || n > max) errors[key] = `Escribe un valor entre ${fmt(min)} y ${fmt(max)} ${unit}.`;
    return n ?? 0;
  };
  const startKg = num('startKg', 40, 300, 'kg');
  const goalKg = num('goalKg', 40, 300, 'kg');
  const heightCm = num('heightCm', 120, 230, 'cm');
  const proteinMin = num('proteinMin', 40, 300, 'g');
  const proteinMax = num('proteinMax', 40, 300, 'g');
  const waterMl = Math.round(num('waterL', 1, 5, 'litros') * 1000);
  const dumbbells = parseDumbbells(f.dumbbells);
  if (!dumbbells) errors.dumbbells = 'Escribe los pesos en kg separados por espacios. Ejemplo: 5 7,5 10';
  if (lose && !errors.goalKg && !errors.startKg && goalKg >= startKg) errors.goalKg = 'El objetivo debe ser menor que el peso inicial.';
  if (!errors.goalKg && !errors.heightCm) {
    const healthyMin = Math.ceil(18.5 * (heightCm / 100) ** 2);
    if (goalKg < healthyMin) errors.goalKg = `Para tu estatura, elige ${healthyMin} kg o más.`;
  }
  if (!errors.proteinMax && !errors.proteinMin && proteinMax < proteinMin) errors.proteinMax = 'El máximo no puede ser menor que el mínimo.';
  return {
    errors,
    values: { name: f.name.trim(), startKg, goalKg, heightCm, proteinMin, proteinMax, waterMl, dumbbells: dumbbells ?? [], medication: f.medication.trim() },
  };
}

/** Número en español: 97.5 -> "97,5" */
export function fmt(n: number, decimals = 1): string {
  return String(Number(n.toFixed(decimals))).replace('.', ',');
}
