import { Platform } from 'react-native';
import { Easing } from 'react-native-reanimated';

/** Negro puro de fondo (en pantallas OLED, el píxel se apaga) y verde salvia claro como acento. */
export const C = {
  bg: '#000000',
  card: '#131512',
  raised: '#20231E',
  ink: '#F5F7F1',
  muted: '#A0A79A',
  line: '#262A24',
  sage: '#8DBB86',
  accent: '#B4DDAC',
  onAccent: '#0C140A',
  sageSoft: '#1A2418',
  water: '#6DBCE3',
  waterSoft: '#10222C',
  clay: '#F0A369',
  claySoft: '#2C1C10',
  danger: '#FF8478',
  dangerSoft: '#2E1512',
};

export const S = { page: 20, gap: 14, radius: 28, radiusSm: 18 };

/** Un solo vocabulario de movimiento para toda la app. */
export const SPRING = {
  /** Lo que sigue al dedo o cambia de sitio. */
  move: { duration: 340, dampingRatio: 0.86 },
  /** Al soltar un botón: un rebote apenas perceptible. */
  release: { duration: 380, dampingRatio: 0.55 },
  /** Barras y anillos que se llenan. */
  fill: { duration: 850, dampingRatio: 0.95 },
};
export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

/** SF Rounded, la tipografía amable de Apple Fitness. */
export const ROUNDED = Platform.select({ ios: 'ui-rounded', default: undefined });
