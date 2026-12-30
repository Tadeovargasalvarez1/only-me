import { router } from 'expo-router';
import { useState } from 'react';
import { LayoutAnimationConfig } from 'react-native-reanimated';
import { View } from 'react-native';
import { Rise, Segmented } from '@/components/motion';
import { kindIcon } from '@/components/Icon';
import { C } from '@/components/theme';
import { ExerciseRow } from '@/components/training';
import { Button, Card, Chip, haptic, Heading, ListRow, Screen, T } from '@/components/ui';
import { MUSCLE_WHY, WEEKLY_SETS } from '@/lib/coach';
import { capitalize, DAYS, fromKey, mondayOf } from '@/lib/dates';
import { setsSince, useDb, useProfile, useToday } from '@/lib/db';
import { repsLabel, type MuscleId, type RoutineId } from '@/lib/exercises';
import { hiitAvailable, hiitMinutes, usesHiit } from '@/lib/hiit';
import { durationLabel, planFor, routineMinutes, setsFor, weekPlan } from '@/lib/plan';
import { exercisesFor, FOCUS, MUSCLE_IDS, MUSCLE_TIPS, MUSCLES, PLACES, routineExercises, strengthTitle, takesPriorities } from '@/lib/programs';

export default function Training() {
  const p = useProfile();
  const today = useToday();
  const plan = planFor(today, p);
  const [picked, setPicked] = useState<RoutineId | 'musculo' | null>(null);
  const [muscle, setMuscle] = useState<MuscleId>(p.priorities[0] ?? 'pecho');
  const tab = picked ?? (plan.kind === 'B' ? 'B' : 'A');
  const routine = tab === 'musculo' ? muscle : tab;
  const done = useDb(() => setsSince(mondayOf(today), exercisesFor(muscle)), [today, muscle]);
  const note = MUSCLES[muscle].note?.[p.place];
  return (
    <Screen top>
      <T v="title">Entreno</T>
      <Card style={{ paddingVertical: 4, backgroundColor: C.sageSoft }}>
        <ListRow icon="flag" iconBg={C.card} title={FOCUS[p.focus].name} detail={`${PLACES.find((x) => x.id === p.place)!.label}. Toca para cambiar tu objetivo`} onPress={() => router.push('/objetivo')} />
        <ListRow icon="heart" iconBg={C.card} title="Qué quieres ver crecer más" detail={!takesPriorities(p.focus) ? 'Tu plan es suave: no suma ejercicios extra' : p.priorities.length ? p.priorities.map((m) => MUSCLES[m].name).join(' y ') : 'Elige hasta dos músculos'} onPress={() => router.push('/objetivo')} last={p.place === 'libre' && !hiitAvailable(p)} />
        {hiitAvailable(p) && <ListRow icon="bolt" iconBg={C.card} title="HIIT sin equipo" detail={usesHiit(p) ? `Versión ${p.hiit.variant}, ${hiitMinutes(p.hiit.variant)} min` : 'Opcional: esfuerzos cortos en vez de alguna caminata'} onPress={() => router.push('/objetivo')} last />}
        {p.place !== 'libre' && <ListRow icon="chart" iconBg={C.card} title="Tus pesos" detail="Con cuánto empiezas y cuándo subir" onPress={() => router.push('/cargas')} last />}
      </Card>
      <Card style={{ paddingVertical: 4 }}>
        <ListRow icon="bulb" title="Crece más rápido" detail="Lo que funciona, en 7 pasos, y tus series por músculo" onPress={() => router.push('/crecer')} />
        <ListRow icon="stairs" title="Escalera guiada" detail="1, 2, 3… Suma muchas repeticiones sin agotarte" onPress={() => router.push('/escalera')} last />
      </Card>
      <Segmented options={[{ id: 'A', label: 'Rutina A' }, { id: 'B', label: 'Rutina B' }, { id: 'musculo', label: 'Por músculo' }]} value={tab} onChange={setPicked} />
      {tab === 'musculo' && (
        <>
          <T v="heading">¿Qué quieres trabajar más?</T>
          <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{MUSCLE_IDS.map((m) => <Chip key={m} label={MUSCLES[m].name} selected={m === muscle} onPress={() => { haptic.tick(); setMuscle(m); }} />)}</View>
          <Card>
            <T v="strong">{done === 1 ? '1 serie' : `${done} series`} esta semana</T>
            <T v="small" color={C.muted}>{done >= WEEKLY_SETS ? 'Ya tienes un buen volumen. Suma más solo si te recuperas bien.' : 'Una buena referencia son unas ' + WEEKLY_SETS + ' por semana, contando tus rutinas.'}</T>
          </Card>
          {p.level === 'principiante' && <T v="small" color={C.clay}>Pensado para quien ya entrena hace unos meses. Si empiezas, con las Rutinas A y B trabajas todo el cuerpo.</T>}
          <T v="small" color={C.muted}>{MUSCLE_WHY[muscle]}</T>
          {note && <T v="small" color={C.muted}>{note}</T>}
        </>
      )}
      <T color={C.muted}>{routineMinutes(routine, p)} min con calentamiento. Nivel {p.level}.</T>

      {routineExercises(routine, p).map((e, i) => (
        <LayoutAnimationConfig key={i} skipEntering><Rise key={e.id} i={i}><ExerciseRow exercise={e} detail={`${setsFor(e, p.level, false)} × ${repsLabel(e)}`} /></Rise></LayoutAnimationConfig>
      ))}
      <Button icon="play" label={tab === 'musculo' ? `Empezar sesión de ${MUSCLES[muscle].name.toLowerCase()}` : `Empezar ${strengthTitle(routine)}`} onPress={() => router.push(`/sesion?kind=${routine}`)} />
      {tab === 'musculo' && <><Heading>Cómo darle prioridad</Heading><Card>{MUSCLE_TIPS.map((t) => <T key={t} v="small">{t}</T>)}<Button tone="plain" label="Ver fuentes" onPress={() => router.push('/objetivo')} /></Card></>}
      {usesHiit(p) && <Button icon="bolt" tone="soft" label="Empezar HIIT" onPress={() => router.push('/sesion?kind=hiit')} />}
      <Button icon="walk" tone="soft" label="Empezar una caminata" onPress={() => router.push('/sesion?kind=caminata')} />

      <Button icon="dumbbell" tone="plain" label="Ver todos los ejercicios" onPress={() => router.push('/ejercicios')} />

      <Heading>Esta semana</Heading>
      <Card style={{ paddingVertical: 4 }}>
        {weekPlan(today, p).map(({ date, plan: d }, i) => (
          <ListRow key={date} icon={kindIcon(d.kind)} iconBg={date === today ? C.accent : C.sageSoft} iconColor={date === today ? C.onAccent : C.accent} title={capitalize(DAYS[fromKey(date).getDay()])} detail={d.title} last={i === 6} right={<T v="small" color={C.muted}>{date === today ? 'Hoy' : durationLabel(d, p)}</T>} />
        ))}
      </Card>
      <T v="small" color={C.muted}>Las rutinas A y B se alternan.{p.place === 'gym' && ' En el gimnasio, puedes cambiar la caminata por cinta, bicicleta o elíptica.'}</T>
      <Button tone="plain" icon="heart" label="Entrena con seguridad" onPress={() => router.push('/seguridad')} />
    </Screen>
  );
}
