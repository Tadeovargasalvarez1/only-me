import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedProps, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';
import { daysBetween, shortDate } from '@/lib/dates';
import { fmt } from '@/lib/profile';
import type { Point } from '@/lib/progress';
import { T } from './ui';
import { C, EASE_OUT } from './theme';

const H = 190, PAD = 16;
const APath = Animated.createAnimatedComponent(Path);

/** Traza la línea de izquierda a derecha y luego deja ver el área. */
function Trace({ d, area, length }: { d: string; area?: string; length: number }) {
  const p = useSharedValue(0);
  const a = useSharedValue(0);
  useEffect(() => {
    p.set(withTiming(1, { duration: 800, easing: EASE_OUT }));
    a.set(withDelay(350, withTiming(1, { duration: 450 })));
  }, [p, a]);
  const line = useAnimatedProps(() => ({ strokeDashoffset: length * (1 - p.get()) }));
  const fill = useAnimatedProps(() => ({ fillOpacity: a.get() }));
  return (
    <>
      {area && <APath animatedProps={fill} d={area} fill="url(#area)" />}
      <APath animatedProps={line} d={d} stroke={C.accent} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={[length, length]} />
    </>
  );
}

/** Serie única en el tiempo. `goal` dibuja la línea del objetivo. */
export function LineChart({ points, unit, goal, label }: { points: Point[]; unit: string; goal?: number; label: string }) {
  const [w, setW] = useState(0);
  const values = points.map((p) => p.value).concat(goal ?? []);
  const lo = Math.min(...values), hi = Math.max(...values);
  const range = hi - lo || 1;
  const first = points[0], last = points[points.length - 1];
  const span = daysBetween(first.date, last.date) || 1;
  const x = (p: Point) => (points.length === 1 ? w / 2 : PAD + (daysBetween(first.date, p.date) / span) * (w - PAD * 2));
  const y = (v: number) => (hi === lo ? H / 2 : PAD + ((hi - v) / range) * (H - PAD * 2));
  // Curva con tangentes horizontales: suave y sin inventar picos entre registros.
  const path = points.map((p, i) => {
    if (i === 0) return `M${x(p)} ${y(p.value)}`;
    const q = points[i - 1], mid = (x(q) + x(p)) / 2;
    return `C${mid} ${y(q.value)} ${mid} ${y(p.value)} ${x(p)} ${y(p.value)}`;
  }).join('');
  const length = points.slice(1).reduce((n, p, i) => n + Math.abs(x(p) - x(points[i])) + Math.abs(y(p.value) - y(points[i].value)), 1);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`${label}. De ${fmt(first.value)} a ${fmt(last.value)} ${unit}, ${points.length} registros.`} onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ gap: 6 }}>
      <View style={{ height: H }}>
        {w > 0 && (
          <Svg width={w} height={H}>
            <Defs><LinearGradient id="area" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={C.sage} stopOpacity={0.38} /><Stop offset="1" stopColor={C.sage} stopOpacity={0} /></LinearGradient></Defs>
            {goal !== undefined && <Line x1={0} x2={w} y1={y(goal)} y2={y(goal)} stroke={C.clay} strokeWidth={1.5} strokeDasharray="5 5" />}
            {points.length > 1 && <Trace d={path} area={`${path}L${x(last)} ${H}L${x(first)} ${H}Z`} length={length} />}
            {(points.length <= 14 ? points : [last]).map((p) => <Circle key={p.date} cx={x(p)} cy={y(p.value)} r={p === last ? 6 : 3} fill={p === last ? C.accent : C.card} stroke={C.accent} strokeWidth={2} />)}
          </Svg>
        )}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: 12 }}>
        <T v="small" color={C.muted}>{shortDate(first.date)} · {fmt(first.value)} {unit}</T>
        {points.length > 1 && <T v="small" color={C.muted}>{shortDate(last.date)} · {fmt(last.value)} {unit}</T>}
      </View>
      {goal !== undefined && <T v="small" color={C.clay}>Línea punteada: objetivo de {fmt(goal)} {unit}</T>}
    </View>
  );
}
