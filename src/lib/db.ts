import { openDatabaseSync, type SQLiteBindParams, type SQLiteBindValue, type SQLiteDatabase } from 'expo-sqlite';
import { useMemo, useSyncExternalStore } from 'react';
import { toKey, type DayKey } from './dates';
import { ageOf, goalsFor } from './goals';
import { proteinOf, type Food, type MealSlot } from './foods';
import { variantFor, type HiitRun } from './hiit';
import { sessionMinutes, type SessionKind } from './plan';
import { defaultProfile, type Profile } from './profile';
import { planKey } from './programs';
import type { Point } from './progress';

export type Session = {
  id: number;
  date: DayKey;
  kind: SessionKind;
  status: 'activa' | 'completada' | 'cancelada';
  adapted: 0 | 1;
  started_at: number;
  ended_at: number | null;
  minutes: number | null;
  /** Plan con el que se hizo, "lugar:objetivo". null en las sesiones anteriores a los objetivos. */
  plan: string | null;
};
export type SetRow = { session_id: number; exercise_id: string; set_no: number; reps: number; kg: number | null; done_at: number };
export type Meal = { id: number; date: DayKey; slot: MealSlot; name: string; protein: number };
export type Measure = { id: number; kind: MeasureKind; date: DayKey; value: number };
export type MeasureKind = 'peso' | 'cintura';
/** Una escalera terminada. `reps`: todas las repeticiones juntas. */
export type Ladder = { id: number; date: DayKey; exercise_id: string; reps: number };
export type Photo = { id: number; date: DayKey; file: string };

// Cada entrada es una versión del esquema. Para cambiarlo, añade otra al final: no edites las existentes.
const MIGRATIONS = [
  `CREATE TABLE kv (key TEXT PRIMARY KEY, value TEXT NOT NULL);
   CREATE TABLE sessions (
     id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, kind TEXT NOT NULL, status TEXT NOT NULL,
     adapted INTEGER NOT NULL DEFAULT 0, started_at INTEGER NOT NULL, ended_at INTEGER, minutes INTEGER);
   CREATE TABLE sets (
     session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE, exercise_id TEXT NOT NULL, set_no INTEGER NOT NULL,
     reps INTEGER NOT NULL, kg REAL, done_at INTEGER NOT NULL, PRIMARY KEY (session_id, exercise_id, set_no));
   CREATE TABLE meals (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, slot TEXT NOT NULL, name TEXT NOT NULL, protein REAL NOT NULL);
   CREATE TABLE water (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, ml INTEGER NOT NULL);
   CREATE TABLE measures (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, date TEXT NOT NULL, value REAL NOT NULL, UNIQUE (kind, date));
   CREATE TABLE photos (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, file TEXT NOT NULL);
   CREATE INDEX sessions_date ON sessions(date);
   CREATE INDEX meals_date ON meals(date);
   CREATE INDEX water_date ON water(date);`,
  // El medicamento venía escrito de fábrica: se vacía si nadie lo cambió.
  `UPDATE kv SET value = json_set(value, '$.medication', '') WHERE key = 'perfil' AND json_extract(value, '$.medication') GLOB 'T???????????????mg';`,
  `ALTER TABLE sessions ADD COLUMN plan TEXT;`,
  `CREATE TABLE creatine (date TEXT PRIMARY KEY, g REAL NOT NULL);
   CREATE TABLE ladders (id INTEGER PRIMARY KEY AUTOINCREMENT, date TEXT NOT NULL, exercise_id TEXT NOT NULL, reps INTEGER NOT NULL);`,
];

function open(): SQLiteDatabase {
  const d = openDatabaseSync('forma85.db');
  d.execSync('PRAGMA foreign_keys = ON;');
  const version = d.getFirstSync<{ user_version: number }>('PRAGMA user_version')?.user_version ?? 0;
  for (let v = version; v < MIGRATIONS.length; v++) {
    d.withTransactionSync(() => {
      d.execSync(MIGRATIONS[v]);
      d.execSync(`PRAGMA user_version = ${v + 1}`);
    });
  }
  return d;
}

// Se abre en el primer uso: si falla, el error llega a la pantalla de error y se puede reintentar.
let handle: SQLiteDatabase | undefined;
const db = () => (handle ??= open());

// --- Reactividad: cada escritura avisa y las consultas en pantalla se repiten. ---
let revision = 0;
const listeners = new Set<() => void>();
/** Lecturas ya hechas desde el último cambio. En la web cada consulta reserva varios MB, y muchas pantallas piden lo mismo a la vez. */
const reads = new Map<string, unknown>();

export function notifyChange() {
  revision++;
  reads.clear();
  listeners.forEach((l) => l());
}

export const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export function useDb<T>(query: (revision: number) => T, deps: unknown[] = []): T {
  const rev = useSyncExternalStore(subscribe, () => revision, () => revision);
  // eslint-disable-next-line react-hooks/exhaustive-deps, react-hooks/use-memo -- cada pantalla pasa una lista de longitud fija
  return useMemo(() => query(rev), [rev, ...deps]);
}

function once<T>(key: string, read: () => T): T {
  if (!reads.has(key)) reads.set(key, read());
  return reads.get(key) as T;
}
// El resultado es compartido: no modificarlo.
const all = <T>(sql: string, params: SQLiteBindValue[] = []) => once(JSON.stringify([sql, params]), () => db().getAllSync<T>(sql, params));
const first = <T>(sql: string, params: SQLiteBindValue[] = []) => once(JSON.stringify([1, sql, params]), () => db().getFirstSync<T>(sql, params));
function write(sql: string, params: SQLiteBindParams = []) {
  const result = db().runSync(sql, params);
  notifyChange();
  return result;
}

// --- Perfil ---
/** Lo guardado, sin calcular nada. Es lo que se reescribe al guardar. */
function storedProfile(): Profile {
  const base = defaultProfile(toKey(new Date()));
  const row = first<{ value: string }>("SELECT value FROM kv WHERE key = 'perfil'");
  if (!row) return base;
  const saved = JSON.parse(row.value) as Partial<Profile>;
  return { ...base, ...saved, prefs: { ...base.prefs, ...saved.prefs }, hiit: { ...base.hiit, ...saved.hiit }, supplements: { ...base.supplements, ...saved.supplements }, reminders: { ...base.reminders, ...saved.reminders } };
}

/** Lo que cambia con el tiempo: último peso y edad. */
export const bodyOf = (p: Pick<Profile, 'startKg' | 'heightCm' | 'born'>) => ({ kg: latestWeight()?.value ?? p.startKg, heightCm: p.heightCm, age: p.born ? ageOf(p.born, toKey(new Date())) : null });

/** El perfil que usa toda la app: con las metas y la variante de HIIT del día según la edad, la estatura y el último peso. */
export function getProfile(): Profile {
  const p = storedProfile();
  const { age, ...body } = bodyOf(p);
  const hiit = { ...p.hiit, variant: variantFor({ ...body, age, level: p.level, joints: p.hiit.joints }) };
  return { ...p, hiit, ...(p.autoGoals && age !== null && goalsFor({ ...body, age, focus: p.focus })) };
}

export function saveProfile(patch: Partial<Profile>) {
  write("INSERT INTO kv (key, value) VALUES ('perfil', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", [
    JSON.stringify({ ...storedProfile(), ...patch }),
  ]);
}

export const useProfile = () => useDb(getProfile);
export const useToday = () => useDb(() => toKey(new Date()));

// --- Sesiones ---
export const activeSession = () => first<Session>("SELECT * FROM sessions WHERE status = 'activa' ORDER BY id DESC LIMIT 1");
export const sessionById = (id: number) => first<Session>('SELECT * FROM sessions WHERE id = ?', [id]);
export const sessionsBetween = (from: DayKey, to: DayKey) => all<Session>('SELECT * FROM sessions WHERE date BETWEEN ? AND ? ORDER BY id', [from, to]);
export const completedSessions = () => all<Session>("SELECT * FROM sessions WHERE status = 'completada' ORDER BY date, id");
export const setsOf = (sessionId: number) => all<SetRow>('SELECT * FROM sets WHERE session_id = ? ORDER BY done_at', [sessionId]);

export function startSession(kind: SessionKind, adapted: boolean): number {
  const now = new Date();
  const id = write('INSERT INTO sessions (date, kind, status, adapted, started_at, plan) VALUES (?, ?, ?, ?, ?, ?)', [
    toKey(now), kind, 'activa', adapted ? 1 : 0, now.getTime(), planKey(getProfile()),
  ]).lastInsertRowId;
  // La variante queda fija: un cambio de peso a mitad no mueve los intervalos.
  if (kind === 'hiit') saveHiitRun(hiitRun(sessionById(id)!));
  return id;
}

/** El HIIT en curso. Si no se llegó a guardar, se rehace desde la hora de inicio. */
export function hiitRun(s: Session): HiitRun {
  const row = first<{ value: string }>("SELECT value FROM kv WHERE key = 'hiit'");
  const saved = row && (JSON.parse(row.value) as HiitRun);
  if (saved?.session === s.id) return saved;
  const { variant, joints, jumps } = getProfile().hiit;
  return { session: s.id, options: { variant, joints, jumps }, adapted: s.adapted === 1, startedAt: s.started_at, pausedAt: null };
}
export const saveHiitRun = (run: HiitRun) => write("INSERT INTO kv (key, value) VALUES ('hiit', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", [JSON.stringify(run)]);

/** Cuándo terminó el último HIIT completado. */
export const lastHiitAt = () => first<{ t: number | null }>("SELECT MAX(ended_at) AS t FROM sessions WHERE kind = 'hiit' AND status = 'completada'")!.t;

export const adaptSession = (id: number) => write('UPDATE sessions SET adapted = 1 WHERE id = ?', [id]);

export function finishSession(id: number, minutes?: number) {
  const s = sessionById(id);
  if (!s) return;
  const now = Date.now();
  const last = first<{ t: number | null }>('SELECT MAX(done_at) AS t FROM sets WHERE session_id = ?', [id])?.t ?? null;
  write("UPDATE sessions SET status = 'completada', ended_at = ?, minutes = ? WHERE id = ?", [now, minutes ?? sessionMinutes(s.started_at, last, now), id]);
}

/** Conserva las series hechas; la sesión queda como cancelada. */
export const cancelSession = (id: number) => write("UPDATE sessions SET status = 'cancelada', ended_at = ? WHERE id = ?", [Date.now(), id]);
export const deleteSession = (id: number) => write('DELETE FROM sessions WHERE id = ?', [id]);

export function skipToday(kind: SessionKind) {
  const now = new Date();
  write("INSERT INTO sessions (date, kind, status, started_at, ended_at) VALUES (?, ?, 'cancelada', ?, ?)", [toKey(now), kind, now.getTime(), now.getTime()]);
}

export function saveSet(sessionId: number, exerciseId: string, setNo: number, reps: number, kg: number | null) {
  write('INSERT OR REPLACE INTO sets (session_id, exercise_id, set_no, reps, kg, done_at) VALUES (?, ?, ?, ?, ?, ?)', [sessionId, exerciseId, setNo, reps, kg, Date.now()]);
}

/** Cuántas series de estos ejercicios se registraron desde una fecha. */
export const setsSince = (from: DayKey, exercises: string[]) =>
  first<{ n: number }>(`SELECT COUNT(*) AS n FROM sets t JOIN sessions s ON s.id = t.session_id WHERE s.date >= ? AND t.exercise_id IN (${exercises.map(() => '?').join(',')})`, [from, ...exercises])!.n;

export const removeSet = (sessionId: number, exerciseId: string, setNo: number) =>
  write('DELETE FROM sets WHERE session_id = ? AND exercise_id = ? AND set_no = ?', [sessionId, exerciseId, setNo]);

/** Series de la última sesión en la que hizo este ejercicio, la mejor primero. `beforeSession`: solo sesiones anteriores a esa. */
export const lastSets = (exerciseId: string, beforeSession = Number.MAX_SAFE_INTEGER) =>
  all<SetRow>('SELECT * FROM sets WHERE exercise_id = ? AND session_id = (SELECT MAX(session_id) FROM sets WHERE exercise_id = ? AND session_id < ?) ORDER BY kg DESC, reps DESC', [exerciseId, exerciseId, beforeSession]);

export const loggedExercises = () => all<{ exercise_id: string }>('SELECT DISTINCT exercise_id FROM sets').map((r) => r.exercise_id);

/** Máximo por sesión: kg, o repeticiones o segundos en ejercicios sin peso. */
export const strengthSeries = (exerciseId: string, usesWeight: boolean) =>
  all<Point>(
    `SELECT s.date AS date, MAX(${usesWeight ? 't.kg' : 't.reps'}) AS value FROM sets t JOIN sessions s ON s.id = t.session_id
     WHERE t.exercise_id = ? AND s.status != 'activa' ${usesWeight ? 'AND t.kg IS NOT NULL' : ''} GROUP BY s.date ORDER BY s.date`,
    [exerciseId],
  );

// --- Escaleras. Van aparte: sus escalones no son series y falsearían la progresión y el volumen semanal. ---
export const laddersOf = (exerciseId: string) => all<Ladder>('SELECT * FROM ladders WHERE exercise_id = ? ORDER BY id DESC LIMIT 5', [exerciseId]);
export const saveLadder = (exerciseId: string, reps: number) => write('INSERT INTO ladders (date, exercise_id, reps) VALUES (?, ?, ?)', [toKey(new Date()), exerciseId, reps]);
/** Lo máximo que hizo en una serie de este ejercicio, o null si nunca lo registró. */
export const bestReps = (exerciseId: string) => first<{ n: number | null }>('SELECT MAX(reps) AS n FROM sets WHERE exercise_id = ?', [exerciseId])!.n;

// --- Alimentación ---
export const creatineOn = (date: DayKey) => first<{ g: number }>('SELECT g FROM creatine WHERE date = ?', [date])?.g ?? null;
export const setCreatine = (date: DayKey, g: number | null) =>
  g === null ? write('DELETE FROM creatine WHERE date = ?', [date]) : write('INSERT OR REPLACE INTO creatine (date, g) VALUES (?, ?)', [date, g]);
/** Proteína media de los días con comidas registradas en un periodo. null si no hay ninguno. */
export const averageProtein = (from: DayKey, to: DayKey) =>
  first<{ a: number | null }>('SELECT AVG(t) AS a FROM (SELECT SUM(protein) AS t FROM meals WHERE date BETWEEN ? AND ? GROUP BY date)', [from, to])!.a;
export const mealsOn = (date: DayKey) => all<Meal>('SELECT * FROM meals WHERE date = ? ORDER BY id', [date]);
export const deleteMeal = (id: number) => write('DELETE FROM meals WHERE id = ?', [id]);
export const proteinOn = (date: DayKey) => first<{ t: number }>('SELECT COALESCE(SUM(protein), 0) AS t FROM meals WHERE date = ?', [date])!.t;
export const waterOn = (date: DayKey) => first<{ t: number }>('SELECT COALESCE(SUM(ml), 0) AS t FROM water WHERE date = ?', [date])!.t;
export const addWater = (date: DayKey, ml: number) => write('INSERT INTO water (date, ml) VALUES (?, ?)', [date, ml]);
export const undoWater = (date: DayKey) => write('DELETE FROM water WHERE id = (SELECT MAX(id) FROM water WHERE date = ?)', [date]);

export function addMeals(date: DayKey, slot: MealSlot, items: { name: string; protein: number }[]) {
  db().withTransactionSync(() => {
    for (const it of items) db().runSync('INSERT INTO meals (date, slot, name, protein) VALUES (?, ?, ?, ?)', [date, slot, it.name, it.protein]);
  });
  notifyChange();
}

export const mealItem = (f: Food, amount: number) => ({ name: `${f.name} · ${amount} ${f.unit}`, protein: proteinOf(f, amount) });

export const daysReaching = (table: 'meals' | 'water', target: number) =>
  all<{ date: DayKey }>(`SELECT date FROM ${table} GROUP BY date HAVING SUM(${table === 'meals' ? 'protein' : 'ml'}) >= ? ORDER BY date`, [target]).map((r) => r.date);

// --- Medidas y fotos ---
export const measuresOf = (kind: MeasureKind) => all<Measure>('SELECT * FROM measures WHERE kind = ? ORDER BY date', [kind]);
export const latestWeight = () => first<Measure>("SELECT * FROM measures WHERE kind = 'peso' ORDER BY date DESC LIMIT 1");
export const deleteMeasure = (id: number) => write('DELETE FROM measures WHERE id = ?', [id]);
export const saveMeasure = (kind: MeasureKind, date: DayKey, value: number) =>
  write('INSERT INTO measures (kind, date, value) VALUES (?, ?, ?) ON CONFLICT(kind, date) DO UPDATE SET value = excluded.value', [kind, date, value]);

export const photos = () => all<Photo>('SELECT * FROM photos ORDER BY date DESC, id DESC');
export const photoById = (id: number) => first<Photo>('SELECT * FROM photos WHERE id = ?', [id]);
export const insertPhoto = (date: DayKey, file: string) => write('INSERT INTO photos (date, file) VALUES (?, ?)', [date, file]);
export const removePhotoRow = (id: number) => write('DELETE FROM photos WHERE id = ?', [id]);
