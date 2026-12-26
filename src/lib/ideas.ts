import { foodFor } from './coach.ts';
import { FOODS, kcalOf, MEAL_SLOTS, proteinOf, type MealSlot } from './foods.ts';
import type { Profile } from './profile.ts';
import { losesWeight } from './programs.ts';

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
  { id: 'tarwi', name: 'Tarwi con tomate y cebolla', slots: ['Merienda'], minutes: 5, cost: 1, items: [['tarwi', 100]], extras: 'Tomate, cebolla, limón y sal', steps: ['Enjuaga el tarwi ya desamargado.', 'Mézclalo con tomate y cebolla picados.', 'Agrega limón y sal.'], tip: 'Cómpralo ya desamargado y listo para comer. El grano crudo es tóxico. Evítalo si tienes alergia al maní.' },
  { id: 'huevo-fruta', name: 'Huevos duros y fruta', slots: ['Merienda', 'Desayuno'], minutes: 12, cost: 1, items: [['huevo', 100], ['naranja', 150]], steps: ['Hierve los huevos 10 minutos.', 'Enfríalos en agua y pélalos.', 'Come con una naranja u otra fruta.'], tip: 'Cocina varios: duran una semana en la heladera, sin pelar.' },
  { id: 'batido', name: 'Batido casero de avena y maní', slots: ['Desayuno', 'Merienda'], minutes: 5, cost: 1, items: [['leche', 350], ['avena', 50], ['platano', 100], ['mani', 25]], extras: 'Canela', steps: ['Pon todo en la licuadora.', 'Licúa un minuto, hasta que quede cremoso.', 'Tómalo enseguida: con el reposo se espesa.'], tip: 'Es la forma más fácil de sumar calorías si te cuesta comer mucho. Sin licuadora, usa avena fina y agita en un frasco.' },
  { id: 'panqueques', name: 'Panqueques de avena y plátano', slots: ['Desayuno', 'Merienda'], minutes: 12, cost: 1, items: [['avena', 50], ['huevo', 100], ['platano', 100]], extras: 'Canela y unas gotas de aceite', steps: ['Aplasta el plátano y mézclalo con los huevos y la avena.', 'Cocina porciones pequeñas en la sartén, a fuego bajo.', 'Dales la vuelta cuando salgan burbujas.'] },
  { id: 'omelette', name: 'Omelette de verduras y queso', slots: ['Desayuno', 'Cena'], minutes: 10, cost: 1, items: [['huevo', 150], ['queso', 30], ['verduras', 100]], steps: ['Saltea las verduras que tengas.', 'Agrega los huevos batidos y el queso.', 'Dobla por la mitad cuando cuaje.'] },
  { id: 'huevo-verduras', name: 'Huevos con ensalada y papaya', slots: ['Desayuno', 'Cena'], minutes: 12, cost: 1, items: [['huevo', 150], ['ensalada', 150], ['papaya', 200]], steps: ['Hierve los huevos 10 minutos.', 'Córtalos sobre la ensalada con limón y sal.', 'Acompaña con la papaya.'] },
  { id: 'quinua-leche', name: 'Quinua con leche y maní', slots: ['Desayuno', 'Merienda'], minutes: 25, cost: 2, items: [['quinua', 200], ['leche', 300], ['mani', 20]], extras: 'Canela', steps: ['Lava la quinua y cocínala en agua 15 minutos.', 'Agrega la leche y la canela, y cocina 5 minutos más.', 'Sirve con el maní picado.'] },
  { id: 'ensalada-lentejas', name: 'Ensalada tibia de lentejas y huevo', slots: ['Almuerzo', 'Cena'], minutes: 12, cost: 1, items: [['lentejas', 200], ['huevo', 100], ['ensalada', 150]], extras: 'Cebolla, limón y sal', steps: ['Usa lentejas que ya tengas cocidas y caliéntalas un poco.', 'Mézclalas con tomate, lechuga, cebolla y limón.', 'Pon encima dos huevos duros.'], tip: 'Llena mucho con pocas calorías. Ideal para aprovechar lentejas de ayer.' },
  { id: 'arroz-pollo', name: 'Arroz con pollo de una olla', slots: ['Almuerzo', 'Cena'], minutes: 40, cost: 2, items: [['arroz', 250], ['pierna-pollo', 150], ['verduras', 100]], extras: 'Cebolla, ajo y condimento', steps: ['Dora el pollo con cebolla y ajo.', 'Agrega el arroz, las verduras y el doble de agua que de arroz.', 'Tapa y cocina a fuego bajo 20 minutos, hasta que el pollo no tenga partes rosadas.'], tip: 'Haz el triple y tienes comida para tres días.' },
  { id: 'arroz-huevo', name: 'Arroz salteado con huevo', slots: ['Almuerzo', 'Cena'], minutes: 12, cost: 1, items: [['arroz', 250], ['huevo', 150], ['verduras', 100]], extras: 'Un poco de aceite y sal o salsa de soya', steps: ['Saltea las verduras picadas.', 'Agrega el arroz de ayer, frío, y remueve.', 'Haz un hueco, cuaja los huevos y mezcla todo.'], tip: 'Guarda el arroz en la heladera apenas se enfríe y úsalo al día siguiente.' },
  { id: 'fideo-soya', name: 'Fideos con salsa de carne de soya', slots: ['Almuerzo', 'Cena'], minutes: 25, cost: 1, items: [['fideo', 250], ['soya', 150]], extras: 'Tomate, cebolla y ajo', steps: ['Remoja la soya seca 15 minutos en agua caliente y exprímela.', 'Sofríela con cebolla, ajo y tomate hasta hacer una salsa.', 'Sirve sobre los fideos.'], tip: 'Queda parecida a una boloñesa y cuesta mucho menos.' },
  { id: 'soya-ensalada', name: 'Salteado de soya con verduras', slots: ['Almuerzo', 'Cena'], minutes: 20, cost: 1, items: [['soya', 200], ['verduras', 200], ['papa', 100]], extras: 'Cebolla, ajo y condimentos', steps: ['Remoja la soya seca 15 minutos en agua caliente y exprímela.', 'Dórala con cebolla y ajo.', 'Agrega las verduras y la papa cocida en cubos.'] },
  { id: 'garbanzos', name: 'Garbanzos guisados con huevo', slots: ['Almuerzo', 'Cena'], minutes: 60, cost: 1, items: [['garbanzo', 250], ['huevo', 100], ['verduras', 100]], extras: 'Tomate, cebolla y comino', steps: ['Remoja los garbanzos toda la noche y bota esa agua.', 'Hiérvelos en agua nueva hasta que estén blandos.', 'Mézclalos con un sofrito de cebolla, tomate y verduras, y pon encima el huevo.'], tip: 'En olla a presión tardan menos de la mitad.' },
  { id: 'hamburguesa-lenteja', name: 'Hamburguesas de lentejas', slots: ['Almuerzo', 'Cena'], minutes: 20, cost: 1, items: [['lentejas', 200], ['huevo', 50], ['avena', 30], ['ensalada', 150]], extras: 'Cebolla, ajo y condimentos', steps: ['Aplasta las lentejas cocidas y mézclalas con el huevo, la avena y la cebolla.', 'Forma hamburguesas y déjalas reposar 5 minutos.', 'Dóralas en la sartén por los dos lados.'], tip: 'Se pueden congelar crudas, separadas con papel.' },
  { id: 'higado', name: 'Hígado encebollado con papa', slots: ['Almuerzo', 'Cena'], minutes: 25, cost: 1, items: [['higado', 120], ['papa', 200], ['ensalada', 150]], extras: 'Mucha cebolla, ajo y limón', steps: ['Dora la cebolla en tiras.', 'Agrega el hígado y cocínalo hasta que no quede rosado por dentro.', 'Sirve con papa cocida y ensalada.'], tip: 'Tiene mucho hierro y vitamina A: con una vez por semana basta. No lo comas si estás embarazada.' },
  { id: 'pollo-ensalada', name: 'Pollo desmenuzado con ensalada', slots: ['Almuerzo', 'Cena'], minutes: 30, cost: 2, items: [['pollo', 150], ['ensalada', 200], ['papa', 100]], extras: 'Limón y sal', steps: ['Hierve la pechuga 20 minutos, hasta que no tenga partes rosadas.', 'Desmenúzala con dos tenedores.', 'Mézclala con la ensalada, la papa en cubos y limón.'], tip: 'Guarda el caldo para una sopa.' },
  { id: 'atun-papa', name: 'Ensalada de atún y papa', slots: ['Almuerzo', 'Cena'], minutes: 20, cost: 2, items: [['atun', 100], ['papa', 150], ['ensalada', 150]], extras: 'Cebolla y limón', steps: ['Hierve la papa en cubos.', 'Escurre el atún.', 'Mezcla todo con tomate, lechuga, cebolla y limón.'] },
  { id: 'sandwich-huevo', name: 'Sándwich doble de huevo y queso', slots: ['Merienda', 'Cena', 'Desayuno'], minutes: 10, cost: 1, items: [['pan', 120], ['huevo', 100], ['queso', 30]], extras: 'Tomate', steps: ['Haz los huevos revueltos o fritos con poco aceite.', 'Abre dos panes y reparte el huevo, el queso y el tomate.', 'Caliéntalos en la sartén.'] },
  { id: 'pan-mani', name: 'Pan con maní, plátano y leche', slots: ['Merienda', 'Desayuno'], minutes: 5, cost: 1, items: [['pan', 60], ['mani', 30], ['platano', 100], ['leche', 250]], steps: ['Muele el maní tostado hasta hacer una pasta, o úsalo picado.', 'Úntalo en el pan con el plátano en rodajas.', 'Acompaña con la leche.'] },
  { id: 'choclo-queso', name: 'Choclo con queso', slots: ['Merienda', 'Cena'], minutes: 20, cost: 1, items: [['choclo', 150], ['queso', 50]], steps: ['Hierve el choclo hasta que esté tierno.', 'Sírvelo con el queso.'] },
  { id: 'yogur-fruta', name: 'Yogur con papaya y huevo duro', slots: ['Merienda', 'Desayuno'], minutes: 5, cost: 1, items: [['yogur', 200], ['papaya', 150], ['huevo', 50]], steps: ['Corta la papaya y mézclala con el yogur.', 'Come aparte un huevo duro que ya tengas cocido.'] },
];

/** Para qué se come: ajusta qué platos salen primero. */
export type Aim = 'bajar' | 'equilibrio' | 'crecer';
export const AIMS: { id: Aim; label: string; hint: string }[] = [
  { id: 'bajar', label: 'Bajar grasa', hint: 'Mucha proteína y pocas calorías, para llenarte sin pasarte.' },
  { id: 'equilibrio', label: 'Equilibrado', hint: 'Para mantenerte o cambiar poco a poco. Primero, lo que más proteína aporta.' },
  { id: 'crecer', label: 'Ganar músculo', hint: 'Más calorías y proteína por plato. Para crecer basta con comer un poco más de lo normal.' },
];

export function aimOf({ focus, startKg, goalKg }: Pick<Profile, 'focus' | 'startKg' | 'goalKg'>): Aim {
  if (losesWeight(focus)) return 'bajar';
  return (focus === 'musculo' || focus === 'fuerza') && goalKg >= startKg ? 'crecer' : 'equilibrio';
}

const food = (id: string) => FOODS.find((f) => f.id === id)!;
export const ideaFoods = (idea: Idea) => idea.items.map(([id, amount]) => ({ food: food(id), amount }));
export const ideaProtein = (idea: Idea) => ideaFoods(idea).reduce((n, { food: f, amount }) => n + proteinOf(f, amount), 0);

/** Sin el aceite ni los condimentos. */
export const ideaKcal = (idea: Idea) => ideaFoods(idea).reduce((n, { food: f, amount }) => n + kcalOf(f, amount), 0);
const isSnack = (slot: MealSlot) => slot === 'Desayuno' || slot === 'Merienda';

/** Gramos de proteína por cada 100 kcal. */
const density = (i: Idea) => (ideaProtein(i) / ideaKcal(i)) * 100;
const FITS: Record<Aim, (i: Idea, slot: MealSlot) => boolean> = {
  bajar: (i, slot) => ideaKcal(i) <= (isSnack(slot) ? 470 : 630) && density(i) >= (isSnack(slot) ? 4.6 : 5.5),
  equilibrio: () => true,
  crecer: (i, slot) => ideaKcal(i) >= (isSnack(slot) ? 380 : 480),
};
const SCORE: Record<Aim, (i: Idea) => number> = { bajar: density, equilibrio: ideaProtein, crecer: ideaProtein };

/** Los platos que van con el objetivo: primero lo más barato y, a igual costo, lo mejor para él. */
export const ideasFor = (slot: MealSlot, aim: Aim = 'equilibrio') =>
  IDEAS.filter((i) => i.slots.includes(slot) && FITS[aim](i, slot)).sort((a, b) => a.cost - b.cost || SCORE[aim](b) - SCORE[aim](a));

/** Calorías del menú de un día. Nunca por debajo de 1500: sería poca comida para casi cualquier adulto. */
const DAY_KCAL: Record<Aim, [number, number]> = { bajar: [1500, 1800], equilibrio: [1700, 2100], crecer: [2000, 2600] };

type Menu = { slot: MealSlot; idea: Idea }[];
const menus: Partial<Record<Aim, Menu[]>> = {};

/** Todos los días posibles con esas calorías y 90 g de proteína o más, sin repetir ingrediente principal. */
function menusFor(aim: Aim): Menu[] {
  const [min, max] = DAY_KCAL[aim];
  const sum = (day: Menu, of: (i: Idea) => number) => day.reduce((n, m) => n + of(m.idea), 0);
  return (menus[aim] ??= MEAL_SLOTS.reduce<Menu[]>((days, slot) => {
    const ideas = ideasFor(slot, aim);
    return days.flatMap((day) => ideas.filter((i) => !day.some((m) => m.idea.items[0][0] === i.items[0][0])).map((idea) => [...day, { slot, idea }]));
  }, [[]]).filter((day) => sum(day, ideaKcal) >= min && sum(day, ideaKcal) <= max && sum(day, ideaProtein) >= 90));
}

/** El menú número `turn`. Salta un número primo, elegido probando, para que dos seguidos repitan como mucho dos platos. */
export function menuFor(aim: Aim, turn: number): Menu {
  const all = menusFor(aim);
  return all[(turn * 3739) % all.length];
}

/** Compara el menú con la meta de proteína y dice con qué completarlo. */
export function menuNote(protein: number, goal: number): string {
  const gap = Math.round(goal - protein);
  return gap <= 5 ? 'Con este menú cumples tu meta de proteína.' : `Para llegar a tus ${goal} g te faltan ${gap}: suma ${foodFor(gap)}, o sirve porciones más grandes.`;
}

export const SAVING_TIPS = [
  'El hígado de pollo tiene casi tanta proteína como la carne, y la carne de soya seca dura meses. Suelen costar mucho menos.',
  'Las legumbres secas (lentejas, porotos) están entre las proteínas más baratas. Con arroz se complementan bien.',
  'Compra el huevo por maple y el pollo entero o en piernas: suele salir mejor que la pechuga.',
  'Elige frutas y verduras de temporada.',
  'Cocina para dos o tres días y guarda en la heladera lo que no comas en el momento.',
];

export const FOOD_SOURCES = [
  { title: 'Valores de proteína, base de datos de alimentos del USDA', url: 'https://fdc.nal.usda.gov/' },
  { title: 'Costo de las proteínas, Drewnowski y Conrad, 2024', url: 'https://doi.org/10.3389/fnut.2024.1438369' },
];
