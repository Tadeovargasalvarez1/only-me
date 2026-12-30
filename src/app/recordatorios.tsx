import { useEffect, useState } from 'react';
import { AppState, Linking, Platform, Switch, View } from 'react-native';
import type { IconName } from '@/components/Icon';
import { TimeField } from '@/components/TimeField';
import { C } from '@/components/theme';
import { attempt, Button, Card, haptic, ListRow, Press, Row, Screen, T } from '@/components/ui';
import { capitalize, DAYS } from '@/lib/dates';
import { FOCUS } from '@/lib/programs';
import { saveProfile, useProfile } from '@/lib/db';
import { DEVICE } from '@/lib/device';
import { usesHiit } from '@/lib/hiit';
import { askPermission, permissionState, syncReminders, type PermissionState } from '@/lib/notifications';
import type { Reminders } from '@/lib/profile';

const WEEK = [1, 2, 3, 4, 5, 6, 0];
const web = Platform.OS === 'web';
const LETTER = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];

export default function RemindersScreen() {
  const p = useProfile();
  const r = p.reminders;
  const [permission, setPermission] = useState<PermissionState>('sin-preguntar');
  const [synced, setSynced] = useState(true);
  const [tested, setTested] = useState(false);
  const sync = (test = false) => void syncReminders(test).then((ok) => { setSynced(ok); setTested(test && ok); });

  useEffect(() => {
    const check = () => void permissionState().then(setPermission).catch(() => {});
    check();
    void syncReminders().then(setSynced);
    // El usuario puede volver de Ajustes con el permiso cambiado.
    const sub = AppState.addEventListener('change', (s) => s === 'active' && check());
    return () => sub.remove();
  }, []);

  const save = (patch: Partial<Reminders>) => {
    if (attempt(() => saveProfile({ reminders: { ...r, ...patch } }))) sync();
  };
  const toggleAll = async (on: boolean) => {
    if (!on) return save({ on: false });
    const state = await askPermission().catch(() => 'denegado' as const);
    setPermission(state);
    save({ on: state === 'concedido' });
  };
  const sw = (label: string, value: boolean, set: (v: boolean) => void) => <Switch accessibilityLabel={label} value={value} trackColor={{ true: C.accent, false: C.line }} {...(web && { activeThumbColor: '#FFFFFF' })} onValueChange={set} />;
  const active = r.on && permission === 'concedido';

  const single = (key: 'training' | 'walk', icon: IconName, title: string, detail: string) => (
    <Card>
      <ListRow icon={icon} title={title} detail={detail} last right={sw(title, r[key].on, (on) => save({ [key]: { ...r[key], on } }))} />
      {r[key].on && <Row style={{ justifyContent: 'space-between' }}><T color={C.muted}>Hora</T><TimeField label={`Hora de ${title.toLowerCase()}`} value={r[key].time} onChange={(time) => save({ [key]: { ...r[key], time } })} /></Row>}
    </Card>
  );
  const multi = (key: 'meals' | 'water', icon: IconName, title: string, detail: string, names: string[]) => (
    <Card>
      <ListRow icon={icon} title={title} detail={detail} last right={sw(title, r[key].on, (on) => save({ [key]: { ...r[key], on } }))} />
      {r[key].on && r[key].times.map((time, i) => (
        <Row key={i} style={{ justifyContent: 'space-between' }}><T color={C.muted}>{names[i]}</T><TimeField label={`${title}, ${names[i].toLowerCase()}`} value={time} onChange={(t) => save({ [key]: { ...r[key], times: r[key].times.map((x, j) => (j === i ? t : x)) } })} /></Row>
      ))}
    </Card>
  );

  const walkDays = capitalize(FOCUS[p.focus].week.flatMap((d, i) => (Array.isArray(d) ? [DAYS[i]] : [])).join(', ').replace(/, ([^,]+)$/, ' y $1'));

  return (
    <Screen>
      <Card style={{ backgroundColor: C.sageSoft }}>
        <ListRow icon="bell" iconBg={C.card} title="Recordatorios" detail={active ? 'Activados' : 'Desactivados'} last right={sw('Activar todos los recordatorios', active, (on) => void toggleAll(on))} />
        {permission === 'no-disponible' && <T v="small">{process.env.EXPO_PUBLIC_AVISOS ? 'Para recibir avisos, añade onlyme a tu pantalla de inicio y ábrela desde ese icono. Necesita iOS 16.4 o posterior.' : 'Esta versión de onlyme todavía no puede enviar recordatorios. Todo lo demás funciona igual.'}</T>}
        {active && !synced && <><T v="small" color={C.danger}>{web ? 'No se pudieron guardar los avisos. Comprueba tu conexión a internet.' : 'No se pudieron programar los avisos.'}</T><Button tone="soft" label="Reintentar" onPress={() => sync()} /></>}
        {web && active && synced && <Button tone="soft" icon="bell" label={tested ? 'Llegará en unos segundos' : 'Enviar un aviso de prueba'} disabled={tested} onPress={() => sync(true)} />}
        {permission === 'denegado' && (
          <><T v="small">Las notificaciones están bloqueadas para onlyme. La app funciona igual, pero si quieres avisos, permítelos en Ajustes{web && ' > Notificaciones > onlyme'}.</T>{!web && <Button label="Abrir Ajustes" onPress={() => void Linking.openSettings()} />}</>
        )}
        {permission === 'sin-preguntar' && <T v="small" color={C.muted}>Al activarlos, el {DEVICE} te pedirá permiso. Solo recibirás los avisos encendidos aquí abajo.</T>}
      </Card>
      <View style={{ gap: 12, opacity: active ? 1 : 0.55 }}>
        {single('training', 'dumbbell', 'Entrenamiento', 'Te dice si toca Rutina A o B')}
        {single('walk', 'walk', usesHiit(p) ? 'Caminata y HIIT' : 'Caminata', walkDays)}
        <Card>
          <ListRow icon="scale" title="Peso" detail="Una vez por semana" last right={sw('Peso', r.weight.on, (on) => save({ weight: { ...r.weight, on } }))} />
          {r.weight.on && (
            <>
              <Row style={{ gap: 6 }}>{WEEK.map((d) => { const on = r.weight.weekday === d; return <Press key={d} accessibilityLabel={DAYS[d]} accessibilityState={{ selected: on }} hitSlop={4} onPress={() => { haptic.tick(); save({ weight: { ...r.weight, weekday: d } }); }} style={{ flex: 1, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.accent : C.raised }}><T v="small" color={on ? C.onAccent : C.ink} maxFontSizeMultiplier={1.2} style={{ fontWeight: '600' }}>{LETTER[d]}</T></Press>; })}</Row>
              <Row style={{ justifyContent: 'space-between' }}><T color={C.muted}>Hora</T><TimeField label="Hora para registrar el peso" value={r.weight.time} onChange={(time) => save({ weight: { ...r.weight, time } })} /></Row>
            </>
          )}
        </Card>
        {multi('meals', 'food', 'Comidas', 'Para anotar lo que comes', ['Desayuno', 'Almuerzo', 'Cena'])}
        {multi('water', 'water', 'Agua', 'Para revisar cuánto llevas', ['Media mañana', 'Media tarde', 'Final de la tarde'])}
      </View>
      <T v="small" color={C.muted}>Los avisos{!web && ' de entrenamiento'} se preparan para las próximas 4 semanas y se renuevan cada vez que abres la app{web && ' con internet'}.</T>
    </Screen>
  );
}
