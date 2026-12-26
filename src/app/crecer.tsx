import { router } from 'expo-router';
import { View } from 'react-native';
import { C } from '@/components/theme';
import { Bar, Button, Card, Heading, ListRow, Press, Row, Screen, SourceList, T } from '@/components/ui';
import { mondayOf } from '@/lib/dates';
import { latestWeight, measuresOf, setsSince, useDb, useProfile, useToday } from '@/lib/db';
import { directionOf, GROWTH_SOURCES, growthSteps, MYTHS, paceAdvice, WEEKLY_SETS, weeklyChange } from '@/lib/coach';
import { exercisesFor, MUSCLE_IDS, MUSCLES } from '@/lib/programs';

export default function Grow() {
  const p = useProfile();
  const today = useToday();
  const { weight, change, sets } = useDb(() => ({
    weight: latestWeight(),
    change: weeklyChange(measuresOf('peso'), today),
    sets: MUSCLE_IDS.map((m) => ({ m, n: setsSince(mondayOf(today), exercisesFor(m)) })),
  }), [today]);
  const kg = weight?.value ?? p.startKg;
  const dir = directionOf(p, kg);
  return (
    <Screen>
      <T color={C.muted}>Siete pasos, del que más cuenta al que menos. Los números son para ti.</T>
      {growthSteps({ ...p, kg }).map((s, i) => (
        <Card key={s.title}>
          <Row style={{ alignItems: 'flex-start' }}>
            <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: C.sageSoft, alignItems: 'center', justifyContent: 'center' }}><T v="strong" color={C.accent} maxFontSizeMultiplier={1.2}>{i + 1}</T></View>
            <View style={{ flex: 1, gap: 6 }}>
              <T v="heading">{s.title}</T>
              <T>{s.what}</T>
              <T v="small" color={C.muted}>{s.why}</T>
            </View>
          </Row>
        </Card>
      ))}
      {dir && (
        <>
          <Heading>Tu ritmo de peso</Heading>
          <Card>
            <T>{paceAdvice(dir, kg, change)}</T>
            <T v="small" color={C.muted}>{dir === 'baja' ? 'Más rápido no es mejor: con un recorte grande de comida, el músculo deja de crecer.' : 'Más rápido no es mejor: el músculo crece despacio y el resto se guarda como grasa.'}</T>
            <Button tone="soft" icon="scale" label="Registrar mi peso" onPress={() => router.push('/registrar/medida?kind=peso')} />
          </Card>
        </>
      )}
      <Heading>Tus series esta semana</Heading>
      <Card style={{ gap: 14 }}>
        <T v="small" color={C.muted}>La barra se llena con {WEEKLY_SETS}. Si empiezas, con 4 a 6 ya avanzas. Algunos ejercicios cuentan para dos músculos.</T>
        {sets.map(({ m, n }) => (
          <View key={m} style={{ gap: 6 }}>
            <Row style={{ justifyContent: 'space-between' }}><T v="small" style={{ fontWeight: '600' }} color={p.priorities.includes(m) ? C.accent : C.ink}>{MUSCLES[m].name}{p.priorities.includes(m) ? ', tu prioridad' : ''}</T><T v="small" color={C.muted}>{n}</T></Row>
            <Bar value={n / WEEKLY_SETS} color={C.accent} height={8} label={`Series de ${MUSCLES[m].name.toLowerCase()}`} />
          </View>
        ))}
        <Button tone="plain" label="Elegir qué quiero ver crecer" onPress={() => router.push('/objetivo')} />
      </Card>
      <Heading>Lo que no funciona</Heading>
      <Card>{MYTHS.map((t) => <T key={t} v="small">{t}</T>)}</Card>
      <Card style={{ paddingVertical: 4 }}>
        <ListRow icon="stairs" title="Formas de hacer series" detail="Escalera, pirámide, superserie y más" onPress={() => router.push('/metodos')} />
        <ListRow icon="food" title="Qué comer" detail="Platos baratos y un menú para tu objetivo" onPress={() => router.push('/ideas')} />
        <ListRow icon="scoop" title="Proteína en polvo y creatina" detail="Cuánto, y si te hace falta" onPress={() => router.push('/suplementos')} last />
      </Card>
      <Heading>Fuentes</Heading>
      <SourceList items={GROWTH_SOURCES} />
      <Press onPress={() => router.push('/seguridad')}><T v="small" color={C.muted}>Son pautas para adultos sanos. Con una lesión, una enfermedad, un embarazo o si tomas medicación, consulta antes con tu médico.</T></Press>
    </Screen>
  );
}
