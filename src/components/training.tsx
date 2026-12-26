import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { TextInput, View } from 'react-native';
import Animated, { Easing, FadeInDown, ReduceMotion, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { clock } from '@/lib/dates';
import { lastSets, removeSet, saveSet, setsOf, useDb, useProfile, type Session } from '@/lib/db';
import { repsLabel, type Exercise } from '@/lib/exercises';
import { advise, changeLoad, loadError, type Advice } from '@/lib/loads';
import { setsFor } from '@/lib/plan';
import { fmt, parseDecimal } from '@/lib/profile';
import { programOf } from '@/lib/programs';
import { Figure } from './Figure';
import { Icon } from './Icon';
import { Check, Roll } from './motion';
import { C, EASE_OUT, ROUNDED } from './theme';
import { attempt, Card, haptic, IconButton, Press, Row, T } from './ui';

export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

/** La pantalla no se bloquea mientras se entrena. */
export function KeepAwake() {
  useEffect(() => {
    activateKeepAwakeAsync('sesion').catch(() => {});
    return () => void deactivateKeepAwake('sesion').catch(() => {});
  }, []);
  return null;
}

export type Rest = { endsAt: number; total: number };
export const restFor = (seconds: number): Rest => ({ endsAt: Date.now() + seconds * 1000, total: seconds });

const ACircle = Animated.createAnimatedComponent(Circle);

/** Cuenta atrás por hora de fin, así sigue siendo exacta si el iPhone se bloquea. */
export function RestTimer({ rest, onChange, onNext }: { rest: Rest; onChange: (r: Rest | null) => void; onNext?: () => void }) {
  const now = useNow(250);
  const left = Math.max(0, (rest.endsAt - now) / 1000);
  const done = useRef(onChange);
  useEffect(() => { done.current = onChange; });
  const over = left <= 0;
  useEffect(() => {
    if (!over) return;
    haptic.success();
    done.current(null);
  }, [over]);
  const R = 21, len = 2 * Math.PI * R;
  const ring = useSharedValue(1);
  useEffect(() => {
    const remaining = Math.max(0, rest.endsAt - Date.now());
    ring.set(remaining / 1000 / rest.total);
    // Informa del tiempo restante, así que también corre con "Reducir movimiento".
    ring.set(withTiming(0, { duration: remaining, easing: Easing.linear, reduceMotion: ReduceMotion.Never }));
  }, [rest, ring]);
  const arc = useAnimatedProps(() => ({ strokeDashoffset: len * (1 - ring.get()) }));
  return (
    <Animated.View entering={FadeInDown.duration(280).easing(EASE_OUT)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.raised, borderRadius: 34, padding: 9, paddingRight: 12 }}>
      <Svg width={50} height={50}>
        <Circle cx={25} cy={25} r={R} stroke="#363B33" strokeWidth={5} fill="none" />
        <ACircle animatedProps={arc} cx={25} cy={25} r={R} stroke={C.accent} strokeWidth={5} fill="none" strokeLinecap="round" strokeDasharray={[len, len]} transform="rotate(-90 25 25)" />
      </Svg>
      <View style={{ flex: 1 }}>
        <T v="number" accessibilityRole="timer" accessibilityLabel={`Descanso, quedan ${Math.ceil(left)} segundos`}>{clock(Math.ceil(left))}</T>
        <T v="small" color={C.muted}>Descanso</T>
      </View>
      <Press accessibilityLabel="Sumar 15 segundos" onPress={() => { haptic.tick(); onChange({ endsAt: rest.endsAt + 15_000, total: rest.total + 15 }); }} style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: 22, justifyContent: 'center', backgroundColor: '#31362E' }}><T v="small" style={{ fontWeight: '600' }}>+15 s</T></Press>
      <IconButton icon="close" bg="#31362E" label="Saltar descanso" onPress={() => onChange(null)} />
      {onNext && <IconButton icon="next" bg={C.accent} color={C.onAccent} label="Siguiente ejercicio" onPress={onNext} />}
    </Animated.View>
  );
}

/** Ejercicio en una lista: ilustración, nombre y músculos. Abre su técnica. */
export const ExerciseRow = ({ exercise: e, detail }: { exercise: Exercise; detail: string }) => (
  <Press onPress={() => router.push(`/ejercicio/${e.id}`)} accessibilityLabel={`${e.name}, ${detail}. Ver técnica`}>
    <Row style={{ backgroundColor: C.card, borderRadius: 26, padding: 12, paddingRight: 16, gap: 14 }}>
      <Figure id={e.id} size={88} />
      <View style={{ flex: 1, gap: 3 }}>
        <T v="strong">{e.name}</T>
        <T v="small" color={C.accent} style={{ fontWeight: '600' }}>{detail}</T>
        <T v="small" color={C.muted}>{e.muscles}</T>
      </View>
      <Icon name="next" size={14} color={C.muted} />
    </Row>
  </Press>
);

export function Technique({ exercise }: { exercise: Exercise }) {
  return (
    <View style={{ gap: 20 }}>
      <View style={{ gap: 12 }}>
        <T v="heading">Técnica paso a paso</T>
        {exercise.steps.map((s, i) => (
          <Row key={s} style={{ alignItems: 'flex-start' }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: C.sageSoft, alignItems: 'center', justifyContent: 'center' }}><T v="small" color={C.accent} style={{ fontWeight: '700' }} maxFontSizeMultiplier={1.2}>{i + 1}</T></View>
            <T style={{ flex: 1, paddingTop: 2 }}>{s}</T>
          </Row>
        ))}
      </View>
      <View style={{ gap: 10 }}>
        <T v="heading">Errores frecuentes</T>
        {exercise.mistakes.map((s) => (
          <Row key={s} style={{ alignItems: 'flex-start' }}><View style={{ paddingTop: 4, width: 28, alignItems: 'center' }}><Icon name="close" size={14} color={C.danger} /></View><T style={{ flex: 1 }}>{s}</T></Row>
        ))}
      </View>
    </View>
  );
}

/** Qué peso toca y por qué. */
export function AdviceCard({ advice: a }: { advice: Advice }) {
  if (!a.text) return null;
  const color = a.kind === 'baja' ? C.clay : C.accent;
  return (
    <Row style={{ backgroundColor: a.kind === 'baja' ? C.claySoft : C.sageSoft, borderRadius: 22, padding: 14 }}>
      <Icon name={a.kind === 'sube' ? 'up' : a.kind === 'baja' ? 'down' : 'flag'} size={18} color={color} />
      <T v="small" style={{ flex: 1 }}>{a.text}</T>
    </Row>
  );
}

function Dial({ label, hint, name, onStep, children }: { label: string; hint: string; name: string; onStep: (dir: 1 | -1) => void; children: ReactNode }) {
  const move = (dir: 1 | -1) => { haptic.tick(); onStep(dir); };
  return (
    <View style={{ flex: 1, backgroundColor: C.raised, borderRadius: 24, padding: 12, alignItems: 'center', gap: 2 }}>
      <T v="small" color={C.muted}>{label}</T>
      <View style={{ height: 50, justifyContent: 'center', alignSelf: 'stretch' }}>{children}</View>
      <Row style={{ gap: 12, marginTop: 4 }}>
        <IconButton icon="minus" bg="#31362E" color={C.accent} label={`Restar ${name}`} onPress={() => move(-1)} />
        <IconButton icon="plus" bg="#31362E" color={C.accent} label={`Sumar ${name}`} onPress={() => move(1)} />
      </Row>
      <T v="small" color={C.muted} style={{ marginTop: 6, textAlign: 'center' }}>{hint}</T>
    </View>
  );
}

/** Registro de series. El peso y las repeticiones elegidos se aplican a la siguiente serie que marques. */
export function SetLogger({ session, exercise: e, onRest }: { session: Session; exercise: Exercise; onRest: (seconds: number) => void }) {
  const p = useProfile();
  // Manda el lugar de esta sesión: en el gimnasio no valen las mancuernas de casa.
  const here = { ...p, place: programOf(session.plan, p.level).place };
  const { rows, before } = useDb(() => ({ rows: setsOf(session.id).filter((r) => r.exercise_id === e.id), before: lastSets(e.id, session.id) }), [session.id, e.id]);
  const last = before[0];
  const advice = advise(e, before, here, session.adapted === 1);
  const recent = rows[rows.length - 1] ?? advice;
  const [kgText, setKgText] = useState(recent.kg != null ? fmt(recent.kg, 2) : '');
  const [reps, setReps] = useState(recent.reps);
  const kg = parseDecimal(kgText);
  const kgError = loadError(kgText);
  const planned = setsFor(e, p.level, session.adapted === 1);
  const total = Math.max(planned, ...rows.map((r) => r.set_no));
  const seconds = e.unit === 'seg';
  const step = seconds ? 5 : 1;
  const describe = (r: { kg: number | null; reps: number }) => `${r.kg != null ? `${fmt(r.kg, 2)} kg × ` : ''}${r.reps}${seconds ? ' s' : ' reps'}`;
  const next = Array.from({ length: total }, (_, i) => i + 1).find((n) => !rows.some((r) => r.set_no === n));

  const toggle = (n: number, isDone: boolean) => {
    if (isDone) return attempt(() => removeSet(session.id, e.id, n)) && haptic.tick();
    if (kgError) return;
    if (attempt(() => saveSet(session.id, e.id, n, reps, e.usesWeight ? kg : null))) {
      haptic.success();
      if (p.prefs.autoRest) onRest(e.restSec);
    }
  };

  return (
    <View style={{ gap: 12 }}>
      <AdviceCard advice={advice} />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {e.usesWeight && (
          <Dial label="Peso" name="peso" hint={e.weightHint ?? ''} onStep={(dir) => setKgText(fmt(changeLoad(e, kg, dir, here), 2))}>
            <Row style={{ justifyContent: 'center', gap: 4 }}>
              <TextInput value={kgText} onChangeText={setKgText} keyboardType="decimal-pad" keyboardAppearance="dark" selectionColor={C.accent} placeholder="0" placeholderTextColor="#6F766A" selectTextOnFocus accessibilityLabel="Peso utilizado en kilos" maxFontSizeMultiplier={1.2} style={{ width: 72, fontSize: 32, fontWeight: '600', fontFamily: ROUNDED, color: kgError ? C.danger : C.ink, textAlign: 'right', padding: 0 }} />
              <T color={C.muted}>kg</T>
            </Row>
          </Dial>
        )}
        <Dial label={seconds ? 'Segundos' : 'Repeticiones'} name={seconds ? 'segundos' : 'repeticiones'} hint={`Meta: ${repsLabel(e)}`} onStep={(dir) => setReps(Math.min(seconds ? 300 : 50, Math.max(step, reps + dir * step)))}>
          <Roll value={reps}><T style={{ fontSize: 32, lineHeight: 40, fontWeight: '600', fontFamily: ROUNDED, textAlign: 'center' }} maxFontSizeMultiplier={1.2} accessibilityLiveRegion="polite">{reps}</T></Roll>
        </Dial>
      </View>
      {kgError && <T v="small" color={C.danger}>{kgError}</T>}
      <Card style={{ padding: 8, gap: 2 }}>
        {Array.from({ length: total }, (_, i) => i + 1).map((n) => {
          const row = rows.find((r) => r.set_no === n);
          return (
            <Press key={n} disabled={!row && !!kgError} onPress={() => toggle(n, !!row)} accessibilityRole="checkbox" accessibilityState={{ checked: !!row }} accessibilityLabel={row ? `Serie ${n} completada. Toca para deshacer` : `Marcar serie ${n} como completada`}
              style={{ flexDirection: 'row', alignItems: 'center', minHeight: 60, paddingHorizontal: 14, borderRadius: 22, backgroundColor: n === next ? C.sageSoft : 'transparent' }}>
              <View style={{ flex: 1 }}>
                <T v="strong" color={row || n === next ? C.ink : C.muted}>Serie {n}</T>
                {(row || n === next) && <T v="small" color={row ? C.accent : C.muted}>{row ? describe(row) : 'Toca al terminarla'}</T>}
              </View>
              <Check done={!!row} size={34} />
            </Press>
          );
        })}
      </Card>
      {last && <T v="small" color={C.muted} style={{ textAlign: 'center' }}>La última vez: {describe(last)}</T>}
    </View>
  );
}
