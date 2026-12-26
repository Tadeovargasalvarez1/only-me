import { creatineOn, setCreatine, useDb, useProfile } from '@/lib/db';
import type { DayKey } from '@/lib/dates';
import { fmt, type Profile } from '@/lib/profile';
import { Icon } from './Icon';
import { Check } from './motion';
import { C } from './theme';
import { attempt, haptic, Press, Row, T } from './ui';

export function supplementsLabel({ supplements: s }: Profile) {
  const list = [s.powder && `Proteína, ${fmt(s.scoopG * s.scoops, 0)} g al día`, s.creatine && `Creatina, ${fmt(s.creatineG)} g al día`].filter(Boolean);
  return list.length ? list.join('. ') : 'Cuánto tomar según tu peso, y si te hace falta';
}

/** Marca la creatina del día. No aparece si no la toma. */
export function CreatineRow({ date }: { date: DayKey }) {
  const { supplements: s } = useProfile();
  const taken = useDb(() => creatineOn(date), [date]);
  if (!s.creatine) return null;
  const toggle = () => attempt(() => setCreatine(date, taken === null ? s.creatineG : null)) && haptic.success();
  return (
    <Press accessibilityRole="checkbox" accessibilityState={{ checked: taken !== null }} accessibilityLabel={`Creatina, ${fmt(taken ?? s.creatineG)} gramos`} onPress={toggle}>
      <Row style={{ minHeight: 52, backgroundColor: C.raised, borderRadius: 22, paddingHorizontal: 14 }}>
        <Icon name="scoop" size={18} color={C.accent} />
        <T v="strong" style={{ flex: 1 }}>Creatina, {fmt(taken ?? s.creatineG)} g</T>
        <Check done={taken !== null} size={28} />
      </Row>
    </Press>
  );
}

