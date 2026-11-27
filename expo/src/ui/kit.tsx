/* Small native UI kit: glass cards, buttons, chips, fields, sheets, shimmer.
   Motion uses Reanimated and stands still when the phone asks for reduced motion. */
import { type ReactNode, useEffect } from "react";
import {
  KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, type TextInputProps,
  View, type StyleProp, type TextStyle, type ViewStyle,
} from "react-native";
import Animated, {
  Easing, FadeInDown, ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSpring, withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { Icon } from "./brand";
import { C, F, alpha } from "./theme";

export const tap = () => { Haptics.selectionAsync().catch(() => {}); };

const APressable = Animated.createAnimatedComponent(Pressable);

/* A pressable that dips slightly under the finger — the native stand-in for hover lift. */
export function Press({ onPress, disabled, style, children, haptic = true, label, hitSlop }: {
  onPress?: () => void; disabled?: boolean; style?: StyleProp<ViewStyle>; children: ReactNode; haptic?: boolean; label?: string; hitSlop?: number;
}) {
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <APressable
      accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }}
      disabled={disabled} hitSlop={hitSlop}
      onPressIn={() => { s.value = withSpring(0.96, { damping: 18, stiffness: 420, reduceMotion: ReduceMotion.System }); }}
      onPressOut={() => { s.value = withSpring(1, { damping: 14, stiffness: 320, reduceMotion: ReduceMotion.System }); }}
      onPress={() => { if (haptic) tap(); if (onPress) onPress(); }}
      style={[style, anim, disabled ? { opacity: 0.4 } : null]}>
      {children}
    </APressable>
  );
}

/* Glass card with the accent rail down the left edge. Enters with a soft rise. */
export function Card({ accent, children, style, tinted, index = 0 }: { accent?: string; children: ReactNode; style?: StyleProp<ViewStyle>; tinted?: boolean; index?: number }) {
  return (
    <Animated.View entering={FadeInDown.duration(280).delay(Math.min(index, 8) * 35).reduceMotion(ReduceMotion.System)}
      style={[st.card, accent ? { borderLeftWidth: 3, borderLeftColor: alpha(accent, 0.85) } : null, tinted && accent ? { backgroundColor: alpha(accent, 0.09), borderColor: alpha(accent, 0.34) } : null, style]}>
      {children}
    </Animated.View>
  );
}

type BtnKind = "gold" | "green" | "ghost" | "accent" | "coral" | "build";
export function Btn({ title, onPress, kind = "ghost", accent, disabled, small, style, icon }: {
  title: string; onPress?: () => void; kind?: BtnKind; accent?: string; disabled?: boolean; small?: boolean; style?: StyleProp<ViewStyle>; icon?: ReactNode;
}) {
  const bg = kind === "gold" ? C.gold : kind === "green" ? C.green : kind === "coral" ? C.coral : kind === "accent" ? (accent || C.gold) : kind === "build" ? alpha(C.green, 0.09) : "transparent";
  const fg = kind === "ghost" ? C.muted : kind === "build" ? C.green : kind === "green" ? "#082016" : kind === "coral" ? "#200B05" : kind === "gold" ? C.onGold : C.ink;
  const border = kind === "ghost" ? C.hair : kind === "build" ? alpha(C.green, 0.42) : bg;
  return (
    <Press onPress={onPress} disabled={disabled} label={title}
      style={[{ backgroundColor: bg, borderColor: border, borderWidth: 1, borderRadius: small ? 9 : 12, paddingVertical: small ? 7 : 11, paddingHorizontal: small ? 11 : 16, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7 }, style]}>
      {icon}
      <Text style={{ color: fg, fontFamily: kind === "ghost" ? F.bodyM : F.bodyB, fontSize: small ? 12 : 14 }}>{title}</Text>
    </Press>
  );
}

/* `soft` keeps a selected chip quiet (tinted outline + dot) — for people, where a row of solid colours would shout. */
export function Chip({ label, on, onPress, color = C.teal, dot, disabled, soft }: { label: string; on?: boolean; onPress?: () => void; color?: string; dot?: string; disabled?: boolean; soft?: boolean }) {
  const solid = on && !soft;
  return (
    <Press onPress={onPress} disabled={disabled} label={label}
      style={[{ flexDirection: "row", alignItems: "center", gap: 7, borderRadius: 999, borderWidth: 1, paddingVertical: 7, paddingHorizontal: 13, backgroundColor: solid ? color : on ? alpha(color, 0.12) : C.panel, borderColor: solid ? color : on ? alpha(color, 0.6) : C.hair }, soft && !on ? { opacity: 0.55 } : null]}>
      {dot ? <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: solid ? C.ink : dot }} /> : null}
      <Text style={{ fontFamily: solid ? F.bodyB : F.bodyM, fontSize: 12.5, color: solid ? C.ink : on ? C.text : C.muted }}>{label}</Text>
    </Press>
  );
}

export function Pill({ text, color = C.muted, filled }: { text: string; color?: string; filled?: boolean }) {
  return (
    <View style={{ borderRadius: 999, borderWidth: 1, borderColor: alpha(color === C.muted ? "#BECDFF" : color, color === C.muted ? 0.16 : 0.45), backgroundColor: filled ? alpha(color, 0.1) : "transparent", paddingHorizontal: 8, paddingVertical: 2.5 }}>
      <Text style={{ fontFamily: F.mono, fontSize: 9.5, letterSpacing: 0.8, color }}>{text.toUpperCase()}</Text>
    </View>
  );
}

export function Label({ children, color = C.muted, style }: { children: ReactNode; color?: string; style?: StyleProp<TextStyle> }) {
  return <Text style={[{ fontFamily: F.mono, fontSize: 10, letterSpacing: 1.5, color, textTransform: "uppercase" }, style]}>{children}</Text>;
}

export function Field({ label, hint, accent = C.gold, style, ...rest }: TextInputProps & { label: string; hint?: string; accent?: string }) {
  return (
    <View style={{ marginBottom: 14 }}>
      <View style={{ flexDirection: "row", gap: 8, marginBottom: 6 }}>
        <Label>{label}</Label>
        {hint ? <Label color={accent}>{hint}</Label> : null}
      </View>
      <TextInput placeholderTextColor={C.dim} selectionColor={accent} autoCapitalize="none" autoCorrect={false}
        {...rest} style={[st.input, rest.multiline ? { minHeight: 76, textAlignVertical: "top" } : null, style]} />
    </View>
  );
}

/* Bottom sheet for forms. Slides up, keyboard-aware, scrolls when tall. */
export function Sheet({ visible, onClose, title, sub, accent = C.gold, children, footer }: {
  visible: boolean; onClose: () => void; title: string; sub?: string; accent?: string; children: ReactNode; footer?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, justifyContent: "flex-end" }}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close">
          <View style={{ flex: 1, backgroundColor: "rgba(4,6,16,0.66)" }} />
        </Pressable>
        <View style={[st.sheet, { borderColor: alpha(accent, 0.4), paddingBottom: Math.max(insets.bottom, 14) + 6, maxHeight: "90%" }]}>
          <View style={st.grab} />
          <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12, marginBottom: 14 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: F.display, fontSize: 20, letterSpacing: -0.4, color: C.text }}>{title}</Text>
              {sub ? <Text style={{ fontFamily: F.body, fontSize: 12.5, color: accent, marginTop: 2 }}>{sub}</Text> : null}
            </View>
            <Press onPress={onClose} label="Close" hitSlop={10} style={{ padding: 4 }}><Icon name="close" color={C.muted} size={20} /></Press>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>{children}</ScrollView>
          {footer ? <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 9, marginTop: 12 }}>{footer}</View> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/* Typing shimmer: a soft band of the worker's colour sweeping across skeleton lines. */
function ShimLine({ width, color, delay }: { width: `${number}%`; color: string; delay: number }) {
  const reduced = useReducedMotion();
  const x = useSharedValue(0);
  useEffect(() => {
    if (reduced) return;
    x.value = withDelay(delay, withRepeat(withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.quad) }), -1, false));
  }, [reduced, delay, x]);
  const anim = useAnimatedStyle(() => ({ opacity: 0.25 + 0.6 * Math.sin(x.value * Math.PI) }));
  return (
    <View style={{ width, height: 9, borderRadius: 6, backgroundColor: "rgba(190,205,255,0.09)", marginTop: 8, overflow: "hidden" }}>
      <Animated.View style={[{ flex: 1, backgroundColor: alpha(color, 0.6) }, reduced ? { opacity: 0.4 } : anim]} />
    </View>
  );
}
export function Shimmer({ color = C.muted, lines = 3 }: { color?: string; lines?: number }) {
  const widths: `${number}%`[] = ["92%", "74%", "46%"];
  return <View accessibilityRole="progressbar" accessibilityLabel="Writing">{widths.slice(0, lines).map((w, i) => <ShimLine key={i} width={w} color={color} delay={i * 140} />)}</View>;
}

export function Empty({ title, children, top }: { title: string; children?: ReactNode; top?: ReactNode }) {
  return (
    <View style={{ alignItems: "center", paddingHorizontal: 22, paddingTop: 34 }}>
      {top}
      <Text style={{ fontFamily: F.display, fontSize: 22, letterSpacing: -0.4, color: C.text, textAlign: "center", marginTop: top ? 14 : 0 }}>{title}</Text>
      {children}
    </View>
  );
}

export const P = ({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) =>
  <Text style={[{ fontFamily: F.body, fontSize: 13.5, lineHeight: 21, color: C.muted, textAlign: "center", marginTop: 10 }, style]}>{children}</Text>;

export function Starter({ text, onPress }: { text: string; onPress: () => void }) {
  return (
    <Press onPress={onPress} label={text} style={{ borderRadius: 999, borderWidth: 1, borderColor: C.hair, backgroundColor: C.panel, paddingVertical: 8, paddingHorizontal: 14 }}>
      <Text style={{ fontFamily: F.body, fontSize: 12.5, color: C.text }}>{text}</Text>
    </Press>
  );
}

/* Screen title block under the top bar. */
export function ScreenHead({ title, sub, accent = C.gold, right }: { title: string; sub?: string; accent?: string; right?: ReactNode }) {
  return (
    <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 11, borderBottomWidth: 1, borderBottomColor: C.hair }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: F.display, fontSize: 21, letterSpacing: -0.5, color: C.text }}>{title}</Text>
          {sub ? <Text style={{ fontFamily: F.body, fontSize: 12, color: C.muted, marginTop: 1 }} numberOfLines={2}>{sub}</Text> : null}
        </View>
        {right}
      </View>
      <View style={{ position: "absolute", left: 16, bottom: -1, width: "46%", height: 1, backgroundColor: accent, opacity: 0.7 }} />
    </View>
  );
}

/* shared list padding */
export const LIST_PAD = { paddingHorizontal: 14, paddingTop: 14, paddingBottom: 18 } as const;

export const st = StyleSheet.create({
  card: { borderWidth: 1, borderColor: C.hair, borderRadius: 16, backgroundColor: "rgba(160,178,255,0.05)", padding: 14, marginBottom: 10 },
  input: { backgroundColor: C.well, color: C.text, borderWidth: 1, borderColor: C.hair, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontFamily: F.body, fontSize: 14.5 },
  sheet: { backgroundColor: "#141C44", borderTopLeftRadius: 24, borderTopRightRadius: 24, borderWidth: 1, borderBottomWidth: 0, paddingHorizontal: 20, paddingTop: 8 },
  grab: { alignSelf: "center", width: 40, height: 4, borderRadius: 2, backgroundColor: C.hair2, marginBottom: 14 },
  body: { fontFamily: F.body, fontSize: 14.5, lineHeight: 22.5, color: C.text },
  row: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
});
