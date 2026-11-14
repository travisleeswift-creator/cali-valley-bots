/* Brand tokens — the same palette as the web app: deep night navy, sunset
   gold, coral and teal accents, glassy panels. */
export const C = {
  night: "#060917",
  ink: "#0B1026",
  navy: "#131A3C",
  navy2: "#1A2350",
  panel: "rgba(160,178,255,0.055)",
  panel2: "rgba(160,178,255,0.095)",
  well: "rgba(6,9,23,0.5)",
  hair: "rgba(190,205,255,0.13)",
  hair2: "rgba(190,205,255,0.24)",
  text: "#EEF0FA",
  muted: "#8F98BA",
  dim: "#6F789B",
  gold: "#F4B860",
  gold2: "#FFD98A",
  coral: "#F2785C",
  teal: "#4FD1C5",
  violet: "#9B8CE0",
  green: "#7FD6A8",
  onGold: "#22160A",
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
