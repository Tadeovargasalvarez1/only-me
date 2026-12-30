import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, Platform, useWindowDimensions, View } from 'react-native';
import Animated, { Extrapolation, FadeIn, FadeOut, interpolate, LinearTransition, scrollTo, useAnimatedReaction, useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import { Figure } from '@/components/Figure';
import { HiitClock } from '@/components/HiitClock';
import { Icon } from '@/components/Icon';
import { Rings, Roll } from '@/components/motion';
import { StopSigns } from '@/components/safety';
import { C, EASE_OUT, S } from '@/components/theme';
import { KeepAwake, RestTimer, SetLogger, Technique, useNow } from '@/components/training';
import { attempt, Bar, Button, Card, confirm, haptic, IconButton, ListRow, Press, Row, Screen, Stepper, T } from '@/components/ui';
import { clock } from '@/lib/dates';
import { activeSession, adaptSession, cancelSession, finishSession, hiitRun, lastHiitAt, setsOf, skipToday, startSession, useDb, useProfile, useToday, type Session } from '@/lib/db';
import { exerciseById, repsLabel, type Exercise, type StrengthId } from '@/lib/exercises';
import { DEVICE } from '@/lib/device';
import { HIIT_REST_MS, hiitExercises, hiitMinutes, runMinutes, usesHiit } from '@/lib/hiit';
import type { Rest } from '@/lib/live';
import { askPermission, permissionState, syncReminders } from '@/lib/notifications';
import { planFor, routineMinutes, sessionMinutes, sessionTitle, type SessionKind } from '@/lib/plan';
import { isStrength, strengthTitle } from '@/lib/programs';
import { sessionPlan, setCurrent, setRest, startRest, syncLive, takeJump, useRest } from '@/lib/workout';

/** Android muestra la sesión en la pantalla de bloqueo si se le da permiso. Sin él, todo lo demás funciona igual. */
async function allowLive() {
  if (Platform.OS !== 'android' || (await permissionState()) !== 'sin-preguntar') return;
  await askPermission();
  syncLive(true);
}

const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

function closeSession(s: Session, minutes?: number) {
  if (!attempt(() => finishSession(s.id, minutes))) return;
  haptic.success();
  void syncReminders();
  router.replace(`/historial/${s.id}?nuevo=1`);
}

export default function SessionScreen() {
  const params = useLocalSearchParams<{ kind?: string; ejercicio?: string }>();
  const p = useProfile();
  const today = useToday();
  const active = useDb(activeSession);
  const planned = planFor(today, p).kind;
  const kind: SessionKind = params.kind === 'caminata' || isStrength(params.kind) || (params.kind === 'hiit' && usesHiit(p)) ? params.kind : planned === 'descanso' ? 'A' : planned;
  if (!active) return <CheckIn kind={kind} />;
  return (
    <>
      {(p.prefs.keepAwake || active.kind === 'hiit') && <KeepAwake />}
      {active.kind === 'caminata' ? <Walk key={active.id} session={active} /> : active.kind === 'hiit' ? <Hiit key={active.id} session={active} /> : <Strength key={active.id} session={active} routine={active.kind} startAt={params.ejercicio} />}
    </>
  );
}

/** Antes de empezar: cómo se siente. Permite adaptar la sesión o dejarla para otro día. */
function CheckIn({ kind }: { kind: SessionKind }) {
  const p = useProfile();
  const [unwell, setUnwell] = useState(false);
  const options = isStrength(kind)
    ? { full: `Sesión completa, ${routineMinutes(kind, p)} min`, soft: `Una serie menos por ejercicio, ${routineMinutes(kind, p, true)} min` }
    : kind === 'hiit'
      ? { full: `Versión ${p.hiit.variant}, ${hiitMinutes(p.hiit.variant)} min`, soft: `Una vuelta menos, ${hiitMinutes(p.hiit.variant, true)} min` }
      : { full: 'Caminata completa', soft: 'Camina menos tiempo y más lento' };
  const tooSoon = useDb(() => kind === 'hiit' && Date.now() - (lastHiitAt() ?? 0) < HIIT_REST_MS, [kind]);
  const start = (adapted: boolean) => {
    if (!attempt(() => void startSession(kind, adapted))) return;
    haptic.light();
    if (kind !== 'caminata') allowLive().catch(() => {});
  };
  const skip = () => {
    if (!attempt(() => skipToday(kind))) return;
    void syncReminders();
    leave();
  };
  return (
    <Screen top footer={unwell ? <><Button label="Dejarla para otro día" onPress={skip} /><Button tone="plain" label="Volver" onPress={() => setUnwell(false)} /></> : undefined}>
      <Row style={{ justifyContent: 'flex-end' }}><IconButton icon="close" label="Cerrar" onPress={leave} /></Row>
      {unwell ? (
        <>
          <T v="title">Hoy no entrenes</T>
          <T color={C.muted}>Con síntomas importantes, descansar es la decisión correcta. No pierdes tu progreso por parar un día.</T>
          <StopSigns />
        </>
      ) : (
        <>
          <T color={C.muted}>{sessionTitle(kind)}</T>
          <T v="title">¿Cómo te sientes ahora?</T>
          <Card style={{ paddingVertical: 4, marginTop: 8 }}>
            <ListRow icon="play" title="Bien, vamos" detail={options.full} onPress={() => start(false)} />
            <ListRow icon="heart" iconBg={C.claySoft} iconColor={C.clay} title="Con poca energía" detail={options.soft} onPress={() => start(true)} />
            <ListRow icon="warning" iconBg={C.dangerSoft} iconColor={C.danger} title="Me siento mal" detail="Mareos, vómitos, dolor u otro síntoma" last onPress={() => setUnwell(true)} />
          </Card>
          {tooSoon && <Card style={{ backgroundColor: C.claySoft }}><T v="strong" color={C.clay}>Hiciste HIIT hace menos de 48 horas</T><T v="small">Tu cuerpo aún se recupera. Hoy te conviene más caminar.</T><Button tone="plain" icon="walk" label="Cambiar por una caminata" onPress={() => router.setParams({ kind: 'caminata' })} /></Card>}
          {kind === 'hiit' && <T v="small" color={C.muted}>Harás: {hiitExercises(p.hiit).map((id) => exerciseById(id)!.name.toLowerCase()).join(', ')}. Incluye 3 minutos de calentamiento. Ten cerca {p.hiit.variant !== 'suave' ? 'una mesa o un banco firme' : p.hiit.joints ? 'una pared y una colchoneta' : 'una pared y una silla firme'}.</T>}
          {isStrength(kind) && <T v="small" color={C.muted}>Calienta 5 minutos antes: marcha en el lugar, círculos de brazos y sentadillas sin peso.{p.place === 'gym' && ' Haz también una o dos series ligeras de los ejercicios con barra o máquina.'}</T>}
        </>
      )}
    </Screen>
  );
}

function SessionMenu({ session, onClose, onFinish }: { session: Session; onClose: () => void; onFinish: () => void }) {
  const cancel = () =>
    confirm('¿Cancelar la sesión?', `${isStrength(session.kind) ? 'Se conservan las series que ya registraste, pero la' : 'La'} sesión no contará como completada.`, 'Cancelar sesión', () => {
      if (!attempt(() => cancelSession(session.id))) return;
      void syncReminders();
      leave();
    });
  return (
    <Screen top footer={<Button label="Volver a la sesión" onPress={onClose} />}>
      <T v="title">Sesión en pausa</T>
      <Card style={{ paddingVertical: 4 }}>
        <ListRow icon="check" title="Terminar ahora" detail="Guarda lo que hiciste como completado" onPress={onFinish} />
        {!session.adapted && session.kind !== 'hiit' && <ListRow icon="heart" iconBg={C.claySoft} iconColor={C.clay} title="Hacerla más suave" detail={session.kind === 'caminata' ? 'Baja el ritmo y acorta el tiempo' : 'Quita una serie por ejercicio'} onPress={() => attempt(() => adaptSession(session.id)) && onClose()} />}
        <ListRow icon="timer" title="Salir y continuar después" detail="La encontrarás en la pantalla Hoy" onPress={leave} />
        <ListRow icon="close" iconBg={C.dangerSoft} iconColor={C.danger} title="Cancelar la sesión" detail="Si no te sientes bien, para aquí" last onPress={cancel} />
      </Card>
      <StopSigns />
    </Screen>
  );
}

const Elapsed = ({ since }: { since: number }) => <T v="strong" color={C.muted} style={{ fontVariant: ['tabular-nums'] }} accessibilityLabel="Tiempo de sesión">{clock((useNow() - since) / 1000)}</T>;

/** Una página del entrenamiento. Al deslizar, la ilustración acompaña al dedo. */
function ExercisePage({ session, exercise: e, sets, page, x, width, active }: { session: Session; exercise: Exercise; sets: number; page: number; x: SharedValue<number>; width: number; active: boolean }) {
  const [technique, setTechnique] = useState(false);
  const hero = useAnimatedStyle(() => {
    const away = Math.abs(x.get() / width - page);
    return { opacity: interpolate(away, [0, 0.7], [1, 0.15], Extrapolation.CLAMP), transform: [{ scale: interpolate(away, [0, 1], [1, 0.82], Extrapolation.CLAMP) }] };
  });
  // En la web, el paginador mete cada página en otra caja: sin flex crece con su contenido y no se puede deslizar.
  return (
    <View style={[{ width }, Platform.OS === 'web' && { flex: 1 }]} accessibilityElementsHidden={!active} importantForAccessibility={active ? 'auto' : 'no-hide-descendants'}>
      <Screen still bottom={24}>
        <Animated.View style={[{ alignItems: 'center' }, hero]}><Figure id={e.id} size={168} animated={active} label={`Demostración de ${e.name}`} /></Animated.View>
        <View style={{ gap: 3, alignItems: 'center', marginBottom: 6 }}>
          <T v="title" style={{ textAlign: 'center' }}>{e.name}</T>
          <T v="strong" color={C.accent}>{sets} series × {repsLabel(e)}</T>
          <T v="small" color={C.muted} style={{ textAlign: 'center' }}>{e.muscles}</T>
        </View>
        <SetLogger session={session} exercise={e} />
        <Animated.View layout={LinearTransition.duration(260).easing(EASE_OUT)}>
          <Card>
            <Press onPress={() => setTechnique(!technique)} accessibilityState={{ expanded: technique }} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 36 }}><T v="strong" style={{ flex: 1 }}>Técnica y errores frecuentes</T><Icon name={technique ? 'up' : 'down'} size={16} color={C.muted} /></Press>
            {technique && <Animated.View entering={FadeIn.duration(240)} exiting={FadeOut.duration(120)} style={{ paddingTop: 8 }}><Technique exercise={e} /></Animated.View>}
          </Card>
        </Animated.View>
      </Screen>
    </View>
  );
}

/** iPhone: pide el aviso de fin de descanso. Con la app a la vista lo retira 5 segundos antes, para no avisar dos veces. */
function useRestAlert(rest: Rest | null) {
  const on = useProfile().prefs.restAlert && Platform.OS === 'web';
  useEffect(() => {
    if (!on) return;
    void syncReminders();
    if (!rest || rest.muted) return;
    const id = setTimeout(() => document.visibilityState === 'visible' && setRest({ ...rest, muted: true }), rest.endsAt - Date.now() - 5000);
    return () => clearTimeout(id);
  }, [on, rest]);
}

function Strength({ session, routine, startAt }: { session: Session; routine: StrengthId; startAt?: string }) {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const plan = useDb(() => sessionPlan(session), [session]);
  const list = plan.map((x) => x.exercise);
  const sets = useDb(() => setsOf(session.id), [session.id]);
  const goal = (i: number) => plan[i].sets;
  const count = (i: number) => sets.filter((s) => s.exercise_id === list[i].id).length;
  const [index, setIndex] = useState(() => {
    const asked = list.findIndex((e) => e.id === startAt);
    const pending = list.findIndex((_, i) => count(i) < goal(i));
    return asked >= 0 ? asked : Math.max(0, pending);
  });
  const rest = useRest(session);
  useRestAlert(rest);
  const [menu, setMenu] = useState(false);
  const pager = useAnimatedRef<Animated.ScrollView>();
  const x = useSharedValue(index * width);
  const onScroll = useAnimatedScrollHandler((e) => x.set(e.contentOffset.x));
  // React solo se entera al cruzar la mitad de una página, no en cada fotograma.
  useAnimatedReaction(() => Math.round(x.get() / width), (now, before) => {
    if (before !== null && now !== before) scheduleOnRN(setIndex, now);
  });
  const shown = list[index].id;
  useEffect(() => setCurrent(shown), [shown]);
  // Si se marcaron series con el teléfono bloqueado, al volver se abre el ejercicio que toca.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      const to = state === 'active' ? takeJump(session) : undefined;
      if (to) pager.current?.scrollTo({ x: list.findIndex((e) => e.id === to) * width, animated: false });
    });
    return () => sub.remove();
  }, [session, list, width, pager]);
  const isLast = index === list.length - 1;
  const ready = count(index) >= goal(index);
  const totalSets = list.reduce((n, _, i) => n + goal(i), 0);
  const doneSets = list.reduce((n, _, i) => n + Math.min(goal(i), count(i)), 0);

  const finish = () => {
    if (sets.length === 0) return confirm('No registraste ninguna serie', 'Puedes cancelar la sesión o volver y marcar tus series.', 'Cancelar sesión', () => { if (attempt(() => cancelSession(session.id))) { void syncReminders(); leave(); } });
    if (doneSets < totalSets) return confirm('¿Terminar ahora?', `Completaste ${doneSets} de ${totalSets} series. Se guardará lo que hiciste.`, 'Terminar', () => closeSession(session));
    closeSession(session);
  };
  const go = (i: number) => {
    haptic.tick();
    scheduleOnUI((to: number) => { 'worklet'; scrollTo(pager, to, 0, true); }, i * width);
  };
  if (menu) return <SessionMenu session={session} onClose={() => setMenu(false)} onFinish={finish} />;

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: S.page, paddingBottom: 6, gap: 12 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <View><T v="strong">{strengthTitle(routine)}{session.adapted ? ', versión suave' : ''}</T><Roll value={doneSets}><T v="small" color={C.muted}>{doneSets} de {totalSets} series</T></Roll></View>
          <Row><Elapsed since={session.started_at} /><IconButton icon="close" bg={C.raised} label="Pausar o salir de la sesión" onPress={() => setMenu(true)} /></Row>
        </Row>
        <Row style={{ gap: 6 }}>
          {list.map((e, i) => (
            <Press key={e.id} style={{ flex: 1 }} onPress={() => go(i)} hitSlop={14} accessibilityLabel={`Ir a ${e.name}`} accessibilityState={{ selected: i === index }}>
              <Bar value={count(i) / goal(i)} height={6} color={C.accent} track={i === index ? '#4A5246' : C.raised} label={e.name} />
            </Press>
          ))}
        </Row>
      </View>
      <Animated.ScrollView ref={pager} horizontal pagingEnabled bounces={false} showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" onScroll={onScroll} scrollEventThrottle={16} contentOffset={{ x: index * width, y: 0 }} onLayout={() => index > 0 && x.get() === index * width && pager.current?.scrollTo({ x: index * width, animated: false })} style={{ flex: 1 }}>
        {list.map((e, i) => <ExercisePage key={e.id} session={session} exercise={e} sets={goal(i)} page={i} x={x} width={width} active={i === index} />)}
      </Animated.ScrollView>
      <View style={{ paddingHorizontal: S.page, paddingTop: 10, paddingBottom: Math.max(insets.bottom, 16) }}>
        {rest ? (
          <RestTimer rest={rest} onChange={setRest} onNext={ready && !isLast ? () => go(index + 1) : undefined} />
        ) : (
          <Animated.View entering={FadeIn.duration(200)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 68 }}>
          <IconButton icon="timer" size={54} bg={C.raised} color={C.accent} label={`Descansar ${list[index].restSec} segundos`} onPress={() => startRest(session, list[index].restSec)} />
          <View style={{ flex: 1 }}>{isLast ? <Button icon="flag" label="Terminar" accessibilityLabel="Terminar entrenamiento" tone={ready ? 'primary' : 'soft'} onPress={finish} /> : <Button label="Siguiente ejercicio" accessibilityLabel={`Siguiente: ${list[index + 1].name}`} tone={ready ? 'primary' : 'soft'} onPress={() => go(index + 1)} />}</View>
          </Animated.View>
        )}
      </View>
    </View>
  );
}

function Hiit({ session }: { session: Session }) {
  const [menu, setMenu] = useState(false);
  const finish = () => closeSession(session, runMinutes(hiitRun(session), Date.now()));
  if (menu) return <SessionMenu session={session} onClose={() => setMenu(false)} onFinish={finish} />;
  return <HiitClock session={session} onMenu={() => setMenu(true)} onFinish={finish} />;
}

function Walk({ session }: { session: Session }) {
  const p = useProfile();
  const now = useNow();
  const [menu, setMenu] = useState(false);
  const [minutes, setMinutes] = useState<number | null>(null);
  const plan = planFor(session.date, p);
  const [min, max] = session.adapted ? [10, 15] : plan.kind === 'caminata' ? plan.minutes : [20, 30];
  const elapsed = (now - session.started_at) / 1000;
  const stop = () => {
    setMenu(false);
    setMinutes(Math.min(300, sessionMinutes(session.started_at, null, Date.now())));
  };
  if (menu) return <SessionMenu session={session} onClose={() => setMenu(false)} onFinish={stop} />;
  if (minutes !== null)
    return (
      <Screen top footer={<><Button label="Guardar caminata" onPress={() => closeSession(session, minutes)} /><Button tone="plain" label="Seguir caminando" onPress={() => setMinutes(null)} /></>}>
        <T v="title">¿Cuánto caminaste?</T>
        <T color={C.muted}>Ajusta los minutos si hiciste una pausa o empezaste antes.</T>
        <Card style={{ alignItems: 'center', paddingVertical: 30 }}><Stepper label="minutos" value={minutes} onChange={setMinutes} step={1} min={1} max={300} format={(n) => `${n} min`} /></Card>
      </Screen>
    );
  return (
    <Screen top footer={<Button icon="flag" label="Terminar caminata" onPress={stop} />}>
      <Row style={{ justifyContent: 'space-between' }}><T v="strong">Caminata</T><IconButton icon="close" label="Pausar o salir de la caminata" onPress={() => setMenu(true)} /></Row>
      <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 28 }}>
        <Rings size={272} width={18} rings={[{ value: elapsed / 60 / min, color: C.accent, track: C.sageSoft }]} />
        <View style={{ position: 'absolute', alignItems: 'center', gap: 4 }}>
          <Icon name="walk" size={38} color={C.accent} />
          <T v="hero" accessibilityRole="timer">{clock(elapsed)}</T>
          <T color={C.muted}>Meta: {min}-{max} min</T>
        </View>
      </View>
      <T v="small" color={C.muted} style={{ textAlign: 'center' }}>{elapsed / 60 >= min ? 'Llegaste a la meta. Sigue solo si te apetece.' : `Puedes bloquear el ${DEVICE}: el tiempo sigue contando.`}</T>
    </Screen>
  );
}
