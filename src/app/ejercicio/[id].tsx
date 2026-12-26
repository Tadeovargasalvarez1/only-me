import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Figure } from '@/components/Figure';
import { C } from '@/components/theme';
import { AdviceCard, RestTimer, restFor, SetLogger, Technique, type Rest } from '@/components/training';
import { Button, Empty, Screen, T } from '@/components/ui';
import { activeSession, lastSets, useDb, useProfile } from '@/lib/db';
import { exerciseById, repsLabel } from '@/lib/exercises';
import { advise } from '@/lib/loads';
import { setsFor } from '@/lib/plan';
import { programOf, routineExercises, routineWith } from '@/lib/programs';

export default function ExerciseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const p = useProfile();
  const active = useDb(activeSession);
  const last = useDb(() => lastSets(id), [id]);
  // Con un entrenamiento abierto manda su plan; si no, el actual. Fuera del plan se muestra la dosis general.
  const open = active && active.kind !== 'caminata' ? { ...active, kind: active.kind } : null;
  const program = open ? programOf(open.plan, p.level) : p;
  const routine = open ? open.kind : routineWith(id, p);
  const planned = routine && routineExercises(routine, program).find((x) => x.id === id);
  const e = planned ?? exerciseById(id);
  const [rest, setRest] = useState<Rest | null>(null);
  if (!e) return <Screen><Empty icon="warning" title="No encontramos este ejercicio" text="Vuelve a la lista de entrenamiento y elige otro." /></Screen>;
  const session = open && planned ? open : null;
  return (
    <Screen footer={rest ? <RestTimer rest={rest} onChange={setRest} /> : <Button tone="soft" icon="timer" label={`Iniciar descanso de ${e.restSec} s`} onPress={() => setRest(restFor(e.restSec))} />}>
      <View style={{ alignItems: 'center' }}>
        <Figure id={e.id} size={270} animated label={`Demostración de ${e.name}`} />
      </View>
      <View style={{ gap: 4, marginVertical: 6 }}>
        <T v="title">{e.name}</T>
        <T v="strong" color={C.accent}>{setsFor(e, p.level, false)} series × {repsLabel(e)}</T>
        <T color={C.muted}>{e.muscles}</T>
      </View>
      {!active && planned && <AdviceCard advice={advise(planned, last, p)} />}
      {session ? <SetLogger session={session} exercise={e} onRest={(s) => setRest(restFor(s))} /> : !active && (planned ? <Button icon="play" label={`Registrar series en la Rutina ${routine}`} onPress={() => router.push(`/sesion?kind=${routine}&ejercicio=${e.id}`)} /> : <T v="small" color={C.muted}>Este ejercicio no está en tu plan actual. Puedes cambiar de objetivo o de lugar en Entreno.</T>)}
      <View style={{ height: 6 }} />
      <Technique exercise={e} />
    </Screen>
  );
}
