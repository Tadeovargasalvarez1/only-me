import { View } from 'react-native';
import { fromKey } from '@/lib/dates';
import { sessionsBetween, useDb } from '@/lib/db';
import { fulfills, weekPlan } from '@/lib/plan';
import type { Profile } from '@/lib/profile';
import { Icon, kindIcon } from './Icon';
import { C } from './theme';
import { T } from './ui';

const LETTERS = ['D', 'L', 'M', 'M', 'J', 'V', 'S'];

/** La semana de un vistazo: qué toca cada día y qué ya se cumplió. */
export function WeekStrip({ profile, today }: { profile: Profile; today: string }) {
  const week = weekPlan(today, profile);
  const sessions = useDb(() => sessionsBetween(week[0].date, week[6].date), [week[0].date]);
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      {week.map(({ date, plan }) => {
        const done = sessions.some((s) => s.date === date && s.status === 'completada' && fulfills(plan, s.kind));
        const isToday = date === today;
        const color = done ? C.onAccent : isToday ? C.accent : C.muted;
        return (
          <View key={date} accessible accessibilityLabel={`${date === today ? 'Hoy, ' : ''}${fromKey(date).toLocaleDateString('es', { weekday: 'long' })}: ${plan.title}${done ? ', completado' : ''}`} style={{ alignItems: 'center', gap: 6, flex: 1 }}>
            <T v="small" color={isToday ? C.ink : C.muted} style={{ fontWeight: isToday ? '700' : '500' }} maxFontSizeMultiplier={1.3}>{LETTERS[fromKey(date).getDay()]}</T>
            <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? C.accent : isToday ? C.sageSoft : C.card, borderWidth: 2, borderColor: isToday || done ? C.accent : 'transparent' }}>
              {done ? <Icon name="check" size={16} color={color} /> : plan.kind === 'caminata' || plan.kind === 'hiit' ? <Icon name={kindIcon(plan.kind)} size={18} color={color} /> : plan.kind === 'descanso' ? <Icon name="rest" size={15} color={color} /> : <T v="small" color={color} style={{ fontWeight: '700' }} maxFontSizeMultiplier={1.2}>{plan.kind}</T>}
            </View>
          </View>
        );
      })}
    </View>
  );
}
