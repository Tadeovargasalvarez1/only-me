import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { DaySwitcher } from '@/components/DaySwitcher';
import { C } from '@/components/theme';
import { attempt, Button, Field, haptic, IconButton, Row, Screen, T } from '@/components/ui';
import { measuresOf, saveMeasure, useDb, useProfile, useToday, type MeasureKind } from '@/lib/db';
import { fmt, parseDecimal } from '@/lib/profile';

const CONFIG = {
  peso: { title: 'Registrar peso', label: 'Peso', unit: 'kg', min: 40, max: 300, tip: 'Pésate a la misma hora, mejor en ayunas. El peso sube y baja cada día: mira la tendencia.' },
  cintura: { title: 'Registrar cintura', label: 'Cintura', unit: 'cm', min: 50, max: 200, tip: 'Mide a la altura del ombligo, de pie y al soltar el aire, sin apretar la cinta.' },
};

export default function LogMeasure() {
  const kind: MeasureKind = useLocalSearchParams<{ kind?: string }>().kind === 'cintura' ? 'cintura' : 'peso';
  const c = CONFIG[kind];
  const p = useProfile();
  const today = useToday();
  const list = useDb(() => measuresOf(kind), [kind]);
  const [date, setDate] = useState(today);
  const [text, setText] = useState('');
  const [error, setError] = useState<string>();
  const existing = list.find((m) => m.date === date);
  const reference = list[list.length - 1]?.value ?? (kind === 'peso' ? p.startKg : undefined);

  const save = () => {
    const n = parseDecimal(text);
    if (n === null || n < c.min || n > c.max) return setError(`Escribe un valor entre ${c.min} y ${c.max} ${c.unit}.`);
    if (!attempt(() => saveMeasure(kind, date, Math.round(n * 10) / 10))) return;
    haptic.success();
    router.back();
  };
  return (
    <Screen footer={<Button label="Guardar" onPress={save} />}>
      <Row style={{ paddingTop: 12 }}><View style={{ flex: 1 }}><T v="title">{c.title}</T></View><IconButton icon="close" label="Cerrar" onPress={() => router.back()} /></Row>
      <DaySwitcher date={date} today={today} onChange={setDate} />
      <Field label={c.label} suffix={c.unit} value={text} onChangeText={(t) => { setText(t); setError(undefined); }} keyboardType="decimal-pad" autoFocus placeholder={reference ? fmt(reference) : '100'} error={error} inputStyle={{ fontSize: 34, fontWeight: '700' }} onSubmitEditing={save}
        hint={existing ? `Este día ya tiene ${fmt(existing.value)} ${c.unit}. Al guardar, lo reemplazas.` : undefined} />
      <T v="small" color={C.muted}>{c.tip}</T>
    </Screen>
  );
}
