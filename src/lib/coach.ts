import { daysBetween, type DayKey } from './dates.ts';
import type { MuscleId } from './exercises.ts';
import { fmt, type Level, type Profile } from './profile.ts';
import type { Point } from './progress.ts';

export type Source = { title: string; url: string };

// ---------- Creatina y proteína en polvo ----------
/** 0,1 g por kilo al día, entre 3 y 5 g: lo que recomiendan las revisiones para adultos sanos. */
export const creatineFor = (kg: number) => Math.min(5, Math.max(3, Math.round(kg / 5) / 2));

export function creatineAdvice(kg: number, g: number): { ok: boolean; text: string } {
  const goal = creatineFor(kg);
  if (g < 3) return { ok: false, text: `Es poco para notar algo. Con tu peso, lo habitual son ${fmt(goal)} g al día.` };
  if (g <= 5) return { ok: true, text: `Bien: lo estudiado son de 3 a 5 g al día. Con tu peso bastan ${fmt(goal)} g.` };
  if (g <= 10) return { ok: false, text: `Más de lo que necesitas. Con ${fmt(goal)} g al día logras lo mismo y te dura más.` };
  return { ok: false, text: `Es demasiado para todos los días. Baja a ${fmt(goal)} g: tomar más no da más músculo y puede caerte mal al estómago.` };
}

/** De mayor a menor. Sirven para completar la proteína que falta en el día. */
const ADD_ONS = [
  { text: 'un filete de pollo', g: 37 },
  { text: 'una lata de sardina', g: 25 },
  { text: 'dos huevos', g: 13 },
  { text: 'un vaso de leche', g: 8 },
];

/** Comida normal que cubre lo que falta: "un filete de pollo y un vaso de leche". */
export function foodFor(grams: number): string {
  const out: string[] = [];
  let left = grams;
  for (const a of ADD_ONS) if (left >= a.g - 5) { out.push(a.text); left -= a.g; }
  if (!out.length) out.push('un vaso de leche');
  return out.length === 1 ? out[0] : `${out.slice(0, -1).join(', ')} y ${out[out.length - 1]}`;
}

/** ¿Hace falta proteína en polvo? Compara la meta con lo que ya registra. `average`: null si no hay comidas anotadas. */
export function powderAdvice(average: number | null, goal: number, scoopG: number): string {
  if (average === null) return 'Registra tus comidas unos días y aquí verás si te hace falta o si ya llegas con la comida.';
  const gap = Math.round(goal - average);
  if (gap <= 5) return `No te hace falta: ya promedias ${fmt(average, 0)} g al día con lo que registras.`;
  const scoops = Math.max(1, Math.round(gap / scoopG));
  return `Promedias ${fmt(average, 0)} g y tu meta empieza en ${fmt(goal)}. Te faltan unos ${gap} g: ${foodFor(gap)}. O ${scoops === 1 ? 'una medida' : `${scoops} medidas`} de polvo.`;
}

// ---------- Ritmo de peso ----------
export type Direction = 'baja' | 'sube' | null;
export const directionOf = (p: Pick<Profile, 'goalKg'>, kg: number): Direction => (p.goalKg < kg ? 'baja' : p.goalKg > kg ? 'sube' : null);

/** Kilos por semana recomendables: del 0,5 al 1 % del peso al bajar y del 0,25 al 0,5 % al subir. */
export const paceFor = (dir: 'baja' | 'sube', kg: number): [number, number] => (dir === 'baja' ? [0.005 * kg, 0.01 * kg] : [0.0025 * kg, 0.005 * kg]);

/** Cambio real en kilos por semana en las últimas cuatro. null si los registros no cubren dos semanas. */
export function weeklyChange(weights: Point[], today: DayKey): number | null {
  const recent = weights.filter((w) => daysBetween(w.date, today) <= 28);
  if (recent.length < 2) return null;
  const a = recent[0], b = recent[recent.length - 1];
  const days = daysBetween(a.date, b.date);
  return days < 14 ? null : ((b.value - a.value) / days) * 7;
}

export function paceAdvice(dir: 'baja' | 'sube', kg: number, change: number | null): string {
  const [min, max] = paceFor(dir, kg);
  const verb = dir === 'baja' ? 'bajar' : 'subir';
  const target = `Buen ritmo para ti: ${verb} de ${fmt(min, 1)} a ${fmt(max, 1)} kg por semana.`;
  if (change === null) return `${target} Regístralo una vez por semana y te diré cómo vas.`;
  const speed = dir === 'baja' ? -change : change;
  const now = Math.abs(change) < 0.05 ? 'Ahora te mantienes' : `Ahora ${change < 0 ? 'bajas' : 'subes'} unos ${fmt(Math.abs(change), 1)} kg`;
  if (speed > max * 1.1) return `${target} ${now}: es rápido. ${dir === 'baja' ? 'Come un poco más, sobre todo proteína, para no perder músculo.' : 'Quita un extra al día: lo que sobra suele ser grasa.'}`;
  if (speed < min * 0.9) return `${target} ${now}. ${dir === 'baja' ? 'Quita bebidas azucaradas y frituras, o camina 10 minutos más al día.' : 'Suma cada día un vaso de leche, un plátano y un puñado de maní.'}`;
  return `${target} ${now}: vas muy bien, sigue así.`;
}

// ---------- Guía para crecer ----------
/** Series semanales por músculo que sirven de referencia. */
export const WEEKLY_SETS = 10;

export function growthSteps({ proteinMin, proteinMax, level, kg }: { proteinMin: number; proteinMax: number; level: Level; kg: number }): { title: string; what: string; why: string }[] {
  return [
    { title: 'Haz suficientes series', what: level === 'principiante' ? `Empieza con 4 a 6 por músculo a la semana y acércate a ${WEEKLY_SETS}.` : `Unas ${WEEKLY_SETS} por músculo a la semana. Si te recuperas bien, suma dos cada pocas semanas.`, why: 'Es lo que más se nota: a más series, más músculo, aunque cada una suma menos que la anterior. Da igual repartirlas en dos o en tres días.' },
    { title: 'Que cueste al final', what: 'Termina cada serie cuando solo podrías hacer 1 a 3 repeticiones más.', why: 'Quedarte lejos del límite da menos músculo. Llegar siempre al fallo cansa mucho y no hace falta.' },
    { title: 'Sube poco a poco', what: 'Cuando llegues al máximo de repeticiones en todas las series, sube el peso. Sin pesas: más repeticiones o una versión más difícil.', why: 'El cuerpo solo cambia si le pides algo más. La app te avisa cuándo toca.' },
    { title: 'Recorrido completo y sin prisa', what: 'Baja en dos o tres segundos hasta sentir el estiramiento.', why: 'Varios estudios ven más músculo al trabajar estirado: tríceps con los brazos sobre la cabeza, curl femoral sentado y talones de pie.' },
    { title: 'Come tu proteína', what: `De ${fmt(proteinMin)} a ${fmt(proteinMax)} g al día: unos ${Math.round(proteinMin / 4)} g en cada una de 4 comidas.`, why: 'Cuenta sobre todo el total del día. No importa si es justo después de entrenar.' },
    { title: 'Duerme', what: 'De 7 a 9 horas. Si un músculo sigue muy dolorido, dale un día más.', why: 'En un estudio, una noche sin dormir redujo un 18 % la fabricación de músculo.' },
    { title: 'Creatina, si quieres', what: `${fmt(creatineFor(kg))} g al día, a cualquier hora. Es opcional.`, why: 'Es el suplemento con mejores pruebas, pero su efecto en el músculo es pequeño. Sin lo anterior, no hace nada.' },
  ];
}

export const MYTHS = [
  '«Las escaleras o las descendentes dan más músculo.» Con el mismo trabajo, dan lo mismo. Sirven para ahorrar tiempo o sumar repeticiones.',
  '«Hay ejercicios que queman la grasa de la barriga.» No se puede elegir de dónde sale.',
  '«Hay que sentir dolor al día siguiente.» No es señal de haber crecido más.',
  '«Hay que comer muchísimo.» Comer de más añade sobre todo grasa.',
];

// ---------- Formas de hacer las series ----------
export type Method = { id: string; name: string; what: string; example: string[]; best: string; care: string };

export const METHODS: Method[] = [
  { id: 'escalera', name: 'Escalera', what: 'Haces 1 repetición, descansas un poco, haces 2, luego 3, y así.', example: ['1 flexión, descansa 20 segundos', '2 flexiones, descansa 20 segundos', '3 flexiones, descansa 20 segundos', '4 flexiones y descansa 2 minutos. Repite 3 veces: 30 en total'], best: 'Para ejercicios que te cuestan, como flexiones o dominadas: sumas muchas sin agotarte.', care: 'Quédate en la mitad de tu máximo. No busques el fallo.' },
  { id: 'piramide', name: 'Pirámide', what: 'En cada serie subes el peso y bajas las repeticiones.', example: ['12 repeticiones con 10 kg', '10 repeticiones con 12 kg', '8 repeticiones con 14 kg'], best: 'Para llegar al peso fuerte ya caliente, en ejercicios grandes.', care: 'Las primeras series también tienen que costar algo.' },
  { id: 'superserie', name: 'Superserie', what: 'Dos ejercicios de músculos contrarios seguidos, y luego descansas.', example: ['10 repeticiones de press de pecho', 'Sin descansar, 10 repeticiones de remo', 'Descansa 90 segundos. Repite 3 veces'], best: 'Para acabar antes: en un estudio, un 36 % menos de tiempo con resultados parecidos.', care: 'Junta pecho con espalda o bíceps con tríceps. No juntes dos ejercicios pesados de pierna.' },
  { id: 'descendente', name: 'Descendente', what: 'Al terminar la serie, bajas el peso y sigues sin descansar.', example: ['10 repeticiones de curl con 10 kg', 'Sin descansar, las que puedas con 7,5 kg', 'Sin descansar, las que puedas con 5 kg'], best: 'Para la última serie de brazos, hombros o máquinas, si tienes poco tiempo.', care: 'Cansa mucho. Una por músculo es suficiente. No la hagas con barra.' },
  { id: 'pausa', name: 'Descanso-pausa', what: 'Una serie larga, y luego varias muy cortas con descansos de 15 segundos.', example: ['12 repeticiones que te cuesten', 'Descansa 15 segundos y haz 4', 'Descansa 15 segundos y haz 4', 'Descansa 15 segundos y haz las que puedas'], best: 'Para hacer en 2 minutos el trabajo de varias series.', care: 'Mejor en máquinas o ejercicios sencillos, cuando ya dominas la técnica.' },
];

/** Los mejores para cada músculo sin repetir la lista del plan: por qué se eligieron. */
export const MUSCLE_WHY: Record<MuscleId, string> = {
  pecho: 'Combina un empuje pesado con uno que estire el pecho.',
  espalda: 'Mezcla un tirón desde arriba con un remo hacia el cuerpo.',
  hombros: 'El press trabaja la parte de adelante. Para verlos anchos, las elevaciones laterales.',
  brazos: 'El tríceps es la parte más grande del brazo. Crece más con los brazos sobre la cabeza.',
  piernas: 'Una sentadilla para el muslo y un curl o peso muerto para la parte de atrás. Los talones, de pie.',
  gluteos: 'Un ejercicio que los estire abajo y otro que los apriete arriba.',
  abdomen: 'Se entrena como cualquier músculo. Para que se vea, además hay que bajar grasa.',
};

export const GROWTH_SOURCES: Source[] = [
  { title: 'Series y frecuencia semanal, 67 estudios, 2026', url: 'https://doi.org/10.1007/s40279-025-02344-w' },
  { title: 'Cerca del fallo: músculo y fuerza, 2024', url: 'https://doi.org/10.1007/s40279-024-02069-2' },
  { title: 'Entrenar con poco tiempo, revisión de 2021', url: 'https://doi.org/10.1007/s40279-021-01490-1' },
  { title: 'Tríceps con los brazos sobre la cabeza, 2022', url: 'https://pubmed.ncbi.nlm.nih.gov/35819335/' },
  { title: 'Curl femoral sentado o acostado, 2021', url: 'https://doi.org/10.1249/MSS.0000000000002523' },
  { title: 'Talones de pie o sentado, 2023', url: 'https://doi.org/10.3389/fphys.2023.1272106' },
  { title: 'Proteína por comida, 2018', url: 'https://doi.org/10.1186/s12970-018-0215-1' },
  { title: 'Una noche sin dormir y el músculo, 2021', url: 'https://doi.org/10.14814/phy2.14660' },
  { title: 'Cuánto subir de peso por semana, 2019', url: 'https://doi.org/10.3390/sports7070154' },
  { title: 'Comer un poco o mucho de más, 2023', url: 'https://doi.org/10.1186/s40798-023-00651-y' },
  { title: 'Bajar de peso despacio o rápido, 2011', url: 'https://doi.org/10.1123/ijsnem.21.2.97' },
  { title: 'Recorte de calorías y músculo, 2022', url: 'https://doi.org/10.1111/sms.14075' },
];
export const METHOD_SOURCES: Source[] = [
  { title: 'Pirámide y descendente frente a series normales, 2017', url: 'https://doi.org/10.1007/s00421-016-3529-1' },
  { title: 'Series descendentes, revisión de 2023', url: 'https://doi.org/10.1186/s40798-023-00620-5' },
  { title: 'Superseries, revisión de 2025', url: 'https://doi.org/10.1007/s40279-025-02176-8' },
  { title: 'Superseries: menos tiempo, mismos resultados', url: 'https://rgu-repository.worktribe.com/output/2934908/less-time-same-gains-comparison-of-superset-vs-traditional-set-training-on-muscular-adaptations' },
  { title: 'Entrenar con poco tiempo, revisión de 2021', url: 'https://doi.org/10.1007/s40279-021-01490-1' },
  { title: 'Escaleras para dominadas, Infantería de Marina de EE. UU.', url: 'https://www.marines.mil/Portals/1/Docs/PullupTrainingGuide.pdf' },
];
export const SUPPLEMENT_SOURCES: Source[] = [
  { title: 'Creatina, Sociedad Internacional de Nutrición Deportiva, 2017', url: 'https://doi.org/10.1186/s12970-017-0173-z' },
  { title: 'Dudas comunes sobre la creatina, 2021', url: 'https://doi.org/10.1186/s12970-021-00412-w' },
  { title: 'Creatina y crecimiento muscular, 2023', url: 'https://doi.org/10.3390/nu15092116' },
  { title: 'Creatina y riñón, revisión de 2025', url: 'https://doi.org/10.1186/s12882-025-04558-6' },
  { title: 'Proteína y músculo, revisión de 2018', url: 'https://doi.org/10.1136/bjsports-2017-097608' },
];
