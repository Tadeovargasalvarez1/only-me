import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { Icon } from '@/components/Icon';
import { Rings } from '@/components/motion';
import { C } from '@/components/theme';
import { AdviceCard } from '@/components/training';
import { attempt, Button, Card, confirm, Empty, Row, Screen, T } from '@/components/ui';
import { longDate } from '@/lib/dates';
import { deleteSession, sessionById, setsOf, useDb, useProfile } from '@/lib/db';
import { EXERCISES } from '@/lib/exercises';
import { advise } from '@/lib/loads';
import { sessionTitle } from '@/lib/plan';
import { fmt } from '@/lib/profile';
import { FOCUS, isMuscle, isStrength, PLACES, programOf, routineExercises } from '@/lib/programs';

export default function SessionDetail() {
  const params = useLocalSearchParams<{ id: string; nuevo?: string }>();
  const id = Number(params.id);
  const p = useProfile();
  const { session: s, sets } = useDb(() => ({ session: sessionById(id), sets: setsOf(id) }), [id]);
  if (!s) return <Screen><Empty icon="dumbbell" title="Esta sesión ya no existe" text="Vuelve a Progreso para ver tu historial." /></Screen>;
  const isNew = params.nuevo === '1';
  const program = programOf(s.plan, p.level);
  const { focus, place } = program;
  // Al terminar, cada ejercicio dice qué peso toca la próxima vez.
  const doses = isNew && isStrength(s.kind) ? routineExercises(s.kind, program) : [];
  // Según las series registradas, no según el plan: así el historial no depende de cambios futuros en las rutinas.
  const order = [...sets].sort((a, b) => a.done_at - b.done_at).map((r) => r.exercise_id);
  const done = EXERCISES.filter((e) => order.includes(e.id)).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  const stats = [[`${s.minutes ?? 0}`, 'minutos'], ...(!isStrength(s.kind) ? [] : [[`${sets.length}`, sets.length === 1 ? 'serie' : 'series']])];
  return (
    <Screen footer={isNew ? <Button label="Volver a Hoy" onPress={() => router.dismissTo('/')} /> : undefined}>
      {isNew && <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 12 }}><Rings size={150} width={14} rings={[{ value: 1, color: C.accent, track: C.sageSoft }]} /><Animated.View entering={ZoomIn.delay(420).springify().duration(420).dampingRatio(0.6)} style={{ position: 'absolute' }}><Icon name="check" size={54} color={C.accent} /></Animated.View></View>}
      <View><T v="title">{isNew ? (isStrength(s.kind) ? 'Entrenamiento completado' : s.kind === 'hiit' ? 'HIIT completado' : 'Caminata completada') : sessionTitle(s.kind)}</T><T color={C.muted}>{longDate(s.date)}{s.adapted ? ', versión suave' : ''}</T>{isStrength(s.kind) && s.plan && <T v="small" color={C.muted}>{isMuscle(s.kind) ? '' : `${FOCUS[focus].name}. `}{PLACES.find((x) => x.id === place)!.label}</T>}</View>
      <Card style={{ flexDirection: 'row', backgroundColor: C.card }}>{stats.map(([n, label]) => <View key={label} style={{ flex: 1 }}><T v="number">{n}</T><T v="small" color={C.muted}>{label}</T></View>)}</Card>
      {done.map((e) => {
        const mine = sets.filter((r) => r.exercise_id === e.id).sort((a, b) => a.set_no - b.set_no);
        const dose = doses.find((x) => x.id === e.id);
        return (
          <Card key={e.id}>
            <T v="strong">{e.name}</T>
            {mine.map((r) => <Row key={r.set_no} style={{ justifyContent: 'space-between' }}><T color={C.muted}>Serie {r.set_no}</T><T>{r.kg != null ? `${fmt(r.kg, 2)} kg × ` : ''}{r.reps}{e.unit === 'seg' ? ' s' : ' reps'}</T></Row>)}
            {dose && <AdviceCard advice={advise(dose, mine, { ...p, place })} />}
          </Card>
        );
      })}
      {isNew ? <T color={C.muted}>Toma agua y come algo con proteína en las próximas horas.</T> : <Button tone="danger" icon="trash" label="Eliminar sesión" onPress={() => confirm('¿Eliminar esta sesión?', 'Se borrarán también sus series. No se puede deshacer.', 'Eliminar', () => { if (attempt(() => deleteSession(id))) router.back(); })} />}
    </Screen>
  );
}
