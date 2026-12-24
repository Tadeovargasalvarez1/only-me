import { Tabs } from 'expo-router/js-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, type IconName } from '@/components/Icon';
import { C } from '@/components/theme';

const TABS: [string, string, IconName][] = [['index', 'Hoy', 'sun'], ['entreno', 'Entreno', 'dumbbell'], ['alimentacion', 'Comida', 'food'], ['progreso', 'Progreso', 'chart'], ['perfil', 'Perfil', 'person']];

/** Versión web. La app nativa usa la barra de pestañas del sistema, en _layout.tsx. `lazy: false`: si no, la primera visita a cada pestaña tarda 300 ms en aparecer. */
export default function WebTabs() {
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs screenOptions={{ lazy: false, headerShown: false, tabBarActiveTintColor: C.accent, tabBarInactiveTintColor: C.muted, tabBarStyle: { backgroundColor: '#0B0C0A', borderTopColor: C.line, height: 60 + bottom, paddingTop: 6, paddingBottom: bottom } }}>
      {TABS.map(([name, title, icon]) => <Tabs.Screen key={name} name={name} options={{ title, tabBarIcon: ({ color }) => <Icon name={icon} size={22} color={String(color)} /> }} />)}
    </Tabs>
  );
}
