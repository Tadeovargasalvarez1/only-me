import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Icon } from '@/components/Icon';
import { C } from '@/components/theme';
import { Button, Card, haptic, Heading, Press, Row, Screen, SourceList, T } from '@/components/ui';
import { METHOD_SOURCES, METHODS } from '@/lib/coach';

const Part = ({ title, children }: { title: string; children: string }) => <View style={{ gap: 2 }}><T v="small" color={C.accent} style={{ fontWeight: '600' }}>{title}</T><T v="small">{children}</T></View>;

export default function Methods() {
  const [open, setOpen] = useState<string | null>(METHODS[0].id);
  return (
    <Screen>
      <T color={C.muted}>No dan más músculo por sí solas: sirven para ahorrar tiempo, sumar repeticiones o no aburrirte. Si empiezas, con series normales te basta.</T>
      {METHODS.map((m) => {
        const on = open === m.id;
        return (
          <Card key={m.id} style={{ gap: 14 }}>
            <Press accessibilityState={{ expanded: on }} onPress={() => { haptic.tick(); setOpen(on ? null : m.id); }}>
              <Row><View style={{ flex: 1, gap: 3 }}><T v="strong">{m.name}</T><T v="small" color={C.muted}>{m.what}</T></View><Icon name={on ? 'up' : 'down'} size={16} color={C.muted} /></Row>
            </Press>
            {on && (
              <Animated.View entering={FadeIn.duration(220)} style={{ gap: 12 }}>
                <View style={{ gap: 6, backgroundColor: C.raised, borderRadius: 20, padding: 14 }}>
                  <T v="small" color={C.accent} style={{ fontWeight: '600' }}>Ejemplo</T>
                  {m.example.map((t, i) => <T key={i} v="small">{t}</T>)}
                </View>
                <Part title="Para qué sirve">{m.best}</Part>
                <Part title="Ten cuidado">{m.care}</Part>
                {m.id === 'escalera' && <Button icon="play" label="Hacer una escalera guiada" onPress={() => router.push('/escalera')} />}
              </Animated.View>
            )}
          </Card>
        );
      })}
      <Heading>Fuentes</Heading>
      <SourceList items={METHOD_SOURCES} />
      <T v="small" color={C.muted}>La escalera viene de entrenadores y del ejército. No encontramos estudios que la comparen con series normales.</T>
    </Screen>
  );
}
