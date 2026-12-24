import { useState } from 'react';
import { View } from 'react-native';
import { formFromProfile, validateProfile, type Level, type Profile, type ProfileForm as Form } from '@/lib/profile';
import { losesWeight, type Focus } from '@/lib/programs';
import { Segmented } from './motion';
import { C } from './theme';
import { Card, Field, Row, T } from './ui';

const LEVELS: { id: Level; label: string; hint: string }[] = [
  { id: 'principiante', label: 'Principiante', hint: 'Las series del plan, tal cual.' },
  { id: 'intermedio', label: 'Intermedio', hint: 'Al menos 3 series en todos los ejercicios.' },
  { id: 'avanzado', label: 'Avanzado', hint: 'Una serie más en cada ejercicio.' },
];

/** `focus`: el objetivo elegido, si todavía no está guardado en el perfil. */
export function useProfileForm(p: Profile, focus: Focus = p.focus) {
  const [form, setForm] = useState<Form>(() => formFromProfile(p));
  const [level, setLevel] = useState(p.level);
  const [tried, setTried] = useState(false);
  const { errors, values } = validateProfile(form, losesWeight(focus));
  /** Valores listos para guardar, o null si hay errores (que pasan a mostrarse). */
  const submit = (): Partial<Profile> | null => {
    setTried(true);
    return Object.keys(errors).length ? null : { ...values, level };
  };
  return { form, setForm, level, setLevel, errors: tried ? errors : {}, submit };
}

export function ProfileFields({ f }: { f: ReturnType<typeof useProfileForm> }) {
  const field = (key: keyof Form) => ({ value: f.form[key], onChangeText: (t: string) => f.setForm({ ...f.form, [key]: t }), error: f.errors[key] });
  return (
    <>
      <Card style={{ gap: 16 }}>
        <Field label="Nombre" placeholder="Cómo quieres que te salude" autoComplete="given-name" maxLength={30} {...field('name')} />
        <Row style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}><Field label="Peso inicial" suffix="kg" keyboardType="decimal-pad" {...field('startKg')} /></View>
          <View style={{ flex: 1 }}><Field label="Peso objetivo" suffix="kg" keyboardType="decimal-pad" {...field('goalKg')} /></View>
        </Row>
        <Field label="Estatura" suffix="cm" keyboardType="decimal-pad" {...field('heightCm')} />
      </Card>
      <Card style={{ gap: 16 }}>
        <View style={{ gap: 8 }}>
          <T v="small" style={{ fontWeight: '600' }}>Nivel de entrenamiento</T>
          <Segmented options={LEVELS} value={f.level} onChange={f.setLevel} />
          <T v="small" color={C.muted}>{LEVELS.find((l) => l.id === f.level)!.hint}</T>
        </View>
        <Field label="Pesos de tus mancuernas" suffix="kg" placeholder="5 7,5 10" keyboardType="numbers-and-punctuation" hint="Separados por espacios. Al entrenar, − y + pasan de una a otra." {...field('dumbbells')} />
      </Card>
      <Card style={{ gap: 16 }}>
        <Row style={{ alignItems: 'flex-start' }}>
          <View style={{ flex: 1 }}><Field label="Proteína mínima" suffix="g" keyboardType="decimal-pad" {...field('proteinMin')} /></View>
          <View style={{ flex: 1 }}><Field label="Proteína máxima" suffix="g" keyboardType="decimal-pad" {...field('proteinMax')} /></View>
        </Row>
        <Field label="Agua al día" suffix="litros" keyboardType="decimal-pad" {...field('waterL')} />
      </Card>
      <Card>
        <Field label="Medicamento que tomas" placeholder="Opcional" maxLength={80} hint="Solo un dato tuyo. La app no lo usa para calcular nada ni da indicaciones sobre dosis: eso le corresponde a tu médico." {...field('medication')} />
      </Card>
    </>
  );
}
