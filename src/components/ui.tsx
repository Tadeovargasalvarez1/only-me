import * as Haptics from 'expo-haptics';
import { useFocusEffect, useNavigation } from 'expo-router';
import { Children, isValidElement, useCallback, useEffect, useState, type ReactNode } from 'react';
import { Alert, Linking, Platform, ScrollView, StyleSheet, Text, TextInput, View, Pressable, type PressableProps, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getProfile } from '@/lib/db';
import { DEVICE } from '@/lib/device';
import { Icon, type IconName } from './Icon';
import { C, ROUNDED, S, SPRING } from './theme';

// ---------- Texto ----------
const type = StyleSheet.create({
  hero: { fontSize: 58, lineHeight: 64, fontWeight: '600', letterSpacing: -1.5, fontFamily: ROUNDED, fontVariant: ['tabular-nums'] },
  number: { fontSize: 26, lineHeight: 31, fontWeight: '600', fontFamily: ROUNDED, fontVariant: ['tabular-nums'] },
  title: { fontSize: 31, lineHeight: 37, fontWeight: '700', letterSpacing: -0.5, fontFamily: ROUNDED },
  heading: { fontSize: 21, lineHeight: 26, fontWeight: '600', letterSpacing: -0.2, fontFamily: ROUNDED },
  strong: { fontSize: 17, lineHeight: 22, fontWeight: '600' },
  body: { fontSize: 16, lineHeight: 23 },
  small: { fontSize: 14, lineHeight: 19 },
});

export function T({ v = 'body', color = C.ink, style, ...rest }: TextProps & { v?: keyof typeof type; color?: string }) {
  const heading = v === 'title' || v === 'heading';
  return <Text accessibilityRole={heading ? 'header' : undefined} maxFontSizeMultiplier={v === 'hero' || v === 'number' ? 1.3 : 1.8} {...rest} style={[type[v], { color }, style]} />;
}

// ---------- Háptica y avisos ----------
export const haptic = {
  tick: () => run(() => Haptics.selectionAsync()),
  light: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  success: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
};
function run(f: () => Promise<void>) {
  if (Platform.OS !== 'web' && getProfile().prefs.haptics) f().catch(() => {});
}

export function notify(title: string, message: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n${message}`);
  else Alert.alert(title, message);
}

export function confirm(title: string, message: string, action: string, onConfirm: () => void) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n${message}`)) onConfirm();
  } else Alert.alert(title, message, [{ text: 'Volver', style: 'cancel' }, { text: action, style: 'destructive', onPress: onConfirm }]);
}

/** Ejecuta una escritura y avisa si falla, en vez de perder el dato en silencio. */
export function attempt(f: () => void): boolean {
  try {
    f();
    return true;
  } catch (e) {
    console.error(e);
    notify('No se pudo guardar', `Revisa el espacio disponible en tu ${DEVICE} e inténtalo de nuevo.`);
    return false;
  }
}

// ---------- Presión ----------
const APressable = Animated.createAnimatedComponent(Pressable);

/** Responde al contacto en el hilo de UI: se hunde al tocar y vuelve con un resorte al soltar. */
export function Press({ style, children, disabled, onPressIn, onPressOut, ...rest }: Omit<PressableProps, 'style' | 'children'> & { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const p = useSharedValue(0);
  const reduced = useReducedMotion();
  const animated = useAnimatedStyle(() => ({ opacity: (disabled ? 0.4 : 1) * (1 - (reduced ? 0.35 : 0.12) * Math.max(0, p.get())), transform: [{ scale: reduced ? 1 : 1 - 0.04 * p.get() }] }));
  return (
    <APressable accessibilityRole="button" disabled={disabled} pressRetentionOffset={16} {...rest} style={[style, animated]}
      onPressIn={(e) => { p.set(withTiming(1, { duration: 90 })); onPressIn?.(e); }}
      onPressOut={(e) => { p.set(withSpring(0, SPRING.release)); onPressOut?.(e); }}>
      {children}
    </APressable>
  );
}

type Tone = 'primary' | 'soft' | 'plain' | 'danger';
const tones: Record<Tone, { bg: string; fg: string }> = {
  primary: { bg: C.accent, fg: C.onAccent },
  soft: { bg: C.sageSoft, fg: C.accent },
  plain: { bg: 'transparent', fg: C.accent },
  danger: { bg: 'transparent', fg: C.danger },
};

export function Button({ label, icon, tone = 'primary', style, ...rest }: Omit<PressableProps, 'style' | 'children'> & { label: string; icon?: IconName; tone?: Tone; style?: StyleProp<ViewStyle> }) {
  const { bg, fg } = tones[tone];
  return (
    <Press {...rest} style={[st.button, { backgroundColor: bg }, style]}>
      {icon && <Icon name={icon} size={18} color={fg} />}
      <T v="strong" color={fg} style={{ textAlign: 'center', flexShrink: 1 }}>{label}</T>
    </Press>
  );
}

export function IconButton({ icon, label, color = C.ink, bg = C.card, size = 44, ...rest }: Omit<PressableProps, 'style' | 'children'> & { icon: IconName; label: string; color?: string; bg?: string; size?: number }) {
  return (
    <Press accessibilityLabel={label} hitSlop={Math.max(0, (44 - size) / 2)} {...rest} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={Math.round(size * 0.42)} color={color} />
    </Press>
  );
}

export function Chip({ label, selected, ...rest }: Omit<PressableProps, 'style' | 'children'> & { label: string; selected: boolean }) {
  return (
    <Press accessibilityState={{ selected }} hitSlop={4} {...rest} style={[st.chip, selected && { backgroundColor: C.accent, borderColor: C.accent }]}>
      <T v="small" color={selected ? C.onAccent : C.ink} style={{ fontWeight: '600' }}>{label}</T>
    </Press>
  );
}

// ---------- Contenedores ----------
const STEP = 45, PIECE = 280, LAST = 7;
const BUILD = PIECE + STEP * LAST;

/** Una pieza de la pantalla: sube y aparece un instante después que la anterior. */
function Piece({ i, clock, children }: { i: number; clock: SharedValue<number>; children: ReactNode }) {
  const style = useAnimatedStyle(() => {
    const t = Math.min(1, Math.max(0, (clock.get() - i * STEP) / PIECE));
    const left = (1 - t) ** 3;
    return { opacity: 1 - left, transform: [{ translateY: 26 * left }, { scale: 1 - 0.04 * left }] };
  });
  return <Animated.View style={[{ gap: S.gap }, style]}>{children}</Animated.View>;
}

/** Reloj de la entrada: corre al abrir la pantalla y cada vez que se vuelve a su pestaña, no al cerrar algo que la tapaba. */
function useBuildClock() {
  const clock = useSharedValue(0);
  const navigation = useNavigation();
  const start = useCallback(() => {
    if (clock.get() === 0) clock.set(withTiming(BUILD, { duration: BUILD, easing: Easing.linear }));
  }, [clock]);
  // La primera pantalla de la app no recibe el evento de foco: sin esto se quedaría invisible.
  useEffect(() => {
    if (navigation.getState()?.type !== 'tab') start();
  }, [navigation, start]);
  useFocusEffect(useCallback(() => {
    const tab = () => {
      const state = navigation.getState();
      return state?.type === 'tab' ? state.routes[state.index].key : undefined;
    };
    const mine = tab();
    start();
    return () => {
      if (tab() !== mine) clock.set(0);
    };
  }, [clock, navigation, start]));
  return clock;
}

/** `top`: la pantalla no tiene cabecera nativa y debe respetar la muesca. `still`: sin entrada por piezas. */
export function Screen({ children, top = false, still = false, footer, bottom }: { children: ReactNode; top?: boolean; still?: boolean; footer?: ReactNode; bottom?: number }) {
  const insets = useSafeAreaInsets();
  const clock = useBuildClock();
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView
        indicatorStyle="white"
        showsVerticalScrollIndicator={false}
        contentInsetAdjustmentBehavior={top ? 'never' : 'automatic'}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentContainerStyle={{ paddingHorizontal: S.page, paddingTop: top ? insets.top + 12 : 16, paddingBottom: bottom ?? (footer ? 24 : insets.bottom + 100), gap: S.gap, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
        {still ? children : Children.toArray(children).map((child, i) => <Piece key={isValidElement(child) ? child.key : i} i={Math.min(i, LAST)} clock={clock}>{child}</Piece>)}
      </ScrollView>
      {footer && <View style={[st.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>{footer}</View>}
    </View>
  );
}

export const Card = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[st.card, style]}>{children}</View>;
export const Row = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 12 }, style]}>{children}</View>;
export const Heading = ({ children, right }: { children: ReactNode; right?: ReactNode }) => (
  <Row style={{ justifyContent: 'space-between', marginTop: 16, minHeight: 30 }}><T v="heading" style={{ flexShrink: 1 }}>{children}</T>{right}</Row>
);

export function ListRow({ icon, iconColor = C.accent, iconBg = C.sageSoft, title, detail, right, last, ...rest }: Omit<PressableProps, 'style' | 'children'> & { icon?: IconName; iconColor?: string; iconBg?: string; title: string; detail?: string; right?: ReactNode; last?: boolean }) {
  const content = (
    <Row style={[{ paddingVertical: 12, minHeight: 56 }, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line }]}>
      {icon && <View style={[st.badge, { backgroundColor: iconBg }]}><Icon name={icon} size={18} color={iconColor} /></View>}
      <View style={{ flex: 1, gap: 2 }}>
        <T v="strong">{title}</T>
        {!!detail && <T v="small" color={C.muted}>{detail}</T>}
      </View>
      {right ?? (rest.onPress ? <Icon name="next" size={14} color={C.muted} /> : null)}
    </Row>
  );
  return rest.onPress ? <Press {...rest}>{content}</Press> : content;
}

/** Enlaces a los estudios. Se abren en el navegador. */
export const SourceList = ({ items }: { items: { title: string; url: string }[] }) => (
  <Card style={{ paddingVertical: 4 }}>
    {items.map((s, i) => <ListRow key={s.url} title={s.title} accessibilityRole="link" last={i === items.length - 1} onPress={() => void Linking.openURL(s.url)} />)}
  </Card>
);

export const Empty = ({ icon, title, text, children }: { icon: IconName; title: string; text: string; children?: ReactNode }) => (
  <Card style={{ alignItems: 'center', paddingVertical: 28, gap: 8 }}>
    <View style={[st.badge, { width: 52, height: 52, borderRadius: 26 }]}><Icon name={icon} size={24} color={C.accent} /></View>
    <T v="strong" style={{ textAlign: 'center' }}>{title}</T>
    <T v="small" color={C.muted} style={{ textAlign: 'center', maxWidth: 300 }}>{text}</T>
    {children}
  </Card>
);

// ---------- Datos y formularios ----------
export function Bar({ value, color = C.sage, track = C.raised, height = 10, label }: { value: number; color?: string; track?: string; height?: number; label: string }) {
  const pct = Math.min(1, Math.max(0, value));
  const p = useSharedValue(0);
  useEffect(() => p.set(withSpring(pct, SPRING.fill)), [pct, p]);
  const fill = useAnimatedStyle(() => ({ width: `${Math.max(0, p.get()) * 100}%` }));
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }} style={{ height, borderRadius: height / 2, backgroundColor: track, overflow: 'hidden' }}>
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: height / 2, backgroundColor: color }, fill]} />
    </View>
  );
}

export function Stepper({ value, onChange, step, min, max, format, label }: { value: number; onChange: (n: number) => void; step: number; min: number; max: number; format: (n: number) => string; label: string }) {
  const move = (dir: 1 | -1) => {
    haptic.tick();
    onChange(Math.min(max, Math.max(min, Math.round((value + dir * step) * 100) / 100)));
  };
  return (
    <Row style={{ gap: 4 }}>
      <IconButton icon="minus" size={36} bg={C.raised} color={C.accent} label={`Restar ${label}`} disabled={value <= min} onPress={() => move(-1)} />
      <T v="strong" accessibilityLabel={`${label}: ${format(value)}`} style={{ minWidth: 58, textAlign: 'center', fontVariant: ['tabular-nums'] }}>{format(value)}</T>
      <IconButton icon="plus" size={36} bg={C.raised} color={C.accent} label={`Sumar ${label}`} disabled={value >= max} onPress={() => move(1)} />
    </Row>
  );
}

export function Field({ label, suffix, error, hint, inputStyle, onFocus, onBlur, ...rest }: TextInputProps & { label: string; suffix?: string; error?: string; hint?: string; inputStyle?: StyleProp<TextStyle> }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <T v="small" style={{ fontWeight: '600' }}>{label}</T>
      <Row style={[st.input, focused && { borderColor: C.accent }, !!error && { borderColor: C.danger }]}>
        <TextInput accessibilityLabel={suffix ? `${label}, en ${suffix}` : label} placeholderTextColor="#6F766A" keyboardAppearance="dark" selectionColor={C.accent} maxFontSizeMultiplier={1.5} {...rest} onFocus={(e) => { setFocused(true); onFocus?.(e); }} onBlur={(e) => { setFocused(false); onBlur?.(e); }} style={[{ flex: 1, minWidth: 0, fontSize: 17, color: C.ink, paddingVertical: 13 }, inputStyle]} />
        {!!suffix && <T color={C.muted}>{suffix}</T>}
      </Row>
      {!!(error ?? hint) && <T v="small" color={error ? C.danger : C.muted} accessibilityLiveRegion={error ? 'polite' : 'none'}>{error ?? hint}</T>}
    </View>
  );
}

const st = StyleSheet.create({
  button: { minHeight: 54, borderRadius: 27, paddingHorizontal: 22, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 9 },
  chip: { minHeight: 40, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1, borderColor: C.card, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: C.card, borderRadius: S.radius, borderCurve: 'continuous', padding: 18, gap: 10 },
  badge: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.sageSoft, alignItems: 'center', justifyContent: 'center' },
  input: { borderWidth: 1, borderColor: C.raised, borderRadius: S.radiusSm, borderCurve: 'continuous', backgroundColor: C.raised, paddingHorizontal: 15, gap: 8 },
  footer: { paddingHorizontal: S.page, paddingTop: 12, backgroundColor: C.bg, gap: 8 },
});
