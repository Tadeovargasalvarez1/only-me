import { Platform, Switch, View } from 'react-native';
import { DAYS } from '@/lib/dates';
import { bodyOf } from '@/lib/db';
import { HIIT, HIIT_SOURCES, hiitDays, hiitMinutes, variantFor } from '@/lib/hiit';
import type { Profile } from '@/lib/profile';
import type { Focus } from '@/lib/programs';
import { Item } from './motion';
import { C } from './theme';
import { Card, haptic, ListRow, SourceList, T } from './ui';

/** Solo «Sin equipo». Explica qué versión toca y qué días cambia antes de guardar nada. */
export function HiitPicker({ value, focus, p, onChange }: { value: Profile['hiit']; focus: Focus; p: Profile; onChange: (v: Profile['hiit']) => void }) {
  const variant = variantFor({ ...bodyOf(p), level: p.level, joints: value.joints });
  const { work, rest, rounds, effort } = HIIT[variant];
  const days = hiitDays(focus, p.level).map((d) => DAYS[d]).join(' y del ');
  const toggle = (label: string, key: 'on' | 'joints' | 'jumps') => (
    <Switch accessibilityLabel={label} value={value[key]} trackColor={{ true: C.accent, false: C.line }} {...(Platform.OS === 'web' && { activeThumbColor: '#FFFFFF' })} onValueChange={(on) => { haptic.tick(); onChange({ ...value, [key]: on }); }} />
  );
  return (
    <View style={{ gap: 12 }}>
      <T v="heading" style={{ marginTop: 10 }}>¿Quieres sumar HIIT?</T>
      <T v="small" color={C.muted}>Opcional. Son ratos cortos de esfuerzo con descansos, sin equipo. Mejora tu resistencia en menos tiempo. Para perder grasa, da resultados parecidos a los de un ejercicio moderado más largo.</T>
      <Card style={{ paddingVertical: 4 }}>
        <ListRow icon="bolt" title="Hacer HIIT" detail={`Cambia la caminata del ${days}`} right={toggle('Hacer HIIT', 'on')} last={!value.on} />
        {value.on && <Item><ListRow title="Tengo molestias" detail="En rodillas, cadera o tobillos" right={toggle('Tengo molestias en rodillas, cadera o tobillos', 'joints')} last={variant === 'suave'} /></Item>}
        {value.on && variant !== 'suave' && <Item><ListRow title="Con saltos" detail="Más intenso y con más impacto" right={toggle('Con saltos', 'jumps')} last /></Item>}
      </Card>
      {value.on && (
        <Item style={{ gap: 12 }}>
          <Card>
            <T v="strong">Te toca la versión {variant}</T>
            <T v="small">{work} segundos de trabajo y {rest} de descanso, {rounds} vueltas a 4 ejercicios. Son {hiitMinutes(variant)} min con calentamiento. {effort}</T>
            <T v="small" color={C.muted}>{p.born ? 'Sale de tu nivel, tu edad, tu estatura y tu último peso, y cambia sola con ellos.' : 'Añade tu edad en Perfil para ajustarla a ti: sin ella usamos la más suave.'} Es un criterio prudente nuestro, no una regla médica.</T>
          </Card>
          <Card style={{ backgroundColor: C.claySoft }}>
            <T v="strong" color={C.clay}>Antes de empezar</T>
            <T v="small">Consulta con tu médico si tienes una enfermedad del corazón, la tensión alta sin controlar, un embarazo, o si has tenido dolor en el pecho o mareos.</T>
          </Card>
          <SourceList items={HIIT_SOURCES} />
        </Item>
      )}
    </View>
  );
}
