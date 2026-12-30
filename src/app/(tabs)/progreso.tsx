import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { kindIcon } from '@/components/Icon';
import { LineChart } from '@/components/LineChart';
import { Item, Roll, Segmented } from '@/components/motion';
import { PhotoImage } from '@/components/PhotoImage';
import { C, S } from '@/components/theme';
import { attempt, Bar, Button, Card, Chip, confirm, Empty, haptic, Heading, IconButton, ListRow, notify, Press, Row, Screen, T } from '@/components/ui';
import { longDate, shortDate } from '@/lib/dates';
import { completedSessions, daysReaching, deleteMeasure, loggedExercises, measuresOf, photos, strengthSeries, useDb, useProfile, useToday } from '@/lib/db';
import { DEVICE } from '@/lib/device';
import { EXERCISES, exerciseById } from '@/lib/exercises';
import { addPhoto } from '@/lib/photos';
import { fmt } from '@/lib/profile';
import { sessionTitle } from '@/lib/plan';
import { isStrength, routineWith } from '@/lib/programs';
import { milestones, progressFraction, weightSummary } from '@/lib/progress';

type Tab = 'peso' | 'cintura' | 'fuerza';

export default function Progress() {
  const p = useProfile();
  const today = useToday();
  const [tab, setTab] = useState<Tab>('peso');
  const [picked, setPicked] = useState<string>();
  const [allSessions, setAllSessions] = useState(false);
  const [busy, setBusy] = useState(false);
  const logged = useDb(loggedExercises);
  // Los del plan actual y los que ya tienen registros, aunque sean de otro plan.
  const choices = EXERCISES.filter((e) => routineWith(e.id, p) || logged.includes(e.id));
  const exercise = exerciseById(choices.some((e) => e.id === picked) ? picked! : choices[0].id)!;
  const seconds = exercise.unit === 'seg';
  const d = useDb(() => ({ weights: measuresOf('peso'), waist: measuresOf('cintura'), sessions: completedSessions(), photos: photos(), strength: strengthSeries(exercise.id, exercise.usesWeight), proteinDays: daysReaching('meals', p.proteinMin), waterDays: daysReaching('water', p.waterMl) }), [exercise, p.proteinMin, p.waterMl]);

  const kg = d.weights[d.weights.length - 1]?.value ?? p.startKg;
  const goals = milestones({ startKg: p.startKg, goalKg: p.goalKg, weights: d.weights, strength: d.sessions.filter((s) => isStrength(s.kind)).map((s) => s.date), walks: d.sessions.filter((s) => s.kind === 'caminata').map((s) => s.date), proteinDays: d.proteinDays, waterDays: d.waterDays });
  const reached = goals.filter((g) => g.date).length;
  const measures = tab === 'cintura' ? d.waist : d.weights;
  const unit = tab === 'cintura' ? 'cm' : 'kg';
  const history = [...d.sessions].reverse();

  const photo = async (source: 'camera' | 'library') => {
    setBusy(true);
    try {
      const r = await addPhoto(source, today);
      if (r === 'sin-permiso') notify('Sin acceso a la cámara', 'Puedes permitirlo en Ajustes > onlyme, o elegir una foto de tu galería.');
      if (r === 'guardada') haptic.success();
    } catch (e) {
      console.error(e);
      notify('No se pudo guardar la foto', 'Revisa el espacio disponible e inténtalo de nuevo.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen top>
      <T v="title">Progreso</T>
      <Card style={{ gap: 14 }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
          {([['Inicio', p.startKg], [d.weights.length ? 'Ahora' : 'Sin registros', kg], ['Objetivo', p.goalKg]] as const).map(([label, n], i) => (
            <View key={label} style={{ alignItems: i === 0 ? 'flex-start' : i === 1 ? 'center' : 'flex-end', flex: 1 }}><T v="small" color={C.muted}>{label}</T><Roll value={n}><T v="number">{fmt(n)}<T v="small" color={C.muted}> kg</T></T></Roll></View>
          ))}
        </Row>
        <Bar value={progressFraction(p.startKg, p.goalKg, kg)} color={C.accent} track={C.raised} height={12} label="Progreso hacia el objetivo" />
        <T v="small">{d.weights.length ? weightSummary(p.startKg, p.goalKg, kg) : 'Registra tu primer peso para empezar a medir.'}</T>
      </Card>

      <View style={{ marginTop: 6 }}><Segmented options={[{ id: 'peso', label: 'Peso' }, { id: 'cintura', label: 'Cintura' }, { id: 'fuerza', label: 'Fuerza' }]} value={tab} onChange={setTab} /></View>
      {tab === 'fuerza' ? (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -S.page, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: S.page }}>{choices.map((e) => <Chip key={e.id} label={e.name} selected={e.id === exercise.id} onPress={() => { haptic.tick(); setPicked(e.id); }} />)}</ScrollView>
          {d.strength.length ? <Card><T v="strong">{exercise.usesWeight ? 'Peso máximo por sesión' : seconds ? 'Segundos máximos por sesión' : 'Repeticiones máximas por sesión'}</T><LineChart key={exercise.id} points={d.strength} unit={exercise.usesWeight ? 'kg' : seconds ? 's' : 'reps'} label={`Fuerza en ${exercise.name}`} /></Card>
            : <Empty icon="dumbbell" title="Aún no hay datos" text={exercise.usesWeight ? `Anota el peso que usas en ${exercise.name.toLowerCase()} y aquí verás cómo avanzas.` : `Registra tus series de ${exercise.name.toLowerCase()} y aquí verás cómo ${seconds ? 'aguantas más tiempo' : 'haces más repeticiones'}.`} />}
        </>
      ) : (
        <>
          {measures.length ? <Card><LineChart key={tab} points={measures} unit={unit} goal={tab === 'peso' ? p.goalKg : undefined} label={tab === 'peso' ? 'Evolución del peso' : 'Evolución de la cintura'} /></Card>
            : <Empty icon={tab === 'peso' ? 'scale' : 'ruler'} title={tab === 'peso' ? 'Aún no registraste tu peso' : 'Aún no mediste tu cintura'} text={tab === 'peso' ? 'Con una vez por semana basta para ver la tendencia.' : 'La cintura muestra cambios que la balanza no ve. Mídela cada dos semanas.'} />}
          <Button icon="plus" label={tab === 'peso' ? 'Registrar peso' : 'Registrar cintura'} onPress={() => router.push(`/registrar/medida?kind=${tab}`)} />
          {measures.length > 0 && (
            <Card style={{ paddingVertical: 4 }}>
              {measures.slice(-5).reverse().map((m, i, arr) => (
                <Item key={m.id}><ListRow title={`${fmt(m.value)} ${unit}`} detail={longDate(m.date)} last={i === arr.length - 1} right={<IconButton icon="trash" size={36} bg="transparent" color={C.muted} label={`Eliminar registro del ${longDate(m.date)}`} onPress={() => confirm('¿Eliminar este registro?', `${fmt(m.value)} ${unit}, ${longDate(m.date)}`, 'Eliminar', () => attempt(() => deleteMeasure(m.id)))} />} /></Item>
              ))}
            </Card>
          )}
        </>
      )}

      <Heading right={<T v="strong" color={C.muted}>{reached} de {goals.length}</T>}>Objetivos alcanzados</Heading>
      <Card style={{ paddingVertical: 4 }}>
        {goals.map((g, i) => <ListRow key={g.id} icon={g.date ? 'check' : 'flag'} iconBg={g.date ? C.accent : C.raised} iconColor={g.date ? C.onAccent : C.muted} title={g.title} detail={g.date ? longDate(g.date) : 'Pendiente'} last={i === goals.length - 1} />)}
      </Card>

      <Heading>Entrenamientos</Heading>
      {history.length === 0 ? <Empty icon="dumbbell" title="Tu historial empieza hoy" text="Cada entrenamiento y caminata que completes aparecerá aquí." /> : (
        <Card style={{ paddingVertical: 4 }}>
          {(allSessions ? history : history.slice(0, 5)).map((s, i, arr) => <ListRow key={s.id} icon={kindIcon(s.kind)} title={sessionTitle(s.kind)} detail={`${longDate(s.date)}, ${s.minutes} min`} last={i === arr.length - 1} onPress={() => router.push(`/historial/${s.id}`)} />)}
        </Card>
      )}
      {history.length > 5 && <Button tone="plain" label={allSessions ? 'Ver menos' : `Ver los ${history.length}`} onPress={() => setAllSessions(!allSessions)} />}

      <Heading>Fotos de progreso</Heading>
      <T v="small" color={C.muted}>Son opcionales y privadas: se guardan solo dentro de la app, en este {DEVICE}.</T>
      {d.photos.length > 0 && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {d.photos.map((ph) => (
            <View key={ph.id} style={{ width: '31.5%' }}><Press onPress={() => router.push(`/foto/${ph.id}`)} accessibilityLabel={`Foto del ${longDate(ph.date)}`}>
              <PhotoImage photo={ph} style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: 16, backgroundColor: C.line }} />
              <T v="small" color={C.muted} style={{ textAlign: 'center', marginTop: 4 }}>{shortDate(ph.date)}</T>
            </Press></View>
          ))}
        </View>
      )}
      <Row>
        <View style={{ flex: 1 }}><Button tone="soft" icon="camera" label="Tomar" disabled={busy} onPress={() => void photo('camera')} /></View>
        <View style={{ flex: 1 }}><Button tone="soft" icon="photos" label="Elegir" disabled={busy} onPress={() => void photo('library')} /></View>
      </Row>
    </Screen>
  );
}
