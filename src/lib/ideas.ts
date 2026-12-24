import { FOODS, proteinOf, type MealSlot } from './foods.ts';

/** Comidas para una persona, con ingredientes de mercado. La proteína sale de FOODS, no se escribe a mano. */
export type Idea = {
  id: string;
  name: string;
  slots: MealSlot[];
  minutes: number;
  /** [alimento, cantidad ya cocida en g o ml] */
  items: [string, number][];
  /** Lo que casi no aporta proteína. */
  extras?: string;
  steps: string[];
  /** 1 = de lo más barato. 2 = barato, pero lleva pollo, pescado o más lácteos. */
  cost: 1 | 2;
  tip?: string;
};

export const IDEAS: Idea[] = [
  { id: 'avena', name: 'Avena con leche y plátano', slots: ['Desayuno', 'Merienda'], minutes: 8, cost: 1, items: [['avena', 50], ['leche', 250], ['platano', 100]], extras: 'Canela', steps: ['Calienta la leche con la avena a fuego bajo.', 'Remueve 5 minutos, hasta que espese.', 'Sirve con el plátano en rodajas y canela.'] },
  { id: 'huevos-pan', name: 'Huevos revueltos con pan', slots: ['Desayuno', 'Cena'], minutes: 8, cost: 1, items: [['huevo', 100], ['pan', 60]], extras: 'Tomate, cebolla y un poco de aceite', steps: ['Sofríe la cebolla y el tomate picados.', 'Agrega los huevos batidos y remueve hasta que cuajen.', 'Come con el pan.'] },
  { id: 'pan-queso', name: 'Pan con queso y leche', slots: ['Desayuno', 'Merienda'], minutes: 3, cost: 2, items: [['pan', 60], ['queso', 50], ['leche', 250]], steps: ['Abre el pan y ponle el queso.', 'Caliéntalo en la sartén si quieres que se dore.', 'Acompaña con un vaso de leche.'] },
  { id: 'yogur-mani', name: 'Yogur con avena y maní', slots: ['Desayuno', 'Merienda'], minutes: 2, cost: 2, items: [['yogur', 200], ['avena', 30], ['mani', 20]], extras: 'Cualquier fruta de temporada', steps: ['Mezcla el yogur con la avena.', 'Déjalo reposar unos minutos para que se ablande.', 'Agrega el maní y la fruta.'] },
  { id: 'lentejas', name: 'Lentejas con arroz y huevo', slots: ['Almuerzo', 'Cena'], minutes: 40, cost: 1, items: [['lentejas', 250], ['arroz', 150], ['huevo', 50]], extras: 'Cebolla, zanahoria, tomate y ajo', steps: ['Sofríe las verduras picadas.', 'Agrega las lentejas y agua, y cocina de 25 a 30 minutos.', 'Sirve con arroz y un huevo frito o duro.'], tip: 'Cocina una olla grande: rinde para varios platos.' },
  { id: 'porotos', name: 'Porotos con arroz', slots: ['Almuerzo', 'Cena'], minutes: 60, cost: 1, items: [['poroto', 250], ['arroz', 150]], extras: 'Cebolla, tomate, comino y ensalada', steps: ['Remoja los porotos toda la noche y bota esa agua.', 'Hiérvelos en agua nueva hasta que estén bien blandos.', 'Mézclalos con un sofrito de cebolla y tomate, y sirve con arroz.'], tip: 'No los comas a medio cocer: pueden caer muy mal.' },
  { id: 'soya', name: 'Carne de soya con arroz', slots: ['Almuerzo', 'Cena'], minutes: 25, cost: 1, items: [['soya', 150], ['arroz', 150], ['verduras', 100]], extras: 'Cebolla, tomate, ajo y condimentos', steps: ['Remoja la soya seca 15 minutos en agua caliente y exprímela.', 'Dórala con cebolla, ajo y condimentos.', 'Agrega las verduras y sirve con arroz.'], tip: '50 g de soya seca rinden unos 150 g remojada.' },
  { id: 'pollo-papa', name: 'Pollo al horno o a la olla con papa', slots: ['Almuerzo', 'Cena'], minutes: 45, cost: 2, items: [['pierna-pollo', 150], ['papa', 200], ['ensalada', 150]], extras: 'Ajo, limón y sal', steps: ['Condimenta la pierna con ajo, limón y sal.', 'Cocínala con las papas hasta que el jugo salga claro, sin partes rosadas.', 'Sirve con ensalada.'], tip: 'La pierna suele costar menos que la pechuga.' },
  { id: 'fideo-sardina', name: 'Fideos con sardina', slots: ['Almuerzo', 'Cena'], minutes: 15, cost: 2, items: [['fideo', 200], ['sardina', 100]], extras: 'Tomate, cebolla y ajo', steps: ['Cocina los fideos.', 'Prepara una salsa con tomate, cebolla y ajo.', 'Agrega la sardina escurrida y mezcla con los fideos.'] },
  { id: 'sopa-quinua', name: 'Sopa de quinua con pollo', slots: ['Almuerzo', 'Cena'], minutes: 40, cost: 2, items: [['quinua', 150], ['pierna-pollo', 100], ['papa', 100], ['verduras', 100]], steps: ['Lava bien la quinua hasta que no haga espuma.', 'Hierve el pollo con las verduras 15 minutos.', 'Agrega la quinua y la papa, y cocina 20 minutos más.'] },
  { id: 'tortilla', name: 'Tortilla de verduras', slots: ['Cena', 'Almuerzo'], minutes: 15, cost: 1, items: [['huevo', 150], ['verduras', 150], ['pan', 60]], extras: 'Un poco de aceite', steps: ['Saltea las verduras que tengas.', 'Cúbrelas con los huevos batidos.', 'Cocina a fuego bajo por los dos lados y acompaña con pan.'] },
  { id: 'papa-queso', name: 'Papa con huevo y queso', slots: ['Cena', 'Almuerzo'], minutes: 25, cost: 1, items: [['papa', 200], ['huevo', 100], ['queso', 30]], extras: 'Tomate y locoto al gusto', steps: ['Hierve las papas y los huevos en la misma olla. Saca los huevos a los 10 minutos.', 'Pela, corta y agrega el queso desmenuzado.', 'Sirve con tomate picado.'] },
  { id: 'tarwi', name: 'Tarwi con tomate y cebolla', slots: ['Merienda', 'Cena'], minutes: 5, cost: 1, items: [['tarwi', 100]], extras: 'Tomate, cebolla, limón y sal', steps: ['Enjuaga el tarwi ya desamargado.', 'Mézclalo con tomate y cebolla picados.', 'Agrega limón y sal.'], tip: 'Cómpralo ya desamargado y listo para comer. El grano crudo es tóxico. Evítalo si tienes alergia al maní.' },
  { id: 'huevo-fruta', name: 'Huevos duros y fruta', slots: ['Merienda', 'Desayuno'], minutes: 12, cost: 1, items: [['huevo', 100], ['naranja', 150]], steps: ['Hierve los huevos 10 minutos.', 'Enfríalos en agua y pélalos.', 'Come con una naranja u otra fruta.'], tip: 'Cocina varios: duran una semana en la heladera, sin pelar.' },
];

const food = (id: string) => FOODS.find((f) => f.id === id)!;
export const ideaFoods = (idea: Idea) => idea.items.map(([id, amount]) => ({ food: food(id), amount }));
export const ideaProtein = (idea: Idea) => ideaFoods(idea).reduce((n, { food: f, amount }) => n + proteinOf(f, amount), 0);

/** Primero lo más barato y, a igual costo, lo que más proteína aporta. */
export const ideasFor = (slot: MealSlot) => IDEAS.filter((i) => i.slots.includes(slot)).sort((a, b) => a.cost - b.cost || ideaProtein(b) - ideaProtein(a));

export const SAVING_TIPS = [
  'Las legumbres secas (lentejas, porotos) están entre las proteínas más baratas. Con arroz se complementan bien.',
  'Compra el huevo por maple y el pollo entero o en piernas: suele salir mejor que la pechuga.',
  'Elige frutas y verduras de temporada.',
  'Cocina para dos o tres días y guarda en la heladera lo que no comas en el momento.',
];

export const FOOD_SOURCES = [
  { title: 'Valores de proteína, base de datos de alimentos del USDA', url: 'https://fdc.nal.usda.gov/' },
  { title: 'Costo de las proteínas, Drewnowski y Conrad, 2024', url: 'https://doi.org/10.3389/fnut.2024.1438369' },
];
