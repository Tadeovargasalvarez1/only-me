import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { Icon } from '@/components/Icon';
import { Rings } from '@/components/motion';
import { C } from '@/components/theme';
import { attempt, Button, Card, confirm, Empty, Row, Screen, T } from '@/components/ui';
import { longDate } from '@/lib/dates';
import { deleteSession, sessionById, setsOf, useDb } from '@/lib/db';
import { EXERCISES } from '@/lib/exercises';
import { fmt } from '@/lib/profile';
import { FOCUS, isMuscle, PLACES, programOf, strengthTitle } from '@/lib/programs';

export default function SessionDetail() {
  const params = useLocalSearchParams<{ id: string; nuevo?: string }>();
  const id = Number(params.id);
  const { session: s, sets } = useDb(() => ({ session: sessionById(id), sets: setsOf(id) }), [id]);
  if (!s) return <Screen><Empty icon="dumbbell" title="Esta sesión ya no existe" text="Vuelve a Progreso para ver tu historial." /></Screen>;
  const isNew = params.nuevo === '1';
  const { focus, place } = programOf(s.plan, 'principiante');
  // Según las series registradas, no según el plan: así el historial no depende de cambios futuros en las rutinas.
  const order = [...sets].sort((a, b) => a.done_at - b.done_at).map((r) => r.exercise_id);
  const done = EXERCISES.filter((e) => order.includes(e.id)).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  const stats = [[`${s.minutes ?? 0}`, 'minutos'], ...(s.kind === 'caminata' ? [] : [[`${sets.length}`, sets.length === 1 ? 'serie' : 'series']])];
  return (
    <Screen footer={isNew ? <Button label="Volver a Hoy" onPress={() => router.dismissTo('/')} /> : undefined}>
      {isNew && <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 12 }}><Rings size={150} width={14} rings={[{ value: 1, color: C.accent, track: C.sageSoft }]} /><Animated.View entering={ZoomIn.delay(420).springify().duration(420).dampingRatio(0.6)} style={{ position: 'absolute' }}><Icon name="check" size={54} color={C.accent} /></Animated.View></View>}
      <View><T v="title">{isNew ? (s.kind === 'caminata' ? 'Caminata completada' : 'Entrenamiento completado') : s.kind === 'caminata' ? 'Caminata' : strengthTitle(s.kind)}</T><T color={C.muted}>{longDate(s.date)}{s.adapted ? ', versión suave' : ''}</T>{s.kind !== 'caminata' && s.plan && <T v="small" color={C.muted}>{isMuscle(s.kind) ? '' : `${FOCUS[focus].name}. `}{PLACES.find((x) => x.id === place)!.label}</T>}</View>
      <Card style={{ flexDirection: 'row', backgroundColor: C.card }}>{stats.map(([n, label]) => <View key={label} style={{ flex: 1 }}><T v="number">{n}</T><T v="small" color={C.muted}>{label}</T></View>)}</Card>
      {done.map((e) => {
        const mine = sets.filter((r) => r.exercise_id === e.id).sort((a, b) => a.set_no - b.set_no);
        return (
          <Card key={e.id}>
            <T v="strong">{e.name}</T>
            {mine.map((r) => <Row key={r.set_no} style={{ justifyContent: 'space-between' }}><T color={C.muted}>Serie {r.set_no}</T><T>{r.kg != null ? `${fmt(r.kg, 2)} kg × ` : ''}{r.reps}{e.unit === 'seg' ? ' s' : ' reps'}</T></Row>)}
          </Card>
        );
      })}
      {isNew ? <T color={C.muted}>Toma agua y come algo con proteína en las próximas horas.</T> : <Button tone="danger" icon="trash" label="Eliminar sesión" onPress={() => confirm('¿Eliminar esta sesión?', 'Se borrarán también sus series. No se puede deshacer.', 'Eliminar', () => { if (attempt(() => deleteSession(id))) router.back(); })} />}
    </Screen>
  );
}
