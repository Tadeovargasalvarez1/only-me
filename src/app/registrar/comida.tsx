import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Item, Segmented } from '@/components/motion';
import { C } from '@/components/theme';
import { attempt, Button, Card, Field, haptic, Heading, IconButton, ListRow, Row, Screen, Stepper, T } from '@/components/ui';
import { relativeDate } from '@/lib/dates';
import { addMeals, mealItem, useToday } from '@/lib/db';
import { FOODS, MEAL_SLOTS, proteinOf, slotForHour, type MealSlot } from '@/lib/foods';
import { fmt, parseDecimal } from '@/lib/profile';

const GROUPS = [...new Set(FOODS.map((f) => f.group))];

export default function LogMeal() {
  const today = useToday();
  const { fecha } = useLocalSearchParams<{ fecha?: string }>();
  const date = fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha) && fecha <= today ? fecha : today;
  const [slot, setSlot] = useState<MealSlot>(() => slotForHour(new Date().getHours()));
  const [plate, setPlate] = useState<Record<string, number>>({});
  const [name, setName] = useState('');
  const [grams, setGrams] = useState('');
  const [tried, setTried] = useState(false);

  const custom = name.trim() !== '' || grams.trim() !== '';
  const customProtein = parseDecimal(grams);
  const nameError = custom && !name.trim() ? 'Escribe el nombre de la comida.' : undefined;
  const gramsError = custom && (customProtein === null || customProtein > 200) ? 'Escribe los gramos de proteína, de 0 a 200.' : undefined;
  const items = FOODS.filter((f) => plate[f.id]).map((f) => mealItem(f, plate[f.id]));
  if (custom && !nameError && !gramsError) items.push({ name: name.trim(), protein: customProtein! });
  const total = items.reduce((n, i) => n + i.protein, 0);

  const save = () => {
    setTried(true);
    if (nameError || gramsError || items.length === 0) return;
    if (!attempt(() => addMeals(date, slot, items))) return;
    haptic.success();
    router.back();
  };
  const set = (id: string, amount: number | undefined) => {
    const next = { ...plate };
    if (amount) next[id] = amount;
    else delete next[id];
    setPlate(next);
  };

  return (
    <Screen footer={<><Button label={items.length ? `Guardar ${fmt(total)} g de proteína` : 'Elige al menos un alimento'} disabled={items.length === 0 && !custom} onPress={save} />{tried && (nameError || gramsError) && <T v="small" color={C.danger} style={{ textAlign: 'center' }}>Revisa la comida que escribiste.</T>}</>}>
      <Row style={{ paddingTop: 12 }}><View style={{ flex: 1 }}><T v="title">Registrar comida</T><T color={C.muted}>{relativeDate(date, today)}</T></View><IconButton icon="close" label="Cerrar" onPress={() => router.back()} /></Row>
      <Segmented options={MEAL_SLOTS.map((id) => ({ id, label: id }))} value={slot} onChange={setSlot} />
      {GROUPS.map((g) => (
        <View key={g}>
          <Heading>{g}</Heading>
          <Card style={{ paddingVertical: 4, marginTop: 8 }}>
            {FOODS.filter((f) => f.group === g).map((f, i, arr) => {
              const amount = plate[f.id];
              return amount ? (
                <Item key={`${f.id}-elegido`} style={{ paddingVertical: 12, gap: 8, borderBottomWidth: i < arr.length - 1 ? 1 : 0, borderBottomColor: C.line }}>
                  <Row><View style={{ flex: 1 }}><T v="strong">{f.name}</T><T v="small" color={C.clay}>{fmt(proteinOf(f, amount))} g de proteína</T></View><IconButton icon="trash" size={36} bg="transparent" color={C.muted} label={`Quitar ${f.name}`} onPress={() => set(f.id, undefined)} /></Row>
                  <Stepper label={`cantidad de ${f.name}`} value={amount} onChange={(n) => set(f.id, n)} step={f.portion >= 150 ? 50 : 25} min={25} max={800} format={(n) => `${n} ${f.unit}`} />
                </Item>
              ) : (
                <ListRow key={f.id} title={f.name} detail={`${f.portion} ${f.unit}, ${f.portionLabel}: ${fmt(proteinOf(f, f.portion))} g`} last={i === arr.length - 1} accessibilityLabel={`Agregar ${f.name}`} onPress={() => { haptic.tick(); set(f.id, f.portion); }}
                  right={<T v="strong" color={C.accent}>Agregar</T>} />
              );
            })}
          </Card>
        </View>
      ))}
      <Heading>Otra comida</Heading>
      <Card>
        <Field label="Nombre" value={name} onChangeText={setName} placeholder="Sopa de quinua con pollo" maxLength={60} error={tried ? nameError : undefined} />
        <Field label="Proteína" suffix="g" value={grams} onChangeText={setGrams} keyboardType="decimal-pad" placeholder="25" error={tried ? gramsError : undefined} />
      </Card>
      <T v="small" color={C.muted}>Valores aproximados de alimentos ya cocidos. La avena se pesa seca.</T>
    </Screen>
  );
}
