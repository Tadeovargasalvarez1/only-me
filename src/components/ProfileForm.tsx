import { useState } from 'react';
import { Platform, Switch, View } from 'react-native';
import { latestWeight, useDb, useToday } from '@/lib/db';
import { ageOf, bornFrom, goalsFor, healthyRange } from '@/lib/goals';
import { fmt, formFromProfile, validateProfile, type Level, type Profile, type ProfileForm as Form } from '@/lib/profile';
import { losesWeight, type Focus, type Place } from '@/lib/programs';
import { Segmented } from './motion';
import { C } from './theme';
import { Card, Field, ListRow, Row, T } from './ui';

const LEVELS: { id: Level; label: string; hint: string }[] = [
  { id: 'principiante', label: 'Principiante', hint: 'Las series del plan, tal cual, y un peso sugerido para empezar.' },
  { id: 'intermedio', label: 'Intermedio', hint: 'Al menos 3 series en todos los ejercicios.' },
  { id: 'avanzado', label: 'Avanzado', hint: 'Una serie más en cada ejercicio.' },
];

/** `plan`: el objetivo y el lugar elegidos, si todavía no están guardados en el perfil. */
export function useProfileForm(p: Profile, plan: { focus: Focus; place: Place } = p) {
  const today = useToday();
  const weighed = useDb(latestWeight)?.value;
  const [form, setForm] = useState<Form>(() => formFromProfile(p, p.born ? ageOf(p.born, today) : null));
  const [level, setLevel] = useState(p.level);
  const [auto, setAuto] = useState(p.autoGoals);
  const [tried, setTried] = useState(false);
  const { errors, values, age } = validateProfile(form, { lose: losesWeight(plan.focus), place: plan.place, auto });
  const known = !errors.age && !errors.heightCm && !errors.startKg;
  const goals = known ? goalsFor({ kg: weighed ?? values.startKg!, heightCm: values.heightCm!, age, focus: plan.focus }) : null;
  /** Valores listos para guardar, o null si hay errores (que pasan a mostrarse). */
  const submit = (): Partial<Profile> | null => {
    setTried(true);
    if (Object.keys(errors).length) return null;
    // Con la misma edad se conserva la fecha: si no, cada edición retrasaría el cumpleaños.
    return { ...values, level, born: p.born && ageOf(p.born, today) === age ? p.born : bornFrom(age, today) };
  };
  return { form, setForm, level, setLevel, auto, setAuto, goals, place: plan.place, range: errors.heightCm ? null : healthyRange(values.heightCm!), errors: tried ? errors : {}, submit };
}

export function ProfileFields({ f }: { f: ReturnType<typeof useProfileForm> }) {
  const field = (key: keyof Form) => ({ value: f.form[key], onChangeText: (t: string) => f.setForm({ ...f.form, [key]: t }), error: f.errors[key] });
  return (
    <>
      <Card style={{ gap: 16 }}>
        <Field label="Nombre" placeholder="Cómo quieres que te salude" autoComplete="given-name" maxLength={30} {...field('name')} />
        <Row style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}><Field label="Edad" suffix="años" keyboardType="number-pad" maxLength={3} {...field('age')} /></View>
          <View style={{ flex: 1 }}><Field label="Estatura" suffix="cm" keyboardType="decimal-pad" {...field('heightCm')} /></View>
        </Row>
        <Row style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}><Field label="Peso inicial" suffix="kg" keyboardType="decimal-pad" {...field('startKg')} /></View>
          <View style={{ flex: 1 }}><Field label="Peso objetivo" suffix="kg" keyboardType="decimal-pad" {...field('goalKg')} /></View>
        </Row>
        {f.range && <T v="small" color={C.muted}>Para tu estatura, el peso de referencia va de {f.range[0]} a {f.range[1]} kg. Si tienes mucho músculo, puede ser más.</T>}
      </Card>
      <Card style={{ gap: 14 }}>
        <ListRow title="Metas diarias automáticas" detail="Según tu edad, estatura, peso y objetivo" last
          right={<Switch accessibilityLabel="Metas diarias automáticas" value={f.auto} trackColor={{ true: C.accent, false: C.line }} {...(Platform.OS === 'web' && { activeThumbColor: '#FFFFFF' })} onValueChange={f.setAuto} />} />
        {!f.auto ? (
          <>
            <Row style={{ alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}><Field label="Proteína mínima" suffix="g" keyboardType="decimal-pad" {...field('proteinMin')} /></View>
              <View style={{ flex: 1 }}><Field label="Proteína máxima" suffix="g" keyboardType="decimal-pad" {...field('proteinMax')} /></View>
            </Row>
            <Field label="Agua al día" suffix="litros" keyboardType="decimal-pad" {...field('waterL')} />
          </>
        ) : f.goals ? (
          <>
            <Row style={{ alignItems: 'flex-start' }}>
              <View style={{ flex: 1 }}><T v="small" color={C.clay} style={{ fontWeight: '600' }}>Proteína</T><T v="number">{f.goals.proteinMin}-{f.goals.proteinMax} g</T><T v="small" color={C.muted}>repartida en tus comidas</T></View>
              <View style={{ flex: 1 }}><T v="small" color={C.water} style={{ fontWeight: '600' }}>Agua</T><T v="number">{fmt(f.goals.waterMl / 1000, 2)} L</T><T v="small" color={C.muted}>{f.goals.waterMl / 250} vasos de 250 ml</T></View>
            </Row>
            <T v="small" color={C.muted}>Se ajustan solas cuando registras tu peso. Con calor o si sudas mucho, toma más agua.</T>
          </>
        ) : <T v="small" color={C.muted}>Escribe tu edad, estatura y peso, y aquí verás cuánta agua y proteína te conviene.</T>}
        <T v="small" color={C.muted}>Son orientativas, para adultos sanos. Con enfermedad del riñón, del corazón o del hígado, o durante un embarazo, apágalas y usa las que te indique tu médico.</T>
      </Card>
      <Card style={{ gap: 16 }}>
        <View style={{ gap: 8 }}>
          <T v="small" style={{ fontWeight: '600' }}>Nivel de entrenamiento</T>
          <Segmented options={LEVELS} value={f.level} onChange={f.setLevel} />
          <T v="small" color={C.muted}>{LEVELS.find((l) => l.id === f.level)!.hint}</T>
        </View>
        {f.place === 'casa' && <Field label="Pesos de tus mancuernas" suffix="kg" placeholder="5 7,5 10" keyboardType="numbers-and-punctuation" hint="Opcional. Separados por espacios: la app te sugerirá solo las que tienes." {...field('dumbbells')} />}
        {f.place === 'gym' && (
          <Row style={{ alignItems: 'flex-start' }}>
            <View style={{ flex: 1 }}><Field label="Barra sola" suffix="kg" keyboardType="decimal-pad" hint="La olímpica pesa 20. Hay de 15 y de 10." {...field('barKg')} /></View>
            <View style={{ flex: 1 }}><Field label="Salto de máquinas" suffix="kg" keyboardType="decimal-pad" hint="Lo que pesa cada placa. Suele ser 5." {...field('machineStep')} /></View>
          </Row>
        )}
      </Card>
      <Card>
        <Field label="Medicamento que tomas" placeholder="Opcional" maxLength={80} hint="Solo un dato tuyo. La app no lo usa para calcular nada ni da indicaciones sobre dosis: eso le corresponde a tu médico." {...field('medication')} />
      </Card>
    </>
  );
}
