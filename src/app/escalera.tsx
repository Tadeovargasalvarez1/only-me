import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Figure } from '@/components/Figure';
import { Roll, Segmented } from '@/components/motion';
import { C, S } from '@/components/theme';
import { KeepAwake, RestTimer } from '@/components/training';
import { attempt, Bar, Button, Card, Chip, confirm, haptic, Heading, ListRow, Row, Screen, Stepper, T } from '@/components/ui';
import { longDate } from '@/lib/dates';
import { bestReps, laddersOf, saveLadder, useDb, useProfile } from '@/lib/db';
import { exerciseById } from '@/lib/exercises';
import { ladderExercises, ladderFor, LADDERS, ROUND_REST, RUNG_REST, type LadderKind } from '@/lib/ladder';
import { restFor, type Rest } from '@/lib/live';

export default function LadderScreen() {
  const p = useProfile();
  const choices = ladderExercises(p.place);
  const [id, setId] = useState(p.level === 'principiante' && choices.includes('flexion-inclinada') ? 'flexion-inclinada' : choices[0]);
  const [kind, setKind] = useState<LadderKind>('sube');
  const { best, past } = useDb(() => ({ best: bestReps(id), past: laddersOf(id) }), [id]);
  // Lo que escribe manda; si no, su mejor serie registrada.
  const [typed, setTyped] = useState<Record<string, number>>({});
  const [running, setRunning] = useState(false);
  const exercise = exerciseById(id)!;
  const max = typed[id] ?? Math.min(30, best ?? 8);
  const plan = ladderFor(max, kind);

  if (running) return <Run id={id} rungs={plan.rungs} rounds={plan.rounds} onEnd={() => setRunning(false)} />;
  return (
    <Screen footer={<Button icon="play" label="Empezar escalera" onPress={() => { haptic.light(); setRunning(true); }} />}>
      <T color={C.muted}>Subes de repetición en repetición, con descansos cortos. Así sumas muchas sin agotarte.</T>
      <Heading>Elige un ejercicio</Heading>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -S.page, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: S.page }}>
        {choices.map((x) => <Chip key={x} label={exerciseById(x)!.name} selected={x === id} onPress={() => { haptic.tick(); setId(x); }} />)}
      </ScrollView>
      <Card style={{ gap: 14 }}>
        <T v="strong">¿Cuántas haces seguidas con buena técnica?</T>
        <Row style={{ justifyContent: 'center' }}><Stepper label="repeticiones seguidas" value={max} onChange={(n) => setTyped({ ...typed, [id]: n })} step={1} min={1} max={30} format={(n) => `${n}`} /></Row>
        <T v="small" color={C.muted}>{typed[id] === undefined && best ? 'Es tu mejor serie registrada. Cámbiala si hoy es otra.' : 'Si no lo sabes, pon un número con el que te sientas cómodo.'}</T>
      </Card>
      <Segmented options={LADDERS} value={kind} onChange={setKind} />
      <T v="small" color={C.muted}>{LADDERS.find((l) => l.id === kind)!.hint}</T>
      <Card style={{ gap: 14 }}>
        <Row style={{ justifyContent: 'space-between' }}><T v="heading">Tu escalera</T><T v="strong" color={C.accent}>{plan.total} en total</T></Row>
        <Steps rungs={plan.rungs} />
        <T v="small" color={C.muted}>{plan.rounds} vueltas. Descansa {RUNG_REST} segundos entre escalones y {ROUND_REST / 60} minutos entre vueltas.</T>
      </Card>
      {past.length > 0 && (
        <>
          <Heading>Tus últimas escaleras</Heading>
          <Card style={{ paddingVertical: 4 }}>{past.map((l, i) => <ListRow key={l.id} title={`${l.reps} repeticiones`} detail={longDate(l.date)} last={i === past.length - 1} />)}</Card>
        </>
      )}
      <Button tone="plain" label={`Ver la técnica de ${exercise.name.toLowerCase()}`} onPress={() => router.push(`/ejercicio/${id}`)} />
      <T v="small" color={C.muted}>Hazla dos o tres días por semana, después de tu rutina o en un día de caminata. Se guarda aparte y no cuenta en tus series semanales.</T>
    </Screen>
  );
}

/** Los escalones dibujados: el actual resaltado y los hechos, llenos. */
function Steps({ rungs, at }: { rungs: number[]; at?: number }) {
  const top = Math.max(...rungs);
  return (
    <View accessible accessibilityLabel={`Escalones: ${rungs.join(', ')} repeticiones`} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, height: 104 }}>
      {rungs.map((n, i) => (
        <View key={i} style={{ flex: 1, maxWidth: 48, alignItems: 'center', gap: 4 }}>
          <T v="small" maxFontSizeMultiplier={1} color={i === at ? C.accent : C.muted} style={{ fontWeight: '700', fontSize: rungs.length > 12 ? 10 : 14 }}>{n}</T>
          <View style={{ alignSelf: 'stretch', height: 10 + (n / top) * 66, borderRadius: 6, backgroundColor: at === undefined || i === at ? C.accent : i < at ? C.sage : C.raised }} />
        </View>
      ))}
    </View>
  );
}

// shortcut: la escalera en curso vive solo en esta pantalla; si se cierra la app a medias se pierde. Dura unos 10 minutos: si se alarga, guardarla como las sesiones.
function Run({ id, rungs, rounds, onEnd }: { id: string; rungs: number[]; rounds: number; onEnd: () => void }) {
  const p = useProfile();
  const e = exerciseById(id)!;
  const [step, setStep] = useState(0);
  const [reps, setReps] = useState(0);
  const [rest, setRest] = useState<Rest | null>(null);
  const [saved, setSaved] = useState(false);
  const total = rungs.length * rounds;
  const at = step % rungs.length;
  const round = Math.floor(step / rungs.length) + 1;

  const save = (n: number) => {
    if (!attempt(() => void saveLadder(id, n))) return;
    haptic.success();
    setReps(n);
    setRest(null);
    setSaved(true);
  };
  const done = () => {
    const n = reps + rungs[at];
    if (step + 1 === total) return save(n);
    haptic.success();
    setReps(n);
    setStep(step + 1);
    setRest(restFor((step + 1) % rungs.length === 0 ? ROUND_REST : RUNG_REST));
  };
  const stop = () => (reps ? confirm('¿Terminar aquí?', `Se guardarán ${reps} repeticiones.`, 'Terminar', () => save(reps)) : onEnd());

  if (saved)
    return (
      <Screen key="fin" footer={<><Button label="Listo" onPress={() => router.back()} /><Button tone="plain" label="Hacer otra" onPress={onEnd} /></>}>
        <View style={{ alignItems: 'center', gap: 6, paddingVertical: 30 }}>
          <T v="hero" color={C.accent}>{reps}</T>
          <T v="title" style={{ textAlign: 'center' }}>repeticiones</T>
          <T color={C.muted} style={{ textAlign: 'center' }}>{e.name}. Cuando te resulte fácil, sube un punto tu máximo y la escalera crecerá.</T>
        </View>
      </Screen>
    );
  return (
    <Screen still footer={<>{rest ? <RestTimer rest={rest} onChange={setRest} /> : <Button icon="check" label={rungs[at] === 1 ? 'Hecha' : 'Hechas'} accessibilityLabel={`Hice ${rungs[at]}`} onPress={done} />}<Button tone="plain" label="Terminar aquí" onPress={stop} /></>}>
      {p.prefs.keepAwake && <KeepAwake />}
      <View style={{ alignItems: 'center', gap: 4 }}>
        <Figure id={id} size={170} animated={!rest} label={`Demostración de ${e.name}`} />
        <T color={C.muted}>{rest ? 'Descansa. Ahora vienen' : 'Haz'}</T>
        <Roll value={step}><T v="hero" accessibilityLiveRegion="polite">{rungs[at]}</T></Roll>
        <T v="strong" style={{ textAlign: 'center' }}>{e.name}</T>
      </View>
      <Card style={{ gap: 14 }}>
        <Row style={{ justifyContent: 'space-between' }}><T v="strong">Vuelta {round} de {rounds}</T><T color={C.muted}>Llevas {reps}</T></Row>
        <Steps rungs={rungs} at={at} />
        <Bar value={step / total} color={C.accent} height={8} label="Avance de la escalera" />
      </Card>
      <T v="small" color={C.muted} style={{ textAlign: 'center' }}>Si pierdes la técnica, descansa más o termina aquí.</T>
    </Screen>
  );
}
