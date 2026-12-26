import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { DaySwitcher } from '@/components/DaySwitcher';
import { Icon } from '@/components/Icon';
import { Item, Rings, Roll } from '@/components/motion';
import { CreatineRow, supplementsLabel } from '@/components/supplements';
import { C, S } from '@/components/theme';
import { attempt, Bar, Button, Card, confirm, Empty, haptic, Heading, IconButton, ListRow, Press, Row, Screen, T } from '@/components/ui';
import { addDays, DAYS, fromKey, longDate } from '@/lib/dates';
import { addMeals, addWater, deleteMeal, mealsOn, proteinOn, undoWater, useDb, useProfile, useToday, waterOn } from '@/lib/db';
import { MEAL_SLOTS, slotForHour } from '@/lib/foods';
import { fmt } from '@/lib/profile';

export default function Food() {
  const p = useProfile();
  const today = useToday();
  const [picked, setPicked] = useState<string | null>(null);
  const date = picked ?? today;
  const { meals, protein, water, week } = useDb(
    () => ({ meals: mealsOn(date), protein: proteinOn(date), water: waterOn(date), week: Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((d) => ({ date: d, protein: proteinOn(d) })) }),
    [date, today],
  );
  const pick = (d: string) => setPicked(d === today ? null : d);
  const top = Math.max(p.proteinMax, ...week.map((w) => w.protein));
  const drink = (ml: number) => attempt(() => addWater(date, ml)) && haptic.light();

  const shake = () => attempt(() => addMeals(date, slotForHour(new Date().getHours()), [{ name: 'Proteína en polvo · 1 medida', protein: p.supplements.scoopG }])) && haptic.success();

  return (
    <Screen top>
      <T v="title">Alimentación</T>
      <DaySwitcher date={date} today={today} onChange={pick} />

      <Card style={{ alignItems: 'center', gap: 16, paddingVertical: 22 }}>
        <View style={{ alignItems: 'center', justifyContent: 'center' }}>
          <Rings size={196} width={17} rings={[{ value: protein / p.proteinMin, color: C.clay, track: C.claySoft }, { value: water / p.waterMl, color: C.water, track: C.waterSoft }]} />
          <View style={{ position: 'absolute', alignItems: 'center' }}>
            <Roll value={protein}><T v="hero" style={{ fontSize: 42, lineHeight: 48 }}>{fmt(protein, 0)}</T></Roll>
            <T v="small" color={C.muted}>g de proteína</T>
          </View>
        </View>
        <T v="small" color={C.muted} style={{ textAlign: 'center' }}>{protein >= p.proteinMin ? 'Meta de proteína cumplida.' : `Te faltan ${fmt(p.proteinMin - protein, 0)} g. Meta orientativa: ${fmt(p.proteinMin)}-${fmt(p.proteinMax)} g.`}</T>
        <Button icon="plus" label="Registrar comida" style={{ alignSelf: 'stretch' }} onPress={() => router.push(`/registrar/comida?fecha=${date}`)} />
        {p.supplements.powder && <Button tone="soft" icon="scoop" label={`Sumar una medida, ${fmt(p.supplements.scoopG)} g`} style={{ alignSelf: 'stretch' }} onPress={shake} />}
        {p.supplements.creatine && <View style={{ alignSelf: 'stretch' }}><CreatineRow date={date} /></View>}
      </Card>

      <Card style={{ gap: 14 }}>
        <Row style={{ gap: 8 }}><Icon name="water" size={18} color={C.water} /><T v="heading" style={{ flex: 1 }}>Agua</T><Roll value={water}><T color={C.muted}>{fmt(water / 1000, 2)} de {fmt(p.waterMl / 1000, 2)} L</T></Roll></Row>
        <Bar value={water / p.waterMl} color={C.water} track={C.waterSoft} label="Agua del día" />
        <Row>
          {[250, 500].map((ml) => <Press key={ml} accessibilityLabel={`Sumar ${ml} mililitros`} onPress={() => drink(ml)} style={{ flex: 1, minHeight: 50, borderRadius: 25, backgroundColor: C.waterSoft, alignItems: 'center', justifyContent: 'center' }}><T v="strong" color={C.water}>+{ml} ml</T></Press>)}
          <IconButton icon="undo" size={50} bg={C.raised} color={C.muted} label="Deshacer el último registro de agua" disabled={water === 0} onPress={() => { haptic.tick(); attempt(() => undoWater(date)); }} />
        </Row>
      </Card>

      <Card style={{ paddingVertical: 4, backgroundColor: C.sageSoft }}>
        <ListRow icon="food" iconBg={C.card} title="¿No sabes qué comer?" detail="Platos fáciles y baratos, y un menú para tu objetivo" onPress={() => router.push(`/ideas?fecha=${date}`)} />
        <ListRow icon="scoop" iconBg={C.card} title="Proteína en polvo y creatina" detail={supplementsLabel(p)} onPress={() => router.push('/suplementos')} last />
      </Card>

      <Heading>Comidas</Heading>
      {meals.length === 0 ? (
        <Empty icon="food" title="Sin comidas este día" text="Elige alimentos de la lista o escribe el tuyo. Con la proteína es suficiente." />
      ) : (
        <View style={{ gap: S.gap }}>{MEAL_SLOTS.filter((s) => meals.some((m) => m.slot === s)).map((slot) => {
          const items = meals.filter((m) => m.slot === slot);
          return (
            <Item key={slot}><Card style={{ gap: 0 }}>
              <Row style={{ justifyContent: 'space-between' }}><T v="strong">{slot}</T><T v="strong" color={C.clay}>{fmt(items.reduce((n, m) => n + m.protein, 0))} g</T></Row>
              {items.map((m, i) => (
                <Item key={m.id}><ListRow title={m.name} detail={`${fmt(m.protein)} g de proteína`} last={i === items.length - 1}
                  right={<IconButton icon="trash" size={36} bg="transparent" color={C.muted} label={`Eliminar ${m.name}`} onPress={() => confirm('¿Eliminar este alimento?', m.name, 'Eliminar', () => attempt(() => deleteMeal(m.id)))} />} /></Item>
              ))}
            </Card></Item>
          );
        })}</View>
      )}

      <Heading>Últimos 7 días</Heading>
      <Card>
        <T v="small" color={C.muted}>Proteína por día. La línea marca {fmt(p.proteinMin)} g. Toca un día para verlo.</T>
        <View style={{ height: 156, flexDirection: 'row', gap: 6 }}>
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 26 + (p.proteinMin / top) * 104, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: C.clay }} />
          {week.map((w) => (
            <View key={w.date} style={{ flex: 1 }}>
              <Press onPress={() => pick(w.date)} accessibilityLabel={`${longDate(w.date)}: ${fmt(w.protein, 0)} gramos`} accessibilityState={{ selected: w.date === date }} style={{ height: 156, justifyContent: 'flex-end', alignItems: 'center', gap: 4 }}>
                <T v="small" color={C.muted} maxFontSizeMultiplier={1}>{w.protein ? fmt(w.protein, 0) : ''}</T>
                <View style={{ width: '64%', height: Math.max(4, (w.protein / top) * 104), borderRadius: 7, backgroundColor: w.protein === 0 ? C.line : w.protein >= p.proteinMin ? C.clay : '#7E5636' }} />
                <T v="small" maxFontSizeMultiplier={1.1} color={w.date === date ? C.ink : C.muted} style={{ height: 22, fontWeight: w.date === date ? '700' : '500' }}>{DAYS[fromKey(w.date).getDay()].slice(0, 3)}</T>
              </Press>
            </View>
          ))}
        </View>
      </Card>
      <T v="small" color={C.muted}>Metas orientativas, sin dietas extremas. Si comes poco por falta de apetito o náuseas, coméntalo con tu médico o nutricionista.</T>
    </Screen>
  );
}
