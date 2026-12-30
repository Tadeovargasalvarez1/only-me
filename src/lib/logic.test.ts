import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, clock, longDate, mondayOf } from './dates.ts';
import { EXERCISES, exerciseById } from './exercises.ts';
import { durationLabel, fulfills, nextWeight, planFor, routineMinutes, sessionMinutes, setsFor, weekPlan } from './plan.ts';
import { elapsedOf, hiitDays, hiitExercises, hiitMinutes, hiitSteps, pauseRun, positionAt, resumeRun, runMinutes, totalSeconds, usesHiit, variantFor, type HiitRun } from './hiit.ts';
import { defaultProfile, formFromProfile, parseDecimal, parseDumbbells, validateProfile } from './profile.ts';
import { ageOf, bornFrom, goalsFor } from './goals.ts';
import { advise, changeLoad, mergeLoads, startLoad, weightedExercises } from './loads.ts';
import { AIMS, aimOf, IDEAS, ideaFoods, ideaKcal, ideaProtein, ideasFor, menuFor, menuNote } from './ideas.ts';
import { FOODS, MEAL_SLOTS } from './foods.ts';
import { creatineAdvice, creatineFor, directionOf, foodFor, growthSteps, MUSCLE_WHY, paceAdvice, paceFor, powderAdvice, weeklyChange } from './coach.ts';
import { addTime, hiitSegments, nextTurn, strengthSegments } from './live.ts';
import { ladderExercises, ladderFor, LADDERS } from './ladder.ts';
import { exercisesFor, FOCUS, FOCUS_IDS, isStrength, MUSCLE_IDS, PLACES, planKey, programOf, routineExercises, routineWith } from './programs.ts';
import { kgLeft, milestones, progressFraction, weightSummary } from './progress.ts';
import { recurring, upcomingAll, upcomingTraining } from './reminders.ts';

const START = '2026-12-23'; // miércoles
const P = defaultProfile(START);

test('calendario: semana 1 es A-B-A y la siguiente B-A-B', () => {
  const kinds = (d: string) => weekPlan(d, P).map((x) => x.plan.kind);
  assert.deepEqual(kinds(START), ['A', 'caminata', 'B', 'caminata', 'A', 'caminata', 'descanso']);
  assert.deepEqual(kinds(addDays(START, 7)), ['B', 'caminata', 'A', 'caminata', 'B', 'caminata', 'descanso']);
  assert.deepEqual(kinds(addDays(START, 14)), kinds(START));
  assert.deepEqual(planFor('2026-12-26', P), { kind: 'caminata', title: 'Caminata', minutes: [30, 40] });
});

test('fechas locales y cambio de año', () => {
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(mondayOf('2026-12-27'), '2026-12-21');
  assert.equal(longDate(START), 'Miércoles 23 de diciembre');
  assert.equal(clock(125), '2:05');
});

test('series según nivel y sesión adaptada', () => {
  const press = EXERCISES.find((e) => e.id === 'press-hombros')!;
  assert.equal(setsFor(press, 'principiante', false), 2);
  assert.equal(setsFor(press, 'principiante', true), 1);
  assert.equal(setsFor(press, 'intermedio', false), 3);
  assert.equal(setsFor({ ...press, sets: 1 }, 'principiante', true), 1);
  assert.ok(routineMinutes('A', P, true) < routineMinutes('A', P));
});

test('duración: una sesión olvidada no cuenta horas de más', () => {
  const min = 60_000;
  assert.equal(sessionMinutes(0, 30 * min, 32 * min), 32);
  assert.equal(sessionMinutes(0, 30 * min, 600 * min), 30);
});

test('progreso al bajar de peso', () => {
  assert.equal(progressFraction(80, 70, 80), 0);
  assert.equal(progressFraction(80, 70, 75), 0.5);
  assert.equal(progressFraction(80, 70, 69), 1);
  assert.equal(progressFraction(80, 70, 83), 0);
});

test('objetivos: sin registros no hay nada alcanzado', () => {
  const base = { startKg: 80, goalKg: 70, weights: [], strength: [], walks: [], proteinDays: [], waterDays: [] };
  assert.ok(milestones(base).every((m) => m.date === null));
  const m = milestones({ ...base, weights: [{ date: '2027-01-01', value: 78 }, { date: '2027-02-01', value: 74.8 }], strength: ['2026-12-23'] });
  assert.equal(m.find((x) => x.id === 'peso-75')?.date, '2027-02-01');
  assert.equal(m.find((x) => x.id === 'fuerza-1')?.date, '2026-12-23');
  assert.equal(m.find((x) => x.id === 'objetivo')?.date, null);
});

test('validación de formularios', () => {
  assert.equal(parseDecimal('97,5'), 97.5);
  assert.equal(parseDecimal('abc'), null);
  assert.equal(parseDecimal('-3'), null);
  assert.deepEqual(parseDumbbells('10, 5 7,5'), [5, 7.5, 10]);
  assert.deepEqual(parseDumbbells(''), []);
  assert.equal(parseDumbbells('5 x'), null);
  const home = { lose: true, place: 'casa', auto: false } as const;
  assert.equal(formFromProfile({ ...P, waterMl: 1750 }, 30).waterL, '1,75');
  const form = formFromProfile({ ...defaultProfile(START), onboarded: true, dumbbells: [5, 7.5] }, 30);
  assert.deepEqual(validateProfile(form, home).errors, {});
  assert.deepEqual(validateProfile(form, home).values.dumbbells, [5, 7.5]);
  assert.deepEqual(Object.keys(validateProfile(formFromProfile(defaultProfile(START), null), home).errors).sort(), ['age', 'goalKg', 'heightCm', 'startKg'], 'al empezar hay que escribir los datos propios');
  assert.ok(validateProfile({ ...form, age: '17' }, home).errors.age);
  assert.ok(validateProfile({ ...form, age: '30,5' }, home).errors.age);
  assert.ok(validateProfile({ ...form, goalKg: '99' }, home).errors.goalKg);
  assert.ok(validateProfile({ ...form, goalKg: '40' }, home).errors.goalKg);
  assert.ok(validateProfile({ ...form, proteinMax: '100' }, home).errors.proteinMax);
  // Lo que no se pregunta no bloquea ni se guarda.
  const gym = validateProfile({ ...form, dumbbells: 'x', proteinMax: 'x', waterL: '' }, { lose: true, place: 'gym', auto: true });
  assert.deepEqual(gym.errors, {});
  assert.ok(!('dumbbells' in gym.values) && !('proteinMin' in gym.values) && gym.values.barKg === 20 && gym.values.machineStep === 5);
  assert.deepEqual(validateProfile({ ...form, barKg: 'x', dumbbells: 'x' }, { lose: true, place: 'libre', auto: true }).errors, {});
});

test('recordatorios: solo futuros, sin domingos y sin lo ya hecho hoy', () => {
  const p = defaultProfile(START);
  const now = new Date(2026, 11, 23, 9, 0);
  const list = upcomingTraining(p, now, false);
  assert.equal(list[0].title, 'Hoy toca Rutina B');
  assert.equal(list.length, 24);
  assert.ok(list.every((n) => n.date > now && n.date.getDay() !== 0));
  assert.ok(upcomingTraining(p, now, true)[0].title.includes('caminar'));
  assert.equal(upcomingTraining(p, new Date(2026, 11, 23, 19, 0), false).length, 23);
});

test('el peso avanza por las mancuernas disponibles', () => {
  assert.equal(nextWeight(null, 1, [5, 7.5, 10]), 5);
  assert.equal(nextWeight(7.5, 1, [5, 7.5, 10]), 10);
  assert.equal(nextWeight(10, 1, [5, 7.5, 10]), 10);
  assert.equal(nextWeight(6, -1, [5, 7.5, 10]), 5);
  assert.equal(nextWeight(null, 1, []), 0.5);
  assert.equal(nextWeight(0, -1, []), 0);
});

test('avisos con fecha: respeta lo apagado, el día de peso y lo ya pasado hoy', () => {
  const p = { ...defaultProfile(START), programStart: START };
  const now = new Date(2026, 11, 23, 14, 0); // miércoles, tras el desayuno, el almuerzo y el primer vaso
  const list = upcomingAll(p, now, false);
  const count = (title: string) => list.filter((n) => n.title === title).length;
  assert.equal(count('¿Ya comiste?'), 28 * 3 - 2);
  assert.equal(count('Revisa tu agua'), 28 * 3 - 1);
  assert.equal(count('Registra tu peso'), 4);
  assert.ok(list.filter((n) => n.title === 'Registra tu peso').every((n) => n.date.getDay() === 1 && n.date.getHours() === 7));
  assert.ok(list.every((n, i) => n.date > now && (i === 0 || n.date >= list[i - 1].date)));
  assert.ok(list.length <= 400, 'el servidor de avisos admite 400');
  const off = { ...p, reminders: { ...p.reminders, meals: { ...p.reminders.meals, on: false }, water: { ...p.reminders.water, on: false } } };
  assert.deepEqual(recurring(off).map((n) => n.title), ['Registra tu peso']);
});

test('el plan de siempre no cambia: mismas rutinas y mismas series', () => {
  assert.deepEqual(routineExercises('A', P).map((e) => e.id), ['sentadilla-goblet', 'press-suelo', 'remo-mancuerna', 'press-hombros', 'plancha']);
  assert.deepEqual(routineExercises('B', P).map((e) => e.id), ['peso-muerto-rumano', 'zancada-atras', 'curl-biceps', 'elevaciones-laterales', 'extension-triceps']);
  assert.ok(routineExercises('A', P).every((e) => e === exerciseById(e.id)));
  assert.deepEqual(programOf(null, 'principiante'), { place: 'casa', focus: 'recomponer', level: 'principiante' });
  assert.deepEqual(programOf(planKey({ place: 'gym', focus: 'fuerza', level: 'avanzado' }), 'avanzado'), { place: 'gym', focus: 'fuerza', level: 'avanzado' });
});

test('los 18 planes son válidos: equipo disponible, sin repetidos, duración razonable', () => {
  const allowed = { casa: ['cuerpo', 'mancuernas'], libre: ['cuerpo'], gym: ['cuerpo', 'mancuernas', 'gym'] };
  const used = new Set<string>();
  for (const { id: place } of PLACES) for (const focus of FOCUS_IDS) for (const level of ['principiante', 'intermedio', 'avanzado'] as const) for (const r of ['A', 'B'] as const) {
    const list = routineExercises(r, { place, focus, level });
    const name = `${place} ${focus} ${level} ${r}`;
    assert.ok(list.length >= 4 && new Set(list.map((e) => e.id)).size === list.length, name);
    for (const e of list) {
      used.add(e.id);
      assert.ok(allowed[place].includes(e.gear), `${name}: ${e.id}`);
      assert.ok(e.repsMin <= e.repsMax && setsFor(e, level, false) >= 2, `${name}: ${e.id}`);
    }
    const min = routineMinutes(r, { place, focus, level });
    assert.ok(min >= 12 && min <= 85, `${name}: ${min} min`);
  }
  for (const { id: place } of PLACES) for (const m of MUSCLE_IDS) for (const level of ['principiante', 'intermedio', 'avanzado'] as const) {
    const list = routineExercises(m, { place, focus: 'salud', level });
    const total = list.reduce((n, e) => n + setsFor(e, level, false), 0);
    for (const e of list) { used.add(e.id); assert.ok(allowed[place].includes(e.gear), `${place} ${m}: ${e.id}`); assert.ok(exercisesFor(m).includes(e.id)); }
    assert.ok(new Set(list.map((e) => e.id)).size === list.length && total >= 6 && total <= 13, `${place} ${m} ${level}: ${total} series`);
  }
  assert.ok(isStrength('pecho') && isStrength('A') && !isStrength('caminata') && !isStrength(undefined) && !isStrength('toString'));
  for (const variant of ['suave', 'media', 'fuerte'] as const) for (const joints of [true, false]) for (const jumps of [true, false]) hiitExercises({ variant, joints, jumps }).forEach((id) => used.add(id));
  assert.deepEqual(EXERCISES.filter((e) => !used.has(e.id)).map((e) => e.id), [], 'todos los ejercicios están en algún plan');
  assert.equal(routineWith('press-banca', { place: 'casa', focus: 'musculo', level: 'principiante' }), undefined);
  assert.equal(routineWith('peso-muerto', { place: 'gym', focus: 'fuerza', level: 'principiante' }), 'B');
});

test('semanas por objetivo: alternan A y B y descansan el domingo', () => {
  const kinds = (focus: keyof typeof FOCUS, d: string) => weekPlan(d, { programStart: START, focus }).map((x) => x.plan.kind[0]).join('');
  assert.equal(kinds('musculo', START), 'ABcABcd');
  assert.equal(kinds('musculo', addDays(START, 7)), 'ABcABcd');
  assert.equal(kinds('fuerza', START), 'AdBdAcd');
  assert.equal(kinds('fuerza', addDays(START, 7)), 'BdAdBcd');
  assert.equal(kinds('recomponer', addDays(START, -7)), 'BcAcBcd');
  assert.ok(FOCUS_IDS.every((f) => FOCUS[f].week.length === 7 && FOCUS[f].week[0] === null));
  assert.equal(durationLabel(planFor('2026-12-22', { programStart: START, focus: 'grasa' }), P), '40-50 min');
});

test('ganar músculo llega a unas 10 series semanales de empuje, espalda y piernas', () => {
  for (const place of ['casa', 'gym'] as const) {
    const p = { place, focus: 'musculo', level: 'principiante' } as const;
    const weekly = (g: string) => 2 * (['A', 'B'] as const).flatMap((r) => routineExercises(r, p)).filter((e) => e.group === g).reduce((n, e) => n + setsFor(e, 'principiante', false), 0);
    for (const g of ['empuje', 'espalda', 'piernas']) assert.ok(weekly(g) >= 10, `${place} ${g}: ${weekly(g)}`);
  }
});

test('peso: también sirve para subir o mantenerse', () => {
  assert.equal(progressFraction(60, 66, 63), 0.5);
  assert.equal(progressFraction(60, 66, 59), 0);
  assert.equal(kgLeft(60, 66, 63), 3);
  assert.equal(kgLeft(80, 70, 75), 5);
  assert.equal(weightSummary(80, 70, 75), 'Has bajado 5 kg, el 50 % del camino.');
  assert.equal(weightSummary(60, 66, 63), 'Has subido 3 kg, el 50 % del camino.');
  assert.ok(weightSummary(60, 66, 59).startsWith('Estás 1 kg por debajo'));
  const up = milestones({ startKg: 60, goalKg: 66, weights: [{ date: '2027-01-01', value: 61 }, { date: '2027-02-01', value: 66 }], strength: [], walks: [], proteinDays: [], waterDays: [] });
  assert.equal(up.find((m) => m.id === 'objetivo')?.date, '2027-02-01');
  const form = formFromProfile({ ...P, onboarded: true, goalKg: 100 }, 30);
  assert.ok(validateProfile(form, { lose: true, place: 'casa', auto: true }).errors.goalKg);
  assert.deepEqual(validateProfile(form, { lose: false, place: 'casa', auto: true }).errors, {});
  assert.equal(nextWeight(40, 1, [], 2.5), 42.5);
});

test('ideas de comida: ingredientes conocidos, proteína real y opciones para cada momento', () => {
  for (const i of IDEAS) {
    assert.ok(ideaFoods(i).every((x) => x.food && x.amount > 0), i.id);
    assert.ok(ideaProtein(i) >= 10 && ideaProtein(i) <= 60, `${i.id}: ${ideaProtein(i)} g`);
  }
  assert.equal(new Set(IDEAS.map((i) => i.id)).size, IDEAS.length);
  assert.ok(MEAL_SLOTS.every((s) => ideasFor(s).length >= 4 && ideasFor(s)[0].cost === 1));
});

test('edad: avanza sola en el aniversario', () => {
  const born = bornFrom(30, '2026-12-26');
  assert.equal(ageOf(born, '2026-12-26'), 30);
  assert.equal(ageOf(born, '2027-12-25'), 30);
  assert.equal(ageOf(born, '2027-12-26'), 31);
});

test('metas: dependen del peso, la estatura, la edad y el objetivo', () => {
  const base = { kg: 70, heightCm: 170, age: 30, focus: 'recomponer' } as const;
  assert.deepEqual(goalsFor(base), { proteinMin: 100, proteinMax: 125, waterMl: 2000 });
  assert.equal(goalsFor({ ...base, focus: 'musculo' }).proteinMin, 110);
  assert.deepEqual(goalsFor({ ...base, focus: 'musculo', age: 70 }), { proteinMin: 85, proteinMax: 110, waterMl: 2000 });
  // Más peso sube las metas hasta un IMC de 30; con más estatura, el tope es más alto.
  assert.ok(goalsFor({ ...base, kg: 85 }).waterMl > goalsFor(base).waterMl);
  assert.deepEqual(goalsFor({ ...base, kg: 120 }), goalsFor({ ...base, kg: 160 }));
  assert.ok(goalsFor({ ...base, kg: 120, heightCm: 185 }).proteinMin > goalsFor({ ...base, kg: 120 }).proteinMin);
  assert.equal(goalsFor({ ...base, kg: 45, heightCm: 150 }).waterMl, 1500);
  assert.equal(goalsFor({ ...base, kg: 45, heightCm: 150, age: 80 }).waterMl, 2000);
  assert.equal(goalsFor({ ...base, kg: 300, heightCm: 230 }).waterMl, 3500);
});

const GYM = { ...P, place: 'gym' as const, dumbbells: [3, 4] };
const sets = (kg: number | null, ...reps: number[]) => reps.map((r) => ({ kg, reps: r }));

test('peso inicial: prudente para quien empieza, el suyo para quien ya entrena', () => {
  for (const place of ['casa', 'gym'] as const) for (const focus of FOCUS_IDS) {
    const program = { place, focus, level: 'principiante' } as const;
    for (const e of [...weightedExercises(program), ...MUSCLE_IDS.flatMap((m) => routineExercises(m, program)).filter((x) => x.usesWeight)]) {
      const kg = startLoad(e, { ...P, place });
      assert.ok(kg !== null && kg > 0 && kg <= 45, `${place} ${e.id}: ${kg}`);
    }
  }
  assert.equal(startLoad(exerciseById('press-banca')!, GYM), 20);
  assert.equal(startLoad(exerciseById('press-banca')!, { ...GYM, barKg: 15 }), 15);
  assert.equal(startLoad(exerciseById('prensa')!, { ...GYM, startLoads: { prensa: 80 } }), 80);
  assert.equal(startLoad(exerciseById('prensa')!, { ...GYM, level: 'intermedio' }), null);
  assert.equal(startLoad(exerciseById('curl-biceps')!, { ...P, dumbbells: [6, 10] }), 6, 'en casa, solo mancuernas que tiene');
  assert.equal(startLoad(exerciseById('plancha')!, GYM), null);
  assert.deepEqual(weightedExercises({ place: 'libre', focus: 'fuerza', level: 'principiante' }), []);
});

test('en el gimnasio, los saltos son los del gimnasio y no los de tus mancuernas', () => {
  assert.equal(changeLoad(exerciseById('press-hombros')!, 4, 1, GYM), 6.5);
  assert.equal(changeLoad(exerciseById('press-hombros')!, 3, 1, { ...GYM, place: 'casa' }), 4);
  assert.equal(changeLoad(exerciseById('prensa')!, 40, 1, GYM), 45);
  assert.equal(changeLoad(exerciseById('press-banca')!, 40, 1, GYM), 42.5);
});

test('progresión: sube, repite o baja según la última sesión', () => {
  const press = exerciseById('press-banca')!; // 3 series de 8-10
  const does = (last: ReturnType<typeof sets>, easy = false) => { const a = advise(press, last, GYM, easy); return [a.kind, a.kg]; };
  assert.deepEqual(does([]), ['inicio', 20]);
  assert.deepEqual(does(sets(40, 10, 10, 10)), ['sube', 42.5]);
  assert.deepEqual(does(sets(40, 10, 10, 9)), ['igual', 40]);
  assert.deepEqual(does(sets(40, 10, 10)), ['igual', 40], 'faltó una serie');
  assert.deepEqual(does([...sets(40, 10, 10, 10), ...sets(30, 12)]), ['sube', 42.5], 'el calentamiento no cuenta');
  assert.deepEqual(does(sets(20, 10, 10, 10)), ['igual', 20], 'un salto de más del 10 % pide dos repeticiones más');
  assert.deepEqual(does(sets(20, 12, 12, 12)), ['sube', 22.5]);
  assert.deepEqual(does(sets(40, 5, 5, 4)), ['baja', 37.5]);
  assert.deepEqual(does(sets(40, 10, 10, 10), true), ['igual', 40], 'con poca energía no se sube');
  assert.deepEqual(does(sets(null, 10, 10, 10)), ['inicio', 20]);
  assert.equal(advise(exerciseById('curl-biceps')!, sets(10, 15, 15, 15), { ...P, dumbbells: [5, 10] }).kg, 10, 'no hay mancuerna más pesada');
  assert.ok(advise(exerciseById('plancha')!, sets(null, 30, 30, 30), GYM).text.includes('Suma 5 segundos'));
});

test('pesos escritos a mano: vacío vuelve al sugerido y un error no se guarda', () => {
  assert.deepEqual(mergeLoads({ prensa: 40, 'press-banca': 30 }, { prensa: '', 'remo-polea': '32,5' }), { 'press-banca': 30, 'remo-polea': 32.5 });
  assert.equal(mergeLoads({}, { prensa: 'x' }), null);
  assert.equal(mergeLoads({}, { prensa: '900' }), null);
});

test('músculos prioritarios: un ejercicio más por músculo, sin repetir y sin tocar el plan de salud', () => {
  const allowed = { casa: ['cuerpo', 'mancuernas'], libre: ['cuerpo'], gym: ['cuerpo', 'mancuernas', 'gym'] };
  for (const { id: place } of PLACES) for (const focus of FOCUS_IDS) for (const level of ['principiante', 'intermedio', 'avanzado'] as const) for (const r of ['A', 'B'] as const) {
    const base = routineExercises(r, { place, focus, level });
    for (const a of MUSCLE_IDS) for (const b of MUSCLE_IDS) {
      const priorities = a === b ? [a] : [a, b];
      const p = { place, focus, level, priorities };
      const list = routineExercises(r, p);
      const name = `${place} ${focus} ${level} ${r} ${priorities}`;
      assert.deepEqual(list.slice(0, base.length), base, name);
      const extra = list.length - base.length;
      // Sin equipo, un mismo ejercicio puede servir a los dos músculos.
      assert.ok(focus === 'salud' ? extra === 0 : extra >= (place === 'libre' ? 1 : priorities.length) && extra <= priorities.length, `${name}: ${extra}`);
      assert.equal(new Set(list.map((e) => e.id)).size, list.length, name);
      assert.ok(list.every((e) => allowed[place].includes(e.gear)), name);
      assert.ok(level !== 'principiante' || list.slice(base.length).every((e) => e.id !== 'dominadas'), name);
      assert.ok(routineMinutes(r, p) <= 110, `${name}: ${routineMinutes(r, p)} min`);
      assert.deepEqual(routineExercises(r, programOf(planKey(p), level)), list, 'la sesión recuerda sus músculos');
    }
  }
  assert.equal(planKey({ place: 'casa', focus: 'musculo', level: 'principiante', priorities: [] }), 'casa:musculo');
  assert.deepEqual(programOf('casa:musculo:pecho,toString', 'principiante').priorities, ['pecho']);
  assert.ok(MUSCLE_IDS.every((m) => MUSCLE_WHY[m]));
});

test('escaleras: la mitad del máximo como tope, y suman lo que dicen', () => {
  assert.deepEqual(ladderFor(10, 'sube'), { rungs: [1, 2, 3, 4, 5], rounds: 3, total: 45 });
  assert.deepEqual(ladderFor(6, 'piramide'), { rungs: [1, 2, 3, 2, 1], rounds: 2, total: 18 });
  assert.deepEqual(ladderFor(6, 'baja').rungs, [3, 2, 1]);
  assert.deepEqual(ladderFor(1, 'piramide').rungs, [1]);
  assert.equal(Math.max(...ladderFor(50, 'sube').rungs), 10);
  for (const { id: place } of PLACES) assert.ok(ladderExercises(place).every((id) => { const e = exerciseById(id); return e && e.unit === 'reps' && !e.perSide && !e.usesWeight; }));
  assert.ok(!ladderExercises('casa').includes('dominadas') && LADDERS.length === 3);
});

test('creatina: de 3 a 5 g según el peso, y avisa si es poca o demasiada', () => {
  assert.deepEqual([25, 40, 50, 60, 150].map(creatineFor), [3, 4, 5, 5, 5]);
  assert.equal(creatineFor(38), 4);
  assert.ok(creatineAdvice(70, 5).ok && creatineAdvice(70, 3).ok);
  assert.ok([1, 2, 8, 20].every((g) => !creatineAdvice(70, g).ok));
});

test('proteína en polvo: solo la sugiere si falta de verdad', () => {
  assert.ok(powderAdvice(null, 100, 24).startsWith('Registra'));
  assert.ok(powderAdvice(98, 100, 24).startsWith('No te hace falta'));
  assert.ok(powderAdvice(52, 100, 24).includes('2 medidas'));
  assert.equal(foodFor(37), 'un filete de pollo');
  assert.equal(foodFor(21), 'una lata de sardina');
  assert.equal(foodFor(6), 'un vaso de leche');
  assert.equal(foodFor(60), 'un filete de pollo y una lata de sardina');
});

test('ritmo de peso: necesita dos semanas de datos y avisa si es rápido o lento', () => {
  assert.equal(directionOf({ goalKg: 70 }, 80), 'baja');
  assert.equal(directionOf({ goalKg: 80 }, 80), null);
  assert.deepEqual(paceFor('baja', 80), [0.4, 0.8]);
  assert.deepEqual(paceFor('sube', 80), [0.2, 0.4]);
  const w = (...v: [string, number][]) => v.map(([date, value]) => ({ date, value }));
  assert.equal(weeklyChange(w(['2026-12-20', 80], ['2026-12-26', 79]), '2026-12-26'), null);
  assert.equal(weeklyChange(w(['2026-10-01', 90], ['2026-12-12', 80], ['2026-12-26', 79]), '2026-12-26'), -0.5);
  assert.ok(paceAdvice('baja', 80, -0.5).includes('vas muy bien'));
  assert.ok(paceAdvice('baja', 80, -1.5).includes('es rápido'));
  assert.ok(paceAdvice('baja', 80, 0.5).includes('Ahora subes'));
  assert.ok(paceAdvice('sube', 80, 0).includes('Ahora te mantienes. Suma'));
  assert.ok(growthSteps({ proteinMin: 110, proteinMax: 140, level: 'principiante', kg: 70 }).every((x) => x.title && x.what && x.why));
});

test('comidas por objetivo: hay opciones, son distintas y el menú no es una dieta extrema', () => {
  assert.equal(aimOf({ ...P, focus: 'grasa' }), 'bajar');
  assert.equal(aimOf({ focus: 'musculo', startKg: 60, goalKg: 66 }), 'crecer');
  assert.equal(aimOf({ focus: 'musculo', startKg: 80, goalKg: 72 }), 'equilibrio');
  assert.ok(FOODS.every((f) => f.kcalPer100 >= 4 * f.proteinPer100 * 0.9), 'las calorías no pueden ser menos que las de su proteína');
  for (const { id: aim } of AIMS) {
    for (const s of MEAL_SLOTS) assert.ok(ideasFor(s, aim).length >= 4 && ideasFor(s, aim)[0].cost === 1, `${aim} ${s}: ${ideasFor(s, aim).length}`);
    for (let turn = 0; turn < 60; turn++) {
      const menu = menuFor(aim, turn);
      const name = `${aim} ${turn}: ${menu.map((m) => m.idea?.id)}`;
      assert.ok(menu.every((m) => m.idea), name);
      assert.equal(new Set(menu.map((m) => m.idea.id)).size, 4, name);
      const next = menuFor(aim, turn + 1);
      assert.ok(menu.filter((m, i) => m.idea === next[i].idea).length <= 2, `${name}: el siguiente se parece demasiado`);
      const kcal = menu.reduce((n, m) => n + ideaKcal(m.idea), 0);
      const protein = menu.reduce((n, m) => n + ideaProtein(m.idea), 0);
      assert.ok(kcal >= (aim === 'crecer' ? 2000 : 1500) && kcal <= (aim === 'bajar' ? 1800 : 2600) && protein >= 80, `${name}: ${kcal} kcal, ${protein} g`);
    }
  }
  assert.ok(menuNote(120, 100).startsWith('Con este menú'));
  assert.ok(menuNote(90, 115).includes('una lata de sardina'));
});

test('la web reserva espacio al abrir cada archivo, para no congelarse al guardar en Safari', async () => {
  // Como WebKit: al superar el cupo (al principio, el tamaño del archivo) hay que pedir permiso al hilo principal.
  let size = 4096, quota = size, asked = 0;
  const grow = (n: number) => { if (n > quota) { asked++; quota = n; } size = n; };
  class Handle { async createSyncAccessHandle() { return { getSize: () => size, truncate: grow }; } }
  Object.assign(globalThis, { FileSystemFileHandle: Handle });
  await import('./sqliteFiles.web.js');
  const file = await new Handle().createSyncAccessHandle();
  assert.equal(size, 4096);
  assert.equal(asked, 1);
  file.truncate(500_000);
  assert.equal(asked, 1);
});

const HIIT = { ...P, place: 'libre' as const, level: 'intermedio' as const, hiit: { on: true, joints: false, jumps: false, variant: 'media' as const } };

test('HIIT: la variante depende del nivel, el IMC, la edad y las molestias', () => {
  const body = { level: 'avanzado', kg: 70, heightCm: 170, age: 30, joints: false } as const;
  assert.equal(variantFor(body), 'fuerte');
  assert.equal(variantFor({ ...body, level: 'intermedio' }), 'media');
  assert.equal(variantFor({ ...body, level: 'principiante' }), 'suave');
  assert.equal(variantFor({ ...body, kg: 86.6 }), 'fuerte', 'IMC 29,97');
  assert.equal(variantFor({ ...body, kg: 86.7 }), 'suave', 'IMC 30');
  assert.equal(variantFor({ ...body, age: 64 }), 'fuerte');
  assert.equal(variantFor({ ...body, age: 65 }), 'suave');
  assert.equal(variantFor({ ...body, age: null }), 'suave', 'sin edad, lo prudente');
  assert.equal(variantFor({ ...body, joints: true }), 'suave');
});

test('HIIT: ejercicios sin equipo, y saltos solo si se piden en media o fuerte', () => {
  const JUMPS = ['saltos-tijera', 'sentadilla-salto'];
  for (const variant of ['suave', 'media', 'fuerte'] as const) for (const joints of [true, false]) for (const jumps of [true, false]) {
    const ids = hiitExercises({ variant, joints, jumps });
    const name = `${variant} ${joints} ${jumps}`;
    assert.equal(new Set(ids).size, 4, name);
    assert.ok(ids.every((id) => exerciseById(id)?.gear === 'cuerpo'), name);
    assert.equal(ids.filter((id) => JUMPS.includes(id)).length, jumps && !joints && variant !== 'suave' ? 2 : 0, name);
    assert.equal(ids.includes('sentarse-pararse'), variant === 'suave' && !joints, name);
  }
});

test('HIIT: duración de cada variante, y una vuelta menos con poca energía', () => {
  assert.deepEqual((['suave', 'media', 'fuerte'] as const).map((v) => hiitMinutes(v)), [17, 17, 21]);
  assert.deepEqual((['suave', 'media', 'fuerte'] as const).map((v) => hiitMinutes(v, true)), [11, 13, 17]);
  const steps = hiitSteps(HIIT.hiit, false);
  assert.equal(steps.filter((x) => x.phase === 'trabajo').length, 12);
  assert.deepEqual([steps[0].phase, steps[0].seconds, steps.at(-1)!.phase, steps.at(-1)!.seconds], ['calentamiento', 180, 'calma', 120]);
  steps.forEach((x, i) => { if (x.phase === 'descanso') assert.equal(x.exercise, steps[i + 1].exercise, 'el descanso enseña lo que viene'); });
});

test('HIIT: cambia caminatas, nunca fuerza, y deja 48 horas o más', () => {
  for (const focus of FOCUS_IDS.filter((f) => f !== 'salud')) for (const level of ['principiante', 'intermedio', 'avanzado'] as const) {
    const p = { ...HIIT, focus, level };
    const days = Array.from({ length: 21 }, (_, i) => ({ i, plan: planFor(addDays(START, i), p), plain: planFor(addDays(START, i), { programStart: START, focus }) }));
    const hiit = days.filter((d) => d.plan.kind === 'hiit');
    assert.ok(hiit.every((d) => d.plain.kind === 'caminata'), focus);
    assert.ok(hiit.every((d, n) => n === 0 || d.i - hiit[n - 1].i >= 2), `${focus}: 48 horas`);
    assert.equal(hiit.length, 3 * (level === 'principiante' || focus === 'grasa' || focus === 'fuerza' ? 1 : 2), `${focus} ${level}`);
    assert.ok(days.every((d) => d.plan.kind === 'hiit' || d.plan.kind === d.plain.kind));
  }
  assert.deepEqual(hiitDays('recomponer', 'intermedio'), [2, 6]);
  assert.deepEqual(hiitDays('recomponer', 'principiante'), [2]);
});

test('HIIT: solo sin equipo y fuera del plan de salud; apagado no cambia nada', () => {
  assert.ok(usesHiit(HIIT));
  for (const p of [P, { ...HIIT, place: 'casa' as const }, { ...HIIT, place: 'gym' as const }, { ...HIIT, focus: 'salud' as const }, { ...HIIT, hiit: { ...HIIT.hiit, on: false } }]) {
    assert.ok(!usesHiit(p));
    assert.ok(weekPlan(START, p).every((d) => d.plan.kind !== 'hiit'));
  }
});

test('HIIT: caminar también cumple el día, y no cuenta como fuerza', () => {
  const plan = planFor('2026-12-26', HIIT);
  assert.deepEqual(plan, { kind: 'hiit', title: 'HIIT', minutes: 17 });
  assert.equal(durationLabel(plan, HIIT), '17 min');
  assert.ok(fulfills(plan, 'hiit') && fulfills(plan, 'caminata') && !fulfills(plan, 'A'));
  assert.ok(fulfills(planFor('2026-12-24', HIIT), 'hiit') && !fulfills(planFor(START, HIIT), 'hiit') && !fulfills(planFor('2026-12-27', HIIT), 'hiit'));
  assert.ok(!isStrength('hiit'));
  const saturday = upcomingTraining(HIIT, new Date(2026, 11, 26, 9, 0), false)[0];
  assert.equal(saturday.title, 'Hoy toca HIIT');
  assert.equal(upcomingTraining({ ...HIIT, reminders: { ...P.reminders, walk: { ...P.reminders.walk, on: false } } }, new Date(2026, 11, 26, 9, 0), false)[0].title.startsWith('Hoy toca Rutina'), true, 'usa el aviso de la caminata');
});

test('HIIT: el tiempo sale de la hora, con pausas, y no cuenta de más', () => {
  const steps = hiitSteps(HIIT.hiit, false);
  const run: HiitRun = { session: 1, options: HIIT.hiit, adapted: false, startedAt: 1_000_000, pausedAt: null };
  const at = (s: number) => run.startedAt + s * 1000;
  assert.deepEqual({ ...positionAt(steps, 0), step: null }, { index: 0, left: 180, step: null });
  assert.equal(positionAt(steps, 179.9)!.index, 0);
  assert.equal(positionAt(steps, 180)!.index, 1);
  assert.equal(positionAt(steps, 215)!.left, 25);
  assert.equal(positionAt(steps, totalSeconds(steps) - 0.1)!.step.phase, 'calma');
  assert.equal(positionAt(steps, totalSeconds(steps)), null);
  const paused = pauseRun(run, at(200));
  assert.equal(elapsedOf(paused, at(9999)), 200);
  assert.deepEqual(pauseRun(paused, at(500)), paused, 'pausar dos veces no pierde tiempo');
  const resumed = resumeRun(paused, at(1000));
  assert.equal(elapsedOf(resumed, at(1010)), 210);
  assert.deepEqual(resumeRun(resumed, at(2000)), resumed);
  assert.equal(elapsedOf(run, run.startedAt - 5000), 0, 'si el reloj retrocede');
  assert.equal(runMinutes(run, at(36_000)), 17, 'olvidada diez horas');
  assert.equal(runMinutes(run, at(5)), 1);
  assert.equal(runMinutes(paused, at(36_000)), 3);
});

const PLAN = ['sentadilla-libre', 'puente-gluteo'].map((id) => ({ exercise: exerciseById(id)!, sets: 2 }));
const did = (exercise_id: string, set_no: number) => ({ exercise_id, set_no });

test('bloqueo: qué serie toca, con huecos, ejercicios completos y todo hecho', () => {
  const [a, b] = PLAN.map((x) => x.exercise.id);
  const turn = (done: ReturnType<typeof did>[], current?: string) => { const t = nextTurn(PLAN, done, current); return t && [t.exercise.id, t.set, t.total]; };
  assert.deepEqual(turn([]), [a, 1, 2]);
  assert.deepEqual(turn([], b), [b, 1, 2], 'manda el ejercicio a la vista');
  assert.deepEqual(turn([did(a, 2)]), [a, 1, 2], 'se deshizo la primera');
  assert.deepEqual(turn([did(a, 1), did(a, 2)], a), [b, 1, 2]);
  assert.deepEqual(turn([did(b, 1), did(b, 2)], b), [a, 1, 2], 'vuelve a lo que quedó pendiente');
  assert.equal(turn([did(a, 1), did(a, 2), did(b, 1), did(b, 2)], b), null);
  assert.deepEqual(turn([did(a, 1), did(a, 2)], 'otro'), [b, 1, 2]);
});

test('bloqueo: textos y botones de cada momento', () => {
  const turn = nextTurn(PLAN, [did('sentadilla-libre', 1)])!;
  const rest = { endsAt: 5000, total: 60 };
  assert.deepEqual(strengthSegments(turn, { reps: 12, kg: null }, null), [{ until: null, title: turn.exercise.name, text: 'Serie 2 de 2 · 12 repeticiones', actions: [{ id: 'hecha/sentadilla-libre/2', label: 'Hecha' }] }]);
  const [pause, work] = strengthSegments(turn, { reps: 12, kg: 7.5 }, rest);
  assert.deepEqual([pause.until, pause.title, pause.text, pause.actions.map((x) => x.label)], [5000, 'Descanso', `Después: ${turn.exercise.name}, serie 2 de 2`, ['+15 s', 'Saltar']]);
  assert.deepEqual([work.until, work.text], [null, 'Serie 2 de 2 · 12 repeticiones con 7,5 kg']);
  assert.deepEqual(strengthSegments(null, null, rest).map((s) => [s.title, s.actions.length]), [['Entrenamiento listo', 0]]);
  for (const exercise of EXERCISES) assert.ok(strengthSegments({ exercise, set: 1, total: 3 }, { reps: 10, kg: null }, null)[0].text.length < 60, exercise.id);
  assert.deepEqual(addTime({ ...rest, session: 3, muted: true }), { endsAt: 20_000, total: 75, session: 3, muted: false });
});

test('bloqueo: los intervalos del HIIT coinciden con los de la app', () => {
  const run: HiitRun = { session: 1, options: { variant: 'media', joints: false, jumps: false }, adapted: false, startedAt: 1_000_000, pausedAt: null };
  const steps = hiitSteps(run.options, false);
  const list = hiitSegments(run);
  assert.equal(list.length, steps.length + 1);
  for (const s of [0, 180, 215, 700, totalSeconds(steps) - 1]) {
    const now = run.startedAt + s * 1000;
    const shown = list.find((x) => x.until === null || x.until > now)!;
    const at = positionAt(steps, s)!;
    assert.equal(shown, list[at.index]);
    assert.equal((shown.until! - now) / 1000, at.left);
  }
  assert.equal(list[1].text, 'Vuelta 1 de 3');
  assert.deepEqual(list.at(-1), { until: null, title: 'HIIT completo', text: 'Ábrelo para terminar', actions: [] });
  const paused = hiitSegments(pauseRun(run, run.startedAt + 192_000));
  assert.deepEqual(paused.map((x) => [x.until, x.text, x.actions[0].id]), [[null, `${list[1].title}, quedan 0:18`, 'seguir']]);
});
