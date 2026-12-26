import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { routineMinutes } from '@/lib/plan';
import type { MuscleId } from '@/lib/exercises';
import type { Level } from '@/lib/profile';
import { FOCUS, FOCUS_IDS, MAX_PRIORITIES, MUSCLE_IDS, MUSCLES, PLACES, takesPriorities, type Focus, type Place } from '@/lib/programs';
import { Check, Segmented } from './motion';
import { C } from './theme';
import { Card, Chip, haptic, Press, Row, T } from './ui';

export type Plan = { focus: Focus; place: Place; priorities: MuscleId[] };

/** "3 días de fuerza, de unos 40 min, y 3 caminatas de 20-40 min." */
function weekLabel(plan: Plan, level: Level) {
  const { week } = FOCUS[plan.focus];
  const strength = week.filter((d) => d === 'F').length;
  const walks = week.filter((d) => Array.isArray(d));
  const range = `${Math.min(...walks.map((w) => w[0]))}-${Math.max(...walks.map((w) => w[1]))}`;
  const minutes = Math.round((routineMinutes('A', { ...plan, level }) + routineMinutes('B', { ...plan, level })) / 2);
  return `${strength} días de fuerza, de unos ${minutes} min, y ${walks.length === 1 ? 'una caminata' : `${walks.length} caminatas`} de ${range} min.`;
}

const Detail = ({ title, children }: { title: string; children: string }) => <View style={{ gap: 2 }}><T v="small" color={C.accent} style={{ fontWeight: '600' }}>{title}</T><T v="small">{children}</T></View>;

/** Al elegir uno de más, sale el más antiguo. */
const toggle = (list: MuscleId[], m: MuscleId) => (list.includes(m) ? list.filter((x) => x !== m) : [...list, m].slice(-MAX_PRIORITIES));

/** Elige objetivo y lugar. El objetivo elegido se abre y explica cómo se entrena. */
export function PlanPicker({ value, level, onChange }: { value: Plan; level: Level; onChange: (p: Plan) => void }) {
  return (
    <View style={{ gap: 12 }}>
      <T v="heading">¿Dónde entrenas?</T>
      <Segmented options={PLACES} value={value.place} onChange={(place) => onChange({ ...value, place })} />
      <T v="small" color={C.muted}>{PLACES.find((x) => x.id === value.place)!.hint}</T>
      <T v="heading" style={{ marginTop: 10 }}>¿Cuál es tu objetivo?</T>
      <View accessibilityRole="radiogroup" style={{ gap: 10 }}>
        {FOCUS_IDS.map((id) => {
          const f = FOCUS[id], on = id === value.focus;
          return (
            <Card key={id} style={{ gap: 12, borderWidth: 1.5, borderColor: on ? C.accent : C.card }}>
              <Press accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${f.name}. ${f.who}`} onPress={() => { if (on) return; haptic.tick(); onChange({ ...value, focus: id }); }}>
                <Row><View style={{ flex: 1, gap: 3 }}><T v="strong">{f.name}</T><T v="small" color={C.muted}>{f.who}</T></View><Check done={on} /></Row>
              </Press>
              {on && (
                <Animated.View entering={FadeIn.duration(220)} style={{ gap: 12 }}>
                  <Detail title="Tu semana">{weekLabel(value, level)}</Detail>
                  <Detail title="Cómo se entrena">{f.how.join(' ')}</Detail>
                  <Detail title="Por qué funciona">{f.why}</Detail>
                  <Detail title="Alimentación">{f.food}</Detail>
                </Animated.View>
              )}
            </Card>
          );
        })}
      </View>
      {takesPriorities(value.focus) && (
        <>
          <T v="heading" style={{ marginTop: 10 }}>¿Qué quieres ver crecer más?</T>
          <T v="small" color={C.muted}>Opcional, hasta dos. Sumamos un ejercicio de cada uno a tus Rutinas A y B.</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {MUSCLE_IDS.map((m) => <Chip key={m} label={MUSCLES[m].name} selected={value.priorities.includes(m)} onPress={() => { haptic.tick(); onChange({ ...value, priorities: toggle(value.priorities, m) }); }} />)}
          </View>
        </>
      )}
    </View>
  );
}
