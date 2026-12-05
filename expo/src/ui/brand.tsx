/* Brand — the same marks as the web app, drawn natively with react-native-svg.
   No image files: the logo, every avatar and every icon is a vector. */
import { useId } from "react";
import { Text, View } from "react-native";
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, Rect, Stop, Text as SvgText } from "react-native-svg";
import type { Emp } from "../lib/core";
import { C, F } from "./theme";

/* Icon mark: a valley cut by a low sun, with a circuit trace running the ridge
   line and a node where the signal leaves — sunset and bot in one shape. */
export function Mark({ size = 36 }: { size?: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Defs>
        <LinearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#1A2340" /><Stop offset="1" stopColor="#3B2B4A" />
        </LinearGradient>
        <LinearGradient id={`${id}sun`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFD37A" /><Stop offset="0.55" stopColor="#E8B04B" /><Stop offset="1" stopColor="#F0775A" />
        </LinearGradient>
        <LinearGradient id={`${id}ridge`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#5FD0C5" /><Stop offset="1" stopColor="#F0775A" />
        </LinearGradient>
        <ClipPath id={`${id}clip`}><Rect x="2" y="2" width="44" height="44" rx="13" /></ClipPath>
      </Defs>
      <Rect x="2" y="2" width="44" height="44" rx="13" fill={`url(#${id}sky)`} />
      <G clipPath={`url(#${id}clip)`}>
        <Circle cx="24" cy="27" r="16" fill={`url(#${id}sun)`} opacity={0.14} />
        <Circle cx="24" cy="27" r="11" fill={`url(#${id}sun)`} opacity={0.95} />
        <Path d="M2 34 L13 23 L21 31 L30 20 L40 30 L46 25 L46 46 L2 46 Z" fill="#141A2E" opacity={0.72} />
        <Path d="M2 40 L12 31 L19 37 L28 28 L37 36 L46 30" stroke={`url(#${id}ridge)`} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <Path d="M2 41 L12 32 L19 38 L28 29 L37 37 L46 31 L46 46 L2 46 Z" fill="#0D1119" opacity={0.88} />
        <Circle cx="28" cy="28" r="4.6" fill="#5FD0C5" opacity={0.22} />
        <Circle cx="28" cy="28" r="2.6" fill="#5FD0C5" />
        <Path d="M28 28 L28 20" stroke="#5FD0C5" strokeWidth={1.3} strokeLinecap="round" opacity={0.8} />
        <Circle cx="28" cy="18.4" r="1.5" fill="#FFD37A" />
      </G>
      <Rect x="2.75" y="2.75" width="42.5" height="42.5" rx="12.25" stroke="rgba(255,255,255,0.14)" strokeWidth={1.5} />
    </Svg>
  );
}

export function Wordmark({ size = 36, sub = false }: { size?: number; sub?: boolean }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 11 }}>
      <Mark size={size} />
      <View>
        <Text style={{ fontFamily: F.display, fontSize: size * 0.5, letterSpacing: -0.4, color: C.text }}>
          Cali Valley <Text style={{ color: C.gold }}>Bots</Text>
        </Text>
        {sub && <Text style={{ fontFamily: F.mono, fontSize: 9.5, letterSpacing: 1.3, color: C.muted, marginTop: 3 }}>11 SPECIALISTS · ONE LINE</Text>}
      </View>
    </View>
  );
}

function hashOf(id: string) { let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return h; }
export function monogram(name: string) {
  const parts = name.replace(/^Dr\.\s*/, "").split(" ").filter(w => /^[A-Za-z]/.test(w));
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/* Worker avatar: deterministic monogram tile tinted with the worker's accent.
   The arc and the node position come from the id — identical to the web app. */
export function Avatar({ emp, size = 40, ring = false }: { emp: Emp; size?: number; ring?: boolean }) {
  const h = hashOf(emp.id);
  const rot = h % 360;
  const rad = ((rot - 90) * Math.PI) / 180;
  const nx = 24 + 20.5 * Math.cos(rad), ny = 24 + 20.5 * Math.sin(rad);
  const tile = (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Rect x="1" y="1" width="46" height="46" rx="15" fill="#08091E" />
      <Rect x="1" y="1" width="46" height="46" rx="15" fill={emp.accent} opacity={0.16} />
      <Rect x="1.6" y="1.6" width="44.8" height="44.8" rx="14.4" fill="none" stroke={emp.accent} strokeOpacity={0.7} strokeWidth={1.3} />
      <Circle cx="24" cy="24" r="20.5" fill="none" stroke={emp.accent} strokeWidth={1.9} strokeOpacity={0.95}
        strokeDasharray={[30 + (h % 34), 200]} strokeLinecap="round" transform={`rotate(${rot - 90} 24 24)`} />
      <Circle cx={nx} cy={ny} r="2.3" fill={emp.accent} />
      <SvgText x="24" y="30" textAnchor="middle" fontFamily={F.display} fontWeight="700" fontSize="17" letterSpacing={0.3} fill="#F5F6FF">{monogram(emp.name)}</SvgText>
    </Svg>
  );
  if (!ring) return tile;
  return <View style={{ shadowColor: emp.accent, shadowOpacity: 0.9, shadowRadius: 10, shadowOffset: { width: 0, height: 0 }, elevation: 8 }}>{tile}</View>;
}

/* Nav glyphs — stroked, 24-grid, one visual family (same paths as the web app). */
export const ICONS = {
  chat: "M4 12a8 7.5 0 0 1 8-7.5 8 7.5 0 0 1 8 7.5 8 7.5 0 0 1-8 7.5c-1 0-2-.12-2.9-.35L5.5 21l.6-3.1A7.4 7.4 0 0 1 4 12Z",
  inbox: "M3.5 13.5h4l1.2 2.2h6.6l1.2-2.2h4M3.5 13.5 6 5.2h12l2.5 8.3v4.1a1.4 1.4 0 0 1-1.4 1.4H4.9a1.4 1.4 0 0 1-1.4-1.4Z",
  war: "M12 3.2 20 7v5.3c0 4.3-3.2 7.4-8 8.5-4.8-1.1-8-4.2-8-8.5V7ZM9 12l2.2 2.2L15.4 10",
  ledger: "M6 3.4h9.3L19 7.1v13.5H6ZM9 9h7M9 12.6h7M9 16.2h4.6",
  records: "M4.2 6.4c0-1.3 3.5-2.4 7.8-2.4s7.8 1.1 7.8 2.4-3.5 2.4-7.8 2.4S4.2 7.7 4.2 6.4Zm0 0v11.2c0 1.3 3.5 2.4 7.8 2.4s7.8-1.1 7.8-2.4V6.4M4.2 12c0 1.3 3.5 2.4 7.8 2.4s7.8-1.1 7.8-2.4",
  settings: "M12 15.1a3.1 3.1 0 1 0 0-6.2 3.1 3.1 0 0 0 0 6.2Zm8-3.1a8 8 0 0 0-.14-1.5l2-1.5-1.9-3.3-2.35.95a8 8 0 0 0-2.6-1.5L14.6 2.6H9.4L9 5.15a8 8 0 0 0-2.6 1.5L4.04 5.7 2.14 9l2 1.5a8 8 0 0 0 0 3L2.14 15l1.9 3.3 2.36-.95a8 8 0 0 0 2.6 1.5l.4 2.55h5.2l.4-2.55a8 8 0 0 0 2.6-1.5l2.35.95 1.9-3.3-2-1.5c.1-.5.15-1 .15-1.5Z",
  search: "M10.8 17.6a6.8 6.8 0 1 0 0-13.6 6.8 6.8 0 0 0 0 13.6Zm5-1.8 4 4",
  arrow: "M5 12h13M12 5.5 18.5 12 12 18.5",
  chevron: "M6 9l6 6 6-6",
  close: "M6 6l12 12M18 6 6 18",
  plus: "M12 5v14M5 12h14",
  check: "M5 12.5l4.5 4.5L19 7.5",
  line: "M4 6.5h3.2M10.4 6.5H20M4 12h9.6M16.8 12H20M4 17.5h1.6M8.8 17.5H20M8.8 4.9v3.2M15.2 10.4v3.2M7.2 15.9v3.2",
  paperclip: "M21.4 11.1 12.2 20.3a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.1a2 2 0 0 1-2.8-2.8l8.5-8.5",
} as const;
export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 20, color = C.muted, weight = 1.6 }: { name: IconName; size?: number; color?: string; weight?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d={ICONS[name]} stroke={color} strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
