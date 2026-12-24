import { router } from 'expo-router';
import { ProfileFields, useProfileForm } from '@/components/ProfileForm';
import { C } from '@/components/theme';
import { attempt, Button, haptic, Screen, T } from '@/components/ui';
import { saveProfile, useProfile } from '@/lib/db';
import { syncReminders } from '@/lib/notifications';
import { useState } from 'react';

export default function EditProfile() {
  const f = useProfileForm(useProfile());
  const [invalid, setInvalid] = useState(false);
  const save = () => {
    const values = f.submit();
    setInvalid(!values);
    if (!values || !attempt(() => saveProfile(values))) return;
    haptic.success();
    void syncReminders();
    router.back();
  };
  return (
    <Screen footer={<>{invalid && Object.keys(f.errors).length > 0 && <T v="small" color={C.danger} style={{ textAlign: 'center' }}>Hay datos por corregir más arriba.</T>}<Button label="Guardar cambios" onPress={save} /></>}>
      <ProfileFields f={f} />
    </Screen>
  );
}
