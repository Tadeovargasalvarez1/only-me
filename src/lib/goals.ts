import type { DayKey } from './dates.ts';
import type { Focus } from './programs.ts';

export type Goals = { proteinMin: number; proteinMax: number; waterMl: number };

/** Se guarda una fecha y no la edad, para que la edad avance sola. */
export const bornFrom = (age: number, today: DayKey): DayKey => `${String(Number(today.slice(0, 4)) - age).padStart(4, '0')}${today.slice(4)}`;
export const ageOf = (born: DayKey, today: DayKey) => Number(today.slice(0, 4)) - Number(born.slice(0, 4)) - (today.slice(5) < born.slice(5) ? 1 : 0);

/** Con obesidad, contar todo el peso infla las metas: se cuenta como mucho el de un IMC de 30. */
export const referenceKg = (kg: number, heightCm: number) => Math.min(kg, 30 * (heightCm / 100) ** 2);

export const healthyRange = (heightCm: number): [number, number] => [Math.ceil(18.5 * (heightCm / 100) ** 2), Math.floor(24.9 * (heightCm / 100) ** 2)];

const roundTo = (n: number, step: number) => Math.round(n / step) * step;

/** Gramos de proteína por kilo. Fuentes en programs.ts (SOURCES). */
export function proteinPerKg(age: number, focus: Focus): [number, number] {
  if (age >= 65 || focus === 'salud') return [1.2, 1.6];
  return focus === 'musculo' || focus === 'fuerza' ? [1.6, 2] : [1.4, 1.8];
}

/** Metas diarias orientativas para adultos sanos. El agua se redondea a vasos de 250 ml. */
export function goalsFor({ kg, heightCm, age, focus }: { kg: number; heightCm: number; age: number; focus: Focus }): Goals {
  const ref = referenceKg(kg, heightCm);
  const [min, max] = proteinPerKg(age, focus);
  // 30 ml por kilo. Desde los 65 la sed avisa menos: las guías fijan un mínimo de bebida.
  const water = Math.min(3500, Math.max(age >= 65 ? 2000 : 1500, 30 * ref));
  return { proteinMin: roundTo(min * ref, 5), proteinMax: roundTo(max * ref, 5), waterMl: roundTo(water, 250) };
}
