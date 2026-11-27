/* Brand tokens — the same neon palette as the web app (v1.1): near-black
   navy base, cyan / magenta / electric-violet neon, Cali gold, glassy panels.
   (coral → neon magenta, teal → neon cyan; key names kept so screens don't change.) */
export const C = {
  night: "#04050D",
  ink: "#070814",
  navy: "#0E1030",
  navy2: "#161944",
  panel: "rgba(140,160,255,0.06)",
  panel2: "rgba(140,160,255,0.11)",
  well: "rgba(4,5,13,0.55)",
  hair: "rgba(150,170,255,0.14)",
  hair2: "rgba(150,170,255,0.28)",
  text: "#F1F3FF",
  muted: "#8E95C2",
  dim: "#6A71A0",
  gold: "#FFC23D",
  gold2: "#FFE58A",
  coral: "#FF3DCB",
  teal: "#22E5FF",
  violet: "#9D6BFF",
  green: "#3DFF9A",
  onGold: "#1A1204",
};

export const F = {
  display: "BricolageGrotesque_700Bold",
  displayX: "BricolageGrotesque_800ExtraBold",
  displayM: "BricolageGrotesque_600SemiBold",
  body: "Inter_400Regular",
  bodyM: "Inter_500Medium",
  bodyB: "Inter_600SemiBold",
  mono: "IBMPlexMono_400Regular",
  monoM: "IBMPlexMono_500Medium",
  monoB: "IBMPlexMono_600SemiBold",
};

/** "#RRGGBB" + alpha → rgba() */
export function alpha(hex: string, a: number): string {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map(c => c + c).join("") : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

export const SRC_COLOR: Record<string, string> = {
  war: C.gold, synthesis: C.gold, broadcast: C.teal, relay: C.coral, signoff: C.green, operator: C.text, chat: C.muted, imported: C.muted,
};
