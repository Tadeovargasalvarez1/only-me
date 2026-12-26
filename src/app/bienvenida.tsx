import { useState } from 'react';
import { Platform, View } from 'react-native';
import { Figure } from '@/components/Figure';
import { LoadFields } from '@/components/LoadFields';
import { PlanPicker } from '@/components/PlanPicker';
import { ProfileFields, useProfileForm } from '@/components/ProfileForm';
import { StopSigns } from '@/components/safety';
import { C } from '@/components/theme';
import { attempt, Button, haptic, ListRow, Card, Screen, T } from '@/components/ui';
import { saveProfile, useProfile } from '@/lib/db';
import { DEVICE } from '@/lib/device';
import { askPermission, canNotify, syncReminders } from '@/lib/notifications';
import { mergeLoads, weightedExercises } from '@/lib/loads';
import type { Profile } from '@/lib/profile';

// En iPhone, la app de la pantalla de inicio y Safari guardan sus datos por separado.
const inBrowserTab = Platform.OS === 'web' && !window.matchMedia('(display-mode: standalone)').matches;

export default function Welcome() {
  const p = useProfile();
  const [plan, setPlan] = useState({ focus: p.focus, place: p.place, priorities: p.priorities });
  const f = useProfileForm(p, plan);
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<Partial<Profile>>({});
  const [texts, setTexts] = useState<Record<string, string>>({});
  const loads = mergeLoads({}, texts);
  const draft = { ...p, ...values, ...plan };

  // El perfil se guarda una sola vez, al final: hasta entonces no hay registros a medias.
  const finish = async (withReminders: boolean) => {
    let on = false;
    try {
      on = withReminders && (await askPermission()) === 'concedido';
    } catch (e) {
      console.warn(e);
    }
    if (!attempt(() => saveProfile({ ...values, ...plan, startLoads: plan.place === 'gym' ? loads! : {}, onboarded: true, programStart: p.programStart, reminders: { ...p.reminders, on } }))) return;
    haptic.success();
    void syncReminders();
  };

  if (step === 0)
    return (
      <Screen key="0" top footer={<Button label="Continuar" onPress={() => setStep(1)} />}>
        <View style={{ alignItems: 'center' }}><Figure id="press-hombros" size={210} animated /></View>
        <T v="title">Hola, esto es onlyme</T>
        <T color={C.muted}>Tu plan de fuerza y caminatas, en casa o en el gimnasio. Elige qué buscas: puedes cambiarlo cuando quieras.</T>
        {inBrowserTab && <Card style={{ backgroundColor: C.sageSoft }}><T v="strong">Instálala antes de empezar</T><T v="small">En Safari, toca Compartir y luego «Añadir a pantalla de inicio». Ábrela desde ese icono: lo que registres en esta pestaña no aparecerá allí.</T></Card>}
        <PlanPicker value={plan} level={f.level} onChange={setPlan} />
      </Screen>
    );
  if (step === 1)
    return (
      <Screen key="1" top footer={<><Button label="Continuar" onPress={() => { const v = f.submit(); if (v) { setValues(v); setStep(plan.place === 'gym' ? 2 : 3); } }} /><Button tone="plain" label="Volver" onPress={() => setStep(0)} /></>}>
        <T v="title">Tus datos</T>
        <T color={C.muted}>Con ellos calculamos tu agua y tu proteína. No salen de este {DEVICE}.</T>
        <ProfileFields f={f} />
        {Object.keys(f.errors).length > 0 && <T v="small" color={C.danger}>Corrige los datos marcados para continuar.</T>}
      </Screen>
    );
  if (step === 2)
    return (
      <Screen key="2" top footer={<><Button label="Continuar" disabled={!loads} onPress={() => setStep(3)} /><Button tone="plain" label="Volver" onPress={() => setStep(1)} /></>}>
        <T v="title">¿Con qué peso empiezas?</T>
        <T color={C.muted}>{draft.level === 'principiante' ? 'Te sugerimos pesos prudentes para tu primera sesión. Si ya sabes cuánto levantas, cámbialos.' : 'Escribe lo que levantas hoy. Lo que no recuerdes, déjalo vacío y anótalo al entrenar.'} Desde ahí, la app te dirá cuándo subir.</T>
        <LoadFields exercises={weightedExercises(draft)} p={draft} texts={texts} onChange={setTexts} />
      </Screen>
    );
  if (step === 3)
    return (
      <Screen key="3" top footer={<><Button label="Entendido" onPress={() => (canNotify ? setStep(4) : void finish(false))} /><Button tone="plain" label="Volver" onPress={() => setStep(plan.place === 'gym' ? 2 : 1)} /></>}>
        <T v="title">Primero, tu salud</T>
        <T color={C.muted}>onlyme organiza tu entrenamiento. No es un dispositivo médico ni reemplaza a tu médico. Si tienes una condición de salud o tomas medicación, consulta antes de empezar.</T>
        <StopSigns />
      </Screen>
    );
  return (
    <Screen key="4" top footer={<><Button icon="bell" label="Activar recordatorios" onPress={() => void finish(true)} /><Button tone="plain" label="Ahora no" onPress={() => void finish(false)} /></>}>
      <T v="title">¿Te avisamos?</T>
      <T color={C.muted}>Si aceptas, el {DEVICE} te pedirá permiso para mostrar estos recordatorios. Puedes cambiar los horarios o apagarlos en Perfil. La app funciona igual sin ellos.{Platform.OS === 'web' && ' El servicio de avisos solo sabrá a qué horas avisarte, no de qué.'}</T>
      <Card style={{ paddingVertical: 4 }}>
        <ListRow icon="dumbbell" title="Entrenamiento y caminata" detail={`Qué toca ese día, a las ${p.reminders.training.time}`} />
        <ListRow icon="scale" title="Peso" detail={`Los lunes a las ${p.reminders.weight.time}`} />
        <ListRow icon="food" title="Comidas" detail={`A las ${p.reminders.meals.times.join(', ')}`} />
        <ListRow icon="water" title="Agua" detail={`A las ${p.reminders.water.times.join(', ')}`} last />
      </Card>
    </Screen>
  );
}
