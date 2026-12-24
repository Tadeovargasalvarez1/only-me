export type Food = { id: string; name: string; group: 'Proteínas' | 'Lácteos' | 'Granos y tubérculos' | 'Frutas y verduras'; proteinPer100: number; portion: number; portionLabel: string; unit: 'g' | 'ml' };

/** Valores aproximados por 100 g o ml de alimento listo para comer. */
export const FOODS: Food[] = [
  { id: 'pollo', name: 'Pechuga de pollo', group: 'Proteínas', proteinPer100: 31, portion: 150, portionLabel: 'una pechuga mediana', unit: 'g' },
  { id: 'carne', name: 'Carne magra de res', group: 'Proteínas', proteinPer100: 27, portion: 150, portionLabel: 'un bife mediano', unit: 'g' },
  { id: 'pescado', name: 'Pescado (trucha, surubí)', group: 'Proteínas', proteinPer100: 22, portion: 150, portionLabel: 'un filete', unit: 'g' },
  { id: 'huevo', name: 'Huevos', group: 'Proteínas', proteinPer100: 12.6, portion: 100, portionLabel: 'dos huevos', unit: 'g' },
  { id: 'atun', name: 'Atún en agua', group: 'Proteínas', proteinPer100: 25, portion: 100, portionLabel: 'una lata escurrida', unit: 'g' },
  { id: 'lentejas', name: 'Lentejas cocidas', group: 'Proteínas', proteinPer100: 9, portion: 200, portionLabel: 'un plato', unit: 'g' },
  { id: 'leche', name: 'Leche', group: 'Lácteos', proteinPer100: 3.3, portion: 250, portionLabel: 'un vaso', unit: 'ml' },
  { id: 'yogur', name: 'Yogur natural', group: 'Lácteos', proteinPer100: 4, portion: 200, portionLabel: 'un vaso', unit: 'g' },
  { id: 'queso', name: 'Queso fresco', group: 'Lácteos', proteinPer100: 18, portion: 50, portionLabel: 'dos tajadas', unit: 'g' },
  { id: 'arroz', name: 'Arroz cocido', group: 'Granos y tubérculos', proteinPer100: 2.7, portion: 150, portionLabel: 'una taza', unit: 'g' },
  { id: 'papa', name: 'Papa cocida', group: 'Granos y tubérculos', proteinPer100: 2, portion: 200, portionLabel: 'dos papas medianas', unit: 'g' },
  { id: 'quinua', name: 'Quinua cocida', group: 'Granos y tubérculos', proteinPer100: 4.4, portion: 150, portionLabel: 'una taza', unit: 'g' },
  { id: 'choclo', name: 'Choclo', group: 'Granos y tubérculos', proteinPer100: 3.4, portion: 150, portionLabel: 'una unidad', unit: 'g' },
  { id: 'platano', name: 'Plátano', group: 'Frutas y verduras', proteinPer100: 1.1, portion: 100, portionLabel: 'una unidad', unit: 'g' },
  { id: 'papaya', name: 'Papaya', group: 'Frutas y verduras', proteinPer100: 0.5, portion: 200, portionLabel: 'una tajada', unit: 'g' },
  { id: 'naranja', name: 'Naranja', group: 'Frutas y verduras', proteinPer100: 0.9, portion: 150, portionLabel: 'una unidad', unit: 'g' },
  { id: 'ensalada', name: 'Ensalada (lechuga, tomate)', group: 'Frutas y verduras', proteinPer100: 1.1, portion: 150, portionLabel: 'un plato', unit: 'g' },
  { id: 'verduras', name: 'Verduras cocidas', group: 'Frutas y verduras', proteinPer100: 2, portion: 150, portionLabel: 'una taza', unit: 'g' },
];

export const MEAL_SLOTS = ['Desayuno', 'Almuerzo', 'Merienda', 'Cena'] as const;
export type MealSlot = (typeof MEAL_SLOTS)[number];

export const proteinOf = (f: Food, amount: number) => Math.round((f.proteinPer100 * amount) / 10) / 10;

export function slotForHour(hour: number): MealSlot {
  return hour < 11 ? 'Desayuno' : hour < 15 ? 'Almuerzo' : hour < 18 ? 'Merienda' : 'Cena';
}
