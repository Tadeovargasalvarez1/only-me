import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useDerivedValue, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { C } from './theme';

/**
 * Figura articulada sobre un lienzo de 200 × 200. Cada ejercicio define solo cadera, inclinación del
 * torso, manos y pies en la posición inicial y final; codos y rodillas salen por cinemática inversa,
 * así que los huesos conservan su longitud durante todo el movimiento.
 */
type P = [number, number];
type Pose = { hip: P; lean: number; hands: [P, P]; feet: [P, P] };
type Move = {
  front?: boolean;
  a: Pose;
  b: Pose;
  /** Punto de control para que la mano describa un arco y no una recta. */
  arc?: [P, P];
  toe?: P;
  /** Punta del pie en la posición final, si el tobillo gira. */
  toeB?: P;
  /** 'bar': barra con discos vista de lado. 'grip': agarre de polea. */
  bell: 'vertical' | 'horizontal' | 'end' | 'bar' | 'grip' | 'none';
  /** Una sola mancuerna, en la mano cercana. */
  single?: boolean;
  bench?: boolean;
  /** Banco, silla, pared o máquina: trazos fijos [x1, y1, x2, y2, grosor]. */
  props?: [number, number, number, number, number][];
  /** Extremo fijo del cable de una polea. */
  cable?: P;
  /** Pieza de la máquina que se mueve con los pies. */
  sled?: 'plataforma' | 'rodillo';
  slow?: boolean;
};

const TORSO = 46, THIGH = 34, SHIN = 34, ARM = 24, HEAD = 19;
const stand: Pick<Pose, 'hip' | 'lean' | 'feet'> = { hip: [100, 113], lean: 0, feet: [[103, 180], [97, 180]] };
const frontStand: Pick<Pose, 'hip' | 'lean' | 'feet'> = { hip: [100, 113], lean: 0, feet: [[113, 180], [87, 180]] };

const CHAIR: Move['props'] = [[46, 104, 46, 184, 6], [48, 152, 92, 152, 7], [90, 154, 90, 184, 5]];
const PULLEY: Move['props'] = [[166, 14, 166, 184, 7], [120, 14, 166, 14, 6]];
const FLAT_BENCH: Move['props'] = [[44, 151, 124, 151, 8], [54, 154, 54, 184, 5], [114, 154, 114, 184, 5]];

const MOVES: Record<string, Move> = {
  'sentadilla-goblet': {
    bell: 'vertical', single: true,
    a: { ...stand, hands: [[119, 77], [117, 79]] },
    b: { hip: [80, 148], lean: 25, hands: [[120, 115], [118, 117]], feet: [[103, 180], [97, 180]] },
  },
  'press-suelo': {
    bell: 'end',
    a: { hip: [118, 170], lean: -90, hands: [[83, 143], [80, 144]], feet: [[153, 180], [147, 180]] },
    b: { hip: [118, 170], lean: -90, hands: [[73, 123], [71, 124]], feet: [[153, 180], [147, 180]] },
  },
  'remo-mancuerna': {
    bell: 'horizontal', single: true, bench: true,
    a: { hip: [76, 118], lean: 68, hands: [[119, 147], [141, 138]], feet: [[86, 180], [62, 180]] },
    b: { hip: [76, 118], lean: 68, hands: [[98, 114], [141, 138]], feet: [[86, 180], [62, 180]] },
  },
  'press-hombros': {
    front: true, bell: 'horizontal',
    a: { ...frontStand, hands: [[136, 58], [64, 58]] },
    b: { ...frontStand, hands: [[122, 22], [78, 22]] },
  },
  plancha: {
    bell: 'none', slow: true, toe: [2, 8],
    a: { hip: [100, 153], lean: 80, hands: [[168, 174], [165, 175]], feet: [[36, 171], [33, 171]] },
    b: { hip: [100, 150.5], lean: 81, hands: [[168, 174], [165, 175]], feet: [[36, 171], [33, 171]] },
  },
  'peso-muerto-rumano': {
    bell: 'horizontal',
    a: { ...stand, hands: [[109, 112], [106, 113]] },
    b: { hip: [80, 118], lean: 72, hands: [[119, 149], [116, 150]], feet: [[103, 180], [97, 180]] },
  },
  'zancada-atras': {
    bell: 'horizontal',
    a: { ...stand, hands: [[102, 114], [98, 114]] },
    b: { hip: [92, 143], lean: 4, hands: [[95, 144], [91, 144]], feet: [[116, 180], [50, 173]] },
  },
  'curl-biceps': {
    bell: 'end', arc: [[138, 90], [135, 91]],
    a: { ...stand, hands: [[105, 114], [102, 114]] },
    b: { ...stand, hands: [[113, 71], [110, 72]] },
  },
  'elevaciones-laterales': {
    front: true, bell: 'end', arc: [[157, 109], [43, 109]],
    a: { ...frontStand, hands: [[122, 114], [78, 114]] },
    b: { ...frontStand, hands: [[162, 71], [38, 71]] },
  },
  'extension-triceps': {
    bell: 'vertical', single: true, arc: [[80, 14], [80, 14]],
    a: { ...stand, hands: [[103, 21], [102, 21]] },
    b: { ...stand, hands: [[83, 53], [82, 53]] },
  },
  'sentadilla-libre': {
    bell: 'none',
    a: { ...stand, hands: [[119, 100], [117, 101]] },
    b: { hip: [80, 148], lean: 25, hands: [[142, 104], [140, 106]], feet: [[103, 180], [97, 180]] },
  },
  'zancada-libre': {
    bell: 'none',
    a: { ...stand, hands: [[104, 108], [100, 109]] },
    b: { hip: [92, 143], lean: 4, hands: [[97, 138], [93, 139]], feet: [[116, 180], [50, 173]] },
  },
  'flexion-inclinada': {
    bell: 'none', toe: [2, 8], props: [[126, 148, 182, 148, 8], [134, 150, 134, 184, 5], [174, 150, 174, 184, 5]],
    a: { hip: [92, 128], lean: 50, hands: [[141, 141], [138, 141]], feet: [[40, 171], [37, 171]] },
    b: { hip: [99, 137], lean: 60, hands: [[141, 141], [138, 141]], feet: [[40, 171], [37, 171]] },
  },
  flexion: {
    bell: 'none', toe: [2, 8],
    a: { hip: [97, 149], lean: 71, hands: [[143, 179], [140, 179]], feet: [[33, 171], [30, 171]] },
    b: { hip: [100, 163], lean: 86, hands: [[143, 179], [140, 179]], feet: [[33, 171], [30, 171]] },
  },
  'puente-gluteo': {
    bell: 'none',
    a: { hip: [110, 171], lean: -90, hands: [[109, 180], [107, 181]], feet: [[144, 180], [138, 180]] },
    b: { hip: [104, 147], lean: -113, hands: [[109, 180], [107, 181]], feet: [[144, 180], [138, 180]] },
  },
  'elevacion-talones': {
    bell: 'none', toeB: [7, 7], props: [[124, 104, 124, 184, 6], [126, 152, 164, 152, 7], [162, 154, 162, 184, 5]],
    a: { ...stand, hands: [[122, 101], [120, 102]] },
    b: { hip: [102, 105], lean: 0, hands: [[122, 101], [120, 102]], feet: [[103, 172], [97, 172]] },
  },
  superman: {
    bell: 'none', slow: true, toe: [-8, 2],
    a: { hip: [94, 172], lean: 90, hands: [[184, 177], [181, 178]], feet: [[28, 177], [25, 177]] },
    b: { hip: [94, 172], lean: 77, hands: [[181, 144], [177, 147]], feet: [[29, 157], [27, 161]] },
  },
  'bird-dog': {
    bell: 'none', slow: true, toe: [-8, 3],
    a: { hip: [84, 140], lean: 80, hands: [[130, 178], [126, 178]], feet: [[52, 176], [49, 176]] },
    b: { hip: [84, 140], lean: 80, hands: [[174, 124], [126, 178]], feet: [[52, 176], [18, 132]] },
  },
  'bicho-muerto': {
    bell: 'none', slow: true,
    a: { hip: [112, 172], lean: -90, hands: [[66, 126], [63, 126]], feet: [[146, 138], [143, 138]] },
    b: { hip: [112, 172], lean: -90, hands: [[22, 160], [63, 126]], feet: [[146, 138], [178, 163]] },
  },
  'plancha-lateral': {
    bell: 'none', slow: true, toe: [2, 8],
    a: { hip: [100, 162], lean: 72, hands: [[146, 102], [165, 175]], feet: [[36, 170], [33, 171]] },
    b: { hip: [100, 150.5], lean: 81, hands: [[147, 98], [165, 175]], feet: [[36, 170], [33, 171]] },
  },
  escaladores: {
    bell: 'none', toe: [2, 8],
    a: { hip: [97, 147], lean: 71, hands: [[143, 179], [140, 179]], feet: [[33, 171], [96, 171]] },
    b: { hip: [97, 147], lean: 71, hands: [[143, 179], [140, 179]], feet: [[96, 171], [33, 171]] },
  },
  'marcha-rodillas': {
    bell: 'none',
    a: { ...stand, hands: [[122, 86], [84, 100]], feet: [[101, 180], [112, 141]] },
    b: { ...stand, hands: [[84, 100], [122, 86]], feet: [[112, 141], [101, 180]] },
  },
  'sentarse-pararse': {
    bell: 'none', props: CHAIR,
    a: { ...stand, hands: [[112, 108], [108, 109]] },
    b: { hip: [72, 141], lean: 14, hands: [[112, 128], [108, 130]], feet: [[104, 180], [98, 180]] },
  },
  'flexion-pared': {
    bell: 'none', props: [[160, 16, 160, 184, 8]],
    a: { hip: [97, 113], lean: 10, hands: [[152, 74], [152, 77]], feet: [[86, 180], [82, 180]] },
    b: { hip: [107, 115.5], lean: 20, hands: [[152, 74], [152, 77]], feet: [[86, 180], [82, 180]] },
  },
  'equilibrio-tandem': {
    bell: 'none', slow: true, props: [[140, 106, 140, 184, 6], [142, 152, 178, 152, 7], [176, 154, 176, 184, 5]],
    a: { hip: [106, 113], lean: -1, hands: [[137, 102], [100, 113]], feet: [[116, 180], [95, 180]] },
    b: { hip: [107, 113], lean: 2, hands: [[137, 102], [100, 112]], feet: [[116, 180], [95, 180]] },
  },
  'sentadilla-barra': {
    bell: 'bar', single: true,
    a: { ...stand, hands: [[102, 70], [100, 70]] },
    b: { hip: [80, 148], lean: 32, hands: [[107, 112], [105, 112]], feet: [[103, 180], [97, 180]] },
  },
  prensa: {
    bell: 'none', sled: 'plataforma', toe: [-6, -6], props: [[30, 108, 64, 156, 8], [64, 160, 92, 160, 8], [78, 162, 78, 184, 6], [128, 184, 182, 122, 6]],
    a: { hip: [74, 149], lean: -45, hands: [[74, 152], [71, 152]], feet: [[106, 121], [104, 119]] },
    b: { hip: [74, 149], lean: -45, hands: [[74, 152], [71, 152]], feet: [[120, 104], [118, 102]] },
  },
  'peso-muerto': {
    bell: 'bar', single: true,
    a: { hip: [78, 140], lean: 62, hands: [[111, 163], [109, 163]], feet: [[103, 180], [97, 180]] },
    b: { ...stand, hands: [[107, 113], [105, 113]] },
  },
  'hip-thrust': {
    bell: 'bar', single: true, props: [[30, 151, 66, 151, 8], [36, 154, 36, 184, 5], [60, 154, 60, 184, 5]],
    a: { hip: [98, 166], lean: -58, hands: [[101, 153], [99, 153]], feet: [[142, 180], [137, 180]] },
    b: { hip: [106, 142], lean: -90, hands: [[106, 131], [104, 131]], feet: [[142, 180], [137, 180]] },
  },
  'curl-femoral': {
    bell: 'none', sled: 'rodillo', toe: [0, 8], toeB: [-8, 0], props: [[44, 152, 152, 152, 8], [60, 155, 60, 184, 5], [140, 155, 140, 184, 5]],
    a: { hip: [84, 139], lean: 90, hands: [[142, 170], [139, 170]], feet: [[19, 143], [17, 143]] },
    b: { hip: [84, 139], lean: 90, hands: [[142, 170], [139, 170]], feet: [[52, 109], [49, 109]] },
  },
  'press-banca': {
    bell: 'bar', single: true, props: FLAT_BENCH,
    a: { hip: [112, 139], lean: -90, hands: [[74, 122], [72, 122]], feet: [[148, 180], [142, 180]] },
    b: { hip: [112, 139], lean: -90, hands: [[68, 93], [66, 93]], feet: [[148, 180], [142, 180]] },
  },
  'triceps-polea': {
    bell: 'grip', single: true, props: PULLEY, cable: [122, 16],
    a: { ...stand, hands: [[118, 82], [116, 83]] },
    b: { ...stand, hands: [[110, 112], [108, 112]] },
  },
  'jalon-pecho': {
    bell: 'grip', single: true, props: [...PULLEY, [66, 157, 108, 157, 8], [86, 160, 86, 184, 6], [116, 134, 166, 134, 5]], cable: [120, 16],
    a: { hip: [88, 147], lean: 2, hands: [[108, 59], [106, 59]], feet: [[122, 180], [116, 180]] },
    b: { hip: [88, 147], lean: -14, hands: [[102, 92], [100, 92]], feet: [[122, 180], [116, 180]] },
  },
  'remo-polea': {
    bell: 'grip', single: true, toe: [2, -9], props: [[176, 60, 176, 184, 7], [38, 159, 104, 159, 8], [50, 162, 50, 184, 5], [92, 162, 92, 184, 5], [142, 140, 142, 176, 6]], cable: [174, 124],
    a: { hip: [70, 149], lean: 14, hands: [[126, 118], [123, 119]], feet: [[130, 160], [127, 161]] },
    b: { hip: [70, 149], lean: -4, hands: [[90, 122], [87, 123]], feet: [[130, 160], [127, 161]] },
  },
  'press-inclinado': {
    bell: 'end', props: [[94, 163, 42, 119, 8], [94, 163, 126, 163, 8], [58, 136, 58, 184, 5], [112, 165, 112, 184, 5]],
    a: { hip: [102, 151], lean: -50, hands: [[82, 106], [79, 107]], feet: [[142, 180], [136, 180]] },
    b: { hip: [102, 151], lean: -50, hands: [[72, 75], [69, 76]], feet: [[142, 180], [136, 180]] },
  },
  aperturas: {
    bell: 'end', arc: [[100, 126], [46, 126]],
    a: { hip: [118, 170], lean: -90, hands: [[110, 149], [35, 149]], feet: [[153, 180], [147, 180]] },
    b: { hip: [118, 170], lean: -90, hands: [[76, 124], [69, 124]], feet: [[153, 180], [147, 180]] },
  },
  pullover: {
    bell: 'end', single: true, arc: [[38, 124], [38, 126]],
    a: { hip: [118, 170], lean: -90, hands: [[76, 123], [74, 124]], feet: [[153, 180], [147, 180]] },
    b: { hip: [118, 170], lean: -90, hands: [[28, 154], [28, 156]], feet: [[153, 180], [147, 180]] },
  },
  pajaros: {
    bell: 'end',
    a: { hip: [80, 118], lean: 72, hands: [[126, 149], [122, 150]], feet: [[103, 180], [97, 180]] },
    b: { hip: [80, 118], lean: 72, hands: [[90, 75], [151, 66]], feet: [[103, 180], [97, 180]] },
  },
  'curl-martillo': {
    bell: 'vertical', arc: [[138, 90], [135, 91]],
    a: { ...stand, hands: [[105, 114], [102, 114]] },
    b: { ...stand, hands: [[115, 72], [112, 73]] },
  },
  'flexion-cerrada': {
    bell: 'none', toe: [2, 8],
    a: { hip: [97, 149], lean: 71, hands: [[136, 179], [133, 179]], feet: [[33, 171], [30, 171]] },
    b: { hip: [100, 163], lean: 86, hands: [[136, 179], [133, 179]], feet: [[33, 171], [30, 171]] },
  },
  'flexion-pica': {
    bell: 'none', toe: [2, 8],
    a: { hip: [90, 114], lean: 125, hands: [[152, 180], [149, 180]], feet: [[52, 171], [49, 171]] },
    b: { hip: [96, 120], lean: 128, hands: [[152, 180], [149, 180]], feet: [[52, 171], [49, 171]] },
  },
  'remo-boca-abajo': {
    bell: 'none', toe: [-8, 2],
    a: { hip: [84, 172], lean: 79, hands: [[174, 152], [171, 154]], feet: [[18, 177], [15, 177]] },
    b: { hip: [84, 172], lean: 77, hands: [[93, 150], [90, 152]], feet: [[18, 177], [15, 177]] },
  },
  'sentadilla-bulgara': {
    bell: 'horizontal', toe: [9, 0], props: [[24, 160, 62, 160, 8], [30, 162, 30, 184, 5], [56, 162, 56, 184, 5]],
    a: { hip: [98, 116], lean: 4, hands: [[104, 117], [98, 117]], feet: [[112, 180], [46, 150]] },
    b: { hip: [86, 142], lean: 12, hands: [[98, 144], [92, 144]], feet: [[112, 180], [46, 150]] },
  },
  'extension-cuadriceps': {
    bell: 'none', sled: 'rodillo', toe: [9, 0], toeB: [4, -8], props: [[54, 88, 64, 152, 7], [66, 154, 106, 154, 8], [84, 157, 84, 184, 6]],
    a: { hip: [78, 142], lean: -8, hands: [[84, 148], [81, 148]], feet: [[110, 176], [107, 176]] },
    b: { hip: [78, 142], lean: -8, hands: [[84, 148], [81, 148]], feet: [[145, 136], [142, 136]] },
  },
  crunch: {
    bell: 'none',
    a: { hip: [108, 172], lean: -90, hands: [[84, 156], [81, 157]], feet: [[146, 180], [140, 180]] },
    b: { hip: [108, 172], lean: -62, hands: [[88, 146], [85, 147]], feet: [[146, 180], [140, 180]] },
  },
  dominadas: {
    bell: 'grip', single: true, toe: [4, 7], props: [[84, 22, 160, 22, 6], [158, 22, 158, 184, 7]],
    a: { hip: [98, 114], lean: 2, hands: [[104, 22], [101, 22]], feet: [[88, 176], [84, 175]] },
    b: { hip: [94, 82], lean: -6, hands: [[104, 22], [101, 22]], feet: [[80, 142], [76, 141]] },
  },
  'remo-mesa': {
    bell: 'none', toe: [-2, -9], props: [[26, 92, 116, 92, 8], [34, 96, 34, 184, 5], [108, 96, 108, 184, 5]],
    a: { hip: [104, 158], lean: -72, hands: [[66, 98], [63, 98]], feet: [[168, 176], [165, 177]] },
    b: { hip: [106, 149], lean: -63, hands: [[66, 98], [63, 98]], feet: [[168, 176], [165, 177]] },
  },
  'flexion-declinada': {
    bell: 'none', toe: [2, 8], props: [[14, 153, 46, 153, 8], [20, 156, 20, 184, 5], [40, 156, 40, 184, 5]],
    a: { hip: [97, 135], lean: 88, hands: [[148, 179], [145, 179]], feet: [[30, 139], [27, 139]] },
    b: { hip: [97, 145], lean: 101, hands: [[148, 179], [145, 179]], feet: [[30, 139], [27, 139]] },
  },
  'subida-escalon': {
    bell: 'none', props: [[108, 162, 164, 162, 8], [114, 166, 114, 184, 6], [158, 166, 158, 184, 6]],
    a: { hip: [92, 120], lean: 10, hands: [[106, 116], [96, 118]], feet: [[126, 154], [84, 180]] },
    b: { hip: [122, 90], lean: 2, hands: [[128, 90], [120, 91]], feet: [[126, 154], [114, 150]] },
  },
  'puente-una-pierna': {
    bell: 'none',
    a: { hip: [110, 171], lean: -90, hands: [[109, 180], [107, 181]], feet: [[144, 180], [172, 146]] },
    b: { hip: [104, 147], lean: -113, hands: [[109, 180], [107, 181]], feet: [[144, 180], [164, 118]] },
  },
  'elevacion-piernas': {
    bell: 'none', toe: [2, -9], toeB: [-9, -2],
    a: { hip: [112, 172], lean: -90, hands: [[109, 180], [107, 181]], feet: [[178, 164], [175, 164]] },
    b: { hip: [112, 172], lean: -90, hands: [[109, 180], [107, 181]], feet: [[128, 107], [125, 107]] },
  },
  'curl-femoral-sentado': {
    bell: 'none', sled: 'rodillo', toe: [4, -8], toeB: [9, 0], props: [[54, 88, 64, 152, 7], [66, 154, 106, 154, 8], [84, 157, 84, 184, 6]],
    a: { hip: [78, 142], lean: 6, hands: [[90, 146], [87, 146]], feet: [[145, 136], [142, 136]] },
    b: { hip: [78, 142], lean: 6, hands: [[90, 146], [87, 146]], feet: [[100, 174], [97, 174]] },
  },
  'curl-inclinado': {
    bell: 'end', arc: [[102, 150], [99, 151]], props: [[94, 163, 42, 119, 8], [94, 163, 126, 163, 8], [58, 136, 58, 184, 5], [112, 165, 112, 184, 5]],
    a: { hip: [102, 151], lean: -50, hands: [[69, 168], [66, 168]], feet: [[142, 180], [136, 180]] },
    b: { hip: [102, 151], lean: -50, hands: [[84, 128], [81, 129]], feet: [[142, 180], [136, 180]] },
  },
};

const lerp = (a: number, b: number, t: number) => {
  'worklet';
  return a + (b - a) * t;
};

/** Articulación intermedia de dos huesos entre `from` y `to`. */
function joint(from: P, to: P, l1: number, l2: number, side: number): { mid: P; end: P } {
  'worklet';
  const dx = to[0] - from[0], dy = to[1] - from[1];
  const raw = Math.max(0.001, Math.hypot(dx, dy));
  const d = Math.min(raw, l1 + l2 - 0.01);
  const ux = dx / raw, uy = dy / raw;
  const along = (d * d + l1 * l1 - l2 * l2) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  return { mid: [from[0] + ux * along + uy * h * side, from[1] + uy * along - ux * h * side], end: [from[0] + ux * d, from[1] + uy * d] };
}

function solve(m: Move, t: number) {
  'worklet';
  const hip: P = [lerp(m.a.hip[0], m.b.hip[0], t), lerp(m.a.hip[1], m.b.hip[1], t)];
  const lean = (lerp(m.a.lean, m.b.lean, t) * Math.PI) / 180;
  const up: P = [Math.sin(lean), -Math.cos(lean)];
  const neck: P = [hip[0] + up[0] * TORSO, hip[1] + up[1] * TORSO];
  const head: P = [neck[0] + up[0] * HEAD, neck[1] + up[1] * HEAD];
  const limb = (i: 0 | 1) => {
    const s = m.front ? (i === 0 ? 1 : -1) : 0;
    const a = m.a.hands[i], b = m.b.hands[i];
    const c = m.arc ? m.arc[i] : ([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as P);
    const k = 1 - t;
    const hand: P = [k * k * a[0] + 2 * k * t * c[0] + t * t * b[0], k * k * a[1] + 2 * k * t * c[1] + t * t * b[1]];
    const shoulder: P = [neck[0] + s * 16, neck[1] + (m.front ? 3 : 0)];
    const arm = joint(shoulder, hand, ARM, ARM, m.front ? -s : -1);
    const hipSide: P = [hip[0] + s * 7, hip[1]];
    const foot: P = [lerp(m.a.feet[i][0], m.b.feet[i][0], t), lerp(m.a.feet[i][1], m.b.feet[i][1], t)];
    const leg = joint(hipSide, foot, THIGH, SHIN, m.front ? s : 1);
    return { shoulder, elbow: arm.mid, hand: arm.end, hip: hipSide, knee: leg.mid, foot: leg.end, side: s };
  };
  const toeA: P = m.toe ?? [9, 0];
  const toeB = m.toeB ?? toeA;
  const toe: P = [lerp(toeA[0], toeB[0], t), lerp(toeA[1], toeB[1], t)];
  return { hip, neck, head, toe, near: limb(0), far: limb(1) };
}
type Solved = ReturnType<typeof solve>;

const line = (a: P, b: P) => {
  'worklet';
  return `M${a[0].toFixed(2)} ${a[1].toFixed(2)}L${b[0].toFixed(2)} ${b[1].toFixed(2)}`;
};

const APath = Animated.createAnimatedComponent(Path);
const ACircle = Animated.createAnimatedComponent(Circle);

const SKIN = '#E3B08F', SKIN_FAR = '#B98A6C', SHORTS = '#5F8263', SHORTS_FAR = '#415C45', SHIRT = '#A3CC9B', SHIRT_FAR = '#6E9468', SLEEVE = '#8FBB87', SHOE = '#EEF1E9', HAIR = '#6B4E3D', IRON = '#D3D8CE', IRON_FAR = '#8D948A', GRIP = '#737A70', GEAR = '#5A6156';

/** Quieta: trazos normales. En movimiento: valor compartido que corre en el hilo de UI. */
type PoseSource = { still: Solved } | { live: SharedValue<Solved> };
type StrokeProps = { width: number; color: string; d: (s: Solved) => string };
type DotProps = { r: number; fill: string; at: (s: Solved) => P };

function LiveStroke({ live, width, color, d }: StrokeProps & { live: SharedValue<Solved> }) {
  const animatedProps = useAnimatedProps(() => ({ d: d(live.get()) }));
  return <APath animatedProps={animatedProps} stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" fill="none" />;
}

function LiveDot({ live, r, fill, at }: DotProps & { live: SharedValue<Solved> }) {
  const animatedProps = useAnimatedProps(() => {
    const c = at(live.get());
    return { cx: c[0], cy: c[1] };
  });
  return <ACircle animatedProps={animatedProps} r={r} fill={fill} />;
}

const Stroke = ({ pose, ...p }: StrokeProps & { pose: PoseSource }) =>
  'live' in pose ? <LiveStroke live={pose.live} {...p} /> : <Path d={p.d(pose.still)} stroke={p.color} strokeWidth={p.width} strokeLinecap="round" strokeLinejoin="round" fill="none" />;

const Dot = ({ pose, ...p }: DotProps & { pose: PoseSource }) => {
  if ('live' in pose) return <LiveDot live={pose.live} {...p} />;
  const [cx, cy] = p.at(pose.still);
  return <Circle cx={cx} cy={cy} r={p.r} fill={p.fill} />;
};

function Head({ m, pose }: { m: Move; pose: PoseSource }) {
  // El pelo asoma por detrás: en vista lateral, del lado contrario a la cara.
  const back = m.front ? 0 : 2.5;
  return (
    <>
      <Dot pose={pose} r={11.5} fill={HAIR} at={(s) => { 'worklet'; const ux = (s.head[0] - s.neck[0]) / HEAD, uy = (s.head[1] - s.neck[1]) / HEAD; return [s.head[0] + ux * 2.5 + uy * back, s.head[1] + uy * 2.5 - ux * back]; }} />
      <Dot pose={pose} r={10} fill={SKIN} at={(s) => { 'worklet'; return s.head; }} />
    </>
  );
}

function Bell({ m, pose, far }: { m: Move; pose: PoseSource; far?: boolean }) {
  const color = far ? IRON_FAR : IRON;
  const hand = (s: Solved) => {
    'worklet';
    return far ? s.far.hand : s.near.hand;
  };
  if (m.bell === 'none') return null;
  if (m.bell === 'grip') return <Dot pose={pose} r={5} fill={IRON} at={hand} />;
  if (m.bell === 'bar') return <><Dot pose={pose} r={15} fill={IRON_FAR} at={hand} /><Dot pose={pose} r={10} fill={IRON} at={hand} /><Dot pose={pose} r={3.5} fill={GRIP} at={hand} /></>;
  if (m.bell === 'end') return <><Dot pose={pose} r={8.5} fill={color} at={hand} /><Dot pose={pose} r={3} fill={GRIP} at={hand} /></>;
  const v = m.bell === 'vertical';
  const seg = (s: Solved, from: number, to: number) => {
    'worklet';
    const h = hand(s);
    return v ? line([h[0], h[1] + from], [h[0], h[1] + to]) : line([h[0] + from, h[1]], [h[0] + to, h[1]]);
  };
  const plate = (s: Solved, at: number) => {
    'worklet';
    const h = hand(s);
    return v ? line([h[0] - 5, h[1] + at], [h[0] + 5, h[1] + at]) : line([h[0] + at, h[1] - 5], [h[0] + at, h[1] + 5]);
  };
  return (
    <>
      <Stroke pose={pose} width={3.5} color={GRIP} d={(s) => { 'worklet'; return seg(s, -10, 10); }} />
      <Stroke pose={pose} width={6} color={color} d={(s) => { 'worklet'; return plate(s, -10); }} />
      <Stroke pose={pose} width={6} color={color} d={(s) => { 'worklet'; return plate(s, 10); }} />
    </>
  );
}

function Limb({ m, pose, part, far }: { m: Move; pose: PoseSource; part: 'arm' | 'leg'; far?: boolean }) {
  const dim = far && !m.front;
  const pick = (s: Solved) => {
    'worklet';
    return far ? s.far : s.near;
  };
  if (part === 'arm')
    return (
      <>
        <Stroke pose={pose} width={9} color={dim ? SKIN_FAR : SKIN} d={(s) => { 'worklet'; const l = pick(s); return line(l.shoulder, l.elbow) + line(l.elbow, l.hand); }} />
        <Stroke pose={pose} width={11.5} color={dim ? SHIRT_FAR : SLEEVE} d={(s) => { 'worklet'; const l = pick(s); return line(l.shoulder, [lerp(l.shoulder[0], l.elbow[0], 0.5), lerp(l.shoulder[1], l.elbow[1], 0.5)]); }} />
      </>
    );
  return (
    <>
      <Stroke pose={pose} width={10} color={dim ? SKIN_FAR : SKIN} d={(s) => { 'worklet'; const l = pick(s); return line(l.knee, l.foot); }} />
      <Stroke pose={pose} width={8} color={SHOE} d={(s) => { 'worklet'; const l = pick(s); const dx = m.front ? l.side * 3 : s.toe[0]; return line([l.foot[0], l.foot[1] + 1], [l.foot[0] + dx, l.foot[1] + 1 + s.toe[1]]); }} />
      <Stroke pose={pose} width={14} color={dim ? SHORTS_FAR : SHORTS} d={(s) => { 'worklet'; const l = pick(s); return line(l.hip, [lerp(l.hip[0], l.knee[0], 0.86), lerp(l.hip[1], l.knee[1], 0.86)]); }} />
    </>
  );
}

function Drawing({ m, pose }: { m: Move; pose: PoseSource }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 200 200">
      <Rect x={14} y={186} width={172} height={4} rx={2} fill={C.sage} opacity={0.4} />
      {m.bench && <G><Rect x={126} y={143} width={56} height={9} rx={4} fill="#C9B79A" /><Rect x={132} y={150} width={6} height={36} rx={2} fill="#B5A182" /><Rect x={170} y={150} width={6} height={36} rx={2} fill="#B5A182" /></G>}
      {m.props?.map(([x1, y1, x2, y2, w], i) => <Path key={i} d={line([x1, y1], [x2, y2])} stroke={GEAR} strokeWidth={w} strokeLinecap="round" />)}
      {m.cable && <Stroke pose={pose} width={2} color={IRON_FAR} d={(s) => { 'worklet'; return line(s.near.hand, m.cable!); }} />}
      {m.sled === 'plataforma' && <Stroke pose={pose} width={7} color={IRON_FAR} d={(s) => { 'worklet'; const f = s.near.foot; return line([f[0] - 10, f[1] - 24], [f[0] + 24, f[1] + 10]); }} />}
      {!m.single && !m.front && <Bell m={m} pose={pose} far />}
      {!m.front && <Limb m={m} pose={pose} part="arm" far />}
      <Limb m={m} pose={pose} part="leg" far />
      <Limb m={m} pose={pose} part="leg" />
      <Stroke pose={pose} width={8} color={SKIN_FAR} d={(s) => { 'worklet'; return line(s.neck, s.head); }} />
      <Stroke pose={pose} width={m.front ? 26 : 20} color={SHIRT} d={(s) => { 'worklet'; const k = 0.12; return line([lerp(s.neck[0], s.hip[0], k), lerp(s.neck[1], s.hip[1], k)], [lerp(s.neck[0], s.hip[0], 0.88), lerp(s.neck[1], s.hip[1], 0.88)]); }} />
      <Head m={m} pose={pose} />
      {m.sled === 'rodillo' && <Dot pose={pose} r={7} fill={IRON} at={(s) => { 'worklet'; return [s.near.foot[0] + 5, s.near.foot[1] - 9]; }} />}
      {m.front && <Bell m={m} pose={pose} far />}
      {m.front && <Limb m={m} pose={pose} part="arm" far />}
      <Bell m={m} pose={pose} />
      <Limb m={m} pose={pose} part="arm" />
    </Svg>
  );
}

function Moving({ m }: { m: Move }) {
  const t = useSharedValue(0);
  // Una sola solución por fotograma, compartida por todos los trazos.
  const live = useDerivedValue(() => solve(m, t.get()));
  useEffect(() => {
    t.set(withRepeat(withTiming(1, { duration: m.slow ? 2200 : 1500, easing: Easing.inOut(Easing.cubic) }), -1, true));
  }, [m, t]);
  return <Drawing m={m} pose={{ live }} />;
}

/** `animated`: repite el movimiento. Si no (o con "Reducir movimiento"), muestra la posición final. */
export function Figure({ id, size, animated = false, label }: { id: string; size: number; animated?: boolean; label?: string }) {
  const m = MOVES[id];
  const reduced = useReducedMotion();
  return (
    <View accessible={!!label} accessibilityRole={label ? 'image' : undefined} accessibilityLabel={label} style={{ width: size, height: size }}>
      {animated && !reduced ? <Moving m={m} /> : <Drawing m={m} pose={{ still: solve(m, 1) }} />}
    </View>
  );
}
