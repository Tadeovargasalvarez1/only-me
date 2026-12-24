import { useEffect, useState, type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, LayoutAnimationConfig, LinearTransition, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withSpring, ZoomIn } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { Icon } from './Icon';
import { C, EASE_OUT, SPRING } from './theme';
import { haptic, Press, T } from './ui';

/** Entrada escalonada de una lista que cambia. Al abrir una pantalla, de eso se encarga Screen. */
export const Rise = ({ i = 0, children, style }: { i?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <Animated.View entering={FadeInDown.delay(i * 50).duration(420).easing(EASE_OUT)} style={style}>{children}</Animated.View>
);

/** Elemento de lista: aparece, desaparece y deja que los demás ocupen su lugar sin saltos. */
export const Item = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <Animated.View entering={FadeIn.duration(220)} exiting={FadeOut.duration(140)} layout={LinearTransition.duration(260).easing(EASE_OUT)} style={style}>{children}</Animated.View>
);

/** Al cambiar el valor, la cifra nueva sube a su sitio. No se anima la primera vez. */
export const Roll = ({ value, children }: { value: string | number; children: ReactNode }) => (
  <LayoutAnimationConfig skipEntering>
    <Animated.View key={value} entering={FadeInDown.duration(260).easing(EASE_OUT)}>{children}</Animated.View>
  </LayoutAnimationConfig>
);

const ACircle = Animated.createAnimatedComponent(Circle);
export type RingSpec = { value: number; color: string; track: string };

function Ring({ value, color, track, r, c, width, delay }: RingSpec & { r: number; c: number; width: number; delay: number }) {
  const p = useSharedValue(0);
  const len = 2 * Math.PI * r;
  const target = Math.min(1, Math.max(0, value));
  useEffect(() => p.set(withDelay(delay, withSpring(target, SPRING.fill))), [target, delay, p]);
  const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: len * (1 - p.get()), strokeOpacity: p.get() > 0.004 ? 1 : 0 }));
  return (
    <>
      <Circle cx={c} cy={c} r={r} stroke={track} strokeWidth={width} fill="none" />
      <ACircle animatedProps={animatedProps} cx={c} cy={c} r={r} stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={[len, len]} fill="none" transform={`rotate(-90 ${c} ${c})`} />
    </>
  );
}

/** Anillos concéntricos, del exterior al interior. Decorativos: los datos se leen en la lista contigua. */
export function Rings({ rings, size, width = 15 }: { rings: RingSpec[]; size: number; width?: number }) {
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size}>
        {rings.map((ring, i) => <Ring key={i} {...ring} c={size / 2} r={size / 2 - width / 2 - i * (width + 4)} width={width} delay={150 + i * 90} />)}
      </Svg>
    </View>
  );
}

/** Selector con pastilla que se desliza hasta la opción elegida. */
export function Segmented<K extends string>({ options, value, onChange }: { options: { id: K; label: string }[]; value: K; onChange: (k: K) => void }) {
  const [w, setW] = useState(0);
  const index = options.findIndex((o) => o.id === value);
  const cell = (w - 8) / options.length;
  const x = useSharedValue(-1);
  useEffect(() => {
    if (w > 0) x.set(x.get() < 0 ? index * cell : withSpring(index * cell, SPRING.move));
  }, [index, cell, w, x]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: Math.max(0, x.get()) }] }));
  return (
    <View accessibilityRole="tablist" onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', backgroundColor: C.card, borderRadius: 24, padding: 4 }}>
      {w > 0 && <Animated.View style={[{ position: 'absolute', left: 4, top: 4, bottom: 4, width: cell, borderRadius: 20, backgroundColor: C.accent }, pill]} />}
      {options.map((o) => (
        <Press key={o.id} accessibilityRole="tab" accessibilityState={{ selected: o.id === value }} style={{ flex: 1, minHeight: 42, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}
          onPress={() => { if (o.id === value) return; haptic.tick(); onChange(o.id); }}>
          <T v="small" numberOfLines={1} color={o.id === value ? C.onAccent : C.muted} maxFontSizeMultiplier={1.3} style={{ fontWeight: '600' }}>{o.label}</T>
        </Press>
      ))}
    </View>
  );
}

export function Check({ done, size = 30, color = C.accent }: { done: boolean; size?: number; color?: string }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: done ? color : '#3A3F37', alignItems: 'center', justifyContent: 'center' }}>
      <LayoutAnimationConfig skipEntering>
        {done && (
          <Animated.View entering={ZoomIn.springify().duration(320).dampingRatio(0.6)} exiting={FadeOut.duration(120)} style={{ position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="check" size={size * 0.5} color={C.onAccent} />
          </Animated.View>
        )}
      </LayoutAnimationConfig>
    </View>
  );
}
