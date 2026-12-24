import { router, useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PhotoImage } from '@/components/PhotoImage';
import { C } from '@/components/theme';
import { attempt, Button, confirm, Empty, T } from '@/components/ui';
import { longDate } from '@/lib/dates';
import { photoById, useDb } from '@/lib/db';
import { deletePhoto } from '@/lib/photos';

export default function PhotoScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const photo = useDb(() => photoById(id), [id]);
  const insets = useSafeAreaInsets();
  if (!photo) return <View style={{ padding: 20 }}><Empty icon="photos" title="Esta foto ya no existe" text="Vuelve a Progreso para ver las demás." /></View>;
  return (
    <View style={{ flex: 1, padding: 20, paddingBottom: insets.bottom + 12, gap: 12, backgroundColor: C.bg }}>
      <PhotoImage photo={photo} accessibilityLabel={`Foto de progreso del ${longDate(photo.date)}`} resizeMode="contain" style={{ flex: 1, borderRadius: 24 }} />
      <T v="strong" style={{ textAlign: 'center' }}>{longDate(photo.date)}</T>
      <Button tone="danger" icon="trash" label="Eliminar foto" onPress={() => confirm('¿Eliminar esta foto?', 'Se borrará de la app y no se puede recuperar.', 'Eliminar', () => attempt(() => deletePhoto(photo)) && router.back())} />
    </View>
  );
}
