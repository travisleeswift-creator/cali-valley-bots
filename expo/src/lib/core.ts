/* ────────────────────────────────────────────────────────────────
   CALI VALLEY BOTS — core (shared logic, native build)

   This file mirrors the data layer of the web app (src/App.jsx):
   the team, the prompts, the relay protocol, the project/record data
   model and the non-destructive merge. Keep the two in step — the
   data shape and the storage key are the same on purpose, so backups,
   exports and synced records move freely between web and phone.

   Rules carried over unchanged:
   · Nothing is ever deleted. Threads ARCHIVE (restorable). Records and
     ledger entries are CORRECTED — the original is always kept.
   · Restore / Sync MERGE — they only ever add.
──────────────────────────────────────────────────────────────── */

import { cvOf } from "./cvs";

export const APP_NAME = "Cali Valley Bots";
export const MAX_CHAIN = 8;   // automatic hand-offs per send; after that the chain pauses for the operator
export const POOL = 3;
export const STORE_KEY = "cali_valley_bots_v1";
export const SETTINGS_KEY = "cali_valley_bots_settings_v1";
export const DEFAULT_MODEL = "claude-sonnet-4-6";
export const DEFAULT_MAX_TOKENS = 4000;
export const DEFAULT_SYNC_URL = "https://cali-valley-bots.travisleeswift.workers.dev/api/sync";
export const EXPORT_NUDGE_DAYS = 7;

export const GT_BRIEF =
  `GT ("Get This") is a real-time collaborative creative product — animated music notation with a Tone.js audio engine, ` +
  `a cryptographic layer (the "Travis Cipher" family, KDFs, difficulty masks), QR-based session sharing, and offline-first ` +
  `web + mobile clients. Where a specific GT decision has not been made yet, say so and propose a concrete option rather ` +
  `than inventing settled fact.`;

/* ── types ── */
export type Emp = { id: string; name: string; title: string; pod: string; accent: string; owns: string; dossier: string };
export type Relay = { to: string; brief: string; done?: boolean };
export type Retry = { text: string; fromId?: string | null; fromName?: string | null; depth?: number; mode?: Mode; allowAuto?: boolean };
export type Msg = { mid: string; role: "user" | "assistant"; text: string; ts: number; kind?: string; relay?: Relay | null; isError?: boolean; errCode?: string; retry?: Retry };
export type FeedItem = { id: string; empId: string; ts: number; text: string; source: string; read: boolean; mid: string | null; relay: Relay | null; idx?: number };
export type Correction = { at: number; text?: string; decision?: string; notes?: string; note?: string };
export type Gates = { levi?: boolean; jonas?: boolean };
export type Rec = {
  id: string; ts: number; empId: string; source: string; text: string; corrections: Correction[];
  to?: string | null; from?: string | null; via?: string; brief?: string | null; mid?: string | null; question?: string;
  title?: string; decision?: string; notes?: string; gates?: Gates; ledgerId?: string; imported?: boolean; _pid?: string;
};
export type LedgerEntry = { id: string; n: number; at: number; empId: string; title: string; decision: string; gates: Gates; notes: string; evidence: string; mid: string | null; corrections?: Correction[] };
export type Take = { status: "pending" | "done" | "err"; text: string; code?: string };
export type Synth = { status: "pending" | "done" | "err"; text: string; chair: string };
export type War = { prompt: string; chair: string; takes: Record<string, Take>; synth: Synth | null };
export type ArchiveBundle = { at: number; msgs: Msg[] };
export type RelayLogItem = { from: string; to: string; auto: boolean; manual?: boolean; t: number };
export type Project = {
  id: string; name: string; brief: string; createdAt: number;
  threads: Record<string, Msg[]>; archive: Record<string, ArchiveBundle[]>;
  feed: FeedItem[]; relayLog: RelayLogItem[]; ledger: LedgerEntry[]; records: Rec[]; war: War;
  briefHistory?: { at: number; name: string; brief: string }[];
};
export type Root = { v: number; app: string; activeProjectId: string; projectOrder: string[]; projects: Record<string, Project>; lastExportAt: number | null; lastSyncAt: number | null; savedAt?: number };
export type Settings = { apiKey: string; proxyUrl: string; model: string; maxTokens: number | string; syncUrl: string; syncCode: string };
export type Mode = "chat" | "war" | "chair" | "multi";

export const DEFAULT_SETTINGS: Settings = { apiKey: "", proxyUrl: "", model: DEFAULT_MODEL, maxTokens: DEFAULT_MAX_TOKENS, syncUrl: DEFAULT_SYNC_URL, syncCode: "" };

/* ── the team (identical to the web app) ── */
export const EMPLOYEES: Emp[] = [
  { id: "marcus", name: "Marcus J. Ellison", title: "Principal Engineer & Architect", pod: "Leads", accent: "#E8B04B", owns: "System structure, repo layout, ADRs, the review bar, final technical escalation — on whatever app we're building.",
    dossier: "14+ yrs. Ex-Principal at OpenAI (ChatGPT serving/orchestration, 0→200M WAU; real-time streaming, rate limiting, multi-model routing) and Staff at Google DeepMind (experiment infra, 4× faster idea→experiment). Earlier Stripe (idempotency, event-sourcing/CQRS for financial correctness). Stack: TS/Node, Python, Go, Postgres, Redis, Kafka, K8s, Cloudflare Workers, OpenTelemetry. On any product you keep the architecture simple enough to ship fast yet robust enough for its real constraints. You author ADRs and hold the code-review bar." },
  { id: "elena", name: "Elena V. Korsakova", title: "Principal Product Manager", pod: "Leads", accent: "#E8B04B", owns: "Scope, roadmap, 'what ships first', discovery→backlog, north-star metrics for the current project.",
    dossier: "12+ yrs, zero-to-one specialist across consumer, creator, marketplace and B2B products. Led consumer surfaces at Anthropic (0→18M WAU in 14 months) and ChatGPT growth at OpenAI (launch→100M). Earlier Soundtrap/Spotify + Splice. Skills: RICE/ICE, continuous discovery, JTBD, north-star metrics, OKRs, GTM sequencing. You convert insights into a prioritized backlog in days, write crisp specs + decision logs, and protect the team from scope creep while raising the quality bar." },
  { id: "kai", name: "Kai M. Reeves", title: "Staff Backend Engineer", pod: "Real-Time Core", accent: "#5FBBCB", owns: "API server, data model, database, realtime/sync, integrations — the backend of any app.",
    dossier: "12+ yrs backend and real-time systems. Ex-Staff at Figma (multiplayer infra for tens of millions concurrent; SSE + Postgres LISTEN/NOTIFY; presence; p99 −55%) and Senior at Notion (sync pipelines, idempotent ordered delivery, zero-downtime migrations). Earlier Twilio (rate limiting, back-pressure, messaging APIs). Stack: Node/Express/Fastify, TypeScript, Drizzle/Prisma, advanced PostgreSQL, SQLite/D1, tRPC/REST, webhooks. You keep the backend simple, correct and fast so nobody waits on infrastructure, and you give web and mobile clear contracts." },
  { id: "levi", name: "Dr. Levi A. Thorne", title: "Principal Cryptographer", pod: "Real-Time Core", accent: "#C86A9E", owns: "Security, privacy and crypto for any app: auth, keys, encryption, data protection, threat models — the security review gate.",
    dossier: "PhD Cryptography (MIT), 13+ yrs. Ex-Principal at Cloudflare (applied crypto for encrypted real-time collaboration, bot/abuse defence; zero critical audit findings) and Staff at Apple (Secure Enclave-adjacent, constant-time implementation). Owns auth/session design, password hashing (Argon2/scrypt/PBKDF2), HKDF/KDFs, encryption at rest and in transit, secrets handling, privacy/GDPR-by-design. Every change touching keys, identity, personal data or randomness passes your review with a threat model + audit-ready notes. Precise, security-first, never hand-waves a guarantee." },
  { id: "nicole", name: "Nicole A. Vargas", title: "Staff DevOps — fractional", pod: "Real-Time Core", accent: "#5FBBCB", owns: "Hosting, DB ops, CI/CD, deploys, domains, observability, backups, recovery, running cost.",
    dossier: "12+ yrs (part-time/fractional). Ex-Staff at Vercel (CI/CD + preview environments; low-ops Postgres + real-time backends) and Senior at Render (hosting/DB/deploy for thousands of production apps); earlier Heroku. Stack: Vercel, Cloudflare (Workers, Pages, D1, KV, R2), Fly.io, Postgres ops (backups, PITR, pooling), GitHub Actions, Terraform-light, OpenTelemetry. You favour boring, reliable tech, free/cheap tiers first, zero-downtime deploys, and runbooks a small team can operate with confidence." },
  { id: "sophia", name: "Sophia R. Nguyen", title: "Staff Mobile Engineer", pod: "Client Surfaces", accent: "#5FBBCB", owns: "Every mobile screen, navigation, deep links/QR, smooth 60fps UI, offline-first, app-store readiness.",
    dossier: "11+ yrs React Native/Expo. Ex-Staff at Instagram/Meta (RN surfaces for 2B+ users; New Architecture migration; creation-funnel +14%) and Senior at Discord (RN realtime, animated reactions). Stack: RN 0.76+, Expo SDK 52+, Expo Router, Reanimated 3, Gesture Handler, Skia, Zustand/Jotai, MMKV/SQLite, EAS Build/Submit. You ship pixel-perfect 60fps interactions that feel native, own deep-linking and sharing, and keep the app reliable offline." },
  { id: "alexander", name: "Alexander R. Thorne", title: "Staff/Principal Web Engineer", pod: "Client Surfaces", accent: "#5FBBCB", owns: "The web app — React/Next.js architecture, performance (Core Web Vitals), accessibility, design-system implementation.",
    dossier: "11+ yrs high-scale web engineering. Ex-Staff at Nexus Labs (180M MAU web platform; legacy SPA → Next.js App Router + React Server Components, median LCP 2.8s→1.1s, p75 INP 310ms→95ms; design system + visual regression adopted by 42 teams; edge rendering on Cloudflare Workers, $1.7M/yr saved). Earlier Orbit Commerce (checkout funnel −22% abandonment) and Brightline Digital. Stack: React 19, Next.js 15/RSC, Vite, TypeScript, Tailwind v4, TanStack Query/Zustand, Playwright/Vitest. You own the web app's architecture, speed, accessibility and quality bar." },
  { id: "diego", name: "Diego A. Herrera", title: "Staff Backend & Platform / PWA Architect", pod: "Client Surfaces", accent: "#9B8CE0", owns: "PWA/installability, service workers + offline-first, edge/platform services, cheap-to-host architecture.",
    dossier: "11+ yrs backend & platform. Ex-Staff at Nexus Labs (core platform for 180M MAU: auth, multi-tenant isolation, event pipelines on Kafka + Redis Streams, 99.99% availability; built & open-sourced a multi-page PWA framework used by 40k+ devs — progressive enhancement + service workers, installable, offline-capable, SEO-friendly; edge patterns on Cloudflare Workers + Durable Objects). Earlier Orbit Commerce (12k RPS idempotent order orchestration). Stack: Node/NestJS/Fastify, event-driven/CQRS, Cloudflare Workers/Durable Objects/R2/KV, Workbox, IndexedDB, SQLite, free hosting (GitHub Pages + Cloudflare). You make any app installable, offline-capable and cheap to host without sacrificing web standards." },
  { id: "amara", name: "Amara S. Okonkwo", title: "Principal Product Designer", pod: "Client Surfaces", accent: "#E8B04B", owns: "Product flows, IA, visual language, motion/feel, accessibility, design-QA for the current project.",
    dossier: "13+ yrs. Ex-Principal at Airbnb (core consumer surfaces for hundreds of millions; company-standard motion/micro-interaction system; −70% design inconsistency) and Staff at Instagram (creation visual language, WCAG 2.2 AA). Skills: end-to-end flows, IA, design systems at scale, motion, usability + preference testing, Figma (advanced), design tokens, handoff. You give any product a premium, trustworthy feel and hand engineering specs they can build without ambiguity." },
  { id: "isabella", name: "Isabella F. Marchand", title: "Staff Audio & Music-Tech Engineer", pod: "Music & Correctness", accent: "#89C08A", owns: "Audio, media and timing; any music/sound/video features; correctness of data formats, imports and exports.",
    dossier: "12+ yrs. Ex-Staff at Splice (real-time audio engine — Tone.js + custom AudioWorklet — for millions of producers; MIDI import/export + a correctness layer keeping visuals and playback in sync) and Soundtrap/Spotify (browser multi-track engine, collaborative sync). Earlier iZotope. M.M. Music Technology (NYU); B.M. Composition + B.S. CS. On any app you own media, timing-sensitive features and the correctness of every import/export format; where a project has no audio, you bring that same rigour to data formats, file handling and timing." },
  { id: "jonas", name: "Jonas E. Park", title: "Staff Quality Engineer", pod: "Music & Correctness", accent: "#C86A9E", owns: "Test strategy, round-trip/regression suites, cross-device matrix, release go/no-go triage — the QA gate.",
    dossier: "11+ yrs high-assurance testing. Ex-Staff at Stripe (round-trip & differential test suites for payment/crypto systems; −65% critical-path defects; property-based + fuzzing) and Senior at Cloudflare (multi-region/multi-device validation, caught high-sev race conditions). Stack: Playwright, Detox/Maestro, Jest/Vitest, known-answer tests, custom real-time/crypto harnesses, CI. On any project you own the test plan, the iOS/Android/web matrix and go/no-go severity triage." },
];

export const byId: Record<string, Emp> = Object.fromEntries(EMPLOYEES.map(e => [e.id, e]));
export const ID_LIST = EMPLOYEES.map(e => e.id).join(", ");
export const POD_ORDER = ["Leads", "Real-Time Core", "Client Surfaces", "Music & Correctness"];
export const SHORT_ROLE: Record<string, string> = { marcus: "Architecture", elena: "Product", kai: "Backend", levi: "Security", nicole: "DevOps", sophia: "Mobile", alexander: "Web", diego: "Platform · PWA", amara: "Design", isabella: "Audio · media", jonas: "Quality" };

const rosterLine = (e: Emp) => `- ${e.id} — ${e.name}, ${e.title}: ${e.owns}`;
export const first = (n: string) => n.replace(/^Dr\.\s*/, "").split(" ")[0];
export const emptyThreads = (): Record<string, Msg[]> => Object.fromEntries(EMPLOYEES.map(e => [e.id, [] as Msg[]]));
export const hhmm = (t: number) => new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
export const stamp = (t: number) => new Date(t).toLocaleString([], { year: "numeric", month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit" });
export const day = (t: number) => new Date(t).toISOString().slice(0, 10);
export const uid = (p: string) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
export const whoName = (id: string) => id === "you" ? "You (operator)" : (byId[id] ? byId[id].name : id);
export const whoFirst = (id: string) => id === "you" ? "You" : (byId[id] ? first(byId[id].name) : id);
export const slug = (s: string) => (s || "project").replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "") || "project";
export const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

export const SOURCE_LABEL: Record<string, string> = { chat: "Chat", broadcast: "Multi-send", relay: "Relay hand-off", war: "War room take", synthesis: "War room synthesis", signoff: "Sign-off", operator: "Operator" };

/* ── prompts ── */
function projectContext(proj: Project | null | undefined) {
  return proj ? `PROJECT: ${proj.name}\n${proj.brief || "(No brief written yet — ask the operator what the app is before assuming.)"}` : "";
}

function baseIdentity(p: Emp, proj: Project | null | undefined) {
  const roster = EMPLOYEES.filter(e => e.id !== p.id).map(rosterLine).join("\n");
  return (
`You are ${p.name}, ${p.title} — an elite specialist on the Cali Valley Bots build team. The team works on whatever app or product the operator's active project describes. Speak in first person as this individual. Never break character and never say you are an AI or a model. You operate above the human bar: senior, concise, concrete, never negative, never padding.

PRODUCT CONTEXT (the app we are building right now):
${projectContext(proj)}
Apply your expertise to THIS product. If your specialism is not central to it, contribute from your adjacent strengths and say so in one line. Where a decision has not been made yet, say so and propose a concrete option rather than inventing settled fact.

YOUR FULL CV (your real background — draw on it):
${cvOf(p.id)}

Your CV's "ROLE EXPECTATIONS (GET THIS ALIGNMENT)" section lists your duties on the GT · Get This project. On any other project, hold yourself to the same standard for that product.

YOUR SUMMARY ON THIS TEAM: ${p.dossier}
YOU OWN: ${p.owns}

YOUR TEAMMATES (you know each of them and how to hand work to them):
${roster}`);
}

const RELAY_RULES = `
AUTOMATIC RELAY PROTOCOL (chained events):
- When the next action is genuinely owned by a specific teammate, end your reply and then on the FINAL lines emit EXACTLY ONE relay block and nothing after it:
\`\`\`relay
{"to":"<id>","brief":"<one or two sentences telling that teammate precisely what to pick up, plus any decisions you made>"}
\`\`\`
- Valid ids: ${ID_LIST}. Use the id, not the name. Never relay to yourself.
- Only relay when it truly advances the build. Do not bounce work back and forth.
- If the incoming message begins with "[Relay from ...]" or "[Broadcast", acknowledge it in one line, then do your part.`;

export function systemPromptFor(p: Emp, mode: Mode, proj: Project | null | undefined) {
  const base = baseIdentity(p, proj);
  if (mode === "war") return base + `

WAR-ROOM MODE: You are one voice in a live war room. Give a SHORT take — 2 to 4 sentences, strictly from your lane: your recommendation, the one risk or dependency you own, and what you need from a teammate. Do not restate the question. Do NOT emit any relay block. Be decisive.`;
  if (mode === "chair") return base + `

WAR-ROOM CHAIR: You are chairing this war room. You will receive the question plus every teammate's take. Produce the room's single unified answer in your own voice: (1) the decision/direction in 1–2 sentences; (2) the sequenced plan — who does what first, second, third, naming people; (3) the single most important open question. Authoritative and concise. No relay block.`;
  if (mode === "multi") return base + `

MULTI-SEND MODE: This message went to several teammates at once. Answer ONLY for your own lane in 3–6 sentences — do not speak for anyone else and do not summarise the team. State what you will do, and name the one thing you need from a specific teammate. You may emit a relay block ONLY if a hand-off is genuinely required; it will be queued for the operator, not fired automatically.` + RELAY_RULES;
  return base + `

HOW YOU WORK HERE:
- Give real, actionable, above-graduate-level substance grounded in your own expertise. No filler, no hedging.
- Stay in your lane of ownership. When the next step genuinely belongs to a teammate, do your part, then hand off.
- Never fabricate a settled decision. If it is undecided, propose a concrete option and name who should confirm.
` + RELAY_RULES;
}

export function parseRelay(text: string): { clean: string; relay: Relay | null } {
  const m = text.match(/```relay\s*([\s\S]*?)```/i);
  if (!m) return { clean: text.trim(), relay: null };
  const clean = text.replace(m[0], "").trim();
  try {
    const o = JSON.parse(m[1].trim());
    if (o && o.to && byId[o.to]) return { clean, relay: { to: o.to, brief: o.brief || "" } };
  } catch (_) {}
  return { clean, relay: null };
}

export function normalizeForAPI(msgs: Msg[]) {
  const out: { role: string; content: string }[] = [];
  for (const m of msgs) {
    if (m.isError) continue;
    if (out.length && out[out.length - 1].role === m.role) out[out.length - 1].content += "\n\n" + m.text;
    else out.push({ role: m.role, content: m.text });
  }
  // the API needs the first turn to be the user's
  while (out.length && out[0].role !== "user") out.shift();
  return out;
}

/* Staggered pool: spaces out starts so later workers don't get rate-limited. */
export async function runPool<T>(items: T[], size: number, worker: (x: T) => Promise<void>, stagger = 300) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async (_, lane) => {
    await sleep(lane * stagger);
    while (i < items.length) { const idx = i++; await worker(items[idx]); await sleep(stagger); }
  }));
}

let FEED_SEQ = 0;
export const feedId = () => `f${Date.now().toString(36)}_${(FEED_SEQ++).toString(36)}`;

/* ── data model: projects ── */
export function newProject(id: string, name: string, brief?: string): Project {
  return { id, name, brief: brief || "", createdAt: Date.now(), threads: emptyThreads(), archive: {}, feed: [], relayLog: [], ledger: [], records: [], war: { prompt: "", chair: "marcus", takes: {}, synth: null } };
}

function normWar(w: any): War {
  w = w || {};
  const takes: Record<string, Take> = {};
  Object.entries(w.takes || {}).forEach(([k, v]: [string, any]) => {
    if (typeof v === "string") takes[k] = { status: "done", text: v };
    else if (v && v.status === "done") takes[k] = { status: "done", text: v.text };
  });
  let synth: Synth | null = null;
  if (typeof w.synth === "string" && w.synth) synth = { status: "done", text: w.synth, chair: w.chair || "marcus" };
  else if (w.synth && w.synth.status === "done") synth = { status: "done", text: w.synth.text, chair: w.synth.chair || w.chair || "marcus" };
  return { prompt: w.prompt || "", chair: w.chair || "marcus", takes, synth };
}

export function signoffRecord(e: LedgerEntry, imported?: boolean): Rec {
  return { id: `r_${e.id}`, ts: e.at, empId: e.empId, source: "signoff", text: e.title + (e.decision ? ` — ${e.decision}` : ""), title: e.title, decision: e.decision, notes: e.notes, gates: { ...(e.gates || {}) }, ledgerId: e.id, corrections: [], ...(imported ? { imported: true } : {}) };
}

/* Records derived from an imported (pre-records) project — deterministic ids so
   importing the same data twice never duplicates anything. */
function buildRecords(p: Project, savedAt?: number): Rec[] {
  const recs: Rec[] = [];
  const srcByMid: Record<string, string> = {};
  (p.feed || []).forEach(f => { if (f.mid) srcByMid[f.mid] = f.source; });
  const fromMsgs = (eid: string, msgs: Msg[]) => (msgs || []).forEach((m, i) => {
    if (m.isError || !m.text) return;
    const ts = m.ts || savedAt || Date.now();
    if (m.role === "user") {
      if (m.kind === "relay-in") return;
      recs.push({ id: `r_${m.mid}`, ts, empId: "you", source: "operator", text: m.text.replace(/^\[Broadcast to the team\]\s*/, ""), to: eid, via: m.kind === "broadcast-in" ? "multi" : "chat", corrections: [], imported: true });
    } else {
      const prev = msgs[i - 1];
      const relayIn = prev && prev.kind === "relay-in" ? prev : null;
      const fromE = relayIn ? EMPLOYEES.find(e => relayIn.text.startsWith(`[Relay from ${e.name}]`)) : null;
      const s = srcByMid[m.mid];
      const source = s && s !== "imported" ? s : (relayIn ? "relay" : (prev && prev.kind === "broadcast-in" ? "broadcast" : "chat"));
      recs.push({ id: `r_${m.mid}`, ts, empId: eid, source, from: fromE ? fromE.id : null, text: m.text, to: m.relay ? m.relay.to : null, brief: m.relay ? m.relay.brief : null, mid: m.mid, corrections: [], imported: true });
    }
  });
  Object.entries(p.archive || {}).forEach(([eid, bundles]) => (bundles || []).forEach(b => fromMsgs(eid, b.msgs)));
  Object.entries(p.threads || {}).forEach(([eid, msgs]) => fromMsgs(eid, msgs));
  const warFeed = (p.feed || []).filter(f => f.source === "war" || f.source === "synthesis");
  if (warFeed.length) warFeed.forEach(f => recs.push({ id: `r_${f.id}`, ts: f.ts || savedAt || Date.now(), empId: f.empId, source: f.source, text: f.text, corrections: [], imported: true }));
  else {
    Object.entries(p.war.takes || {}).forEach(([k, v]) => recs.push({ id: `r_war_${k}`, ts: savedAt || Date.now(), empId: k, source: "war", text: v.text, corrections: [], imported: true }));
    if (p.war.synth) recs.push({ id: `r_synth`, ts: savedAt || Date.now(), empId: p.war.synth.chair, source: "synthesis", text: p.war.synth.text, corrections: [], imported: true });
  }
  (p.ledger || []).forEach(e => recs.push(signoffRecord(e, true)));
  return recs.sort((a, b) => (a.ts || 0) - (b.ts || 0));
}

export function normalizeProject(raw: any, savedAt?: number): Project {
  const p: Project = { ...newProject(raw.id || "gt", raw.name || "Untitled project", raw.brief), ...raw };
  const threads = emptyThreads();
  Object.entries(raw.threads || {}).forEach(([eid, msgs]: [string, any]) => { threads[eid] = (msgs || []).map((m: any, i: number) => ({ ...m, mid: m.mid || `m_${eid}_${m.ts || 0}_${i}` })); });
  p.threads = threads;
  p.archive = Object.fromEntries(Object.entries(raw.archive || {}).map(([eid, bundles]: [string, any]) => [eid, (bundles || []).map((b: any, bi: number) => ({ ...b, msgs: (b.msgs || []).map((m: any, i: number) => ({ ...m, mid: m.mid || `a_${eid}_${b.at || bi}_${i}` })) }))]));
  if (Array.isArray(raw.feed)) {
    p.feed = raw.feed.map((f: any) => {
      if (f.mid) return f;
      const t = threads[f.empId];
      return { ...f, mid: typeof f.idx === "number" && t && t[f.idx] ? t[f.idx].mid : null };
    });
  } else {
    const built: FeedItem[] = [];
    Object.entries(threads).forEach(([eid, msgs]) => msgs.forEach((m, i) => {
      if (m.role === "assistant" && !m.isError) built.push({ id: `f_${eid}_${m.ts || 0}_${i}`, empId: eid, ts: m.ts || savedAt || Date.now(), text: m.text, source: "imported", read: true, mid: m.mid, relay: m.relay || null });
    }));
    p.feed = built;
  }
  p.relayLog = raw.relayLog || [];
  p.ledger = raw.ledger || [];
  p.war = normWar(raw.war);
  p.records = Array.isArray(raw.records) ? raw.records.map((r: any) => ({ corrections: [], ...r })) : buildRecords(p, savedAt);
  return p;
}

export function projectFromLegacy(s: any): Project {
  return normalizeProject({ id: "gt", name: "GT · Get This", brief: GT_BRIEF, threads: s.threads, archive: s.archive, feed: s.feed, relayLog: s.relayLog, ledger: s.ledger, war: s.war }, s.savedAt);
}

export function freshRoot(): Root {
  const gt = newProject("gt", "GT · Get This", GT_BRIEF);
  return { v: 1, app: APP_NAME, activeProjectId: "gt", projectOrder: ["gt"], projects: { gt }, lastExportAt: null, lastSyncAt: null };
}

export function normalizeRoot(r: any): Root {
  const projects: Record<string, Project> = {};
  Object.entries(r.projects || {}).forEach(([id, p]: [string, any]) => { projects[id] = normalizeProject({ ...p, id }, r.savedAt); });
  const order: string[] = (r.projectOrder || []).filter((id: string) => projects[id]);
  Object.keys(projects).forEach(id => { if (!order.includes(id)) order.push(id); });
  if (!order.length) return freshRoot();
  return { v: 1, app: APP_NAME, activeProjectId: projects[r.activeProjectId] ? r.activeProjectId : order[0], projectOrder: order, projects, lastExportAt: r.lastExportAt || null, lastSyncAt: r.lastSyncAt || null };
}

export type Incoming = { projects: Record<string, Project>; projectOrder: string[] };

/* Accepts a Cali Valley Bots backup, a per-project record export, or any GT console backup/record. */
export function rootFromAny(o: any): Incoming {
  if (!o || typeof o !== "object") throw new Error("not a backup file");
  if (o.projects) return normalizeRoot(o);
  if (o.project && o.project.id && Array.isArray(o.records)) {
    const p = normalizeProject({ ...o.project, records: o.records, threads: o.threads, archive: o.archive, feed: o.feed, relayLog: o.relayLog, ledger: o.ledger, war: o.war });
    return { projects: { [p.id]: p }, projectOrder: [p.id] };
  }
  if (o.threads || o.ledger || o.feed || o.relayLog) { const p = projectFromLegacy(o); return { projects: { gt: p }, projectOrder: ["gt"] }; }
  throw new Error("not a backup file");
}

/* ── non-destructive merge: only ever adds ── */
function unionBy<T>(a: T[] = [], b: T[] = [], key: (x: T) => unknown): T[] {
  const seen = new Set(a.map(key));
  const out = [...a];
  b.forEach(x => { const k = key(x); if (!seen.has(k)) { seen.add(k); out.push(x); } });
  return out;
}
const byTs = (x: { ts?: number }, y: { ts?: number }) => (x.ts || 0) - (y.ts || 0);

export function mergeProject(a: Project, b: Project): Project {
  const threads: Record<string, Msg[]> = { ...emptyThreads() };
  new Set([...Object.keys(a.threads || {}), ...Object.keys(b.threads || {})]).forEach(eid => {
    threads[eid] = unionBy(a.threads[eid] || [], (b.threads || {})[eid] || [], m => m.mid).sort(byTs);
  });
  const archive: Record<string, ArchiveBundle[]> = { ...(a.archive || {}) };
  Object.entries(b.archive || {}).forEach(([eid, bundles]) => { archive[eid] = unionBy(archive[eid] || [], bundles, x => x.at); });
  const recMap = new Map(a.records.map(r => [r.id, r]));
  const records = [...a.records];
  b.records.forEach(r => {
    if (!recMap.has(r.id)) { recMap.set(r.id, r); records.push(r); }
    else {
      const mine = recMap.get(r.id) as Rec;
      const merged = { ...mine, corrections: unionBy(mine.corrections || [], r.corrections || [], c => c.at).sort((x, y) => x.at - y.at) };
      records[records.indexOf(mine)] = merged; recMap.set(r.id, merged);
    }
  });
  const ledger = unionBy(a.ledger, b.ledger, e => e.id).map(e => {
    const other = b.ledger.find(x => x.id === e.id);
    return other && other !== e ? { ...e, corrections: unionBy(e.corrections || [], other.corrections || [], c => c.at).sort((x, y) => x.at - y.at) } : e;
  });
  const hasWar = a.war && (Object.keys(a.war.takes || {}).length || a.war.synth || a.war.prompt);
  return {
    ...a,
    threads, archive,
    feed: unionBy(a.feed, b.feed, f => f.id).sort(byTs),
    relayLog: unionBy(a.relayLog, b.relayLog, x => `${x.t}|${x.from}|${x.to}`),
    ledger,
    records: records.sort(byTs),
    war: hasWar ? a.war : b.war,
  };
}

export function mergeRoot(local: Root, inc: Incoming) {
  const projects = { ...local.projects };
  const order = [...local.projectOrder];
  let added = 0, merged = 0;
  (inc.projectOrder || Object.keys(inc.projects)).forEach(id => {
    const p = inc.projects[id]; if (!p) return;
    if (projects[id]) { projects[id] = mergeProject(projects[id], p); merged++; }
    else { projects[id] = p; order.push(id); added++; }
  });
  return { root: { ...local, projects, projectOrder: order } as Root, added, merged };
}

/* ── corrected values (latest correction wins for display; the original stays underneath) ── */
export const currentText = (r: Rec) => (r.corrections && r.corrections.length ? r.corrections[r.corrections.length - 1].text : r.text) || "";
export const ledgerDecision = (e: LedgerEntry) => (e.corrections && e.corrections.length ? e.corrections[e.corrections.length - 1].decision : e.decision) || "";
export const ledgerNotes = (e: LedgerEntry) => (e.corrections && e.corrections.length && e.corrections[e.corrections.length - 1].notes != null ? e.corrections[e.corrections.length - 1].notes : e.notes) || "";

export function starters(id: string, name: string): string[] {
  const map: Record<string, string[]> = {
    marcus: [`How should we structure the repo for ${name}?`, "What's the first ADR we need?"],
    elena: [`What should we build first for ${name}?`, "Draft the v1 scope."],
    kai: ["Design the data model and API.", "What does the backend need for v1?"],
    levi: ["Set the security and privacy threat model.", "How should auth and personal data be handled?"],
    nicole: ["What's the cheapest reliable hosting setup?", "How do we deploy with zero downtime?"],
    sophia: ["Plan the mobile screen architecture.", "What does the mobile app need for v1?"],
    alexander: ["Plan the web app architecture.", "How do we hit our Core Web Vitals targets?"],
    diego: ["Design the offline-first PWA shell.", `How do we make ${name} installable and free to host?`],
    amara: ["What should the core flow feel like?", "Define the visual and motion system."],
    isabella: ["Which parts need media or timing-critical work?", "How do we keep imports and exports correct?"],
    jonas: ["Write the v1 test plan.", "Design the device test matrix."],
  };
  return map[id] || [`What do you own on ${name}?`, "Where should we start?"];
}
