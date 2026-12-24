import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, TextInput } from 'react-native';
import { parseTime } from '@/lib/reminders';
import { C } from './theme';
import { Press, T } from './ui';

/** Selector de hora nativo: compacto en iOS y en un diálogo en Android. */
export function TimeField({ value, onChange, label }: { value: string; onChange: (t: string) => void; label: string }) {
  if (Platform.OS === 'web')
    return <TextInput accessibilityLabel={label} defaultValue={value} onEndEditing={(e) => /^([01]\d|2[0-3]):[0-5]\d$/.test(e.nativeEvent.text) && onChange(e.nativeEvent.text)} style={{ width: 70, fontSize: 17, color: C.ink, padding: 6 }} />;
  const { hour, minute } = parseTime(value);
  const date = new Date(2000, 0, 1, hour, minute);
  const picked = (_: unknown, d: Date) => onChange(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
  if (Platform.OS === 'android')
    return (
      <Press accessibilityLabel={`${label}, ${value}`} onPress={() => DateTimePickerAndroid.open({ mode: 'time', is24Hour: true, value: date, onValueChange: picked })} style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: 14, justifyContent: 'center', backgroundColor: C.raised }}><T v="strong">{value}</T></Press>
    );
  return <DateTimePicker accessibilityLabel={label} mode="time" display="compact" locale="es-BO" accentColor={C.accent} themeVariant="dark" value={date} onValueChange={picked} />;
}
