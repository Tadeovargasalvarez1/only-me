import { router } from 'expo-router';
import { View } from 'react-native';
import { Figure } from '@/components/Figure';
import { Icon, kindIcon, type IconName } from '@/components/Icon';
import { Check, Rings, Roll } from '@/components/motion';
import { CreatineRow } from '@/components/supplements';
import { C } from '@/components/theme';
import { WeekStrip } from '@/components/today';
import { attempt, Bar, Button, Card, haptic, IconButton, ListRow, Press, Row, Screen, T } from '@/components/ui';
import { longDate } from '@/lib/dates';
import { activeSession, addWater, latestWeight, mealsOn, proteinOn, sessionsBetween, useDb, useProfile, useToday, waterOn } from '@/lib/db';
import { durationLabel, fulfills, planFor } from '@/lib/plan';
import { HIIT } from '@/lib/hiit';
import { fmt } from '@/lib/profile';
import { routineExercises } from '@/lib/programs';
import { kgLeft, progressFraction } from '@/lib/progress';

/** Una actividad del día: color de su anillo, avance y acción rápida. */
function Goal({ color, title, detail, done, onPress, action }: { color: string; title: string; detail: string; done: boolean; onPress: () => void; action?: { icon: IconName; label: string; onPress: () => void } }) {
  return (
    <Row style={{ gap: 6 }}>
      <Press onPress={onPress} style={{ flex: 1, minHeight: 50, justifyContent: 'center' }} accessibilityLabel={`${title}, ${detail}, ${done ? 'completado' : 'pendiente'}`}>
        <T v="small" color={color} style={{ fontWeight: '600' }}>{title}</T>
        <Roll value={detail}><T v="strong">{detail}</T></Roll>
      </Press>
      {done ? <View style={{ width: 40, alignItems: 'center' }}><Check done size={28} color={color} /></View> : action && <IconButton icon={action.icon} label={action.label} size={40} bg={C.raised} color={color} onPress={action.onPress} />}
    </Row>
  );
}

export default function Today() {
  const p = useProfile();
  const today = useToday();
  const d = useDb(() => ({ weight: latestWeight(), protein: proteinOn(today), water: waterOn(today), meals: mealsOn(today).length, sessions: sessionsBetween(today, today), active: activeSession(), hour: new Date().getHours() }), [today]);
  const plan = planFor(today, p);
  const kg = d.weight?.value ?? p.startKg;
  const left = kgLeft(p.startKg, p.goalKg, kg);

  const training = d.sessions.filter((s) => fulfills(plan, s.kind));
  const done = training.find((s) => s.status === 'completada');
  const cancelled = !done && training.some((s) => s.status === 'cancelada');
  const resting = plan.kind === 'descanso';
  const moved = resting || !!done;
  const fed = d.protein >= p.proteinMin;
  const hydrated = d.water >= p.waterMl;
  const doneCount = [moved, fed, hydrated].filter(Boolean).length;

  const greeting = d.hour < 12 ? 'Buenos días' : d.hour < 19 ? 'Buenas tardes' : 'Buenas noches';
  const start = () => router.push(resting ? '/sesion' : `/sesion?kind=${plan.kind}`);
  const drink = () => attempt(() => addWater(today, 250)) && haptic.light();

  return (
    <Screen top>
      <View style={{ gap: 2 }}>
        <T color={C.muted}>{longDate(today)}</T>
        <T v="title">{greeting}{p.name ? `, ${p.name}` : ''}</T>
      </View>

      <View style={{ marginVertical: 6 }}><WeekStrip profile={p} today={today} /></View>

      {p.autoGoals && !p.born && (
        <Card style={{ paddingVertical: 4, backgroundColor: C.sageSoft }}><ListRow icon="water" iconBg={C.card} title="Calcula tu agua y tu proteína" detail="Añade tu edad y se ajustan a ti" onPress={() => router.push('/editar-perfil')} last /></Card>
      )}

      {d.active && !fulfills(plan, d.active.kind) && (
        <View><Button icon="timer" tone="soft" label="Continuar la sesión en curso" onPress={() => router.push('/sesion')} /></View>
      )}

      <View>
        <Card style={{ gap: 14, paddingTop: 20 }}>
          <Row style={{ alignItems: 'center' }}>
            <View style={{ flex: 1, gap: 4 }}>
              <T v="small" color={C.accent} style={{ fontWeight: '600' }}>{resting ? 'Hoy toca recuperar' : durationLabel(plan, p)}{plan.kind === 'A' || plan.kind === 'B' ? `, ${routineExercises(plan.kind, p).length} ejercicios` : ''}</T>
              <T v="title">{plan.title}</T>
              <T v="small" color={C.muted}>
                {resting ? 'El músculo crece cuando descansas. Duerme bien y come tu proteína.'
                  : done ? `Completada en ${done.minutes} min. Buen trabajo.`
                  : cancelled ? 'La dejaste para otro día. Escuchar al cuerpo también es entrenar.'
                  : plan.kind === 'caminata' ? 'A un ritmo que te permita conversar.' : plan.kind === 'hiit' ? `${HIIT[p.hiit.variant].effort} Si lo prefieres, camina.` : p.place === 'gym' ? 'En el gimnasio.' : p.place === 'libre' ? 'En casa, sin equipo.' : 'En casa, con tus mancuernas.'}
              </T>
            </View>
            {plan.kind === 'A' || plan.kind === 'B' ? <Figure id={routineExercises(plan.kind, p)[0].id} size={136} animated={!done} /> : <View style={{ width: 110, height: 120, alignItems: 'center', justifyContent: 'center' }}><Icon name={kindIcon(plan.kind)} size={68} color={C.sage} /></View>}
          </Row>
          {done ? <Button tone="soft" label="Ver resumen" onPress={() => router.push(`/historial/${done.id}`)} />
            : !resting && <Button icon="play" label={d.active ? 'Continuar' : plan.kind === 'caminata' ? 'Empezar caminata' : plan.kind === 'hiit' ? 'Empezar HIIT' : 'Empezar entrenamiento'} onPress={start} />}
        </Card>
      </View>

      <View>
        <Card style={{ gap: 16 }}>
          <Row style={{ justifyContent: 'space-between' }}><T v="heading">Tu día</T><Roll value={doneCount}><T color={C.muted}>{doneCount} de 3 completadas</T></Roll></Row>
          <Row style={{ gap: 18 }}>
            <Rings size={132} rings={[
              { value: moved ? 1 : 0, color: C.accent, track: C.sageSoft },
              { value: d.protein / p.proteinMin, color: C.clay, track: C.claySoft },
              { value: d.water / p.waterMl, color: C.water, track: C.waterSoft },
            ]} />
            <View style={{ flex: 1, gap: 4 }}>
              <Goal color={C.accent} title="Movimiento" detail={resting ? 'Descanso' : done ? `${done.minutes} min` : durationLabel(plan, p)} done={moved} onPress={() => (done ? router.push(`/historial/${done.id}`) : start())} action={{ icon: 'play', label: `Empezar ${plan.title}`, onPress: start }} />
              <Goal color={C.clay} title="Proteína" detail={`${fmt(d.protein, 0)} de ${fmt(p.proteinMin)} g`} done={fed} onPress={() => router.navigate('/alimentacion')} action={{ icon: 'plus', label: 'Registrar comida', onPress: () => router.push('/registrar/comida') }} />
              <Goal color={C.water} title="Agua" detail={`${fmt(d.water / 1000, 2)} de ${fmt(p.waterMl / 1000, 2)} L`} done={hydrated} onPress={() => router.navigate('/alimentacion')} action={{ icon: 'plus', label: 'Sumar un vaso de 250 mililitros', onPress: drink }} />
            </View>
          </Row>
          <CreatineRow date={today} />
        </Card>
      </View>

      <View>
        <Press onPress={() => router.push('/registrar/medida?kind=peso')} accessibilityLabel={`Peso actual ${fmt(kg)} kilos. Objetivo ${fmt(p.goalKg)}. Registrar peso`}>
          <Card style={{ gap: 12 }}>
            <Row style={{ justifyContent: 'space-between' }}>
              <T v="heading">{d.weight ? 'Peso actual' : 'Peso inicial'}</T>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.raised, alignItems: 'center', justifyContent: 'center' }}><Icon name="plus" size={17} color={C.accent} /></View>
            </Row>
            <Row style={{ alignItems: 'baseline', gap: 6 }}>
              <Roll value={kg}><T v="hero">{fmt(kg)}</T></Roll><T v="heading" color={C.muted}>kg</T>
              <T v="small" color={C.muted} style={{ flex: 1, textAlign: 'right' }}>{p.goalKg === p.startKg ? 'Mantener tu peso' : left > 0 ? `Faltan ${fmt(left)} kg` : 'Objetivo cumplido'}</T>
            </Row>
            <Bar value={progressFraction(p.startKg, p.goalKg, kg)} color={C.accent} height={10} label="Progreso hacia tu peso objetivo" />
            <Row style={{ justifyContent: 'space-between' }}><T v="small" color={C.muted}>{fmt(p.startKg)} inicio</T><T v="small" color={C.muted}>{fmt(p.goalKg)} objetivo</T></Row>
          </Card>
        </Press>
      </View>
    </Screen>
  );
}
