import { router } from 'expo-router';
import { useState } from 'react';
import { HiitPicker } from '@/components/HiitPicker';
import { PlanPicker } from '@/components/PlanPicker';
import { C } from '@/components/theme';
import { attempt, Button, haptic, Heading, Screen, SourceList, T } from '@/components/ui';
import { activeSession, saveProfile, useDb, useProfile } from '@/lib/db';
import { hiitAvailable } from '@/lib/hiit';
import { syncReminders } from '@/lib/notifications';
import { isStrength, losesWeight, SOURCES } from '@/lib/programs';

export default function GoalScreen() {
  const p = useProfile();
  const active = useDb(activeSession);
  const [plan, setPlan] = useState({ focus: p.focus, place: p.place, priorities: p.priorities });
  const [hiit, setHiit] = useState(p.hiit);
  const changed = (['on', 'joints', 'jumps'] as const).some((k) => hiit[k] !== p.hiit[k]) || plan.focus !== p.focus || plan.place !== p.place || plan.priorities.join() !== p.priorities.join();
  const save = () => {
    if (!attempt(() => saveProfile({ ...plan, hiit }))) return;
    haptic.success();
    void syncReminders();
    router.back();
  };
  return (
    <Screen footer={<Button label={changed ? 'Usar este plan' : 'Es tu plan actual'} disabled={!changed} onPress={save} />}>
      <PlanPicker value={plan} level={p.level} onChange={setPlan} />
      {hiitAvailable(plan) && <HiitPicker value={hiit} focus={plan.focus} p={p} onChange={setHiit} />}
      {changed && active && isStrength(active.kind) && <T v="small" color={C.clay}>Tienes un entrenamiento abierto: seguirá con el plan anterior hasta que lo termines.</T>}
      {losesWeight(plan.focus) && p.goalKg >= p.startKg && <T v="small" color={C.clay}>Tu peso objetivo no es menor que el inicial. Puedes cambiarlo en Perfil.</T>}
      <T v="small" color={C.muted}>Cambiar de plan no borra nada: tu historial, tus pesos y tus medidas se conservan.</T>
      <T v="small" color={C.muted}>Son pautas generales para adultos sanos. Con una lesión, una enfermedad, un embarazo o si tomas medicación, consulta antes con tu médico.</T>
      <Button tone="plain" icon="heart" label="Entrena con seguridad" onPress={() => router.push('/seguridad')} />
      <Heading>En qué se basa</Heading>
      <SourceList items={SOURCES} />
      <T v="small" color={C.muted}>Abrirlas necesita internet. Las rutinas son una adaptación de esas pautas, no un programa de sus autores.</T>
    </Screen>
  );
}
