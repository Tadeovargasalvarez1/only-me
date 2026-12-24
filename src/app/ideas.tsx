import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Icon } from '@/components/Icon';
import { Segmented } from '@/components/motion';
import { C } from '@/components/theme';
import { attempt, Button, Card, haptic, Heading, ListRow, Press, Row, Screen, T } from '@/components/ui';
import { relativeDate } from '@/lib/dates';
import { addMeals, mealItem, useToday } from '@/lib/db';
import { MEAL_SLOTS, slotForHour, type MealSlot } from '@/lib/foods';
import { FOOD_SOURCES, ideaFoods, ideaProtein, ideasFor, SAVING_TIPS, type Idea } from '@/lib/ideas';
import { fmt } from '@/lib/profile';

export default function Ideas() {
  const today = useToday();
  const { fecha } = useLocalSearchParams<{ fecha?: string }>();
  const date = fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha) && fecha <= today ? fecha : today;
  const [slot, setSlot] = useState<MealSlot>(() => slotForHour(new Date().getHours()));
  const [open, setOpen] = useState<string | null>(null);
  const add = (idea: Idea) => {
    if (!attempt(() => addMeals(date, slot, ideaFoods(idea).map(({ food, amount }) => mealItem(food, amount))))) return;
    haptic.success();
    router.back();
  };
  return (
    <Screen>
      <T color={C.muted}>Platos sencillos con productos de mercado, para una persona. Lo más barato va primero.</T>
      <Segmented options={MEAL_SLOTS.map((id) => ({ id, label: id }))} value={slot} onChange={(s) => { setSlot(s); setOpen(null); }} />
      {ideasFor(slot).map((idea) => {
        const on = open === idea.id;
        return (
          <Card key={idea.id} style={{ gap: 14 }}>
            <Press accessibilityState={{ expanded: on }} accessibilityLabel={`${idea.name}, ${fmt(ideaProtein(idea), 0)} gramos de proteína`} onPress={() => { haptic.tick(); setOpen(on ? null : idea.id); }}>
              <Row>
                <View style={{ flex: 1, gap: 3 }}>
                  <T v="strong">{idea.name}</T>
                  <T v="small" color={C.muted}>{idea.cost === 1 ? 'Muy barato' : 'Barato'}, {idea.minutes} min</T>
                </View>
                <T v="strong" color={C.clay}>{fmt(ideaProtein(idea), 0)} g</T>
                <Icon name={on ? 'up' : 'down'} size={16} color={C.muted} />
              </Row>
            </Press>
            {on && (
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
                <Button icon="plus" tone="soft" label={`Ya lo comí, añadir a ${relativeDate(date, today).toLowerCase()}`} onPress={() => add(idea)} />
              </Animated.View>
            )}
          </Card>
        );
      })}
      <Heading>Para gastar menos</Heading>
      <Card>{SAVING_TIPS.map((t) => <T key={t} v="small">{t}</T>)}</Card>
      <Heading>Fuentes</Heading>
      <Card style={{ paddingVertical: 4 }}>{FOOD_SOURCES.map((s, i, arr) => <ListRow key={s.url} title={s.title} last={i === arr.length - 1} accessibilityRole="link" onPress={() => void Linking.openURL(s.url)} />)}</Card>
      <T v="small" color={C.muted}>La proteína es aproximada y los precios cambian según tu ciudad y la temporada. Las cantidades son de alimento ya cocido, salvo la avena. Si tienes alergias o una condición de salud, consulta con tu médico o nutricionista.</T>
    </Screen>
  );
}
