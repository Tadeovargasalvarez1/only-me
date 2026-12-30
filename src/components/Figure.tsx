import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useDerivedValue, useSharedValue, withDelay, withRepeat, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Rect, Text } from 'react-native-svg';
import { C } from './theme';

/**
 * Figura articulada sobre un lienzo de 200 × 200. Cada ejercicio define solo cadera, inclinación del
 * torso, manos y pies en la posición inicial y final; codos y rodillas salen por cinemática inversa,
 * así que los huesos conservan su longitud durante todo el movimiento. Detrás queda la silueta de la
 * posición inicial: así se ve qué se mueve y cuánto, también con la figura quieta.
 */
type P = [number, number];
type Pose = { hip: P; lean: number; hands: [P, P]; feet: [P, P] };
type Move = {
  front?: boolean;
  /** De espaldas: no se ve la cara. */
  back?: boolean;
  /** Tumbado y visto desde arriba, sobre una colchoneta. */
  mat?: boolean;
  /** Torso que apunta hacia quien mira: cuánto se ve de su largo, de 0 a 1. */
  depth?: number;
  hideLegs?: boolean;
  a: Pose;
  b: Pose;
  /** El otro lado, si se alternan: a, b, a, c. */
  c?: Pose;
  /** Punto de control para que la mano describa un arco y no una recta. */
  arc?: [P, P];
  /** Centro del giro de cada mano: el hombro o el codo que no se mueve. */
  handPivot?: [P, P];
  /** Centro del giro de los pies: la cadera o la rodilla que no se mueve. */
  footPivot?: P;
  /** Cuánto se levanta cada pie al dar el paso. Hacia el otro lado (`c`) se intercambian. */
  lift?: [number, number];
  /** El codo dobla hacia el otro lado. */
  elbowBack?: boolean;
  /** Flexiones: dibujo aparte con la separación de las manos, que de lado no se ve. */
  handGap?: number;
  toe?: P;
  /** Punta del pie en la posición final, si el tobillo gira. */
  toeB?: P;
  /** 'bar': barra con discos vista de lado. 'grip': agarre de polea. 'wide': barra larga de mano a mano, vista de frente. */
  bell: 'vertical' | 'horizontal' | 'end' | 'bar' | 'grip' | 'wide' | 'none';
  /** Una sola mancuerna, en la mano cercana. */
  single?: boolean;
  bench?: boolean;
  /** Banco, silla, pared o máquina: trazos fijos [x1, y1, x2, y2, grosor]. */
  props?: [number, number, number, number, number][];
  /** Extremo fijo del cable de una polea. */
  cable?: P;
  /** Pieza de la máquina que se mueve con los pies. */
  sled?: 'plataforma' | 'rodillo';
  /** 'aguanta': se mantiene la posición final. 'seguido': ritmo continuo, sin pausas. */
  pace?: 'aguanta' | 'seguido';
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
    bell: 'none', pace: 'aguanta', toe: [2, 8],
    a: { hip: [96, 164], lean: 72, hands: [[168, 174], [165, 175]], feet: [[36, 171], [33, 171]] },
    b: { hip: [100, 150.5], lean: 81, hands: [[168, 174], [165, 175]], feet: [[36, 171], [33, 171]] },
  },
  'peso-muerto-rumano': {
    bell: 'horizontal',
    a: { ...stand, hands: [[109, 112], [106, 113]] },
    b: { hip: [80, 118], lean: 72, hands: [[119, 149], [116, 150]], feet: [[103, 180], [97, 180]] },
  },
  'zancada-atras': {
    bell: 'horizontal', lift: [0, 14],
    a: { ...stand, hands: [[102, 114], [98, 114]] },
    b: { hip: [92, 143], lean: 4, hands: [[95, 144], [91, 144]], feet: [[116, 180], [50, 173]] },
  },
  'curl-biceps': {
    bell: 'end', arc: [[138, 90], [135, 91]],
    a: { ...stand, hands: [[105, 114], [102, 114]] },
    b: { ...stand, hands: [[113, 71], [110, 72]] },
  },
  'elevaciones-laterales': {
    front: true, bell: 'end', handPivot: [[116, 70], [84, 70]],
    a: { ...frontStand, hands: [[123, 117], [77, 117]] },
    b: { ...frontStand, hands: [[162, 71], [38, 71]] },
  },
  'extension-triceps': {
    front: true, back: true, bell: 'vertical', single: true,
    a: { ...frontStand, hands: [[104, 22], [96, 22]] },
    b: { ...frontStand, hands: [[104, 62], [96, 62]] },
  },
  'sentadilla-libre': {
    bell: 'none',
    a: { ...stand, hands: [[147, 69], [145, 71]] },
    b: { hip: [80, 148], lean: 25, hands: [[146, 103], [144, 105]], feet: [[103, 180], [97, 180]] },
  },
  'zancada-libre': {
    bell: 'none', lift: [0, 14],
    a: { ...stand, hands: [[104, 108], [100, 109]] },
    b: { hip: [92, 143], lean: 4, hands: [[97, 138], [93, 139]], feet: [[116, 180], [50, 173]] },
  },
  'flexion-inclinada': {
    bell: 'none', toe: [2, 8], props: [[126, 148, 182, 148, 8], [134, 150, 134, 184, 5], [174, 150, 174, 184, 5]],
    a: { hip: [92, 128], lean: 50, hands: [[141, 141], [138, 141]], feet: [[40, 171], [37, 171]] },
    b: { hip: [99, 137], lean: 60, hands: [[141, 141], [138, 141]], feet: [[40, 171], [37, 171]] },
  },
  flexion: {
    bell: 'none', toe: [2, 8], handGap: 27,
    a: { hip: [97, 149], lean: 71, hands: [[143, 179], [140, 179]], feet: [[33, 171], [30, 171]] },
    b: { hip: [100, 163], lean: 86, hands: [[143, 179], [140, 179]], feet: [[33, 171], [30, 171]] },
  },
  'puente-gluteo': {
    bell: 'none',
    a: { hip: [110, 171], lean: -90, hands: [[109, 180], [107, 181]], feet: [[144, 180], [138, 180]] },
    b: { hip: [104, 147], lean: -113, hands: [[109, 180], [107, 181]], feet: [[144, 180], [138, 180]] },
  },
  'elevacion-talones': {
    bell: 'none', toeB: [6, 9], props: [[124, 104, 124, 184, 6], [126, 152, 164, 152, 7], [162, 154, 162, 184, 5]],
    a: { ...stand, hands: [[122, 101], [120, 102]] },
    b: { hip: [102, 104], lean: 0, hands: [[122, 101], [120, 102]], feet: [[103, 170], [97, 170]] },
  },
  superman: {
    bell: 'none', pace: 'aguanta', toe: [-8, 2],
    a: { hip: [94, 172], lean: 90, hands: [[184, 176], [181, 177]], feet: [[28, 177], [25, 177]] },
    b: { hip: [94, 172], lean: 72, hands: [[178, 135], [174, 139]], feet: [[31, 150], [29, 154]] },
  },
  'bird-dog': {
    bell: 'none', pace: 'aguanta', toe: [-8, 3],
    a: { hip: [84, 140], lean: 80, hands: [[130, 178], [126, 178]], feet: [[52, 176], [49, 176]] },
    b: { hip: [84, 140], lean: 80, hands: [[174, 122], [126, 178]], feet: [[52, 176], [18, 132]] },
    c: { hip: [84, 140], lean: 80, hands: [[130, 178], [174, 122]], feet: [[18, 132], [49, 176]] },
  },
  'bicho-muerto': {
    bell: 'none', pace: 'aguanta', handPivot: [[66, 172], [66, 172]],
    a: { hip: [112, 172], lean: -90, hands: [[68, 126], [64, 126]], feet: [[146, 138], [143, 138]] },
    b: { hip: [112, 172], lean: -90, hands: [[22, 160], [64, 126]], feet: [[146, 138], [178, 163]] },
    c: { hip: [112, 172], lean: -90, hands: [[68, 126], [22, 160]], feet: [[178, 163], [143, 138]] },
  },
  'plancha-lateral': {
    bell: 'none', pace: 'aguanta', toe: [2, 8],
    a: { hip: [100, 171], lean: 59, hands: [[140, 101], [165, 175]], feet: [[36, 170], [33, 171]] },
    b: { hip: [100, 150.5], lean: 81, hands: [[146, 97], [165, 175]], feet: [[36, 170], [33, 171]] },
  },
  escaladores: {
    bell: 'none', toe: [2, 8], pace: 'seguido',
    a: { hip: [97, 149], lean: 71, hands: [[143, 179], [140, 179]], feet: [[33, 171], [30, 171]] },
    b: { hip: [97, 146], lean: 73, hands: [[143, 179], [140, 179]], feet: [[94, 163], [30, 171]] },
    c: { hip: [97, 146], lean: 73, hands: [[143, 179], [140, 179]], feet: [[33, 171], [91, 163]] },
  },
  'marcha-rodillas': {
    bell: 'none', pace: 'seguido',
    a: { ...stand, hands: [[107, 110], [97, 111]] },
    b: { ...stand, hands: [[124, 84], [82, 100]], feet: [[101, 180], [118, 139]] },
    c: { ...stand, hands: [[82, 100], [124, 84]], feet: [[120, 139], [99, 180]] },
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
    bell: 'none', pace: 'aguanta', props: [[140, 106, 140, 184, 6], [142, 152, 178, 152, 7], [176, 154, 176, 184, 5]],
    a: { hip: [106, 113], lean: -1, hands: [[137, 102], [100, 113]], feet: [[115, 180], [97, 180]] },
    b: { hip: [106, 113], lean: 1, hands: [[139, 82], [74, 92]], feet: [[115, 180], [97, 180]] },
  },
  'sentadilla-barra': {
    bell: 'bar', single: true, elbowBack: true,
    a: { ...stand, hands: [[91, 67], [89, 67]] },
    b: { hip: [80, 148], lean: 32, hands: [[97, 104], [95, 104]], feet: [[103, 180], [97, 180]] },
  },
  prensa: {
    bell: 'none', sled: 'plataforma', toe: [-6, -6], props: [[30, 108, 64, 156, 8], [64, 160, 92, 160, 8], [78, 162, 78, 184, 6], [118, 139, 178, 79, 6], [178, 79, 178, 184, 6]],
    a: { hip: [74, 149], lean: -45, hands: [[74, 152], [71, 152]], feet: [[100, 123], [98, 121]] },
    b: { hip: [74, 149], lean: -45, hands: [[74, 152], [71, 152]], feet: [[120, 103], [118, 101]] },
  },
  'peso-muerto': {
    bell: 'bar', single: true,
    a: { ...stand, hands: [[107, 113], [105, 113]] },
    b: { hip: [78, 142], lean: 66, hands: [[111, 167], [109, 167]], feet: [[103, 180], [97, 180]] },
  },
  'hip-thrust': {
    bell: 'bar', single: true, props: [[30, 151, 66, 151, 8], [36, 154, 36, 184, 5], [60, 154, 60, 184, 5]],
    a: { hip: [98, 166], lean: -58, hands: [[101, 153], [99, 153]], feet: [[142, 180], [137, 180]] },
    b: { hip: [106, 142], lean: -90, hands: [[106, 131], [104, 131]], feet: [[142, 180], [137, 180]] },
  },
  'curl-femoral': {
    bell: 'none', sled: 'rodillo', toe: [0, 8], toeB: [-8, 0], footPivot: [50, 139], props: [[44, 152, 152, 152, 8], [60, 155, 60, 184, 5], [140, 155, 140, 184, 5]],
    a: { hip: [84, 139], lean: 90, hands: [[142, 170], [139, 170]], feet: [[17, 143], [15, 143]] },
    b: { hip: [84, 139], lean: 90, hands: [[142, 170], [139, 170]], feet: [[57, 106], [54, 106]] },
  },
  'press-banca': {
    bell: 'bar', single: true, props: FLAT_BENCH,
    a: { hip: [112, 139], lean: -90, hands: [[74, 122], [72, 122]], feet: [[148, 180], [142, 180]] },
    b: { hip: [112, 139], lean: -90, hands: [[68, 93], [66, 93]], feet: [[148, 180], [142, 180]] },
  },
  'triceps-polea': {
    bell: 'grip', single: true, props: PULLEY, cable: [122, 16], handPivot: [[99, 91], [97, 91]],
    a: { ...stand, hands: [[120, 80], [118, 81]] },
    b: { ...stand, hands: [[106, 113], [104, 113]] },
  },
  'jalon-pecho': {
    front: true, back: true, bell: 'wide', cable: [100, 16], props: [[36, 14, 36, 184, 6], [164, 14, 164, 184, 6], [36, 14, 164, 14, 6], [78, 157, 122, 157, 8], [100, 160, 100, 184, 7]],
    a: { hip: [100, 142], lean: 0, hands: [[141, 59], [59, 59]], feet: [[119, 180], [81, 180]] },
    b: { hip: [100, 142], lean: 0, hands: [[140, 103], [60, 103]], feet: [[119, 180], [81, 180]] },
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
    front: true, depth: 0.05, hideLegs: true, bell: 'end', handPivot: [[116, 153], [84, 153]], props: [[72, 170, 128, 170, 9], [100, 174, 100, 184, 9]],
    a: { hip: [100, 152], lean: 0, hands: [[160, 142], [40, 142]], feet: [[107, 180], [93, 180]] },
    b: { hip: [100, 152], lean: 0, hands: [[110, 107], [90, 107]], feet: [[107, 180], [93, 180]] },
  },
  pullover: {
    bell: 'end', single: true, arc: [[38, 124], [38, 126]],
    a: { hip: [118, 170], lean: -90, hands: [[76, 123], [74, 124]], feet: [[153, 180], [147, 180]] },
    b: { hip: [118, 170], lean: -90, hands: [[28, 154], [28, 156]], feet: [[153, 180], [147, 180]] },
  },
  pajaros: {
    front: true, depth: 0.3, bell: 'end', handPivot: [[116, 103], [84, 103]],
    a: { hip: [100, 114], lean: 0, hands: [[113, 149], [87, 149]], feet: [[113, 180], [87, 180]] },
    b: { hip: [100, 114], lean: 0, hands: [[161, 94], [39, 94]], feet: [[113, 180], [87, 180]] },
  },
  'curl-martillo': {
    bell: 'vertical', arc: [[138, 90], [135, 91]],
    a: { ...stand, hands: [[105, 114], [102, 114]] },
    b: { ...stand, hands: [[115, 72], [112, 73]] },
  },
  'flexion-cerrada': {
    bell: 'none', toe: [2, 8], handGap: 9,
    a: { hip: [97, 149], lean: 71, hands: [[136, 179], [133, 179]], feet: [[33, 171], [30, 171]] },
    b: { hip: [100, 163], lean: 86, hands: [[136, 179], [133, 179]], feet: [[33, 171], [30, 171]] },
  },
  'flexion-pica': {
    bell: 'none', toe: [2, 8],
    a: { hip: [90, 114], lean: 125, hands: [[152, 180], [149, 180]], feet: [[52, 171], [49, 171]] },
    b: { hip: [102, 129], lean: 128, hands: [[152, 180], [149, 180]], feet: [[52, 171], [49, 171]] },
  },
  'remo-boca-abajo': {
    front: true, back: true, mat: true, bell: 'none',
    a: { hip: [100, 122], lean: 0, hands: [[121, 32], [79, 32]], feet: [[108, 188], [92, 188]] },
    b: { hip: [100, 122], lean: 0, hands: [[135, 76], [65, 76]], feet: [[108, 188], [92, 188]] },
  },
  'sentadilla-bulgara': {
    bell: 'horizontal', toe: [9, 0], props: [[24, 160, 62, 160, 8], [30, 162, 30, 184, 5], [56, 162, 56, 184, 5]],
    a: { hip: [98, 116], lean: 4, hands: [[104, 117], [98, 117]], feet: [[112, 180], [46, 150]] },
    b: { hip: [86, 142], lean: 12, hands: [[98, 144], [92, 144]], feet: [[112, 180], [46, 150]] },
  },
  'extension-cuadriceps': {
    bell: 'none', sled: 'rodillo', toe: [9, 0], toeB: [4, -8], footPivot: [112, 142], props: [[54, 88, 64, 152, 7], [66, 154, 106, 154, 8], [84, 157, 84, 184, 6]],
    a: { hip: [78, 142], lean: -8, hands: [[84, 148], [81, 148]], feet: [[108, 176], [105, 176]] },
    b: { hip: [78, 142], lean: -8, hands: [[84, 148], [81, 148]], feet: [[145, 136], [142, 136]] },
  },
  crunch: {
    bell: 'none',
    a: { hip: [108, 172], lean: -90, hands: [[84, 156], [81, 157]], feet: [[146, 180], [140, 180]] },
    b: { hip: [108, 172], lean: -62, hands: [[88, 146], [85, 147]], feet: [[146, 180], [140, 180]] },
  },
  dominadas: {
    front: true, back: true, bell: 'none', props: [[28, 22, 172, 22, 6], [28, 22, 28, 184, 6], [172, 22, 172, 184, 6]],
    a: { hip: [100, 106], lean: 0, hands: [[140, 22], [60, 22]], feet: [[108, 173], [92, 173]] },
    b: { hip: [100, 79], lean: 0, hands: [[140, 22], [60, 22]], feet: [[108, 146], [92, 146]] },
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
    bell: 'none', lift: [0, 26], props: [[108, 162, 164, 162, 8], [114, 166, 114, 184, 6], [158, 166, 158, 184, 6]],
    a: { hip: [92, 120], lean: 10, hands: [[106, 116], [96, 118]], feet: [[126, 154], [84, 180]] },
    b: { hip: [122, 87], lean: 0, hands: [[126, 88], [119, 88]], feet: [[126, 154], [118, 154]] },
  },
  'puente-una-pierna': {
    bell: 'none',
    a: { hip: [110, 171], lean: -90, hands: [[109, 180], [107, 181]], feet: [[144, 180], [172, 146]] },
    b: { hip: [104, 147], lean: -113, hands: [[109, 180], [107, 181]], feet: [[144, 180], [164, 118]] },
  },
  'elevacion-piernas': {
    bell: 'none', toe: [2, -9], toeB: [-9, -2], footPivot: [112, 172],
    a: { hip: [112, 172], lean: -90, hands: [[109, 180], [107, 181]], feet: [[178, 164], [175, 164]] },
    b: { hip: [112, 172], lean: -90, hands: [[109, 180], [107, 181]], feet: [[122, 106], [119, 106]] },
  },
  'curl-femoral-sentado': {
    bell: 'none', sled: 'rodillo', toe: [4, -8], toeB: [9, 0], footPivot: [112, 142], props: [[54, 88, 64, 152, 7], [66, 154, 106, 154, 8], [84, 157, 84, 184, 6]],
    a: { hip: [78, 142], lean: 6, hands: [[90, 146], [87, 146]], feet: [[145, 136], [142, 136]] },
    b: { hip: [78, 142], lean: 6, hands: [[90, 146], [87, 146]], feet: [[100, 174], [97, 174]] },
  },
  'curl-inclinado': {
    bell: 'end', arc: [[102, 150], [99, 151]], props: [[94, 163, 42, 119, 8], [94, 163, 126, 163, 8], [58, 136, 58, 184, 5], [112, 165, 112, 184, 5]],
    a: { hip: [102, 151], lean: -50, hands: [[69, 168], [66, 168]], feet: [[142, 180], [136, 180]] },
    b: { hip: [102, 151], lean: -50, hands: [[84, 128], [81, 129]], feet: [[142, 180], [136, 180]] },
  },
  'boxeo-aire': {
    bell: 'none', pace: 'seguido',
    a: { hip: [96, 115], lean: 4, hands: [[118, 72], [115, 74]], feet: [[112, 180], [82, 180]] },
    b: { hip: [98, 115], lean: 8, hands: [[150, 70], [115, 74]], feet: [[112, 180], [82, 180]] },
    c: { hip: [98, 115], lean: 8, hands: [[118, 72], [150, 70]], feet: [[112, 180], [82, 180]] },
  },
  'paso-lateral': {
    front: true, bell: 'none', lift: [12, 0], handPivot: [[116, 70], [84, 70]],
    a: { ...frontStand, hands: [[122, 117], [78, 117]], feet: [[107, 180], [93, 180]] },
    b: { hip: [114, 118], lean: 0, hands: [[159, 50], [69, 50]], feet: [[140, 180], [93, 180]] },
    c: { hip: [86, 118], lean: 0, hands: [[131, 50], [41, 50]], feet: [[107, 180], [60, 180]] },
  },
  'saltos-tijera': {
    front: true, bell: 'none', pace: 'seguido', lift: [12, 12], handPivot: [[116, 72], [84, 72]],
    a: { ...frontStand, hands: [[122, 117], [78, 117]], feet: [[106, 180], [94, 180]] },
    b: { hip: [100, 119], lean: 0, hands: [[121, 30], [79, 30]], feet: [[134, 180], [66, 180]] },
  },
  'sentadilla-salto': {
    bell: 'none', pace: 'seguido', toeB: [6, 9], arc: [[122, 128], [120, 129]],
    a: { hip: [82, 144], lean: 28, hands: [[134, 92], [132, 94]], feet: [[103, 180], [97, 180]] },
    b: { hip: [100, 94], lean: 2, hands: [[84, 92], [82, 93]], feet: [[103, 159], [97, 159]] },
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

/** De `a` a `b` girando alrededor de `pivot`, por el lado más corto. */
function swing(a: P, b: P, pivot: P, t: number): P {
  'worklet';
  const from = Math.atan2(a[1] - pivot[1], a[0] - pivot[0]);
  let turn = Math.atan2(b[1] - pivot[1], b[0] - pivot[0]) - from;
  if (turn > Math.PI) turn -= 2 * Math.PI;
  else if (turn < -Math.PI) turn += 2 * Math.PI;
  const r = lerp(Math.hypot(a[0] - pivot[0], a[1] - pivot[1]), Math.hypot(b[0] - pivot[0], b[1] - pivot[1]), t);
  return [pivot[0] + r * Math.cos(from + turn * t), pivot[1] + r * Math.sin(from + turn * t)];
}

/** `phase`: 0 es la posición inicial, 1 la final y -1 la del otro lado. */
function solve(m: Move, phase: number) {
  'worklet';
  const t = Math.abs(phase);
  const to = phase < 0 && m.c ? m.c : m.b;
  const hip: P = [lerp(m.a.hip[0], to.hip[0], t), lerp(m.a.hip[1], to.hip[1], t)];
  const lean = (lerp(m.a.lean, to.lean, t) * Math.PI) / 180;
  const seen = m.depth ?? 1;
  const up: P = [Math.sin(lean) * seen, -Math.cos(lean) * seen];
  const neck: P = [hip[0] + up[0] * TORSO, hip[1] + up[1] * TORSO];
  const head: P = [neck[0] + up[0] * HEAD, neck[1] + up[1] * HEAD];
  const limb = (i: 0 | 1) => {
    const s = m.front ? (i === 0 ? 1 : -1) : 0;
    const a = m.a.hands[i], b = to.hands[i];
    const c = m.arc ? m.arc[i] : ([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as P);
    const k = 1 - t;
    const hand: P = m.handPivot ? swing(a, b, m.handPivot[i], t) : [k * k * a[0] + 2 * k * t * c[0] + t * t * b[0], k * k * a[1] + 2 * k * t * c[1] + t * t * b[1]];
    const shoulder: P = [neck[0] + s * 16, neck[1] + (m.front ? 3 : 0)];
    const arm = joint(shoulder, hand, ARM, ARM, m.front ? -s : m.elbowBack ? 1 : -1);
    const hipSide: P = [hip[0] + s * 7, hip[1]];
    const fa = m.a.feet[i], fb = to.feet[i];
    const foot: P = m.footPivot ? swing(fa, fb, m.footPivot, t) : [lerp(fa[0], fb[0], t), lerp(fa[1], fb[1], t) - (m.lift ? m.lift[phase < 0 ? 1 - i : i] * 4 * t * k : 0)];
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

const SKIN = '#E3B08F', SKIN_FAR = '#B98A6C', SHORTS = '#5F8263', SHORTS_FAR = '#415C45', SHIRT = '#A3CC9B', SHIRT_FAR = '#6E9468', SLEEVE = '#8FBB87', SHOE = '#EEF1E9', HAIR = '#6B4E3D', IRON = '#D3D8CE', IRON_FAR = '#8D948A', GRIP = '#737A70', GEAR = '#6C7467', GHOST = '#2F382C', MAT = '#1E261C';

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

/** `ghost`: todo de un solo color. */
type BodyProps = { m: Move; pose: PoseSource; ghost?: boolean };

function Head({ m, pose, ghost }: BodyProps) {
  // El pelo asoma por detrás: en vista lateral, del lado contrario a la cara.
  const back = m.front ? 0 : 2.5;
  return (
    <>
      <Dot pose={pose} r={11.5} fill={ghost ? GHOST : HAIR} at={(s) => { 'worklet'; const ux = (s.head[0] - s.neck[0]) / HEAD, uy = (s.head[1] - s.neck[1]) / HEAD; if (m.back) return s.head; return [s.head[0] + ux * 2.5 + uy * back, s.head[1] + uy * 2.5 - ux * back]; }} />
      {!m.back && <Dot pose={pose} r={10} fill={ghost ? GHOST : SKIN} at={(s) => { 'worklet'; return s.head; }} />}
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
  if (m.bell === 'wide') return <Stroke pose={pose} width={5} color={IRON} d={(s) => { 'worklet'; const l = s.far.hand, r = s.near.hand; return line([l[0] - 14, l[1] + 5], l) + line(l, r) + line(r, [r[0] + 14, r[1] + 5]); }} />;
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

function Limb({ m, pose, part, far, ghost }: BodyProps & { part: 'arm' | 'leg'; far?: boolean }) {
  const dim = far && !m.front;
  const tone = (near: string, away: string) => (ghost ? GHOST : dim ? away : near);
  const pick = (s: Solved) => {
    'worklet';
    return far ? s.far : s.near;
  };
  if (part === 'arm')
    return (
      <>
        <Stroke pose={pose} width={9} color={tone(SKIN, SKIN_FAR)} d={(s) => { 'worklet'; const l = pick(s); return line(l.shoulder, l.elbow) + line(l.elbow, l.hand); }} />
        <Stroke pose={pose} width={11.5} color={tone(SLEEVE, SHIRT_FAR)} d={(s) => { 'worklet'; const l = pick(s); return line(l.shoulder, [lerp(l.shoulder[0], l.elbow[0], 0.5), lerp(l.shoulder[1], l.elbow[1], 0.5)]); }} />
      </>
    );
  return (
    <>
      <Stroke pose={pose} width={10} color={tone(SKIN, SKIN_FAR)} d={(s) => { 'worklet'; const l = pick(s); return line(l.knee, l.foot); }} />
      <Stroke pose={pose} width={8} color={tone(SHOE, SHOE)} d={(s) => { 'worklet'; const l = pick(s); const dx = m.front ? l.side * 3 : s.toe[0]; return line([l.foot[0], l.foot[1] + 1], [l.foot[0] + dx, l.foot[1] + 1 + s.toe[1]]); }} />
      <Stroke pose={pose} width={14} color={tone(SHORTS, SHORTS_FAR)} d={(s) => { 'worklet'; const l = pick(s); return line(l.hip, [lerp(l.hip[0], l.knee[0], 0.86), lerp(l.hip[1], l.knee[1], 0.86)]); }} />
    </>
  );
}

function Torso({ m, pose, ghost }: BodyProps) {
  const color = ghost ? GHOST : SHIRT;
  return (
    <>
      <Stroke pose={pose} width={8} color={ghost ? GHOST : SKIN_FAR} d={(s) => { 'worklet'; return line(s.neck, s.head); }} />
      {/* Hacia quien mira, lo que se ve son los hombros. */}
      {m.depth !== undefined && <Stroke pose={pose} width={20} color={color} d={(s) => { 'worklet'; return line([s.far.shoulder[0] + 4, s.far.shoulder[1]], [s.near.shoulder[0] - 4, s.near.shoulder[1]]); }} />}
      <Stroke pose={pose} width={m.front ? 26 : 20} color={color} d={(s) => { 'worklet'; const k = 0.12; return line([lerp(s.neck[0], s.hip[0], k), lerp(s.neck[1], s.hip[1], k)], [lerp(s.neck[0], s.hip[0], 0.88), lerp(s.neck[1], s.hip[1], 0.88)]); }} />
    </>
  );
}

/** De dónde parte el movimiento. */
function Ghost({ m }: { m: Move }) {
  const body = { m, pose: { still: solve(m, 0) }, ghost: true };
  return (
    <>
      {!m.hideLegs && <><Limb {...body} part="leg" far /><Limb {...body} part="leg" /></>}
      <Limb {...body} part="arm" far />
      <Torso {...body} />
      <Head {...body} />
      <Limb {...body} part="arm" />
    </>
  );
}

/** Busto visto desde arriba, con la separación de las manos. */
function HandGap({ gap }: { gap: number }) {
  const x = 56, y = 60;
  const arm = (side: 1 | -1) => <><Path d={line([x + side * 15, y], [x + side * gap, y + 17])} stroke={SKIN} strokeWidth={7} strokeLinecap="round" /><Path d={line([x + side * gap, y + 17], [x + side * gap, y + 10])} stroke={SHOE} strokeWidth={8} strokeLinecap="round" /></>;
  return (
    <G>
      <Path d={line([x, y], [x, y + 36])} stroke={SHIRT_FAR} strokeWidth={24} strokeLinecap="round" />
      <Path d={line([x - 13, y], [x + 13, y])} stroke={SHIRT_FAR} strokeWidth={14} strokeLinecap="round" />
      {arm(1)}{arm(-1)}
      <Circle cx={x} cy={y - 14} r={10} fill={HAIR} />
    </G>
  );
}

function Drawing({ m, pose }: { m: Move; pose: PoseSource }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 200 200">
      {m.mat ? <Rect x={42} y={6} width={116} height={192} rx={16} fill={MAT} /> : <Rect x={14} y={186} width={172} height={4} rx={2} fill={C.sage} opacity={0.4} />}
      {m.handGap && <HandGap gap={m.handGap} />}
      <Ghost m={m} />
      {m.bench && <G><Rect x={126} y={143} width={56} height={9} rx={4} fill="#C9B79A" /><Rect x={132} y={150} width={6} height={36} rx={2} fill="#B5A182" /><Rect x={170} y={150} width={6} height={36} rx={2} fill="#B5A182" /></G>}
      {m.props?.map(([x1, y1, x2, y2, w], i) => <Path key={i} d={line([x1, y1], [x2, y2])} stroke={GEAR} strokeWidth={w} strokeLinecap="round" />)}
      {m.cable && <Stroke pose={pose} width={2} color={IRON_FAR} d={(s) => { 'worklet'; const h = s.near.hand; return line(m.front ? [(h[0] + s.far.hand[0]) / 2, h[1]] : h, m.cable!); }} />}
      {m.sled === 'plataforma' && <Stroke pose={pose} width={7} color={IRON_FAR} d={(s) => { 'worklet'; const f = s.near.foot; return line([f[0] - 10, f[1] - 24], [f[0] + 24, f[1] + 10]); }} />}
      {!m.single && !m.front && <Bell m={m} pose={pose} far />}
      {!m.front && <Limb m={m} pose={pose} part="arm" far />}
      {!m.hideLegs && <><Limb m={m} pose={pose} part="leg" far /><Limb m={m} pose={pose} part="leg" /></>}
      {m.bell === 'wide' && <Bell m={m} pose={pose} />}
      <Torso m={m} pose={pose} />
      <Head m={m} pose={pose} />
      {m.sled === 'rodillo' && <Dot pose={pose} r={7} fill={IRON} at={(s) => { 'worklet'; return [s.near.foot[0] + 5, s.near.foot[1] - 9]; }} />}
      {m.front && !m.single && m.bell !== 'wide' && <Bell m={m} pose={pose} far />}
      {m.front && <Limb m={m} pose={pose} part="arm" far />}
      {m.bell !== 'wide' && <Bell m={m} pose={pose} />}
      <Limb m={m} pose={pose} part="arm" />
      {/* En las miniaturas no se leería. */}
      {'live' in pose && (m.mat || m.handGap) && <Text x={m.mat ? 100 : 56} y={m.mat ? 21 : 27} fontSize={11} fontFamily="sans-serif" textAnchor="middle" fill={C.muted}>Desde arriba</Text>}
    </Svg>
  );
}

/** Milisegundos: lo que tarda en moverse y lo que espera al inicio y al final, para que se distingan las dos posiciones. */
const PACE = { normal: { move: 1000, start: 350, end: 550 }, aguanta: { move: 1000, start: 500, end: 1600 }, seguido: { move: 360, start: 0, end: 0 } };

function Moving({ m }: { m: Move }) {
  const t = useSharedValue(0);
  // Una sola solución por fotograma, compartida por todos los trazos.
  const live = useDerivedValue(() => solve(m, t.get()));
  useEffect(() => {
    const { move, start, end } = PACE[m.pace ?? 'normal'];
    const go = (to: number) => withDelay(to === 0 ? end : start, withTiming(to, { duration: move, easing: Easing.inOut(Easing.cubic) }));
    t.set(withRepeat(m.c ? withSequence(go(1), go(0), go(-1), go(0)) : withSequence(go(1), go(0)), -1));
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
