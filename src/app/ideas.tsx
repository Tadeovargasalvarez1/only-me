import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Icon } from '@/components/Icon';
import { Segmented } from '@/components/motion';
import { C } from '@/components/theme';
import { attempt, Button, Card, haptic, Heading, Press, Row, Screen, SourceList, T } from '@/components/ui';
import { daysBetween, relativeDate } from '@/lib/dates';
import { addMeals, mealItem, useProfile, useToday } from '@/lib/db';
import { MEAL_SLOTS, slotForHour, type MealSlot } from '@/lib/foods';
import { AIMS, aimOf, FOOD_SOURCES, ideaFoods, ideaKcal, ideaProtein, ideasFor, menuFor, menuNote, SAVING_TIPS, type Aim, type Idea } from '@/lib/ideas';
import { fmt } from '@/lib/profile';

/** Un plato que se abre y muestra su receta. */
function Recipe({ idea, detail, open, onToggle, addLabel, onAdd }: { idea: Idea; detail: string; open: boolean; onToggle: () => void; addLabel: string; onAdd: () => void }) {
  return (
    <View style={{ gap: 14 }}>
      <Press accessibilityState={{ expanded: open }} accessibilityLabel={`${idea.name}, ${detail}, ${fmt(ideaProtein(idea), 0)} gramos de proteína`} onPress={() => { haptic.tick(); onToggle(); }}>
        <Row>
          <View style={{ flex: 1, gap: 3 }}>
            <T v="strong">{idea.name}</T>
            <T v="small" color={C.muted}>{detail}</T>
          </View>
          <T v="strong" color={C.clay}>{fmt(ideaProtein(idea), 0)} g</T>
          <Icon name={open ? 'up' : 'down'} size={16} color={C.muted} />
        </Row>
      </Press>
      {open && (
        <Animated.View entering={FadeIn.duration(220)} style={{ gap: 12 }}>
          <View style={{ gap: 3 }}>
            <T v="small" color={C.accent} style={{ fontWeight: '600' }}>Ingredientes</T>
            {ideaFoods(idea).map(({ food, amount }) => <T key={food.id} v="small">{food.name}: {amount} {food.unit}</T>)}
            {idea.extras && <T v="small" color={C.muted}>{idea.extras}</T>}
          </View>
          <View style={{ gap: 3 }}>
            <T v="small" color={C.accent} style={{ fontWeight: '600' }}>Preparación</T>
            {idea.steps.map((s, i) => <T key={s} v="small">{i + 1}. {s}</T>)}
          </View>
          {idea.tip && <T v="small" color={C.muted}>{idea.tip}</T>}
          <Button icon="plus" tone="soft" label={addLabel} onPress={onAdd} />
        </Animated.View>
      )}
    </View>
  );
}

const roundKcal = (n: number) => Math.round(n / 10) * 10;

export default function Ideas() {
  const p = useProfile();
  const today = useToday();
  const { fecha } = useLocalSearchParams<{ fecha?: string }>();
  const date = fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha) && fecha <= today ? fecha : today;
  const [aim, setAim] = useState<Aim>(() => aimOf(p));
  const [slot, setSlot] = useState<MealSlot>(() => slotForHour(new Date().getHours()));
  const [open, setOpen] = useState<string | null>(null);
  // Cada día empieza con otro menú; «Cambiar menú» pasa al siguiente.
  const [turn, setTurn] = useState(() => Math.abs(daysBetween('2026-01-01', date)));
  const menu = menuFor(aim, turn);
  const protein = menu.reduce((n, m) => n + ideaProtein(m.idea), 0);
  const kcal = menu.reduce((n, m) => n + ideaKcal(m.idea), 0);
  const add = (idea: Idea, at: MealSlot) => {
    if (!attempt(() => addMeals(date, at, ideaFoods(idea).map(({ food, amount }) => mealItem(food, amount))))) return;
    haptic.success();
    router.back();
  };
  const recipe = (idea: Idea, at: MealSlot, key: string, detail: string) => (
    <Recipe idea={idea} detail={detail} open={open === key} onToggle={() => setOpen(open === key ? null : key)} addLabel={`Ya lo comí, añadir a ${relativeDate(date, today).toLowerCase()}`} onAdd={() => add(idea, at)} />
  );
  return (
    <Screen>
      <T color={C.muted}>Platos fáciles con productos de mercado, para una persona. Elige para qué comes.</T>
      <Segmented options={AIMS} value={aim} onChange={(a) => { setAim(a); setOpen(null); }} />
      <T v="small" color={C.muted}>{AIMS.find((a) => a.id === aim)!.hint}</T>

      <Heading>Menú para un día</Heading>
      <Card style={{ gap: 18 }}>
        {menu.map((m) => <View key={m.slot}>{recipe(m.idea, m.slot, `menu-${m.slot}`, `${m.slot}, ${m.idea.minutes} min, ${roundKcal(ideaKcal(m.idea))} kcal`)}</View>)}
        <View style={{ gap: 4 }}>
          <T v="strong">{fmt(protein, 0)} g de proteína, unas {Math.round(kcal / 50) * 50} kcal</T>
          <T v="small" color={C.muted}>{menuNote(protein, p.proteinMin)}</T>
        </View>
        <Button tone="soft" label="Cambiar menú" onPress={() => { haptic.tick(); setOpen(null); setTurn(turn + 1); }} />
      </Card>

      <Heading>Todas las recetas</Heading>
      <Segmented options={MEAL_SLOTS.map((id) => ({ id, label: id }))} value={slot} onChange={(s) => { setSlot(s); setOpen(null); }} />
      {ideasFor(slot, aim).map((idea) => <Card key={idea.id}>{recipe(idea, slot, idea.id, `${idea.cost === 1 ? 'Muy barato' : 'Barato'}, ${idea.minutes} min, ${roundKcal(ideaKcal(idea))} kcal`)}</Card>)}
      <Heading>Para gastar menos</Heading>
      <Card>{SAVING_TIPS.map((t) => <T key={t} v="small">{t}</T>)}</Card>
      <Heading>Fuentes</Heading>
      <SourceList items={FOOD_SOURCES} />
      <T v="small" color={C.muted}>La proteína y las calorías son aproximadas, sin contar aceite ni condimentos, y los precios cambian según tu ciudad y la temporada. Las cantidades son de alimento ya cocido, salvo la avena. Si tienes alergias o una condición de salud, consulta con tu médico o nutricionista.</T>
    </Screen>
  );
}
