import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addDays, clock, longDate, mondayOf } from './dates.ts';
import { EXERCISES, exerciseById } from './exercises.ts';
import { durationLabel, nextWeight, planFor, routineMinutes, sessionMinutes, setsFor, weekPlan } from './plan.ts';
import { defaultProfile, formFromProfile, parseDecimal, parseDumbbells, validateProfile } from './profile.ts';
import { ageOf, bornFrom, goalsFor } from './goals.ts';
import { advise, changeLoad, mergeLoads, startLoad, weightedExercises } from './loads.ts';
import { IDEAS, ideaFoods, ideaProtein, ideasFor } from './ideas.ts';
import { MEAL_SLOTS } from './foods.ts';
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
