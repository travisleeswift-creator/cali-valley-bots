/* Landing screen — the same hero as the web app, rebuilt natively:
   a breathing sunset sky, the valley ridge with its circuit trace, the eleven
   workers as floating cards, and one way in. */
import { useEffect, useMemo } from "react";
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import Animated, {
  Easing, FadeInDown, ReduceMotion, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from "react-native-svg";
import { EMPLOYEES, SHORT_ROLE, first, type Emp } from "../lib/core";
import { useStore } from "../lib/store";
import { Avatar, Icon, Wordmark } from "../ui/brand";
import { Press } from "../ui/kit";
import { C, F, alpha } from "../ui/theme";

const AnimatedPath = Animated.createAnimatedComponent(Path);
const loop = (to: number, duration: number) => withRepeat(withTiming(to, { duration, easing: Easing.inOut(Easing.sin) }), -1, true);

/* the valley, on a 1440 × 320 grid — scaled to the screen so strokes and dashes stay true */
const FAR: [number, number][] = [[0, 214], [120, 150], [218, 196], [340, 110], [452, 180], [560, 128], [690, 206], [812, 96], [930, 172], [1040, 124], [1168, 198], [1290, 132], [1440, 190]];
const NEAR: [number, number][] = [[0, 262], [96, 214], [190, 244], [318, 176], [420, 232], [548, 190], [660, 250], [792, 168], [900, 228], [1024, 196], [1150, 252], [1284, 204], [1440, 246]];
const NODES: [number, number][] = [[318, 176], [792, 168], [1284, 204]];

function Sky() {
  const { width, height } = useWindowDimensions();
  const reduced = useReducedMotion();
  const t = useSharedValue(0);      // slow dusk drift
  const sun = useSharedValue(0);    // sun breathing
  const sig = useSharedValue(0);    // signal running the ridge
  useEffect(() => {
    if (reduced) return;
    t.value = loop(1, 9000);
    sun.value = loop(1, 4500);
    sig.value = withRepeat(withTiming(1, { duration: 7000, easing: Easing.linear }), -1, false);
  }, [reduced, t, sun, sig]);

  /* phones show the left half of the valley, so the peaks keep their shape instead of bunching up */
  const span = width < 700 ? 760 : 1440;
  const ridgeH = Math.max(170, height * (width < 700 ? 0.26 : 0.34));
  const sx = width / span, sy = ridgeH / 320;
  const { far, near, trace, len } = useMemo(() => {
    const line = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${(x * sx).toFixed(1)} ${(y * sy).toFixed(1)}`).join(" ");
    const close = ` L${(1440 * sx).toFixed(1)} ${ridgeH} L0 ${ridgeH} Z`;
    let l = 0;
    for (let i = 1; i < NEAR.length && NEAR[i - 1][0] < span; i++) l += Math.hypot((NEAR[i][0] - NEAR[i - 1][0]) * sx, (NEAR[i][1] - NEAR[i - 1][1]) * sy);
    return { far: line(FAR) + close, near: line(NEAR) + close, trace: line(NEAR), len: l };
  }, [sx, sy, span, ridgeH]);

  const duskStyle = useAnimatedStyle(() => ({ opacity: 0.25 + 0.75 * t.value }));
  const sunStyle = useAnimatedStyle(() => ({ transform: [{ translateY: 8 - 16 * sun.value }, { scale: 0.97 + 0.06 * sun.value }] }));
  const sigProps = useAnimatedProps(() => ({ strokeDashoffset: len * 1.06 * (1 - sig.value) }));
  const sunSize = Math.min(width * 0.78, height * 0.42);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient style={StyleSheet.absoluteFill} locations={[0, 0.26, 0.46, 0.6, 0.72, 0.82, 0.92]}
        colors={["#050817", "#0A0F2E", "#19154C", "#44215F", "#93375F", "#E0654F", "#F4A657"]} />
      <Animated.View style={[StyleSheet.absoluteFill, duskStyle]}>
        <LinearGradient style={StyleSheet.absoluteFill} locations={[0, 0.34, 0.56, 0.72, 0.84, 0.94]}
          colors={["#050817", "#0B1030", "#1B1750", "#4A2466", "#A63F62", "#F2785C"]} />
      </Animated.View>
      <Animated.View style={[{ position: "absolute", left: (width - sunSize) / 2, bottom: ridgeH * 0.3, width: sunSize, height: sunSize }, sunStyle]}>
        <Svg width={sunSize} height={sunSize} viewBox="0 0 100 100">
          <Defs>
            <RadialGradient id="sun" cx="50" cy="50" r="50" gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor="#FFF4CF" /><Stop offset="0.24" stopColor="#FFDF98" /><Stop offset="0.44" stopColor="#F7BE68" />
              <Stop offset="0.6" stopColor="#F4965C" stopOpacity={0.72} /><Stop offset="0.78" stopColor="#F08060" stopOpacity={0.22} /><Stop offset="1" stopColor="#F08060" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx="50" cy="50" r="50" fill="url(#sun)" />
        </Svg>
      </Animated.View>
      <Svg style={{ position: "absolute", left: 0, bottom: 0 }} width={width} height={ridgeH}>
        <Path d={far} fill="#141B45" opacity={0.78} />
        <Path d={near} fill="#0A0F28" />
        <Path d={trace} fill="none" stroke={C.teal} strokeOpacity={0.5} strokeWidth={2} strokeLinejoin="round" />
        {!reduced && <AnimatedPath d={trace} fill="none" stroke={C.gold2} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={[len * 0.06, len]} animatedProps={sigProps} />}
        {NODES.filter(([x]) => x < span).map(([x, y]) => <Circle key={x} cx={x * sx} cy={y * sy} r={8} fill={C.teal} opacity={0.22} />)}
        {NODES.filter(([x]) => x < span).map(([x, y]) => <Circle key={`c${x}`} cx={x * sx} cy={y * sy} r={4} fill={C.teal} />)}
      </Svg>
    </View>
  );
}

function FloatCard({ emp, index }: { emp: Emp; index: number }) {
  const reduced = useReducedMotion();
  const y = useSharedValue(0);
  const rot = ((index * 53) % 5) - 2;
  useEffect(() => {
    if (reduced) return;
    y.value = withDelay((index * 370) % 2600, loop(1, 3250));
  }, [reduced, index, y]);
  const anim = useAnimatedStyle(() => ({ transform: [{ translateY: 5 - 12 * y.value }, { rotate: `${-rot + 2 * rot * y.value}deg` }] }));
  return (
    <Animated.View entering={FadeInDown.duration(500).delay(420 + index * 45).reduceMotion(ReduceMotion.System)}>
      <Animated.View style={[st.float, { borderColor: alpha(emp.accent, 0.4) }, anim]}>
        <Avatar emp={emp} size={34} />
        <View>
          <Text style={st.fcName}>{first(emp.name)}</Text>
          <Text style={[st.fcRole, { color: alpha(emp.accent, 0.95) }]}>{SHORT_ROLE[emp.id]}</Text>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

export default function Landing() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { P, data, ready } = useStore();
  const records = Object.values(data.projects).reduce((n, p) => n + p.records.length, 0);
  const rise = (i: number) => FadeInDown.duration(650).delay(i * 80).reduceMotion(ReduceMotion.System);
  return (
    <View style={{ flex: 1, backgroundColor: "#050817" }}>
      <Sky />
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", alignItems: "center", paddingTop: insets.top + 26, paddingBottom: insets.bottom + 26, paddingHorizontal: 18 }} showsVerticalScrollIndicator={false}>
        <Animated.View entering={rise(0)}><Wordmark size={46} /></Animated.View>
        <Animated.View entering={rise(1)} style={{ marginTop: 30 }}>
          <Text style={st.h1}>Your elite{"\n"}build team,</Text>
          <Text style={[st.h1, { color: C.gold }]}>on any app</Text>
        </Animated.View>
        <Animated.Text entering={rise(2)} style={st.p}>
          Eleven senior specialists who hand work to each other on their own and file every decision as a record you keep.
        </Animated.Text>
        <Animated.View entering={rise(3)} style={{ marginTop: 24 }}>
          <Press onPress={() => router.replace("/team")} disabled={!ready} label="Enter the console" style={st.cta}>
            <LinearGradient colors={["#FFE7AE", C.gold, "#EE9A4B"]} locations={[0, 0.55, 1]} style={st.ctaFill}>
              <Text style={st.ctaText}>Enter the console</Text>
              <Icon name="arrow" color={C.onGold} size={19} weight={2.2} />
            </LinearGradient>
          </Press>
        </Animated.View>
        <Animated.Text entering={rise(4)} style={st.meta}>
          Working on <Text style={{ color: "#fff", fontFamily: F.monoB }}>{P.name}</Text>{records > 0 ? `  ·  ${records} record${records === 1 ? "" : "s"} kept` : ""}{"\n"}Nothing is ever deleted
        </Animated.Text>
        <View style={st.roster}>
          {EMPLOYEES.map((e, i) => <FloatCard key={e.id} emp={e} index={i} />)}
        </View>
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  h1: { fontFamily: F.displayX, fontSize: 46, lineHeight: 46, letterSpacing: -1.8, color: C.text, textAlign: "center", textShadowColor: "rgba(5,8,23,0.6)", textShadowRadius: 24 },
  p: { fontFamily: F.body, fontSize: 15.5, lineHeight: 23.5, color: "#D6DAF0", textAlign: "center", maxWidth: 340, marginTop: 16, textShadowColor: "rgba(5,8,23,0.85)", textShadowRadius: 14 },
  cta: { borderRadius: 999, shadowColor: "#F49646", shadowOpacity: 0.7, shadowRadius: 22, shadowOffset: { width: 0, height: 12 }, elevation: 10 },
  ctaFill: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 999, paddingVertical: 16, paddingLeft: 30, paddingRight: 26, borderWidth: 1, borderColor: "rgba(255,255,255,0.55)" },
  ctaText: { fontFamily: F.display, fontSize: 17, letterSpacing: -0.2, color: C.onGold },
  meta: { fontFamily: F.mono, fontSize: 11, lineHeight: 18, letterSpacing: 0.5, color: "#C9CEE8", textAlign: "center", marginTop: 16, textShadowColor: "rgba(5,8,23,0.9)", textShadowRadius: 10 },
  roster: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8, marginTop: 30, maxWidth: 420 },
  float: { flexDirection: "row", alignItems: "center", gap: 9, paddingVertical: 6, paddingLeft: 6, paddingRight: 13, borderRadius: 15, borderWidth: 1, backgroundColor: "rgba(11,16,42,0.88)" },
  fcName: { fontFamily: F.display, fontSize: 13, color: C.text, letterSpacing: -0.1 },
  fcRole: { fontFamily: F.body, fontSize: 10.5, marginTop: 1 },
});
