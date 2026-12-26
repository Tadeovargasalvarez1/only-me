import { Platform, Switch, View } from 'react-native';
import { CreatineRow } from '@/components/supplements';
import { C } from '@/components/theme';
import { attempt, Card, Heading, ListRow, Row, Screen, SourceList, Stepper, T } from '@/components/ui';
import { creatineAdvice, creatineFor, powderAdvice, SUPPLEMENT_SOURCES } from '@/lib/coach';
import { addDays } from '@/lib/dates';
import { averageProtein, latestWeight, saveProfile, useDb, useProfile, useToday } from '@/lib/db';
import { fmt, type Profile } from '@/lib/profile';

const Amount = ({ title, ...rest }: { title: string } & Parameters<typeof Stepper>[0]) => <Row style={{ justifyContent: 'space-between' }}><T style={{ flex: 1 }}>{title}</T><Stepper {...rest} /></Row>;

export default function Supplements() {
  const p = useProfile();
  const today = useToday();
  const s = p.supplements;
  // Sin contar hoy, que todavía no termina.
  const { kg, average } = useDb(() => ({ kg: latestWeight()?.value ?? p.startKg, average: averageProtein(addDays(today, -7), addDays(today, -1)) }), [today, p.startKg]);
  const set = (patch: Partial<Profile['supplements']>) => void attempt(() => saveProfile({ supplements: { ...s, ...patch } }));
  const toggle = (label: string, value: boolean, onChange: (on: boolean) => void) => <Switch accessibilityLabel={label} value={value} trackColor={{ true: C.accent, false: C.line }} {...(Platform.OS === 'web' && { activeThumbColor: '#FFFFFF' })} onValueChange={onChange} />;
  const creatine = creatineAdvice(kg, s.creatineG);
  const fromPowder = s.scoopG * s.scoops;
  return (
    <Screen>
      <T color={C.muted}>Ninguno es obligatorio. Primero va entrenar, comer y dormir. Dinos qué tomas y te decimos si vas bien.</T>

      <Heading>Creatina</Heading>
      <Card style={{ gap: 14 }}>
        <Row style={{ alignItems: 'baseline', gap: 8 }}><T v="number" color={C.accent}>{fmt(creatineFor(kg))} g al día</T><T v="small" color={C.muted} style={{ flex: 1 }}>para tus {fmt(kg)} kg</T></Row>
        <ListRow title="Tomo creatina" detail="La marcas cada día en Hoy" last right={toggle('Tomo creatina', s.creatine, (creatine) => set({ creatine }))} />
        {s.creatine && (
          <>
            <Amount title="¿Cuánta al día?" label="gramos de creatina" value={s.creatineG} onChange={(creatineG) => set({ creatineG })} step={0.5} min={0.5} max={25} format={(n) => `${fmt(n)} g`} />
            <T v="small" color={creatine.ok ? C.accent : C.clay}>{creatine.text}</T>
            <CreatineRow date={today} />
          </>
        )}
        <View style={{ gap: 6 }}>
          <T v="small">Tómala todos los días, también los de descanso, a cualquier hora y con agua. No hace falta empezar con dosis altas: con esta cantidad, tus músculos se llenan en unas 4 semanas.</T>
          <T v="small">Compra monohidrato de creatina, la más barata y estudiada.</T>
          <T v="small" color={C.muted}>Al principio puedes pesar algo más por el agua que guarda el músculo. No es grasa.</T>
        </View>
      </Card>

      <Heading>Proteína en polvo</Heading>
      <Card style={{ gap: 14 }}>
        <T>{powderAdvice(average, p.proteinMin, s.scoopG)}</T>
        <ListRow title="Tomo proteína en polvo" detail="Podrás sumar una medida en Alimentación" last right={toggle('Tomo proteína en polvo', s.powder, (powder) => set({ powder }))} />
        {s.powder && (
          <>
            <Amount title="Proteína por medida" label="gramos por medida" value={s.scoopG} onChange={(scoopG) => set({ scoopG })} step={1} min={5} max={60} format={(n) => `${fmt(n)} g`} />
            <Amount title="Medidas al día" label="medidas al día" value={s.scoops} onChange={(scoops) => set({ scoops })} step={0.5} min={0.5} max={6} format={(n) => fmt(n)} />
            <T v="small" color={fromPowder > p.proteinMin / 2 ? C.clay : C.accent}>Son {fmt(fromPowder, 0)} g de los {fmt(p.proteinMin)} que necesitas al día. {fromPowder > p.proteinMin / 2 ? 'Es más de la mitad: mejor que la mayoría venga de comida, que trae fibra, hierro y vitaminas.' : 'El resto, con comida.'}</T>
          </>
        )}
        <T v="small" color={C.muted}>Es comida en polvo: práctica, pero no mejor que huevos, leche, pollo o lentejas. Mira en la etiqueta cuánta proteína trae cada medida.</T>
      </Card>

      <Heading>Antes de tomar algo</Heading>
      <Card style={{ backgroundColor: C.claySoft }}>
        <T v="small">Consulta con tu médico si tienes una enfermedad del riñón o del hígado, estás embarazada o dando el pecho, o tomas medicación.</T>
        <T v="small">Si te van a hacer un análisis de sangre, avisa que tomas creatina: puede subir un poco la creatinina sin que haya daño.</T>
        <T v="small">Desconfía de los quemagrasas y de lo que prometa músculo rápido.</T>
      </Card>
      <Heading>Fuentes</Heading>
      <SourceList items={SUPPLEMENT_SOURCES} />
    </Screen>
  );
}
