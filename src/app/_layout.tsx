import { DarkTheme, Stack, ThemeProvider, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, type ReactNode } from 'react';
import { AppState, Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NotificationRouter } from '@/components/NotificationRouter';
import { C, EASE_OUT } from '@/components/theme';
import { Button, T } from '@/components/ui';
import { notifyChange, useProfile } from '@/lib/db';
import { DEVICE } from '@/lib/device';
import { syncReminders } from '@/lib/notifications';
import { syncLive } from '@/lib/workout';

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, justifyContent: 'center', padding: 28, gap: 14 }}>
      <T v="title">Algo no salió bien</T>
      <T color={C.muted}>Tus registros siguen guardados en este {DEVICE}. Intenta de nuevo; si se repite, cierra la app y vuelve a abrirla.</T>
      <T v="small" color={C.muted}>{error.message}</T>
      <Button label="Intentar de nuevo" onPress={() => void retry()} />
    </View>
  );
}

// El tema de navegación evita destellos blancos al pasar de una pantalla a otra.
const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: C.bg, card: C.bg, primary: C.accent, text: C.ink, border: C.line } };

// En la web el navegador no anima el paso entre pantallas; en iPhone lo hace el sistema.
// Sin withInitialValues: Reanimated borra esas animaciones a los 1,3 s y, si la pantalla tardó en mostrarse, se queda oculta.
const webLayout = ({ children }: { children: ReactNode }) => <Animated.View entering={FadeInRight.duration(260).easing(EASE_OUT)} style={{ flex: 1 }}>{children}</Animated.View>;

export default function RootLayout() {
  const { onboarded } = useProfile();
  useEffect(() => {
    void syncReminders();
    syncLive(true);
    // Al volver a la app puede haber cambiado el día.
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') return;
      notifyChange();
      void syncReminders();
      syncLive(true);
    });
    return () => sub.remove();
  }, []);

  const sheet = { presentation: 'formSheet', sheetGrabberVisible: true, sheetCornerRadius: 28, headerShown: false } as const;
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: C.bg }}>
      <SafeAreaProvider>
      <ThemeProvider value={theme}>
      <StatusBar style="light" />
      {onboarded && <NotificationRouter />}
      <Stack screenLayout={Platform.OS === 'web' ? webLayout : undefined} screenOptions={{ contentStyle: { backgroundColor: C.bg }, headerTintColor: C.accent, headerTitleStyle: { color: C.ink }, headerStyle: { backgroundColor: C.bg }, headerShadowVisible: false, headerBackButtonDisplayMode: 'minimal' }}>
        <Stack.Protected guard={!onboarded}>
          <Stack.Screen name="bienvenida" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={onboarded}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="sesion" options={{ headerShown: false, gestureEnabled: false, animation: 'slide_from_bottom' }} />
          <Stack.Screen name="ejercicio/[id]" options={{ title: '' }} />
          <Stack.Screen name="ejercicios" options={{ title: 'Ejercicios' }} />
          <Stack.Screen name="objetivo" options={{ title: 'Tu objetivo' }} />
          <Stack.Screen name="cargas" options={{ title: 'Tus pesos' }} />
          <Stack.Screen name="historial/[id]" options={{ title: 'Sesión' }} />
          <Stack.Screen name="foto/[id]" options={{ title: 'Foto de progreso' }} />
          <Stack.Screen name="registrar/medida" options={{ ...sheet, sheetAllowedDetents: [0.62, 0.95] }} />
          <Stack.Screen name="registrar/comida" options={{ ...sheet, sheetAllowedDetents: [0.95] }} />
          <Stack.Screen name="ideas" options={{ title: 'Ideas de comida' }} />
          <Stack.Screen name="crecer" options={{ title: 'Crece más rápido' }} />
          <Stack.Screen name="metodos" options={{ title: 'Formas de hacer series' }} />
          <Stack.Screen name="escalera" options={{ title: 'Escalera' }} />
          <Stack.Screen name="suplementos" options={{ title: 'Proteína y creatina' }} />
          <Stack.Screen name="editar-perfil" options={{ title: 'Mis datos' }} />
          <Stack.Screen name="recordatorios" options={{ title: 'Recordatorios' }} />
          <Stack.Screen name="seguridad" options={{ title: 'Entrena con seguridad' }} />
        </Stack.Protected>
      </Stack>
      </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
