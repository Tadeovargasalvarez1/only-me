import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Figure } from '@/components/Figure';
import { C } from '@/components/theme';
import { AdviceCard, RestTimer, SetLogger, Technique } from '@/components/training';
import { Button, Empty, Screen, T } from '@/components/ui';
import { activeSession, lastSets, useDb, useProfile } from '@/lib/db';
import { exerciseById, repsLabel } from '@/lib/exercises';
import { hiitExercises, usesHiit } from '@/lib/hiit';
import { restFor, type Rest } from '@/lib/live';
import { advise } from '@/lib/loads';
import { setsFor } from '@/lib/plan';
import { isStrength, programOf, routineExercises, routineWith } from '@/lib/programs';
import { setRest, useRest } from '@/lib/workout';

export default function ExerciseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const p = useProfile();
  const active = useDb(activeSession);
  const last = useDb(() => lastSets(id), [id]);
  // Con un entrenamiento abierto manda su plan; si no, el actual. Fuera del plan se muestra la dosis general.
  const open = active && isStrength(active.kind) ? { ...active, kind: active.kind } : null;
  const program = open ? programOf(open.plan, p.level) : p;
  const routine = open ? open.kind : routineWith(id, p);
  const planned = routine && routineExercises(routine, program).find((x) => x.id === id);
  const e = planned ?? exerciseById(id);
  const session = open && planned ? open : null;
  // Con la sesión abierta, el descanso es el mismo que se ve en ella.
  const [own, setOwn] = useState<Rest | null>(null);
  const shared = useRest(session);
  const rest = session ? shared : own;
  const change = session ? setRest : setOwn;
  if (!e) return <Screen><Empty icon="warning" title="No encontramos este ejercicio" text="Vuelve a la lista de entrenamiento y elige otro." /></Screen>;
  return (
    <Screen footer={rest ? <RestTimer rest={rest} onChange={change} /> : <Button tone="soft" icon="timer" label={`Iniciar descanso de ${e.restSec} s`} onPress={() => change(restFor(e.restSec, session?.id))} />}>
      <View style={{ alignItems: 'center' }}>
        <Figure id={e.id} size={270} animated label={`Demostración de ${e.name}`} />
      </View>
      <View style={{ gap: 4, marginVertical: 6 }}>
        <T v="title">{e.name}</T>
        <T v="strong" color={C.accent}>{setsFor(e, p.level, false)} series × {repsLabel(e)}</T>
        <T color={C.muted}>{e.muscles}</T>
      </View>
      {!active && planned && <AdviceCard advice={advise(planned, last, p)} />}
      {session ? <SetLogger session={session} exercise={e} /> : !active && (planned ? <Button icon="play" label={`Registrar series en la Rutina ${routine}`} onPress={() => router.push(`/sesion?kind=${routine}&ejercicio=${e.id}`)} /> : usesHiit(p) && hiitExercises(p.hiit).includes(e.id) ? <T v="small" color={C.muted}>Es parte de tu HIIT, que se hace por tiempo.</T> : <T v="small" color={C.muted}>Este ejercicio no está en tu plan actual. Puedes cambiar de objetivo o de lugar en Entreno.</T>)}
      <View style={{ height: 6 }} />
      <Technique exercise={e} />
    </Screen>
  );
}
