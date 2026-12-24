import { View } from 'react-native';
import { addDays, relativeDate } from '@/lib/dates';
import { IconButton, Row, T } from './ui';

/** Navega entre días; nunca permite ir al futuro. */
export function DaySwitcher({ date, today, onChange }: { date: string; today: string; onChange: (d: string) => void }) {
  return (
    <Row>
      <IconButton icon="prev" label="Día anterior" onPress={() => onChange(addDays(date, -1))} />
      <View style={{ flex: 1 }}><T v="strong" style={{ textAlign: 'center' }} accessibilityLiveRegion="polite">{relativeDate(date, today)}</T></View>
      <IconButton icon="next" label="Día siguiente" disabled={date >= today} onPress={() => onChange(addDays(date, 1))} />
    </Row>
  );
}
