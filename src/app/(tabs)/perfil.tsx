import { router } from 'expo-router';
import { Platform, Switch } from 'react-native';
import { C } from '@/components/theme';
import { attempt, Card, Heading, ListRow, Screen, T } from '@/components/ui';
import { latestWeight, saveProfile, useDb, useProfile, useToday } from '@/lib/db';
import { ageOf } from '@/lib/goals';
import { supplementsLabel } from '@/components/supplements';
import { capitalize } from '@/lib/dates';
import { DEVICE } from '@/lib/device';
import { fmt, type Profile } from '@/lib/profile';
import { FOCUS, PLACES } from '@/lib/programs';

// Safari no permite a una app web hacer vibrar el iPhone.
const web = Platform.OS === 'web';
const ALL_PREFS: { key: keyof Profile['prefs']; title: string; detail: string }[] = [
  { key: 'autoRest', title: 'Descanso automático', detail: 'El temporizador empieza al completar una serie' },
  { key: 'keepAwake', title: 'Pantalla encendida', detail: 'No se bloquea durante el entrenamiento' },
  { key: 'haptics', title: 'Vibración', detail: 'Al completar series y terminar descansos' },
];
const PREFS = ALL_PREFS.filter((x) => !web || x.key !== 'haptics');

export default function ProfileScreen() {
  const p = useProfile();
  const weight = useDb(latestWeight);
  const today = useToday();
  const goalSource = !p.autoGoals ? 'Escrita por ti' : p.born ? 'Calculada para ti' : 'Añade tu edad para calcularla';
  const edit = () => router.push('/editar-perfil');
  const value = (t: string) => <T color={C.muted} style={{ maxWidth: '50%', textAlign: 'right' }}>{t}</T>;
  return (
    <Screen top>
      <T v="title">{p.name || 'Perfil'}</T>
      <Card style={{ paddingVertical: 4 }}>
        <ListRow icon="scale" title="Peso actual" detail={weight ? 'Toca para registrar uno nuevo' : 'Sin registros: se usa el inicial'} right={value(`${fmt(weight?.value ?? p.startKg)} kg`)} onPress={() => router.push('/registrar/medida?kind=peso')} />
        <ListRow icon="flag" title="Peso objetivo" right={value(`${fmt(p.goalKg)} kg`)} onPress={edit} />
        <ListRow icon="ruler" title="Estatura" right={value(`${fmt(p.heightCm)} cm`)} onPress={edit} />
        <ListRow icon="person" title="Edad" right={value(p.born ? `${ageOf(p.born, today)} años` : 'Añadir')} onPress={edit} last />
      </Card>
      <Card style={{ paddingVertical: 4 }}>
        <ListRow icon="flag" title="Tu objetivo" detail={`${FOCUS[p.focus].name}. ${PLACES.find((x) => x.id === p.place)!.label}`} onPress={() => router.push('/objetivo')} />
        <ListRow icon="dumbbell" title="Nivel" right={value(capitalize(p.level))} onPress={edit} />
        {p.place === 'gym' && <ListRow icon="dumbbell" title="Tu gimnasio" detail={`Barra de ${fmt(p.barKg, 2)} kg, máquinas de ${fmt(p.machineStep, 2)} en ${fmt(p.machineStep, 2)}`} onPress={edit} />}
        {p.place === 'casa' && <ListRow icon="dumbbell" title="Mancuernas" right={value(p.dumbbells.length ? `${p.dumbbells.map((d) => fmt(d, 2)).join(' · ')} kg` : 'Añadir pesos')} onPress={edit} />}
        {p.place !== 'libre' && <ListRow icon="chart" title="Tus pesos" detail="Con cuánto empiezas y cuándo subir" onPress={() => router.push('/cargas')} />}
        <ListRow icon="food" title="Proteína diaria" detail={goalSource} right={value(`${fmt(p.proteinMin)}-${fmt(p.proteinMax)} g`)} onPress={edit} />
        <ListRow icon="water" title="Agua diaria" detail={goalSource} right={value(`${fmt(p.waterMl / 1000, 2)} L`)} onPress={edit} />
        <ListRow icon="scoop" title="Proteína en polvo y creatina" detail={supplementsLabel(p)} onPress={() => router.push('/suplementos')} last />
      </Card>

      <Heading>Preferencias</Heading>
      <Card style={{ paddingVertical: 4 }}>
        <ListRow icon="bell" title="Recordatorios" detail={p.reminders.on ? 'Activados' : 'Desactivados'} onPress={() => router.push('/recordatorios')} />
        {PREFS.map((pref, i) => (
          <ListRow key={pref.key} title={pref.title} detail={pref.detail} last={i === PREFS.length - 1}
            right={<Switch accessibilityLabel={pref.title} value={p.prefs[pref.key]} trackColor={{ true: C.accent, false: C.line }} {...(web && { activeThumbColor: '#FFFFFF' })} onValueChange={(on) => void attempt(() => saveProfile({ prefs: { ...p.prefs, [pref.key]: on } }))} />} />
        ))}
      </Card>

      <Heading>Salud</Heading>
      <Card style={{ paddingVertical: 4 }}>
        <ListRow icon="person" title="Medicamento informado por ti" detail={p.medication || 'Ninguno'} onPress={edit} />
        <ListRow icon="heart" title="Entrena con seguridad" detail="Cuándo parar y cuándo buscar ayuda" onPress={() => router.push('/seguridad')} last />
      </Card>
      <T v="small" color={C.muted}>onlyme no es un dispositivo médico. {web ? 'Tus registros se guardan solo en este iPhone. Si activas los recordatorios, el servicio de avisos solo conoce sus horas.' : `Todos tus datos se guardan solo en este ${DEVICE}.`}</T>
    </Screen>
  );
}
