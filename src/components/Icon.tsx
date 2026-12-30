import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { SessionKind } from '@/lib/plan';
import { C } from './theme';

const sym = <T extends Exclude<SymbolViewProps['name'], string>>(ios: T['ios'], md: T['android']) => ({ ios, android: md, web: md }) as T;

const ICONS = {
  dumbbell: sym('dumbbell.fill', 'fitness_center'),
  walk: sym('figure.walk', 'directions_walk'),
  bolt: sym('bolt.fill', 'bolt'),
  rest: sym('moon.zzz.fill', 'bedtime'),
  food: sym('fork.knife', 'restaurant'),
  scoop: sym('takeoutbag.and.cup.and.straw.fill', 'blender'),
  stairs: sym('stairs', 'stairs'),
  bulb: sym('lightbulb.fill', 'lightbulb'),
  water: sym('drop.fill', 'water_drop'),
  scale: sym('scalemass.fill', 'monitor_weight'),
  ruler: sym('ruler.fill', 'straighten'),
  check: sym('checkmark', 'check'),
  close: sym('xmark', 'close'),
  plus: sym('plus', 'add'),
  minus: sym('minus', 'remove'),
  next: sym('chevron.right', 'chevron_right'),
  prev: sym('chevron.left', 'chevron_left'),
  down: sym('chevron.down', 'keyboard_arrow_down'),
  up: sym('chevron.up', 'keyboard_arrow_up'),
  timer: sym('timer', 'timer'),
  play: sym('play.fill', 'play_arrow'),
  pause: sym('pause.fill', 'pause'),
  bell: sym('bell.fill', 'notifications'),
  heart: sym('heart.fill', 'favorite'),
  camera: sym('camera.fill', 'photo_camera'),
  photos: sym('photo.on.rectangle', 'photo_library'),
  trash: sym('trash', 'delete'),
  undo: sym('arrow.uturn.backward', 'undo'),
  flag: sym('flag.fill', 'flag'),
  person: sym('person.fill', 'person'),
  sun: sym('sun.max.fill', 'wb_sunny'),
  chart: sym('chart.line.uptrend.xyaxis', 'show_chart'),
  warning: sym('exclamationmark.triangle.fill', 'warning'),
};
export type IconName = keyof typeof ICONS;
export const kindIcon = (kind: SessionKind | 'descanso'): IconName => (kind === 'caminata' ? 'walk' : kind === 'hiit' ? 'bolt' : kind === 'descanso' ? 'rest' : 'dumbbell');

/** Decorativo: el texto o la etiqueta accesible la pone el elemento que lo contiene. */
export function Icon({ name, size = 20, color = C.ink }: { name: IconName; size?: number; color?: string }) {
  return <SymbolView name={ICONS[name]} size={size} tintColor={color} weight={{ ios: 'semibold' } as never} style={{ width: size, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" />;
}
