export type Food = { id: string; name: string; group: 'Proteínas' | 'Lácteos' | 'Granos y tubérculos' | 'Frutas y verduras'; proteinPer100: number; kcalPer100: number; portion: number; portionLabel: string; unit: 'g' | 'ml' };

/** Valores aproximados por 100 g o ml de alimento listo para comer, salvo la avena, que se pesa seca. */
export const FOODS: Food[] = [
  { id: 'pollo', name: 'Pechuga de pollo', group: 'Proteínas', proteinPer100: 31, kcalPer100: 165, portion: 150, portionLabel: 'una pechuga mediana', unit: 'g' },
  { id: 'pierna-pollo', name: 'Pierna de pollo sin piel', group: 'Proteínas', proteinPer100: 24.8, kcalPer100: 174, portion: 150, portionLabel: 'una pierna con muslo', unit: 'g' },
  { id: 'carne', name: 'Carne magra de res', group: 'Proteínas', proteinPer100: 27, kcalPer100: 188, portion: 150, portionLabel: 'un bife mediano', unit: 'g' },
  { id: 'pescado', name: 'Pescado (trucha, surubí)', group: 'Proteínas', proteinPer100: 22, kcalPer100: 168, portion: 150, portionLabel: 'un filete', unit: 'g' },
  { id: 'huevo', name: 'Huevos', group: 'Proteínas', proteinPer100: 12.6, kcalPer100: 155, portion: 100, portionLabel: 'dos huevos', unit: 'g' },
  { id: 'atun', name: 'Atún en agua', group: 'Proteínas', proteinPer100: 25, kcalPer100: 116, portion: 100, portionLabel: 'una lata escurrida', unit: 'g' },
  { id: 'sardina', name: 'Sardina en lata', group: 'Proteínas', proteinPer100: 24.6, kcalPer100: 208, portion: 100, portionLabel: 'una lata pequeña escurrida', unit: 'g' },
  { id: 'lentejas', name: 'Lentejas cocidas', group: 'Proteínas', proteinPer100: 9, kcalPer100: 116, portion: 200, portionLabel: 'un plato', unit: 'g' },
  { id: 'poroto', name: 'Porotos cocidos', group: 'Proteínas', proteinPer100: 8.9, kcalPer100: 132, portion: 200, portionLabel: 'un plato', unit: 'g' },
  { id: 'garbanzo', name: 'Garbanzos cocidos', group: 'Proteínas', proteinPer100: 8.9, kcalPer100: 164, portion: 200, portionLabel: 'un plato', unit: 'g' },
  { id: 'higado', name: 'Hígado de pollo', group: 'Proteínas', proteinPer100: 24.5, kcalPer100: 167, portion: 100, portionLabel: 'una porción', unit: 'g' },
  { id: 'soya', name: 'Carne de soya remojada', group: 'Proteínas', proteinPer100: 17, kcalPer100: 109, portion: 150, portionLabel: '50 g en seco', unit: 'g' },
  { id: 'tarwi', name: 'Tarwi desamargado', group: 'Proteínas', proteinPer100: 15.6, kcalPer100: 116, portion: 100, portionLabel: 'media taza', unit: 'g' },
  { id: 'mani', name: 'Maní', group: 'Proteínas', proteinPer100: 25.8, kcalPer100: 567, portion: 25, portionLabel: 'un puñado', unit: 'g' },
  { id: 'leche', name: 'Leche', group: 'Lácteos', proteinPer100: 3.3, kcalPer100: 61, portion: 250, portionLabel: 'un vaso', unit: 'ml' },
  { id: 'yogur', name: 'Yogur natural', group: 'Lácteos', proteinPer100: 4, kcalPer100: 61, portion: 200, portionLabel: 'un vaso', unit: 'g' },
  { id: 'queso', name: 'Queso fresco', group: 'Lácteos', proteinPer100: 18, kcalPer100: 299, portion: 50, portionLabel: 'dos tajadas', unit: 'g' },
  { id: 'arroz', name: 'Arroz cocido', group: 'Granos y tubérculos', proteinPer100: 2.7, kcalPer100: 130, portion: 150, portionLabel: 'una taza', unit: 'g' },
  { id: 'fideo', name: 'Fideos cocidos', group: 'Granos y tubérculos', proteinPer100: 5.8, kcalPer100: 158, portion: 200, portionLabel: 'un plato', unit: 'g' },
  { id: 'pan', name: 'Pan', group: 'Granos y tubérculos', proteinPer100: 9, kcalPer100: 272, portion: 60, portionLabel: 'una marraqueta', unit: 'g' },
  { id: 'avena', name: 'Avena en hojuelas, seca', group: 'Granos y tubérculos', proteinPer100: 13.2, kcalPer100: 379, portion: 50, portionLabel: 'media taza', unit: 'g' },
  { id: 'papa', name: 'Papa cocida', group: 'Granos y tubérculos', proteinPer100: 2, kcalPer100: 86, portion: 200, portionLabel: 'dos papas medianas', unit: 'g' },
  { id: 'quinua', name: 'Quinua cocida', group: 'Granos y tubérculos', proteinPer100: 4.4, kcalPer100: 120, portion: 150, portionLabel: 'una taza', unit: 'g' },
  { id: 'choclo', name: 'Choclo', group: 'Granos y tubérculos', proteinPer100: 3.4, kcalPer100: 96, portion: 150, portionLabel: 'una unidad', unit: 'g' },
  { id: 'platano', name: 'Plátano', group: 'Frutas y verduras', proteinPer100: 1.1, kcalPer100: 89, portion: 100, portionLabel: 'una unidad', unit: 'g' },
  { id: 'papaya', name: 'Papaya', group: 'Frutas y verduras', proteinPer100: 0.5, kcalPer100: 43, portion: 200, portionLabel: 'una tajada', unit: 'g' },
  { id: 'naranja', name: 'Naranja', group: 'Frutas y verduras', proteinPer100: 0.9, kcalPer100: 47, portion: 150, portionLabel: 'una unidad', unit: 'g' },
  { id: 'ensalada', name: 'Ensalada (lechuga, tomate)', group: 'Frutas y verduras', proteinPer100: 1.1, kcalPer100: 18, portion: 150, portionLabel: 'un plato', unit: 'g' },
  { id: 'verduras', name: 'Verduras cocidas', group: 'Frutas y verduras', proteinPer100: 2, kcalPer100: 40, portion: 150, portionLabel: 'una taza', unit: 'g' },
];

export const MEAL_SLOTS = ['Desayuno', 'Almuerzo', 'Merienda', 'Cena'] as const;
export type MealSlot = (typeof MEAL_SLOTS)[number];

export const kcalOf = (f: Food, amount: number) => Math.round((f.kcalPer100 * amount) / 100);
export const proteinOf = (f: Food, amount: number) => Math.round((f.proteinPer100 * amount) / 10) / 10;

export function slotForHour(hour: number): MealSlot {
  return hour < 11 ? 'Desayuno' : hour < 15 ? 'Almuerzo' : hour < 18 ? 'Merienda' : 'Cena';
}
