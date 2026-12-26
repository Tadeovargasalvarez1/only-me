import { exerciseById, type Exercise, type MuscleId, type RoutineId, type StrengthId } from './exercises.ts';
import type { Level } from './profile.ts';

export type Focus = 'recomponer' | 'grasa' | 'musculo' | 'tonificar' | 'fuerza' | 'salud';
export type Place = 'casa' | 'libre' | 'gym';
export type Program = { focus: Focus; place: Place; level: Level; priorities?: MuscleId[] };

/** 'F' = fuerza, [min, max] = minutos de caminata, null = descanso. Empieza en domingo, como Date.getDay(). */
type Day = 'F' | [number, number] | null;

type FocusInfo = {
  name: string;
  who: string;
  /** Cómo se entrena. */
  how: string[];
  why: string;
  food: string;
  week: Day[];
};

export const FOCUS: Record<Focus, FocusInfo> = {
  recomponer: {
    name: 'Perder grasa y ganar músculo',
    who: 'Si empiezas, o vuelves después de un tiempo, y quieres cambiar tu cuerpo sin prisa.',
    how: ['Elige un peso con el que podrías hacer 2 o 3 repeticiones más al terminar la serie.', 'Cuando llegues al máximo de repeticiones en todas las series, sube un poco el peso. La app te avisa.'],
    why: 'Al bajar de peso también se pierde músculo. Entrenar fuerza ayuda a conservarlo y a perder más grasa.',
    food: 'Come suficiente proteína y evita recortes bruscos de comida.',
    week: [null, 'F', [20, 30], 'F', [20, 30], 'F', [30, 40]],
  },
  grasa: {
    name: 'Bajar de peso',
    who: 'Si tu prioridad es reducir grasa y mejorar tu resistencia.',
    how: ['Descansos más cortos y un ejercicio de ritmo en cada rutina.', 'Las caminatas son parte del plan. Si 40 minutos es mucho, empieza con 15 o 20 y suma 5 por semana.'],
    why: 'El peso baja sobre todo por la alimentación. La fuerza no cambia mucho la balanza, pero hace que lo que pierdas sea más grasa y menos músculo. Por eso mide también tu cintura.',
    food: 'Un recorte moderado se sostiene mejor que una dieta extrema. No te saltes la proteína.',
    week: [null, 'F', [40, 50], 'F', [40, 50], 'F', [50, 60]],
  },
  musculo: {
    name: 'Ganar músculo',
    who: 'Si quieres aumentar masa muscular y puedes entrenar 4 días.',
    how: ['Cada rutina se hace dos veces por semana, para sumar más series por músculo.', 'Termina cada serie cuando solo podrías hacer 1 a 3 repeticiones más. No hace falta llegar al fallo.', 'Baja el peso despacio, en dos o tres segundos.'],
    why: 'El músculo crece más con unas 10 series semanales por grupo muscular. Sirven cargas ligeras o pesadas, si la serie te exige esfuerzo.',
    food: 'Los estudios apuntan a unos 1,6 g de proteína por kilo al día. Tomar más no dio más músculo.',
    week: [null, 'F', 'F', [20, 30], 'F', 'F', [20, 30]],
  },
  tonificar: {
    name: 'Tonificar',
    who: 'Si buscas verte más firme y definido, sin un gran cambio de peso.',
    how: ['Más repeticiones y más trabajo de glúteos y abdomen.', 'Usa un peso que te cueste en las últimas repeticiones: si es demasiado ligero, no hay cambio.'],
    why: 'Tonificar es ganar algo de músculo y perder algo de grasa. No existe un ejercicio que quite grasa de una sola zona, y levantar peso no te hará ver enorme de un día para otro.',
    food: 'Mantén tu alimentación estable y reparte la proteína entre las comidas.',
    week: [null, 'F', [30, 40], 'F', [30, 40], 'F', [30, 40]],
  },
  fuerza: {
    name: 'Ganar fuerza',
    who: 'Si ya dominas la técnica y quieres levantar más.',
    how: ['Pocas repeticiones con más peso y descansos largos.', 'Haz primero los ejercicios grandes, cuando estás fresco.', 'Si la técnica se rompe, baja el peso.'],
    why: 'La fuerza mejora más con cargas altas, desde un 80 % de tu máximo, en 2 o 3 series y al menos dos días por semana.',
    food: 'Come lo suficiente para rendir y duerme bien: la fuerza se recupera descansando.',
    week: [null, 'F', null, 'F', null, 'F', [30, 40]],
  },
  salud: {
    name: 'Salud y equilibrio',
    who: 'Si llevas mucho sin moverte, eres una persona mayor o prefieres algo suave.',
    how: ['Movimientos sencillos, con apoyo y sin prisa.', 'Incluye equilibrio tres días por semana, siempre cerca de una pared o una silla firme.', 'Aumenta las repeticiones antes que el peso.'],
    why: 'La OMS recomienda caminar o moverse de 150 a 300 minutos por semana y hacer fuerza al menos dos días. A partir de los 65 años, añade ejercicios de equilibrio tres días para prevenir caídas.',
    food: 'Incluye una fuente de proteína en cada comida y toma agua aunque no tengas sed.',
    week: [null, 'F', [25, 35], 'F', [25, 35], 'F', [30, 40]],
  },
};
export const FOCUS_IDS = Object.keys(FOCUS) as Focus[];

export const PLACES: { id: Place; label: string; hint: string }[] = [
  { id: 'casa', label: 'Mancuernas', hint: 'En casa, con un par de mancuernas.' },
  { id: 'libre', label: 'Sin equipo', hint: 'En casa, solo con tu cuerpo. Si te falta espalda o fuerza, unas mancuernas ayudan.' },
  { id: 'gym', label: 'Gimnasio', hint: 'Con barras, poleas y máquinas. La primera vez, pide que te enseñen a ajustarlas.' },
];

const ROUTINES: Record<Place, Record<Focus, Record<RoutineId, string[]>>> = {
  casa: {
    recomponer: { A: ['sentadilla-goblet', 'press-suelo', 'remo-mancuerna', 'press-hombros', 'plancha'], B: ['peso-muerto-rumano', 'zancada-atras', 'curl-biceps', 'elevaciones-laterales', 'extension-triceps'] },
    grasa: { A: ['sentadilla-goblet', 'press-suelo', 'remo-mancuerna', 'escaladores', 'plancha'], B: ['peso-muerto-rumano', 'press-hombros', 'zancada-atras', 'remo-mancuerna', 'marcha-rodillas'] },
    musculo: { A: ['sentadilla-goblet', 'press-suelo', 'remo-mancuerna', 'press-hombros', 'extension-triceps', 'plancha'], B: ['peso-muerto-rumano', 'zancada-atras', 'flexion', 'remo-mancuerna', 'elevaciones-laterales', 'curl-biceps'] },
    tonificar: { A: ['sentadilla-goblet', 'flexion-inclinada', 'remo-mancuerna', 'puente-gluteo', 'plancha'], B: ['peso-muerto-rumano', 'press-hombros', 'zancada-atras', 'curl-biceps', 'bicho-muerto'] },
    fuerza: { A: ['sentadilla-goblet', 'press-suelo', 'remo-mancuerna', 'plancha'], B: ['peso-muerto-rumano', 'press-hombros', 'remo-mancuerna', 'zancada-atras'] },
    salud: { A: ['sentarse-pararse', 'flexion-pared', 'remo-mancuerna', 'elevacion-talones', 'equilibrio-tandem'], B: ['sentarse-pararse', 'flexion-pared', 'puente-gluteo', 'bird-dog', 'equilibrio-tandem'] },
  },
  libre: {
    recomponer: { A: ['sentadilla-libre', 'flexion-inclinada', 'puente-gluteo', 'superman', 'plancha'], B: ['zancada-libre', 'flexion', 'bird-dog', 'elevacion-talones', 'plancha-lateral'] },
    grasa: { A: ['sentadilla-libre', 'flexion-inclinada', 'superman', 'escaladores', 'plancha'], B: ['zancada-libre', 'flexion-inclinada', 'puente-gluteo', 'marcha-rodillas', 'bicho-muerto'] },
    musculo: { A: ['sentadilla-libre', 'flexion', 'remo-mesa', 'puente-gluteo', 'plancha'], B: ['zancada-libre', 'flexion-inclinada', 'remo-mesa', 'elevacion-talones', 'plancha-lateral'] },
    tonificar: { A: ['sentadilla-libre', 'flexion-inclinada', 'puente-gluteo', 'bird-dog', 'plancha'], B: ['zancada-libre', 'superman', 'elevacion-talones', 'bicho-muerto', 'plancha-lateral'] },
    fuerza: { A: ['zancada-libre', 'flexion', 'remo-mesa', 'plancha'], B: ['sentadilla-libre', 'flexion', 'puente-gluteo', 'plancha-lateral'] },
    salud: { A: ['sentarse-pararse', 'flexion-pared', 'elevacion-talones', 'bird-dog', 'equilibrio-tandem'], B: ['sentarse-pararse', 'flexion-pared', 'puente-gluteo', 'bicho-muerto', 'equilibrio-tandem'] },
  },
  gym: {
    recomponer: { A: ['prensa', 'press-banca', 'remo-polea', 'press-hombros', 'plancha'], B: ['peso-muerto-rumano', 'jalon-pecho', 'curl-femoral', 'elevaciones-laterales', 'triceps-polea'] },
    grasa: { A: ['prensa', 'press-banca', 'jalon-pecho', 'escaladores', 'plancha'], B: ['peso-muerto-rumano', 'press-hombros', 'remo-polea', 'zancada-atras', 'marcha-rodillas'] },
    musculo: { A: ['sentadilla-barra', 'press-banca', 'remo-polea', 'press-hombros', 'curl-femoral-sentado', 'extension-triceps'], B: ['peso-muerto-rumano', 'prensa', 'jalon-pecho', 'flexion', 'elevaciones-laterales', 'curl-biceps'] },
    tonificar: { A: ['prensa', 'jalon-pecho', 'hip-thrust', 'press-hombros', 'plancha'], B: ['peso-muerto-rumano', 'remo-polea', 'zancada-atras', 'flexion-inclinada', 'bicho-muerto'] },
    fuerza: { A: ['sentadilla-barra', 'press-banca', 'remo-polea', 'plancha'], B: ['peso-muerto', 'press-hombros', 'jalon-pecho', 'hip-thrust'] },
    salud: { A: ['prensa', 'flexion-pared', 'jalon-pecho', 'elevacion-talones', 'equilibrio-tandem'], B: ['sentarse-pararse', 'remo-polea', 'puente-gluteo', 'bird-dog', 'equilibrio-tandem'] },
  },
};

/** Ajusta series, repeticiones y descanso al objetivo. El tiempo de los ejercicios por segundos no cambia. */
function dose(e: Exercise, { focus, level }: Program): Exercise {
  if (e.unit === 'seg') return e;
  const loaded = e.main && e.usesWeight;
  switch (focus) {
    case 'recomponer': return e;
    case 'grasa': return e.usesWeight ? { ...e, repsMin: 10, repsMax: 15, restSec: 60 } : { ...e, restSec: 60 };
    case 'musculo': return { ...e, sets: Math.max(3, e.sets), ...(e.usesWeight && { repsMin: 8, repsMax: 12 }), restSec: loaded ? 120 : 90 };
    case 'tonificar': return e.usesWeight ? { ...e, repsMin: 12, repsMax: 15, restSec: 75 } : e;
    // Unas 8 repeticiones equivalen a un 80 % del máximo; quien empieza se queda ahí hasta dominar la técnica.
    case 'fuerza': return loaded ? { ...e, sets: 3, repsMin: level === 'principiante' ? 8 : 5, repsMax: 8, restSec: 150 } : { ...e, restSec: 90 };
    case 'salud': return { ...e, sets: 2, ...(e.usesWeight && { repsMin: 10, repsMax: 12 }), restSec: Math.min(90, e.restSec) };
  }
}

const ABS = ['elevacion-piernas', 'crunch', 'plancha', 'plancha-lateral'];
/** Ejercicios de una sesión dedicada a un músculo. El primero es el más exigente. */
export const MUSCLES: Record<MuscleId, { name: string; note?: Partial<Record<Place, string>> } & Record<Place, string[]>> = {
  pecho: { name: 'Pecho', casa: ['press-suelo', 'flexion', 'aperturas', 'flexion-inclinada'], libre: ['flexion', 'flexion-declinada', 'flexion-inclinada', 'flexion-cerrada'], gym: ['press-banca', 'press-inclinado', 'aperturas', 'flexion'] },
  espalda: { name: 'Espalda', casa: ['remo-mancuerna', 'pullover', 'pajaros', 'remo-boca-abajo'], libre: ['remo-mesa', 'remo-boca-abajo', 'superman'], gym: ['dominadas', 'remo-polea', 'jalon-pecho', 'pullover'], note: { libre: 'Sin equipo, el remo bajo la mesa es tu mejor ejercicio de espalda. Hazlo solo con una mesa pesada y estable.' } },
  hombros: { name: 'Hombros', casa: ['press-hombros', 'elevaciones-laterales', 'pajaros'], libre: ['flexion-pica', 'remo-boca-abajo', 'plancha-lateral'], gym: ['press-hombros', 'elevaciones-laterales', 'pajaros'] },
  brazos: { name: 'Brazos', casa: ['curl-biceps', 'extension-triceps', 'curl-martillo', 'flexion-cerrada'], libre: ['flexion-cerrada', 'remo-mesa', 'flexion'], gym: ['curl-inclinado', 'extension-triceps', 'curl-martillo', 'triceps-polea'], note: { libre: 'Sin equipo, el bíceps se trabaja con el remo bajo la mesa: pon las palmas hacia ti.' } },
  piernas: { name: 'Piernas', casa: ['sentadilla-goblet', 'peso-muerto-rumano', 'sentadilla-bulgara', 'elevacion-talones'], libre: ['zancada-libre', 'subida-escalon', 'sentadilla-libre', 'elevacion-talones'], gym: ['sentadilla-barra', 'prensa', 'curl-femoral-sentado', 'extension-cuadriceps'] },
  gluteos: { name: 'Glúteos', casa: ['peso-muerto-rumano', 'sentadilla-bulgara', 'puente-una-pierna', 'puente-gluteo'], libre: ['zancada-libre', 'puente-una-pierna', 'puente-gluteo', 'bird-dog'], gym: ['hip-thrust', 'peso-muerto-rumano', 'sentadilla-bulgara'] },
  abdomen: { name: 'Abdomen', casa: ABS, libre: ABS, gym: ['elevacion-piernas', 'crunch', 'plancha', 'bicho-muerto'] },
};
export const MUSCLE_IDS = Object.keys(MUSCLES) as MuscleId[];
export const isMuscle = (id: string): id is MuscleId => Object.hasOwn(MUSCLES, id);
export const isStrength = (id: string | undefined): id is StrengthId => id === 'A' || id === 'B' || (!!id && isMuscle(id));
export const strengthTitle = (id: StrengthId) => (isMuscle(id) ? MUSCLES[id].name : `Rutina ${id}`);
/** Todo lo que trabaja un músculo, en cualquier lugar: sirve para contar las series de la semana. */
export const exercisesFor = (m: MuscleId) => [...new Set([...MUSCLES[m].casa, ...MUSCLES[m].libre, ...MUSCLES[m].gym])];

/** Dosis para crecer, sin depender del objetivo. setsFor suma una serie al nivel avanzado: quedan de 6 a 13 series por sesión. */
function muscleDose(e: Exercise, first: boolean, level: Level): Exercise {
  const sets = level === 'principiante' || (level === 'avanzado' && !first) ? 2 : 3;
  if (!e.usesWeight) return { ...e, sets };
  return e.main ? { ...e, sets, repsMin: 6, repsMax: 10, restSec: 120 } : { ...e, sets, repsMin: 10, repsMax: 15, restSec: 75 };
}

export const MAX_PRIORITIES = 2;
/** El plan de salud es suave a propósito: no se le suma nada. */
export const takesPriorities = (f: Focus) => f !== 'salud';
const HARD = ['dominadas', 'flexion-declinada'];

/** Un ejercicio más por cada músculo prioritario. A y B usan ejercicios distintos si los hay. */
function extrasFor(r: RoutineId, { place, focus, level, priorities = [] }: Program): Exercise[] {
  if (!takesPriorities(focus)) return [];
  const plan = ROUTINES[place][focus];
  const out: string[] = [];
  for (const m of priorities) {
    const options = MUSCLES[m][place].filter((id) => !plan[r].includes(id) && !out.includes(id) && (level !== 'principiante' || !HARD.includes(id)));
    const fresh = options.filter((id) => !plan.A.includes(id) && !plan.B.includes(id));
    const id = (r === 'B' ? fresh[1] : undefined) ?? fresh[0] ?? options[0];
    if (id) out.push(id);
  }
  return out.map((id) => muscleDose(exerciseById(id)!, false, level));
}

export const routineExercises = (r: StrengthId, p: Program): Exercise[] =>
  isMuscle(r) ? MUSCLES[r][p.place].map((id, i) => muscleDose(exerciseById(id)!, i === 0, p.level)) : [...ROUTINES[p.place][p.focus][r].map((id) => dose(exerciseById(id)!, p)), ...extrasFor(r, p)];

export const MUSCLE_TIPS = [
  'Lo más fácil: elige uno o dos músculos en Tu objetivo y la app los suma a tus Rutinas A y B.',
  'Apunta a unas 10 series por semana de ese músculo, contando todo. Si ya entrenas hace tiempo, súbelas poco a poco: con más se puede crecer algo más, pero más no siempre es mejor.',
  'Repártelas en dos días y deja al menos uno en medio. En una sola sesión, a partir de unas 11 series cada una aporta menos.',
  'Termina las series cuando todavía podrías hacer 1 a 3 repeticiones más. No hace falta llegar al fallo.',
];

/** En qué rutina del plan está un ejercicio, si está. */
export const routineWith = (id: string, p: Program) => (['A', 'B'] as const).find((r) => routineExercises(r, p).some((e) => e.id === id));

/** Cada sesión recuerda su plan: cambiar de objetivo no altera una sesión abierta ni el historial. */
export const planKey = (p: Program) => [p.place, p.focus, ...(p.priorities?.length ? [p.priorities.join(',')] : [])].join(':');
export function programOf(key: string | null, level: Level): Program {
  const [place, focus, priorities] = (key ?? 'casa:recomponer').split(':');
  return { place: place as Place, focus: focus as Focus, level, ...(priorities && { priorities: priorities.split(',').filter(isMuscle) }) };
}

export const losesWeight = (f: Focus) => f === 'grasa' || f === 'recomponer';

export const SOURCES = [
  { title: 'Guía de entrenamiento de fuerza 2026, Colegio Americano de Medicina del Deporte', url: 'https://doi.org/10.1249/MSS.0000000000003897' },
  { title: 'Directrices de actividad física, Organización Mundial de la Salud', url: 'https://www.ncbi.nlm.nih.gov/books/NBK566046/' },
  { title: 'Fuerza al bajar de peso, revisión de 2025', url: 'https://doi.org/10.1136/bmjsem-2024-002363' },
  { title: 'Cargas ligeras y pesadas, revisión de 2017', url: 'https://doi.org/10.1519/JSC.0000000000002200' },
  { title: 'Series por semana en personas entrenadas, ensayo de 2025', url: 'https://pubmed.ncbi.nlm.nih.gov/39665246/' },
  { title: 'De 16 a 32 series semanales en personas entrenadas, ensayo de 2019', url: 'https://pubmed.ncbi.nlm.nih.gov/31868813/' },
  { title: 'Series por sesión, análisis preliminar de 2025', url: 'https://sportrxiv.org/index.php/server/preprint/view/537' },
  { title: 'Cuándo subir el peso, Colegio Americano de Medicina del Deporte, 2009', url: 'https://pubmed.ncbi.nlm.nih.gov/19204579/' },
  { title: 'Proteína y ejercicio, Sociedad Internacional de Nutrición Deportiva, 2017', url: 'https://pubmed.ncbi.nlm.nih.gov/28642676/' },
  { title: 'Proteína en mayores de 65 años, grupo PROT-AGE, 2013', url: 'https://doi.org/10.1016/j.jamda.2013.05.021' },
  { title: 'Agua al día en adultos, Autoridad Europea de Seguridad Alimentaria', url: 'https://www.efsa.europa.eu/en/topics/topic/dietary-reference-values' },
  { title: 'Hidratación en personas mayores, guía ESPEN de 2022', url: 'https://pubmed.ncbi.nlm.nih.gov/35306388/' },
  { title: 'Proteína y músculo, revisión de 2018', url: 'https://doi.org/10.1136/bjsports-2017-097608' },
];
