import { useEffect, useRef } from 'react';
import { Platform, View } from 'react-native';
import { beep, openBeep } from '@/lib/beep';
import { clock } from '@/lib/dates';
import { hiitRun, saveHiitRun, useDb, type Session } from '@/lib/db';
import { exerciseById } from '@/lib/exercises';
import { elapsedOf, HIIT, hiitSteps, pauseRun, positionAt, resumeRun, totalSeconds } from '@/lib/hiit';
import { Figure } from './Figure';
import { Icon } from './Icon';
import { C } from './theme';
import { CountRing, useNow } from './training';
import { attempt, Bar, Button, haptic, IconButton, Row, Screen, T } from './ui';

const RING = 296;
const nameOf = (id: string) => exerciseById(id)!.name;

/** HIIT en curso. Solo pinta: en qué intervalo va sale de la hora de inicio y las pausas (hiit.ts). */
export function HiitClock({ session, onMenu, onFinish }: { session: Session; onMenu: () => void; onFinish: () => void }) {
  const run = useDb(() => hiitRun(session), [session]);
  const now = useNow(250);
  const steps = hiitSteps(run.options, run.adapted);
  const total = totalSeconds(steps);
  const elapsed = elapsedOf(run, now);
  const at = positionAt(steps, elapsed);
  const paused = run.pausedAt !== null;
  const index = at?.index ?? steps.length;
  const working = at?.step.phase === 'trabajo';

  useEffect(openBeep, []);
  const before = useRef(index);
  useEffect(() => {
    if (before.current === index) return;
    before.current = index;
    haptic.success();
    beep(working ? 880 : 520);
  }, [index, working]);

  const save = (next: typeof run) => attempt(() => void saveHiitRun(next));
  const menu = () => save(pauseRun(run, Date.now())) && onMenu();
  const header = (
    <Row style={{ justifyContent: 'space-between' }}>
      <View><T v="strong">HIIT {run.options.variant}</T><T v="small" color={C.muted}>{Math.ceil(Math.max(0, total - elapsed) / 60)} min restantes</T></View>
      <IconButton icon="close" bg={C.raised} label="Pausar o salir de la sesión" onPress={menu} />
    </Row>
  );

  if (!at)
    return (
      <Screen top still footer={<Button icon="flag" label="Terminar" onPress={onFinish} />}>
        {header}
        <View style={{ alignItems: 'center', gap: 12, paddingVertical: 60 }}>
          <Icon name="check" size={64} color={C.accent} />
          <T v="title">HIIT completo</T>
          <T color={C.muted} style={{ textAlign: 'center' }}>Camina un poco hasta recuperar el aliento y toma agua.</T>
        </View>
      </Screen>
    );

  const { step, left } = at;
  const rounds = HIIT[run.options.variant].rounds - (run.adapted ? 1 : 0);
  const following = steps.slice(index + 1).find((s) => s.phase === 'trabajo');
  const endsAt = run.startedAt + totalSeconds(steps.slice(0, index + 1)) * 1000;
  const march = step.phase === 'calentamiento' || step.phase === 'calma';
  const phase = { calentamiento: 'Calentamiento', trabajo: `Vuelta ${step.round} de ${rounds}`, descanso: 'Descanso', calma: 'Vuelta a la calma' }[step.phase];
  const color = paused ? C.muted : working ? C.accent : C.water;
  return (
    <Screen top still footer={<Button icon={paused ? 'play' : 'pause'} tone={paused ? 'primary' : 'soft'} label={paused ? 'Seguir' : 'Pausar'} onPress={() => save(paused ? resumeRun(run, Date.now()) : pauseRun(run, Date.now())) && haptic.light()} />}>
      {header}
      <Bar value={Math.floor(elapsed) / total} height={6} color={C.accent} label="Avance de la sesión" />
      <View style={{ alignItems: 'center', justifyContent: 'center', marginTop: 4 }}>
        <CountRing key={index} size={RING} width={12} endsAt={paused ? null : endsAt} left={left} total={step.seconds} color={color} />
        <View style={{ position: 'absolute' }}><Figure key={step.exercise} id={step.exercise} size={196} animated={!paused} label={`Demostración de ${nameOf(step.exercise)}`} /></View>
      </View>
      <View style={{ alignItems: 'center', gap: 2 }}>
        <T v="strong" color={color}>{paused ? 'En pausa' : phase}</T>
        <T v="hero" accessibilityRole="timer" accessibilityLabel={`Quedan ${Math.ceil(left)} segundos`} style={{ fontVariant: ['tabular-nums'] }}>{clock(Math.ceil(left))}</T>
        <T v="heading" accessibilityLiveRegion="polite" style={{ textAlign: 'center' }}>{march ? 'Marcha suave en el sitio' : step.phase === 'trabajo' ? nameOf(step.exercise) : following ? `Sigue: ${nameOf(step.exercise)}` : 'Sigue: marcha suave'}</T>
        {step.phase !== 'descanso' && step.phase !== 'calma' && <T v="small" color={C.muted}>{following ? `Después: ${nameOf(following.exercise)}` : 'Después: vuelta a la calma'}</T>}
        {Platform.OS === 'web' && step.phase === 'calentamiento' && <T v="small" color={C.muted} style={{ textAlign: 'center', marginTop: 6 }}>Un pitido marca cada cambio. Sube el volumen y quita el modo silencio.</T>}
      </View>
    </Screen>
  );
}
