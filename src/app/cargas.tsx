import { router } from 'expo-router';
import { useState } from 'react';
import { LoadFields } from '@/components/LoadFields';
import { C } from '@/components/theme';
import { attempt, Button, Card, Empty, haptic, Heading, ListRow, Screen, T } from '@/components/ui';
import { lastSets, saveProfile, strengthSeries, useDb, useProfile } from '@/lib/db';
import { advise, mergeLoads, weightedExercises } from '@/lib/loads';
import { fmt } from '@/lib/profile';

/** Con qué peso empezó cada ejercicio, por dónde va y qué toca la próxima vez. */
export default function Loads() {
  const p = useProfile();
  const [texts, setTexts] = useState<Record<string, string>>({});
  const list = useDb(() => weightedExercises(p).map((e) => ({ e, last: lastSets(e.id), first: strengthSeries(e.id, true)[0]?.value })), [p]);
  const done = list.filter((x) => x.last.some((s) => s.kg !== null));
  const fresh = list.filter((x) => !done.includes(x)).map((x) => x.e);
  const loads = mergeLoads(p.startLoads, texts);
  const save = () => {
    if (!loads || !attempt(() => saveProfile({ startLoads: loads }))) return;
    haptic.success();
    router.back();
  };
  if (!list.length) return <Screen><Empty icon="dumbbell" title="Tu plan no usa pesos" text="Entrenas con tu propio cuerpo: avanzas sumando repeticiones o segundos." /></Screen>;
  return (
    <Screen footer={Object.keys(texts).length ? <Button label="Guardar pesos" disabled={!loads} onPress={save} /> : undefined}>
      <T color={C.muted}>Registra tus series al entrenar y la app te dirá cuándo subir, repetir o bajar el peso.</T>
      {done.length > 0 && (
        <>
          <Heading>Tu próxima sesión</Heading>
          <Card style={{ paddingVertical: 4 }}>
            {done.map(({ e, last, first }, i) => {
              const a = advise(e, last, p);
              return <ListRow key={e.id} icon={a.kind === 'sube' ? 'up' : a.kind === 'baja' ? 'down' : 'dumbbell'} title={e.name} detail={`${first !== undefined ? `Empezaste con ${fmt(first, 2)} kg. ` : ''}${a.text}`} right={<T v="strong" color={a.kind === 'sube' ? C.accent : C.ink}>{fmt(a.kg!, 2)} kg</T>} last={i === done.length - 1} onPress={() => router.push(`/ejercicio/${e.id}`)} />;
            })}
          </Card>
        </>
      )}
      {fresh.length > 0 && (
        <>
          <Heading>Con qué peso empiezas</Heading>
          <T v="small" color={C.muted}>{p.level === 'principiante' ? 'Son sugerencias prudentes para probar la técnica. Cámbialas si ya sabes cuánto levantas.' : 'Escribe el peso que usas hoy. Si no lo recuerdas, déjalo vacío y anótalo al entrenar.'}</T>
          <LoadFields exercises={fresh} p={p} texts={texts} onChange={setTexts} />
        </>
      )}
    </Screen>
  );
}
