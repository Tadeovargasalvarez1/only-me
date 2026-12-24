import { router } from 'expo-router';
import { useState } from 'react';
import { LayoutAnimationConfig } from 'react-native-reanimated';
import { Rise, Segmented } from '@/components/motion';
import { C } from '@/components/theme';
import { ExerciseRow } from '@/components/training';
import { Button, Card, Heading, ListRow, Screen, T } from '@/components/ui';
import { capitalize, DAYS, fromKey } from '@/lib/dates';
import { useProfile, useToday } from '@/lib/db';
import { repsLabel, type RoutineId } from '@/lib/exercises';
import { durationLabel, planFor, routineMinutes, setsFor, weekPlan } from '@/lib/plan';
import { FOCUS, PLACES, routineExercises } from '@/lib/programs';

export default function Training() {
  const p = useProfile();
  const today = useToday();
  const plan = planFor(today, p);
  const [picked, setPicked] = useState<RoutineId | null>(null);
  const routine = picked ?? (plan.kind === 'B' ? 'B' : 'A');
  return (
    <Screen top>
      <T v="title">Entreno</T>
      <Card style={{ paddingVertical: 4, backgroundColor: C.sageSoft }}>
        <ListRow icon="flag" iconBg={C.card} title={FOCUS[p.focus].name} detail={`${PLACES.find((x) => x.id === p.place)!.label}. Toca para cambiar tu objetivo`} onPress={() => router.push('/objetivo')} last />
      </Card>
      <Segmented options={[{ id: 'A', label: 'Rutina A' }, { id: 'B', label: 'Rutina B' }]} value={routine} onChange={setPicked} />
      <T color={C.muted}>{routineMinutes(routine, p)} min con calentamiento. Nivel {p.level}.</T>

      {routineExercises(routine, p).map((e, i) => (
        <LayoutAnimationConfig key={i} skipEntering><Rise key={e.id} i={i}><ExerciseRow exercise={e} detail={`${setsFor(e, p.level, false)} × ${repsLabel(e)}`} /></Rise></LayoutAnimationConfig>
      ))}
      <Button icon="play" label={`Empezar Rutina ${routine}`} onPress={() => router.push(`/sesion?kind=${routine}`)} />
      <Button icon="walk" tone="soft" label="Empezar una caminata" onPress={() => router.push('/sesion?kind=caminata')} />

      <Button icon="dumbbell" tone="plain" label="Ver todos los ejercicios" onPress={() => router.push('/ejercicios')} />

      <Heading>Esta semana</Heading>
      <Card style={{ paddingVertical: 4 }}>
        {weekPlan(today, p).map(({ date, plan: d }, i) => (
          <ListRow key={date} icon={d.kind === 'caminata' ? 'walk' : d.kind === 'descanso' ? 'rest' : 'dumbbell'} iconBg={date === today ? C.accent : C.sageSoft} iconColor={date === today ? C.onAccent : C.accent} title={capitalize(DAYS[fromKey(date).getDay()])} detail={d.title} last={i === 6} right={<T v="small" color={C.muted}>{date === today ? 'Hoy' : durationLabel(d, p)}</T>} />
        ))}
      </Card>
      <T v="small" color={C.muted}>Las rutinas A y B se alternan.{p.place === 'gym' && ' En el gimnasio, puedes cambiar la caminata por cinta, bicicleta o elíptica.'}</T>
      <Button tone="plain" icon="heart" label="Entrena con seguridad" onPress={() => router.push('/seguridad')} />
    </Screen>
  );
}
