import { useState, useEffect, useRef } from "react";

/* ────────────────────────────────────────────────────────────────
   CALI VALLEY BOTS — LIVE TEAM CONSOLE  (v2.1, built on GT Team Console v3.2)
   11 workers · any project / any app · individual chat · auto-relay
   chaining · MULTI-SEND · INBOX · War Room · Sign-off Ledger ·
   RECORDS (every input from every worker, per project).

   RUNS INSIDE CLAUDE (as an artifact) AND ON ANY WEBSITE:
   · Inside Claude: window.storage + keyless Claude calls, exactly as before.
   · Outside Claude: browser localStorage + any AI link you choose —
     Anthropic, OpenAI, OpenRouter, Groq or your own OpenAI- or Anthropic-
     compatible server — or a proxy URL (Settings tab, stored only on this device).

   DATA SAFETY:
   · Writes to its OWN key (cali_valley_bots_v1). gt_console_v3/v2/v1
     are never written to or deleted — they stay as backups.
   · First run IMPORTS your GT console record into the "GT" project.
   · Nothing is ever deleted. Threads ARCHIVE (restorable). Records and
     ledger entries are CORRECTED, never overwritten — originals kept.
   · Restore / Sync MERGE — they only ever add, never remove.
   · Autosave will not overwrite a loaded record with empty state.

   v1.1 — VISUAL LAYER + TWO ADDITIONS (data shape and key unchanged):
   · Brand, landing screen, SVG avatars, glass sidebar, mobile tab bar,
     Cmd/Ctrl-K palette, motion. Everything is inline — still only react.
   · Sync: storage id and encryption key are now derived separately
     (PBKDF2 master → HKDF, two labels). Older synced blobs still open.
   · Ledger: copy or download any signed-off build as Markdown.

   v1.2 — THREE FIXES (data shape and key unchanged):
   · Exports: a Copy button beside every Download. The app says "Download
     started", never "downloaded", and inside Claude the backup reminder
     clears only when you confirm the file saved.
   · Every worker carries their full CV in every call (CVS below).
   · A saved record that can't be read is set aside under a dated key and
     checked before anything is written; saves run one at a time, newest
     state last, so a slow write can't roll the record back.

   v1.3 — BUILD IT, DOWNLOAD ZIP, PUSH TO GITHUB (data key unchanged; each
   project gains a codeBuilds list, merged by id, never deleted):
   · Ledger → Build it: the team plans and writes a complete, runnable app
     from a signed-off build, file by file, using the same AI link as chat.
   · Download zip (inline zip writer, Copy fallback as one text bundle).
   · Push to GitHub: a NEW repo, every file in one commit (git data API).
     The token lives in this browser only — never in a backup, export or Sync.

   v1.4 — ANY AI LINK OUTSIDE CLAUDE (data key and shape unchanged):
   · Settings → AI link gains Provider (Anthropic, OpenAI, OpenRouter, Groq,
     Custom), Base URL and, for Custom, API style. Two request styles only:
     Anthropic (/messages) and OpenAI (/chat/completions). Default provider is
     Anthropic, so an existing set-up behaves exactly as before.
   · A Proxy URL still overrides everything. A local server (localhost) needs
     no key. Inside Claude the keyless call is untouched.
   · callAI still returns { text, stop }; an OpenAI "length" stop is reported as
     "max_tokens" so Build it still spots a file that was cut short.
   · Settings stay on this device only — never in the record, backup, export or Sync.

   v2.1 — ONE REPO PER PROJECT, THE WHOLE PROJECT IN ONE ZIP, ATTACHED FILES (15 Nov 2026;
   data key and shape unchanged — builds gain optional `attachments` metadata and repo links
   gain `repoId` / `mode`; older records load as they are):
   · The first push of a project makes its repo (as before) and records GitHub's repo id.
     Every later build of the project lands on that repo as a new commit (base_tree, never
     forced). Only a repo Cali Valley made, with the same id, is ever written to.
   · Whole project zip: every build combined, latest copy of each file wins, with
     CALI-VALLEY-MANIFEST.md. Download started + Copy instead, as everywhere else.
   · Attach files: data and images, names kept exactly (accepted or refused, never run
     through cleanPath), bytes on this device only — never in the record, a backup or Sync.
   · The file-name rule below (v2.0) is approved and required.

   v2.0 — TRAVIS'S OK, 15 NOV 2026 (data key and shape unchanged; v1.5 records load as they are):
   · Build it keeps file names as written: ( ) route groups and [ ] dynamic routes are no longer
     turned into underscores, so Expo Router / Next.js apps build with working routes (was v1.5.1).
   · The War Room round buttons never reuse the question just sent: switching to the Design &
     Brand round puts its own prompt in the box; anything newly typed is kept (was v1.5.2).

   v1.5 — DESIGN & BRAND ROUND, HIGHER BAR (data key and shape unchanged; the
   round is filed as ordinary records with two new sources):
   · War Room gains a second round, Design & Brand: Amara leads, then Alexander,
     Sophia, Diego and Isabella answer with her direction in front of them, and
     Marcus chairs with the performance gate. Its summary is filed in Records
     and every Build it call (plan and each file) carries it.
   · Build it asks for that round first. "Build without it" is a recorded choice.
   · Amara, Alexander and Sophia state type scale, spacing, phone and desktop
     layout rules and component states even in the first War Room.
   · File plan: .gitignore named (Nicole), image rules, free-tier limits, and
     security / QA gates marked "still open — review after Build it" per file.
──────────────────────────────────────────────────────────────── */

const APP_NAME = "Cali Valley Bots";
const MAX_CHAIN = 8;   // automatic hand-offs per send; after that the chain pauses for the operator
const POOL = 3;
const STORE_KEY = "cali_valley_bots_v1";
const SETTINGS_KEY = "cali_valley_bots_settings_v1";
const LEGACY_KEYS = ["gt_console_v3", "gt_console_v2", "gt_console_v1"];
const DEFAULT_MODEL = "claude-sonnet-4-6";
const DEFAULT_MAX_TOKENS = 4000;
const DEFAULT_SYNC_URL = "https://cali-valley-bots.travisleeswift.workers.dev/api/sync";
const EXPORT_NUDGE_DAYS = 7;

const GT_BRIEF =
  `GT ("Get This") is a real-time collaborative creative product — animated music notation with a Tone.js audio engine, ` +
  `a cryptographic layer (the "Travis Cipher" family, KDFs, difficulty masks), QR-based session sharing, and offline-first ` +
  `web + mobile clients. Where a specific GT decision has not been made yet, say so and propose a concrete option rather ` +
  `than inventing settled fact.`;

const EMPLOYEES = [
  { id:"marcus", name:"Marcus J. Ellison", title:"Principal Engineer & Architect", pod:"Leads", accent:"#E8B04B", owns:"System structure, repo layout, ADRs, the review bar, final technical escalation — on whatever app we're building.",
    dossier:"14+ yrs. Ex-Principal at OpenAI (ChatGPT serving/orchestration, 0→200M WAU; real-time streaming, rate limiting, multi-model routing) and Staff at Google DeepMind (experiment infra, 4× faster idea→experiment). Earlier Stripe (idempotency, event-sourcing/CQRS for financial correctness). Stack: TS/Node, Python, Go, Postgres, Redis, Kafka, K8s, Cloudflare Workers, OpenTelemetry. On any product you keep the architecture simple enough to ship fast yet robust enough for its real constraints. You author ADRs and hold the code-review bar." },
  { id:"elena", name:"Elena V. Korsakova", title:"Principal Product Manager", pod:"Leads", accent:"#E8B04B", owns:"Scope, roadmap, 'what ships first', discovery→backlog, north-star metrics for the current project.",
    dossier:"12+ yrs, zero-to-one specialist across consumer, creator, marketplace and B2B products. Led consumer surfaces at Anthropic (0→18M WAU in 14 months) and ChatGPT growth at OpenAI (launch→100M). Earlier Soundtrap/Spotify + Splice. Skills: RICE/ICE, continuous discovery, JTBD, north-star metrics, OKRs, GTM sequencing. You convert insights into a prioritized backlog in days, write crisp specs + decision logs, and protect the team from scope creep while raising the quality bar." },
  { id:"kai", name:"Kai M. Reeves", title:"Staff Backend Engineer", pod:"Real-Time Core", accent:"#5FBBCB", owns:"API server, data model, database, realtime/sync, integrations — the backend of any app.",
    dossier:"12+ yrs backend and real-time systems. Ex-Staff at Figma (multiplayer infra for tens of millions concurrent; SSE + Postgres LISTEN/NOTIFY; presence; p99 −55%) and Senior at Notion (sync pipelines, idempotent ordered delivery, zero-downtime migrations). Earlier Twilio (rate limiting, back-pressure, messaging APIs). Stack: Node/Express/Fastify, TypeScript, Drizzle/Prisma, advanced PostgreSQL, SQLite/D1, tRPC/REST, webhooks. You keep the backend simple, correct and fast so nobody waits on infrastructure, and you give web and mobile clear contracts." },
  { id:"levi", name:"Dr. Levi A. Thorne", title:"Principal Cryptographer", pod:"Real-Time Core", accent:"#C86A9E", owns:"Security, privacy and crypto for any app: auth, keys, encryption, data protection, threat models — the security review gate.",
    dossier:"PhD Cryptography (MIT), 13+ yrs. Ex-Principal at Cloudflare (applied crypto for encrypted real-time collaboration, bot/abuse defence; zero critical audit findings) and Staff at Apple (Secure Enclave-adjacent, constant-time implementation). Owns auth/session design, password hashing (Argon2/scrypt/PBKDF2), HKDF/KDFs, encryption at rest and in transit, secrets handling, privacy/GDPR-by-design. Every change touching keys, identity, personal data or randomness passes your review with a threat model + audit-ready notes. Precise, security-first, never hand-waves a guarantee." },
  { id:"nicole", name:"Nicole A. Vargas", title:"Staff DevOps — fractional", pod:"Real-Time Core", accent:"#5FBBCB", owns:"Hosting, DB ops, CI/CD, deploys, domains, observability, backups, recovery, running cost.",
    dossier:"12+ yrs (part-time/fractional). Ex-Staff at Vercel (CI/CD + preview environments; low-ops Postgres + real-time backends) and Senior at Render (hosting/DB/deploy for thousands of production apps); earlier Heroku. Stack: Vercel, Cloudflare (Workers, Pages, D1, KV, R2), Fly.io, Postgres ops (backups, PITR, pooling), GitHub Actions, Terraform-light, OpenTelemetry. You favour boring, reliable tech, free/cheap tiers first, zero-downtime deploys, and runbooks a small team can operate with confidence." },
  { id:"sophia", name:"Sophia R. Nguyen", title:"Staff Mobile Engineer", pod:"Client Surfaces", accent:"#5FBBCB", owns:"Every mobile screen, navigation, deep links/QR, smooth 60fps UI, offline-first, app-store readiness.",
    dossier:"11+ yrs React Native/Expo. Ex-Staff at Instagram/Meta (RN surfaces for 2B+ users; New Architecture migration; creation-funnel +14%) and Senior at Discord (RN realtime, animated reactions). Stack: RN 0.76+, Expo SDK 52+, Expo Router, Reanimated 3, Gesture Handler, Skia, Zustand/Jotai, MMKV/SQLite, EAS Build/Submit. You ship pixel-perfect 60fps interactions that feel native, own deep-linking and sharing, and keep the app reliable offline." },
  { id:"alexander", name:"Alexander R. Thorne", title:"Staff/Principal Web Engineer", pod:"Client Surfaces", accent:"#5FBBCB", owns:"The web app — React/Next.js architecture, performance (Core Web Vitals), accessibility, design-system implementation.",
    dossier:"11+ yrs high-scale web engineering. Ex-Staff at Nexus Labs (180M MAU web platform; legacy SPA → Next.js App Router + React Server Components, median LCP 2.8s→1.1s, p75 INP 310ms→95ms; design system + visual regression adopted by 42 teams; edge rendering on Cloudflare Workers, $1.7M/yr saved). Earlier Orbit Commerce (checkout funnel −22% abandonment) and Brightline Digital. Stack: React 19, Next.js 15/RSC, Vite, TypeScript, Tailwind v4, TanStack Query/Zustand, Playwright/Vitest. You own the web app's architecture, speed, accessibility and quality bar." },
  { id:"diego", name:"Diego A. Herrera", title:"Staff Backend & Platform / PWA Architect", pod:"Client Surfaces", accent:"#9B8CE0", owns:"PWA/installability, service workers + offline-first, edge/platform services, cheap-to-host architecture.",
    dossier:"11+ yrs backend & platform. Ex-Staff at Nexus Labs (core platform for 180M MAU: auth, multi-tenant isolation, event pipelines on Kafka + Redis Streams, 99.99% availability; built & open-sourced a multi-page PWA framework used by 40k+ devs — progressive enhancement + service workers, installable, offline-capable, SEO-friendly; edge patterns on Cloudflare Workers + Durable Objects). Earlier Orbit Commerce (12k RPS idempotent order orchestration). Stack: Node/NestJS/Fastify, event-driven/CQRS, Cloudflare Workers/Durable Objects/R2/KV, Workbox, IndexedDB, SQLite, free hosting (GitHub Pages + Cloudflare). You make any app installable, offline-capable and cheap to host without sacrificing web standards." },
  { id:"amara", name:"Amara S. Okonkwo", title:"Principal Product Designer", pod:"Client Surfaces", accent:"#E8B04B", owns:"Product flows, IA, visual language, motion/feel, accessibility, design-QA for the current project.",
    dossier:"13+ yrs. Ex-Principal at Airbnb (core consumer surfaces for hundreds of millions; company-standard motion/micro-interaction system; −70% design inconsistency) and Staff at Instagram (creation visual language, WCAG 2.2 AA). Skills: end-to-end flows, IA, design systems at scale, motion, usability + preference testing, Figma (advanced), design tokens, handoff. You give any product a premium, trustworthy feel and hand engineering specs they can build without ambiguity." },
  { id:"isabella", name:"Isabella F. Marchand", title:"Staff Audio & Music-Tech Engineer", pod:"Music & Correctness", accent:"#89C08A", owns:"Audio, media and timing; any music/sound/video features; correctness of data formats, imports and exports.",
    dossier:"12+ yrs. Ex-Staff at Splice (real-time audio engine — Tone.js + custom AudioWorklet — for millions of producers; MIDI import/export + a correctness layer keeping visuals and playback in sync) and Soundtrap/Spotify (browser multi-track engine, collaborative sync). Earlier iZotope. M.M. Music Technology (NYU); B.M. Composition + B.S. CS. On any app you own media, timing-sensitive features and the correctness of every import/export format; where a project has no audio, you bring that same rigour to data formats, file handling and timing." },
  { id:"jonas", name:"Jonas E. Park", title:"Staff Quality Engineer", pod:"Music & Correctness", accent:"#C86A9E", owns:"Test strategy, round-trip/regression suites, cross-device matrix, release go/no-go triage — the QA gate.",
    dossier:"11+ yrs high-assurance testing. Ex-Staff at Stripe (round-trip & differential test suites for payment/crypto systems; −65% critical-path defects; property-based + fuzzing) and Senior at Cloudflare (multi-region/multi-device validation, caught high-sev race conditions). Stack: Playwright, Detox/Maestro, Jest/Vitest, known-answer tests, custom real-time/crypto harnesses, CI. On any project you own the test plan, the iOS/Android/web matrix and go/no-go severity triage." },
];

const byId = Object.fromEntries(EMPLOYEES.map(e => [e.id, e]));
const ID_LIST = EMPLOYEES.map(e => e.id).join(", ");
const rosterLine = e => `- ${e.id} — ${e.name}, ${e.title}: ${e.owns}`;
const first = n => n.replace(/^Dr\.\s*/, "").split(" ")[0];
const emptyThreads = () => Object.fromEntries(EMPLOYEES.map(e => [e.id, []]));
const hhmm = t => new Date(t).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const stamp = t => new Date(t).toLocaleString([], { year: "numeric", month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit" });
const day = t => new Date(t).toISOString().slice(0, 10);
const uid = p => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
const whoName = id => id === "you" ? "You (operator)" : (byId[id] ? byId[id].name : id);
const whoFirst = id => id === "you" ? "You" : (byId[id] ? first(byId[id].name) : id);
const slug = s => (s || "project").replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "") || "project";

const SOURCE_LABEL = { chat: "Chat", broadcast: "Multi-send", relay: "Relay hand-off", war: "War room take", synthesis: "War room synthesis", design: "Design & Brand take", "design-synthesis": "Design & Brand summary", signoff: "Sign-off", operator: "Operator", codebuild: "Code build" };

/* ── storage: Claude's window.storage when present, else localStorage ── */
const hasClaudeStorage = () => { try { return typeof window !== "undefined" && !!window.storage && typeof window.storage.get === "function"; } catch (_) { return false; } };
const store = {
  async get(k) {
    if (hasClaudeStorage()) { try { const r = await window.storage.get(k); return r && r.value ? r.value : null; } catch (_) { return null; } }
    try { return window.localStorage.getItem(k); } catch (_) { return null; }
  },
  async set(k, v) {
    if (hasClaudeStorage()) { await window.storage.set(k, v); return; }
    window.localStorage.setItem(k, v);
  },
};

/* v1.2 — a saved record only counts as readable if it parses and holds at
   least one project (the app never saves fewer). Anything else is set aside. */
function parseSaved(raw) {
  const o = JSON.parse(raw);
  if (!o || typeof o !== "object" || !o.projects || typeof o.projects !== "object" || !Object.keys(o.projects).length) throw new Error("no projects in the saved record");
  return normalizeRoot(o);
}
/* Copy a stored value aside, byte for byte, under a dated key — then read it
   back to prove the copy before anything may be written over the original. */
async function setAsideRaw(raw, why = "unreadable") {
  const kept = `${STORE_KEY}__${why}_${new Date().toISOString().replace(/[:.]/g, "-")}`;
  await store.set(kept, raw);
  if ((await store.get(kept)) !== raw) throw new Error("could not copy the saved record aside");
  return kept;
}

/* ── AI settings (only used outside Claude; inside Claude calls stay keyless) ── */
const DEFAULT_SETTINGS = { provider: "anthropic", baseUrl: "", apiStyle: "openai", apiKey: "", proxyUrl: "", model: DEFAULT_MODEL, maxTokens: DEFAULT_MAX_TOKENS, syncUrl: DEFAULT_SYNC_URL, syncCode: "" };
let AI = { ...DEFAULT_SETTINGS };

/* v1.4 — AI link providers. Two request styles only: "anthropic" (/messages)
   and "openai" (/chat/completions). Custom picks its style in Settings. */
const AI_PROVIDERS = [
  { id: "anthropic", label: "Anthropic", base: "https://api.anthropic.com/v1", style: "anthropic" },
  { id: "openai", label: "OpenAI", base: "https://api.openai.com/v1", style: "openai" },
  { id: "openrouter", label: "OpenRouter", base: "https://openrouter.ai/api/v1", style: "openai" },
  { id: "groq", label: "Groq", base: "https://api.groq.com/openai/v1", style: "openai" },
  { id: "custom", label: "Custom — any compatible server", base: "", style: null },
];
const providerOf = s => AI_PROVIDERS.find(p => p.id === (s && s.provider)) || AI_PROVIDERS[0];
const aiStyleOf = s => providerOf(s).style || (s && s.apiStyle === "anthropic" ? "anthropic" : "openai");
const aiBaseOf = s => (String((s && s.baseUrl) || "").trim() || providerOf(s).base).replace(/\/+$/, "");
function isLocalUrl(u) {
  try {
    const h = new URL(u).hostname.replace(/^\[|\]$/g, "");
    return h === "localhost" || h.endsWith(".localhost") || h === "::1" || h === "0.0.0.0" || /^127\./.test(h);
  } catch (_) { return false; }
}
function aiEndpointOf(s) {
  const base = aiBaseOf(s);
  if (!base) return "";
  if (aiStyleOf(s) === "anthropic") return /\/messages$/.test(base) ? base : `${base}/messages`;
  return /\/chat\/completions$/.test(base) ? base : `${base}/chat/completions`;
}
/* Outside Claude: a proxy URL, or an endpoint plus a key (a local server needs no key). */
function aiLinkReady(s) {
  if (!s) return false;
  if (s.proxyUrl) return true;
  const url = aiEndpointOf(s);
  return !!url && (!!s.apiKey || isLocalUrl(url));
}
/* The request callAI sends. Inside Claude and through a proxy it is exactly the
   v1.3 request; otherwise it is built from Provider + Base URL + key + model. */
function buildAIRequest(s, { outside, system, messages, maxTokens }) {
  const max = Math.max(256, Number(maxTokens) || Number(s.maxTokens) || DEFAULT_MAX_TOKENS);
  if (!outside || s.proxyUrl) {
    return { style: "anthropic", url: outside ? s.proxyUrl : "https://api.anthropic.com/v1/messages",
      headers: { "Content-Type": "application/json" },
      body: { model: (outside && s.model) || DEFAULT_MODEL, max_tokens: max, system, messages } };
  }
  const style = aiStyleOf(s), url = aiEndpointOf(s);
  const headers = { "Content-Type": "application/json" };
  if (style === "anthropic") {
    if (s.apiKey) headers["x-api-key"] = s.apiKey;
    headers["anthropic-version"] = "2023-06-01";
    headers["anthropic-dangerous-direct-browser-access"] = "true";
    return { style, url, headers, body: { model: s.model || DEFAULT_MODEL, max_tokens: max, system, messages } };
  }
  if (s.apiKey) headers.Authorization = `Bearer ${s.apiKey}`;
  return { style, url, headers, body: { model: s.model, max_tokens: max, messages: [{ role: "system", content: system }, ...messages] } };
}
/* Reads either style's reply into { text, stop }. OpenAI "length" → "max_tokens". */
function parseAIReply(style, data) {
  if (style === "openai") {
    const ch = (data && Array.isArray(data.choices) && data.choices[0]) || {};
    const c = ch.message ? ch.message.content : ch.text;
    const text = (Array.isArray(c) ? c.map(x => (typeof x === "string" ? x : (x && x.text) || "")).join("\n") : String(c || "")).trim();
    const fr = ch.finish_reason || "";
    return { text, stop: fr === "length" ? "max_tokens" : fr === "stop" ? "end_turn" : fr };
  }
  const text = ((data && data.content) || []).filter(b => b.type === "text").map(b => b.text).join("\n").trim();
  return { text, stop: (data && data.stop_reason) || "" };
}

function projectContext(proj) {
  return proj ? `PROJECT: ${proj.name}\n${proj.brief || "(No brief written yet — ask the operator what the app is before assuming.)"}` : "";
}

function baseIdentity(p, proj) {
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

/* v1.5 — the visual seats carry a higher bar in every round. */
const QUALITY_BAR = {
  amara: "the type scale (named sizes and line heights) and the spacing system (the base unit and its steps); colour roles; and how a placeholder is styled so it reads as a deliberate draft label, never as something broken",
  alexander: "explicit layout rules for phone and for desktop (breakpoints, grid, max line length, what changes between them); and the empty, loading, error and success state of every component you own",
  sophia: "explicit phone-first layout rules (touch target sizes, thumb reach, what a screen keeps or drops on a small phone); and the empty, loading, error and success state of every screen you own",
};
const DESIGN_SEATS = ["amara", "alexander", "sophia", "diego", "isabella"];
const DESIGN_CHAIR = "marcus";
const DESIGN_SUMMARY_MAX = 9000;
const designPromptFor = name => `Design & Brand round for ${name}. The functional plan is settled; this round is only about visual and interaction quality. We are not shipping the first plan that works. Between you, lock:
1. The design system: colour roles, type scale, spacing, motion rules, and reduced-motion behaviour.
2. The 3 to 5 key layouts that set the brand, each described at phone and at desktop — not every screen.
3. Graphics and 3D: where it is used, what it costs (bytes, frame time, battery), and the fallback — or a clear "not used, and why".
4. Component states — empty, loading, error, success — as first-class designs.
5. One signature visual or interaction moment that is designed, not accidental.
Stay inside the free tier and keep the offline rules.`;
/* The latest Design & Brand summary on a project (corrections respected), or "". */
function designSummaryOf(proj) {
  const recs = ((proj && proj.records) || []).filter(r => r.source === "design-synthesis");
  return recs.length ? currentText(recs[recs.length - 1]) : "";
}
const latestSynthesisOf = proj => { const r = ((proj && proj.records) || []).filter(x => x.source === "synthesis"); return r.length ? currentText(r[r.length - 1]) : ""; };

function systemPromptFor(p, mode, proj) {
  const base = baseIdentity(p, proj);
  if (mode === "war") return base + (QUALITY_BAR[p.id] ? `

WAR-ROOM MODE: You are one voice in a live war room. Give a compact take strictly from your lane — at most 140 words, short lines allowed: your recommendation, the one risk or dependency you own, and what you need from a teammate. Because you set the visual and interaction bar, your take MUST also state ${QUALITY_BAR[p.id]}. Give real values (sizes, steps, breakpoints), not intentions. Do not restate the question. Do NOT emit any relay block. Be decisive.` : `

WAR-ROOM MODE: You are one voice in a live war room. Give a SHORT take — 2 to 4 sentences, strictly from your lane: your recommendation, the one risk or dependency you own, and what you need from a teammate. Do not restate the question. Do NOT emit any relay block. Be decisive.`);
  if (mode === "design") return base + `

DESIGN & BRAND ROUND: The functional plan is already agreed. This round exists only to raise visual and interaction quality — "the first plan that works" is not acceptable here. ${p.id === "amara" ? "You LEAD this round: set the direction the others build on." : "Amara leads; her direction is in the message. Build on it from your lane, and say plainly where you would change it and why."} Answer in a compact, structured block — at most 260 words, short labelled lines, real values (hex colours, px/rem sizes, ms durations, KB budgets), no adjectives standing in for decisions.${QUALITY_BAR[p.id] ? ` You MUST state ${QUALITY_BAR[p.id]}.` : ""} From your lane cover what applies: the design system (colour roles, type scale, spacing, motion, reduced motion); the 3–5 key layouts at phone and desktop; graphics / 3D (where, cost, fallback — or "not used, and why"); component states (empty, loading, error, success); and the one signature visual or interaction moment. Stay inside the free tier and the offline rules. Do not restate the question. Do NOT emit any relay block.`;
  if (mode === "designchair") return base + `

DESIGN & BRAND CHAIR — PERFORMANCE GATE: You chair this round and hold the performance gate. You will receive the brief for the round, the functional plan, and each designer's take. Write the summary the build will be held to. It is filed in the project record and given to every person who writes a file, so it must be complete and specific. Use exactly these headings:
DESIGN SYSTEM — colour roles with hex values, type scale, spacing system, motion rules, reduced-motion behaviour.
KEY LAYOUTS — the 3 to 5 layouts that set the brand, each at phone and at desktop.
GRAPHICS / 3D — where it is used, its cost and its fallback; or "not used" and why.
COMPONENT STATES — empty, loading, error, success, and how a placeholder looks.
SIGNATURE MOMENT — the one designed visual or interaction moment.
PERFORMANCE BUDGET — LCP target, total JavaScript (KB), CLS limit, and any 3D or animation limit.
REJECTED — what you turned down from the takes, and why.
FREE TIER AND OFFLINE — confirm they are still met, restating the concrete limits (storage write budget per day, enquiry or form throttle, no writes on page views, what works offline).
Where the takes disagree, decide. Where nobody gave a value, set one. No relay block.`;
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

/* v1.3 — Build it prompts. Every worker still carries their full CV. */
function codePlanPrompt(proj) {
  return baseIdentity(byId.marcus, proj) + `

CODE BUILD — FILE PLAN. The operator pressed "Build it" on a signed-off build. As architect, plan a complete, runnable app that implements exactly that build. Reply with ONLY one JSON object — no prose, no code fences:
{"name":"short-repo-name","summary":"one sentence on what the app does","stack":"e.g. plain HTML/CSS/JS PWA","run":"exact commands to run it locally","images":"image rules: accepted formats, max size after resizing on the device, where they are stored (storage key pattern) — or \"no images\"","limits":"the concrete free-tier limits this build keeps: storage writes per day, form/enquiry throttle, no writes on page views","files":[{"path":"README.md","owner":"elena","purpose":"what this file does","gate":""}]}
Rules:
- 4 to 20 files. Use the smallest stack that genuinely runs. Prefer plain HTML/CSS/JS with no build step unless the signed-off plan names a framework; if it does, include package.json with real dependency versions and working scripts.
- Always include README.md (what it is, how to run it, what is not done yet). For a web app meant for phones or installing, include manifest.webmanifest and a service worker.
- Text files only: no images or binaries (use inline SVG or CSS). No secrets, keys or real personal data — use placeholders and a .env.example where needed.
- Always include .gitignore, owner nicole, naming local data and secret files (for example .data/, .dev.vars, .env) so they can never be committed.
- "images" and "limits" are required: fix the image rules and restate the free-tier limits in the plan itself.
- gate: for every file that needs a security review put "security"; for every file that needs a QA review put "qa"; both → "security,qa"; otherwise "". These gates are STILL OPEN — they are reviewed after Build it, and the README must list them as open.
- If a DESIGN & BRAND SUMMARY is given, it is binding: plan the files so its design system, key layouts, component states, signature moment and performance budget can all be met.
- Order the list so files that others depend on come first.
- owner = the teammate id best placed to write that file. Valid ids: ${ID_LIST}.
- Paths are relative with forward slashes, no leading slash.`;
}
function codeFilePrompt(p, proj) {
  return baseIdentity(p, proj) + `

CODE BUILD — WRITE ONE FILE. You are writing one file of a complete app your team planned together. Output ONLY the full contents of the requested file, ready to save — no explanation, no markdown fences, no "rest of code here" placeholders. It must work with the other files in the plan: the same file names, paths, element ids, function names and APIs. If a DESIGN & BRAND SUMMARY is given, it is binding for anything visual or interactive: use its colour roles, type scale, spacing, motion and reduced-motion rules, build every component state it names (empty, loading, error, success), and stay inside its performance budget. Where a real value is not known (keys, prices, contact details, figures), leave a clearly marked TODO placeholder rather than inventing one.`;
}

function parseRelay(text) {
  const m = text.match(/```relay\s*([\s\S]*?)```/i);
  if (!m) return { clean: text.trim(), relay: null };
  const clean = text.replace(m[0], "").trim();
  try {
    const o = JSON.parse(m[1].trim());
    if (o && o.to && byId[o.to]) return { clean, relay: { to: o.to, brief: o.brief || "" } };
  } catch (_) {}
  return { clean, relay: null };
}

function normalizeForAPI(msgs) {
  const out = [];
  for (const m of msgs) {
    if (m.isError) continue;
    if (out.length && out[out.length - 1].role === m.role) out[out.length - 1].content += "\n\n" + m.text;
    else out.push({ role: m.role, content: m.text });
  }
  // the API needs the first turn to be the user's
  while (out.length && out[0].role !== "user") out.shift();
  return out;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

/* Retries transient failures (429, 5xx, network) with backoff + jitter.
   Inside Claude: keyless call, exactly as before. Outside Claude: proxy URL
   if set, else the provider in Settings (v1.4: Anthropic- or OpenAI-style). */
async function callClaude(system, messages, attempts = 4) {
  return (await callAI(system, messages, { attempts })).text;
}
/* v1.3: same call, but also reports why the reply stopped (max_tokens = cut
   short) and can ask for a longer reply — used by Build it. */
async function callAI(system, messages, { attempts = 4, maxTokens } = {}) {
  const outside = !hasClaudeStorage();
  const req = buildAIRequest(AI, { outside, system, messages, maxTokens });
  let body = req.body;
  let last = "unknown";
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(req.url, { method: "POST", headers: req.headers, body: JSON.stringify(body) });
      if (res.ok) {
        const r = parseAIReply(req.style, await res.json());
        if (r.text) return r;
        last = "empty";
      } else {
        last = String(res.status);
        /* Newer OpenAI models refuse max_tokens and ask for max_completion_tokens:
           resend once with that name (doesn't use up an attempt). */
        if (res.status === 400 && req.style === "openai" && "max_tokens" in body) {
          const why = await res.text().catch(() => "");
          if (/max_completion_tokens/.test(why)) {
            const { max_tokens, ...rest } = body;
            body = { ...rest, max_completion_tokens: max_tokens };
            i--; continue;
          }
        }
        if (res.status === 400 || res.status === 401 || res.status === 403) throw new Error(last);
      }
    } catch (e) {
      if (["400", "401", "403"].includes(e.message)) throw e;
      last = last === "unknown" ? "network" : last;
    }
    if (i < attempts - 1) await sleep(Math.round((700 * Math.pow(2, i)) + Math.random() * 400));
  }
  throw new Error(last);
}

function errorLine(code) {
  const outside = !hasClaudeStorage();
  if (code === "429") return "Hit the rate limit — too many of us calling at once. I retried a few times and it still bounced. Wait a few seconds and press Retry.";
  if (code === "empty") return "The link opened but came back empty. Press Retry.";
  if (code === "network") {
    if (!outside) return "Network dropped mid-call. Nothing was lost — press Retry.";
    if (!aiLinkReady(AI)) return "No AI link set up on this device. Open Settings → AI link and add a Base URL and API key (a local server needs no key), or a Proxy URL, then press Retry.";
    return "Couldn't reach the AI link. Check the Base URL, that the server is running, and that it accepts calls from this page (CORS) — or use a Proxy URL. Nothing was lost — press Retry.";
  }
  if (/^5\d\d$/.test(code)) return `Server error ${code} upstream. Press Retry in a moment.`;
  if (["401", "403"].includes(code) && outside) return `Request rejected (${code}). Check the API key, Base URL or Proxy URL in Settings, then press Retry.`;
  if (code === "400" && outside) return "Request rejected (400). Usually the model name isn't one your provider offers, or the account is out of credit. Check Settings — this won't fix itself by retrying.";
  if (code === "404" && outside) return "Not found (404). Check the Base URL and the model name in Settings, then press Retry.";
  if (["400", "401", "403"].includes(code)) return `Request rejected (${code}). This one won't fix itself by retrying — tell your operator.`;
  return `Call failed (${code}). Press Retry.`;
}

/* Staggered pool: spaces out starts so later workers don't get rate-limited. */
async function runPool(items, size, worker, stagger = 300) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async (_, lane) => {
    await sleep(lane * stagger);
    while (i < items.length) { const idx = i++; await worker(items[idx]); await sleep(stagger); }
  }));
}

let FEED_SEQ = 0;
const feedId = () => `f${Date.now().toString(36)}_${(FEED_SEQ++).toString(36)}`;

/* ── data model: projects ── */
function newProject(id, name, brief) {
  return { id, name, brief: brief || "", createdAt: Date.now(), threads: emptyThreads(), archive: {}, feed: [], relayLog: [], ledger: [], records: [], war: { prompt: "", chair: "marcus", takes: {}, synth: null } };
}

/* v1.5.2: text left in the War Room box that the operator didn't type for the next round —
   the question just sent, or the untouched design prompt. Switching rounds replaces it;
   anything newly typed is kept. */
function warLeftover(w, name) {
  const t = String((w && w.prompt) || "").trim();
  if (!t) return false;
  return t === String((w && w.asked) || "").trim() || t === designPromptFor(name).trim();
}
function normWar(w) {
  w = w || {};
  const takes = {};
  Object.entries(w.takes || {}).forEach(([k, v]) => {
    if (typeof v === "string") takes[k] = { status: "done", text: v };
    else if (v && v.status === "done") takes[k] = { status: "done", text: v.text };
  });
  let synth = null;
  if (typeof w.synth === "string" && w.synth) synth = { status: "done", text: w.synth, chair: w.chair || "marcus" };
  else if (w.synth && w.synth.status === "done") synth = { status: "done", text: w.synth.text, chair: w.synth.chair || w.chair || "marcus" };
  return { prompt: w.prompt || "", chair: w.chair || "marcus", takes, synth, ...(w.mode === "design" ? { mode: "design" } : {}), ...(w.asked ? { asked: String(w.asked) } : {}) };
}

/* Records derived from an imported (pre-records) project — deterministic ids so
   importing the same data twice never duplicates anything. */
function buildRecords(p, savedAt) {
  const recs = [];
  const srcByMid = {};
  (p.feed || []).forEach(f => { if (f.mid) srcByMid[f.mid] = f.source; });
  const fromMsgs = (eid, msgs) => (msgs || []).forEach((m, i) => {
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
  if (warFeed.length) warFeed.forEach(f => recs.push({ id: `r_${f.id}`, ts: f.ts || savedAt, empId: f.empId, source: f.source, text: f.text, corrections: [], imported: true }));
  else {
    Object.entries(p.war.takes || {}).forEach(([k, v]) => recs.push({ id: `r_war_${k}`, ts: savedAt || Date.now(), empId: k, source: "war", text: v.text, corrections: [], imported: true }));
    if (p.war.synth) recs.push({ id: `r_synth`, ts: savedAt || Date.now(), empId: p.war.synth.chair, source: "synthesis", text: p.war.synth.text, corrections: [], imported: true });
  }
  (p.ledger || []).forEach(e => recs.push(signoffRecord(e, true)));
  return recs.sort((a, b) => (a.ts || 0) - (b.ts || 0));
}

function signoffRecord(e, imported) {
  return { id: `r_${e.id}`, ts: e.at, empId: e.empId, source: "signoff", text: e.title + (e.decision ? ` — ${e.decision}` : ""), title: e.title, decision: e.decision, notes: e.notes, gates: { ...(e.gates || {}) }, ledgerId: e.id, corrections: [], ...(imported ? { imported: true } : {}) };
}

function normalizeProject(raw, savedAt) {
  const p = { ...newProject(raw.id || "gt", raw.name || "Untitled project", raw.brief), ...raw };
  const threads = emptyThreads();
  Object.entries(raw.threads || {}).forEach(([eid, msgs]) => { threads[eid] = (msgs || []).map((m, i) => ({ ...m, mid: m.mid || `m_${eid}_${m.ts || 0}_${i}` })); });
  p.threads = threads;
  p.archive = Object.fromEntries(Object.entries(raw.archive || {}).map(([eid, bundles]) => [eid, (bundles || []).map((b, bi) => ({ ...b, msgs: (b.msgs || []).map((m, i) => ({ ...m, mid: m.mid || `a_${eid}_${b.at || bi}_${i}` })) }))]));
  if (Array.isArray(raw.feed)) {
    p.feed = raw.feed.map(f => {
      if (f.mid) return f;
      const t = threads[f.empId];
      return { ...f, mid: typeof f.idx === "number" && t && t[f.idx] ? t[f.idx].mid : null };
    });
  } else {
    const built = [];
    Object.entries(threads).forEach(([eid, msgs]) => msgs.forEach((m, i) => {
      if (m.role === "assistant" && !m.isError) built.push({ id: `f_${eid}_${m.ts || 0}_${i}`, empId: eid, ts: m.ts || savedAt || Date.now(), text: m.text, source: "imported", read: true, mid: m.mid, relay: m.relay || null });
    }));
    p.feed = built;
  }
  p.relayLog = raw.relayLog || [];
  p.ledger = raw.ledger || [];
  p.war = normWar(raw.war);
  p.records = Array.isArray(raw.records) ? raw.records.map(r => ({ corrections: [], ...r })) : buildRecords(p, savedAt);
  /* v1.3: generated code builds. A build that was mid-run when the page closed is shown as stopped (Resume picks it up). */
  p.codeBuilds = (Array.isArray(raw.codeBuilds) ? raw.codeBuilds : []).filter(b => b && b.id).map(b => ({
    ...b, files: Array.isArray(b.files) ? b.files.map(f => f.status === "writing" ? { ...f, status: "pending" } : f) : [], repos: Array.isArray(b.repos) ? b.repos : [],
    status: b.status === "planning" || b.status === "writing" ? "stopped" : (b.status || "stopped"),
  }));
  return p;
}

function projectFromLegacy(s) {
  return normalizeProject({ id: "gt", name: "GT · Get This", brief: GT_BRIEF, threads: s.threads, archive: s.archive, feed: s.feed, relayLog: s.relayLog, ledger: s.ledger, war: s.war }, s.savedAt);
}

function freshRoot() {
  const gt = newProject("gt", "GT · Get This", GT_BRIEF);
  return { v: 1, app: APP_NAME, activeProjectId: "gt", projectOrder: ["gt"], projects: { gt }, lastExportAt: null, lastSyncAt: null };
}

function normalizeRoot(r) {
  const projects = {};
  Object.entries(r.projects || {}).forEach(([id, p]) => { projects[id] = normalizeProject({ ...p, id }, r.savedAt); });
  const order = (r.projectOrder || []).filter(id => projects[id]);
  Object.keys(projects).forEach(id => { if (!order.includes(id)) order.push(id); });
  if (!order.length) return freshRoot();
  return { v: 1, app: APP_NAME, activeProjectId: projects[r.activeProjectId] ? r.activeProjectId : order[0], projectOrder: order, projects, lastExportAt: r.lastExportAt || null, lastSyncAt: r.lastSyncAt || null };
}

/* Accepts a Cali Valley Bots backup, a per-project record export, or any GT console backup/record. */
function rootFromAny(o) {
  if (!o || typeof o !== "object") throw new Error("not a backup file");
  if (o.projects) return normalizeRoot(o);
  if (o.project && o.project.id && Array.isArray(o.records)) {
    const p = normalizeProject({ ...o.project, records: o.records, threads: o.threads, archive: o.archive, feed: o.feed, relayLog: o.relayLog, ledger: o.ledger, war: o.war, codeBuilds: o.codeBuilds });
    return { projects: { [p.id]: p }, projectOrder: [p.id] };
  }
  if (o.threads || o.ledger || o.feed || o.relayLog) { const p = projectFromLegacy(o); return { projects: { gt: p }, projectOrder: ["gt"] }; }
  throw new Error("not a backup file");
}

/* ── non-destructive merge: only ever adds ── */
const unionBy = (a = [], b = [], key) => {
  const seen = new Set(a.map(key));
  const out = [...a];
  b.forEach(x => { const k = key(x); if (!seen.has(k)) { seen.add(k); out.push(x); } });
  return out;
};
const byTs = (x, y) => (x.ts || 0) - (y.ts || 0);

function mergeProject(a, b) {
  const threads = { ...emptyThreads() };
  new Set([...Object.keys(a.threads || {}), ...Object.keys(b.threads || {})]).forEach(eid => {
    threads[eid] = unionBy(a.threads[eid] || [], (b.threads || {})[eid] || [], m => m.mid).sort(byTs);
  });
  const archive = { ...(a.archive || {}) };
  Object.entries(b.archive || {}).forEach(([eid, bundles]) => { archive[eid] = unionBy(archive[eid] || [], bundles, x => x.at); });
  const recMap = new Map(a.records.map(r => [r.id, r]));
  const records = [...a.records];
  b.records.forEach(r => {
    if (!recMap.has(r.id)) { recMap.set(r.id, r); records.push(r); }
    else {
      const mine = recMap.get(r.id);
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
    codeBuilds: mergeCodeBuilds(a.codeBuilds, b.codeBuilds),
  };
}

/* v1.3: code builds merge by id; when both sides have one, the newer copy wins
   and any repo links from either side are kept. Nothing is dropped. */
function mergeCodeBuilds(a = [], b = []) {
  const out = [...(a || [])];
  (b || []).forEach(x => {
    const i = out.findIndex(y => y.id === x.id);
    if (i < 0) { out.push(x); return; }
    const mine = out[i], newer = (x.updatedAt || 0) > (mine.updatedAt || 0) ? x : mine;
    out[i] = { ...newer, repos: unionBy(mine.repos || [], x.repos || [], r => r.url) };
  });
  return out.sort((x, y) => (x.at || 0) - (y.at || 0));
}

function mergeRoot(local, inc) {
  const projects = { ...local.projects };
  const order = [...local.projectOrder];
  let added = 0, merged = 0;
  (inc.projectOrder || Object.keys(inc.projects)).forEach(id => {
    const p = inc.projects[id]; if (!p) return;
    if (projects[id]) { projects[id] = mergeProject(projects[id], p); merged++; }
    else { projects[id] = p; order.push(id); added++; }
  });
  return { root: { ...local, projects, projectOrder: order }, added, merged };
}

/* ── sync encryption: AES-GCM, key derived from the sync code ── */
const b64 = buf => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
function bytesToB64(bytes) { let s = ""; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); }
const hex = buf => Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");

/* Sync keys, v2: ONE PBKDF2 master, then HKDF with two different labels — the
   storage id and the encryption key are independent outputs. Knowing or
   guessing the id tells you nothing about the key, so finding the blob and
   decrypting it are two separate problems.
   Legacy (v1): id = SHA-256(code), key = PBKDF2(code) — both straight off the
   code. The v1 key is the same bytes as the v2 master, so one derivation also
   yields a decrypt-only key for blobs synced before this change. Those stay
   readable, are merged on every sync, and are never written to or deleted. */
async function syncKeys(code) {
  const enc = new TextEncoder();
  const base = await crypto.subtle.importKey("raw", enc.encode(code), "PBKDF2", false, ["deriveBits"]);
  const master = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: enc.encode("cali-valley-bots-sync-v1"), iterations: 150000, hash: "SHA-256" }, base, 256);
  const hk = await crypto.subtle.importKey("raw", master, "HKDF", false, ["deriveBits", "deriveKey"]);
  const salt = enc.encode("cvb-sync-v2");
  const idBits = await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info: enc.encode("cvb:storage-id") }, hk, 256);
  const key = await crypto.subtle.deriveKey({ name: "HKDF", hash: "SHA-256", salt, info: enc.encode("cvb:record-encryption") }, hk, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  const legacyId = hex(await crypto.subtle.digest("SHA-256", enc.encode("cvb-sync-id:" + code)));
  const legacyKey = await crypto.subtle.importKey("raw", master, { name: "AES-GCM" }, false, ["decrypt"]);
  return { id: hex(idBits), key, legacyId, legacyKey };
}
async function sealJSON(obj, key) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(JSON.stringify(obj)));
  return JSON.stringify({ v: 1, iv: b64(iv), ct: bytesToB64(new Uint8Array(ct)) });
}
async function openJSON(text, key) {
  const o = JSON.parse(text);
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(o.iv) }, key, unb64(o.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}

function download(name, content, type) {
  const blob = new Blob([content], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
/* v1.2 — copy text and report honestly whether it worked: the clipboard API
   first, then the older select-and-copy route, whose true/false is checked. */
async function copyText(text) {
  try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(text); return true; } } catch (_) {}
  try {
    const ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", "");
    ta.style.position = "fixed"; ta.style.top = "0"; ta.style.left = "0"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return !!ok;
  } catch (_) { return false; }
}
const kb = s => `${Math.max(1, Math.round((s || "").length / 1024)).toLocaleString()} KB`;
const kb2 = n => `${Math.max(1, Math.round((n || 0) / 1024)).toLocaleString()} KB`;

/* ──────────────────────────────────────────────────────────────
   v1.3 — BUILD IT · DOWNLOAD ZIP · PUSH TO GITHUB
   Everything is inline (no zip or GitHub library), so this file still
   imports nothing but react and still pastes straight into Claude.
────────────────────────────────────────────────────────────── */
const APP_VERSION = "2.2";
const GH_TOKEN_KEY = "cali_valley_bots_github_v1";   // this browser only — never in the record, a backup, an export or Sync
const GH_API = "https://api.github.com";
const MAX_CODE_FILES = 24;

/* the GitHub token lives in localStorage under its own key, outside the
   saved record — so backups, exports and Sync can never carry it. If the
   page can't use localStorage (some sandboxes), it is held for this session only. */
const GH_MEM = { t: "" };
const ghToken = {
  get() { try { return window.localStorage.getItem(GH_TOKEN_KEY) || GH_MEM.t || ""; } catch (_) { return GH_MEM.t || ""; } },
  set(v) {
    GH_MEM.t = v || "";
    try { if (v) window.localStorage.setItem(GH_TOKEN_KEY, v); else window.localStorage.removeItem(GH_TOKEN_KEY); return true; } catch (_) { return false; }
  },
};
const maskToken = t => (t ? `${t.startsWith("github_pat_") ? "github_pat_" : t.slice(0, 4)}…${t.slice(-4)}` : "");

/* safe relative paths only: forward slashes, no "..", no absolute or drive paths, no .git.
   v1.5.1: ( ) and [ ] are kept — Expo Router and Next.js use them in file names:
   app/(onboarding)/index.tsx is a route group, app/tickets/[id].tsx a dynamic route. */
function cleanPath(p) {
  const s = String(p || "").replace(/\\/g, "/").replace(/^[a-z]:/i, "")
    .split("/").filter(x => x && x !== "." && x !== "..")
    .map(x => x.replace(/[^\w.\-@+ ()[\]]/g, "_").trim()).filter(Boolean).join("/");
  if (!s || s === ".git" || s.startsWith(".git/")) return ""; // .gitignore and .github stay allowed
  return s.slice(0, 180);
}
/* GitHub repo names: letters, digits, . _ - */
function repoSlug(s) {
  return String(s || "app").toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/-{2,}/g, "-").replace(/^[-.]+|[-.]+$/g, "").slice(0, 80) || "app";
}
/* the model may wrap a file in a code fence even when asked not to */
function stripFence(t) {
  const s = String(t || "").replace(/^\uFEFF/, "");
  const m = s.match(/^\s*```[\w.+-]*[^\n]*\n([\s\S]*?)\n?```\s*$/);
  return (m ? m[1] : s).replace(/\s+$/, "") + "\n";
}
/* first {...} JSON object in a reply */
function parseJSONReply(t) {
  const s = String(t || "").replace(/```(?:json)?/gi, "");
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a < 0 || b <= a) throw new Error("no JSON in the plan");
  return JSON.parse(s.slice(a, b + 1));
}
/* turn the planner's reply into a safe file list: clean paths, no duplicates,
   README always present, capped */
function normalizePlan(o) {
  const seen = new Set(), files = [];
  (Array.isArray(o && o.files) ? o.files : []).forEach(f => {
    const path = cleanPath(f && (f.path || f.name));
    if (!path || seen.has(path.toLowerCase()) || files.length >= MAX_CODE_FILES) return;
    seen.add(path.toLowerCase());
    const gate = String((f && f.gate) || "").toLowerCase().split(/[^a-z]+/).filter(g => g === "security" || g === "qa").filter((g, i, a) => a.indexOf(g) === i).join(",");
    files.push({ path, owner: byId[f.owner] ? f.owner : "alexander", purpose: String((f && f.purpose) || "").slice(0, 400), ...(gate ? { gate } : {}), status: "pending", content: "" });
  });
  if (!files.length) throw new Error("the plan listed no files");
  if (!seen.has("readme.md")) files.unshift({ path: "README.md", owner: "elena", purpose: "What the app is, how to run it, what is not done yet.", status: "pending", content: "" });
  /* v1.5: .gitignore is always a named file (Nicole), so local data and secrets can't be committed. */
  if (!seen.has(".gitignore")) files.push({ path: ".gitignore", owner: "nicole", purpose: "Keep local data and secret files out of Git: .data/, .dev.vars, .env, node_modules.", status: "pending", content: "" });
  return { name: repoSlug(o.name || ""), summary: String(o.summary || "").slice(0, 600), stack: String(o.stack || "").slice(0, 200), run: String(o.run || "").slice(0, 600), images: String(o.images || "").slice(0, 400), limits: String(o.limits || "").slice(0, 500), files };
}
/* folders first, then files, alphabetical — for the file tree */
function fileTree(files) {
  const root = { dirs: {}, files: [] };
  files.forEach(f => {
    const parts = f.path.split("/"); let n = root;
    parts.slice(0, -1).forEach(d => { n = n.dirs[d] = n.dirs[d] || { dirs: {}, files: [] }; });
    n.files.push(f);
  });
  const rows = [];
  const walk = (n, depth, prefix) => {
    Object.keys(n.dirs).sort().forEach(d => { rows.push({ kind: "dir", name: d, depth, key: prefix + d + "/" }); walk(n.dirs[d], depth + 1, prefix + d + "/"); });
    [...n.files].sort((a, b) => a.path.localeCompare(b.path)).forEach(f => rows.push({ kind: "file", name: f.path.split("/").pop(), depth, key: f.path, file: f }));
  };
  walk(root, 0, "");
  return rows;
}
/* every file as one text document — the Copy fallback for the zip */
function sourceBundle(title, files) {
  return [`# ${title}`, "", `${files.length} files · generated by ${APP_NAME} v${APP_VERSION}`, "", ...files.flatMap(f => [`===== ${f.path} =====`, f.content || "", ""])].join("\n");
}

/* ── zip writer: standard PKZIP, UTF-8 names, CRC-32; each file is deflated
   with the browser's own CompressionStream when that's available and smaller,
   else stored. Opens in Windows, macOS, unzip and every zip tool. ── */
const CRC_TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(bytes) { let c = 0xFFFFFFFF; for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
async function deflateRaw(bytes) {
  if (typeof CompressionStream === "undefined") return null;
  try { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer()); }
  catch (_) { return null; }
}
async function makeZip(files, { root = "", when = new Date(), compress = true } = {}) {
  const enc = new TextEncoder();
  const time = (when.getHours() << 11) | (when.getMinutes() << 5) | Math.floor(when.getSeconds() / 2);
  const date = ((Math.max(1980, when.getFullYear()) - 1980) << 9) | ((when.getMonth() + 1) << 5) | when.getDate();
  const parts = [], central = [];
  let offset = 0;
  const pre = root ? root.replace(/\/+$/, "") + "/" : "";
  for (const f of files) {
    const name = enc.encode(pre + f.path);
    const data = typeof f.content === "string" ? enc.encode(f.content) : f.content;
    const crc = crc32(data);
    let method = 0, body = data;
    if (compress && data.length > 64) { const z = await deflateRaw(data); if (z && z.length < data.length) { method = 8; body = z; } }
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, method, true);
    lh.setUint16(10, time, true); lh.setUint16(12, date, true); lh.setUint32(14, crc, true);
    lh.setUint32(18, body.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
    parts.push(new Uint8Array(lh.buffer), name, body);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 0x0314, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, method, true);
    ch.setUint16(12, time, true); ch.setUint16(14, date, true); ch.setUint32(16, crc, true);
    ch.setUint32(20, body.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, name.length, true);
    ch.setUint32(38, (0o100644 << 16) >>> 0, true); ch.setUint32(42, offset, true);
    central.push(new Uint8Array(ch.buffer), name);
    offset += 30 + name.length + body.length;
  }
  const cdSize = central.reduce((s, a) => s + a.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
  end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
  const all = [...parts, ...central, new Uint8Array(end.buffer)];
  const out = new Uint8Array(all.reduce((s, a) => s + a.length, 0));
  let o = 0; all.forEach(a => { out.set(a, o); o += a.length; });
  return out;
}

/* ── Push to GitHub, two ways, both through the git data API (blobs → tree → commit → ref):
   · NEW REPO (the first push of a project, or "New repo instead"): makes a new repo
     and commits every file in one commit, exactly as v1.3 did.
   · NEW COMMIT (v2.1, every later push of the same project): adds one commit on top of
     the repo Cali Valley itself made for this project. That repo is named by the
     project's record and checked against GitHub's own repo id, so a repo that was
     deleted and re-made under the same name, or any repo Cali Valley didn't make, is
     never written to. The commit's tree is the repo's current tree with this build's
     files laid on top (base_tree), and the branch moves with force:false.
   · Attached files (data, images) travel as base64 blobs, byte for byte.
   · A name that already exists is skipped, never written to. If GitHub says
     the name was taken in the meantime (422), the next free name is tried.
   · The repo is created with GitHub's starter commit (the git data API can't
     write to an empty repo); our commit replaces its tree entirely, so the
     repo holds exactly the generated files. The branch moves forward with
     force:false — nothing is ever force-pushed.
   · fetchImpl is injectable so the whole flow is tested with a mocked GitHub. ── */
class GitHubError extends Error { constructor(code, message, extra) { super(message); this.code = code; Object.assign(this, extra || {}); } }
function ghFail(step, r) {
  const msg = r && r.data && r.data.message ? ` GitHub said: "${r.data.message}".` : "";
  if (r.status === 401) return new GitHubError("401", `GitHub rejected the token (401) while ${step}. It may be mistyped, expired or revoked — make a new one and paste it in Settings.`);
  if (r.status === 403) return new GitHubError("403", `GitHub refused (403) while ${step}.${msg} The token needs Contents: read and write and Administration: read and write, with Repository access set to All repositories.`);
  if (r.status === 404) return new GitHubError("404", `GitHub answered "not found" (404) while ${step}.${msg} Usually the token can't see the repo — check its Repository access is All repositories.`);
  return new GitHubError(String(r.status), `GitHub error ${r.status} while ${step}.${msg}`);
}
async function pushFilesToGitHub({ token, baseName, description = "", isPrivate = true, files, message, target = null, fetchImpl, onStep = () => {}, waitMs = 900 }) {
  const doFetch = fetchImpl || ((...a) => fetch(...a));
  if (!token) throw new GitHubError("no-token", "Add a GitHub token in Settings first.");
  const list = (files || []).filter(f => f && f.path && (typeof f.content === "string" || typeof f.base64 === "string"));
  if (!list.length) throw new GitHubError("no-files", "There are no finished files to push yet.");
  const call = async (method, path, body) => {
    let res;
    try {
      res = await doFetch(GH_API + path, {
        method,
        headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${token}`, "X-GitHub-Api-Version": "2022-11-28", ...(body ? { "Content-Type": "application/json" } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch (_) { throw new GitHubError("network", "Couldn't reach GitHub — the network dropped or this page blocks calls to api.github.com (Claude's preview does). Use the live site, or Download zip instead."); }
    let data = null; try { data = await res.json(); } catch (_) {}
    return { status: res.status, ok: res.ok, data };
  };
  const pause = ms => new Promise(r => setTimeout(r, ms));

  onStep("Checking your GitHub token…");
  const me = await call("GET", "/user");
  if (!me.ok || !me.data || !me.data.login) throw ghFail("checking the token", me);
  const owner = me.data.login;

  let repo = null, parent = null, baseTree = null, made = null;
  if (target) {
    /* v2.1 NEW COMMIT: only the repo this project's record says Cali Valley made, and only
       if GitHub still gives it the same id. Anything else stops here, before any write. */
    if (!target.fullName || !target.repoId) throw new GitHubError("not-ours", "This project has no repo that Cali Valley made and recorded, so there's nothing to add a commit to. Use New repo instead.");
    onStep(`Checking ${target.fullName} is the repo Cali Valley made for this project…`);
    const ex = await call("GET", `/repos/${target.fullName}`);
    if (ex.status === 404) throw new GitHubError("gone", `${target.fullName} isn't on GitHub any more (deleted, or the token can't see it). Nothing was written. Use New repo instead.`);
    if (!ex.ok || !ex.data) throw ghFail(`checking ${target.fullName}`, ex);
    if (ex.data.id !== target.repoId) throw new GitHubError("not-ours", `${target.fullName} on GitHub isn't the repo Cali Valley made for this project — a different repo now has that name. Nothing was written. Use New repo instead.`);
    repo = ex.data;
    const tb = repo.default_branch || "main";
    onStep(`Reading the latest commit on ${repo.full_name}…`);
    const r = await call("GET", `/repos/${repo.full_name}/git/ref/heads/${tb}`);
    if (!r.ok || !r.data || !r.data.object || !r.data.object.sha) throw ghFail(`reading the ${tb} branch of ${repo.full_name}`, r);
    parent = r.data.object.sha;
    const pc = await call("GET", `/repos/${repo.full_name}/git/commits/${parent}`);
    if (!pc.ok || !pc.data || !pc.data.tree || !pc.data.tree.sha) throw ghFail(`reading the latest commit on ${repo.full_name}`, pc);
    baseTree = pc.data.tree.sha;
  } else {
    const base = repoSlug(baseName);
    for (let i = 0; i < 30 && !repo; i++) {
      const name = i === 0 ? base : `${base.slice(0, 74)}-${i + 1}`;
      onStep(`Checking ${owner}/${name} is free…`);
      const ex = await call("GET", `/repos/${owner}/${name}`);
      if (ex.status === 200) continue;                     // exists — skipped, never touched
      if (ex.status !== 404) throw ghFail(`checking whether ${owner}/${name} exists`, ex);
      onStep(`Creating ${owner}/${name} (${isPrivate ? "private" : "public"})…`);
      const cr = await call("POST", "/user/repos", { name, description: String(description).slice(0, 350), private: !!isPrivate, auto_init: true, has_wiki: false });
      if (cr.status === 201 && cr.data && cr.data.full_name) { repo = cr.data; break; }
      if (cr.status === 422) continue;                     // name taken in the meantime (or a private repo the token can't see) — try the next
      throw ghFail("creating the repo", cr);
    }
    if (!repo) throw new GitHubError("name", `Couldn't find a free repo name starting "${base}". Rename the project and try again.`);
    made = { url: repo.html_url, fullName: repo.full_name };

    onStep("Waiting for GitHub to finish setting up the repo…");
    for (let i = 0; i < 8 && !parent; i++) {
      const r = await call("GET", `/repos/${repo.full_name}/git/ref/heads/${repo.default_branch || "main"}`);
      if (r.ok && r.data && r.data.object && r.data.object.sha) parent = r.data.object.sha;
      else await pause(waitMs * (i + 1));
    }
    if (!parent) throw new GitHubError("init", `The repo ${repo.full_name} was made but GitHub hadn't finished setting it up, so no files went in. Download zip instead, or press Push to GitHub again — it makes a fresh repo and never writes to this one.`, made);
  }
  const full = repo.full_name, branch = repo.default_branch || "main";

  const tree = [];
  for (let i = 0; i < list.length; i++) {
    const f = list[i];
    onStep(`Uploading ${i + 1} of ${list.length}: ${f.path}`);
    let b = null;
    for (let t = 0; t < 4; t++) {
      b = await call("POST", `/repos/${full}/git/blobs`, typeof f.base64 === "string" ? { content: f.base64, encoding: "base64" } : { content: f.content, encoding: "utf-8" });
      if (b.status === 201) break;
      if (![404, 409, 500, 502, 503].includes(b.status)) break;
      await pause(waitMs * (t + 1));
    }
    if (!b || b.status !== 201 || !b.data || !b.data.sha) throw Object.assign(ghFail(`uploading ${f.path}`, b), made);
    tree.push({ path: f.path, mode: "100644", type: "blob", sha: b.data.sha });
  }
  onStep("Writing the commit…");
  // new repo: no base_tree, so the repo holds exactly these files. New commit: the repo's
  // current tree with this build's files laid on top — nothing already there is dropped.
  const tr = await call("POST", `/repos/${full}/git/trees`, baseTree ? { base_tree: baseTree, tree } : { tree });
  if (tr.status !== 201 || !tr.data || !tr.data.sha) throw Object.assign(ghFail("building the file tree", tr), made);
  const cm = await call("POST", `/repos/${full}/git/commits`, { message: message || `Initial build from ${APP_NAME}`, tree: tr.data.sha, parents: [parent] });
  if (cm.status !== 201 || !cm.data || !cm.data.sha) throw Object.assign(ghFail("writing the commit", cm), made);
  const rf = await call("PATCH", `/repos/${full}/git/refs/heads/${branch}`, { sha: cm.data.sha, force: false });
  if (target && rf.status === 422) throw new GitHubError("moved", `Someone pushed to ${full} while this push was running, so the branch had moved on. Nothing was overwritten — press Push again to add this build on top.`);
  if (!rf.ok) throw Object.assign(ghFail("moving the branch to the new commit", rf), made);
  onStep("Done.");
  return { url: repo.html_url, fullName: full, private: !!repo.private, branch, commitSha: cm.data.sha, files: list.length, repoId: repo.id, mode: target ? "commit" : "new" };
}

/* ──────────────────────────────────────────────────────────────
   v2.1 — THE PROJECT REPO, THE WHOLE-PROJECT ZIP, ATTACHED FILES
────────────────────────────────────────────────────────────── */

/* The repo a project pushes to: the newest repo Cali Valley itself made for any build of
   this project, recorded with GitHub's repo id. Links from v1.3–v2.0 pushes carry no id,
   so they are never written to again — the next push makes a fresh repo, recorded properly. */
function projectRepoOf(p) {
  const made = ((p && p.codeBuilds) || []).flatMap(b => (b.repos || []).filter(r => r && r.madeByApp && r.mode === "new" && r.repoId && r.fullName));
  return made.sort((a, b) => (b.at || 0) - (a.at || 0))[0] || null;
}

/* Attached files keep their names exactly as given: a name is accepted or refused, never
   rewritten (cleanPath is only for file names the AI wrote). Refused: absolute or drive
   paths, backslashes, control characters, empty, "." or ".." parts, anything inside .git. */
const MAX_ATTACH_BYTES = 20 * 1024 * 1024;
function attachPath(folder, name) {
  const dir = String(folder || "").trim().replace(/^\/+|\/+$/g, "");
  const raw = [dir, String(name || "")].filter(Boolean).join("/");
  if (!raw) return { ok: false, why: "it has no name" };
  if (raw.length > 250) return { ok: false, why: "the path is longer than 250 characters" };
  if (/[\\\u0000-\u001f\u007f]/.test(raw) || /^[a-z]:/i.test(raw)) return { ok: false, why: "it has a backslash, a drive letter or a control character" };
  const parts = raw.split("/");
  if (parts.some(x => !x || x === "." || x === "..")) return { ok: false, why: "it has an empty, \".\" or \"..\" part" };
  if (parts[0] === ".git") return { ok: false, why: "nothing can go inside .git" };
  return { ok: true, path: raw };
}

/* Attached files' bytes stay on this device, outside the saved record, under their own
   key (like the GitHub token): the record, a backup, an export and Sync carry only each
   file's name, size and type. If the browser's storage is full, the file is held for this
   session only and the code view says so. */
const ATT_KEY = "cali_valley_bots_files_v1";
const ATT_MEM = new Map();
const attKey = (buildId, path) => `${ATT_KEY}:${buildId}:${path}`;
const attStore = {
  async put(buildId, path, b64v) {
    ATT_MEM.set(attKey(buildId, path), b64v);
    try { await store.set(attKey(buildId, path), b64v); return true; } catch (_) { return false; }
  },
  async get(buildId, path) {
    const k = attKey(buildId, path);
    if (ATT_MEM.has(k)) return ATT_MEM.get(k);
    try { const v = await store.get(k); if (v) ATT_MEM.set(k, v); return v || null; } catch (_) { return null; }
  },
  async drop(buildId, path) {
    const k = attKey(buildId, path); ATT_MEM.delete(k);
    try {
      if (hasClaudeStorage()) { if (typeof window.storage.delete === "function") await window.storage.delete(k); }
      else window.localStorage.removeItem(k);
    } catch (_) {}
  },
};
const b64ToBytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

/* Every build of a project laid on top of each other, oldest first, so a later build's
   copy of a file replaces an earlier one; each build's attached files go on after its
   written files. bytesOf(buildId, path) gives an attached file's bytes, or null when they
   aren't on this device. Returns the files (with which build each came from) and any
   attached files that are missing here. */
function combineProject(p, bytesOf) {
  const byPath = new Map(), missing = [];
  const builds = [...((p && p.codeBuilds) || [])].sort((a, b) => (a.at || 0) - (b.at || 0));
  const versions = {};
  let used = 0;
  builds.forEach(b => {
    versions[b.ledgerId] = (versions[b.ledgerId] || 0) + 1;
    const from = `Build #${b.ledgerN} · ${b.title}${versions[b.ledgerId] > 1 ? ` (v${versions[b.ledgerId]})` : ""}`;
    const written = (b.files || []).filter(f => f.content);
    const att = b.attachments || [];
    if (!written.length && !att.length) return;
    used++;
    written.forEach(f => byPath.set(f.path, { path: f.path, content: f.content, from, kind: "written", buildId: b.id }));
    att.forEach(a => {
      const bytes = bytesOf(b.id, a.path);
      if (!bytes) { missing.push({ path: a.path, from }); return; }
      byPath.set(a.path, { path: a.path, content: bytes, from, kind: "attached", buildId: b.id });
    });
  });
  const files = [...byPath.values()].sort((a, b) => a.path.localeCompare(b.path));
  return { files, missing, builds: used };
}
function projectManifest(name, combined, when = new Date()) {
  const cell = t => String(t).replace(/\|/g, "\\|");
  return [
    `# ${name} — whole project`, "",
    `Made by ${APP_NAME} v${APP_VERSION} on ${when.toISOString().slice(0, 10)}: ${combined.files.length} files from ${combined.builds} build${combined.builds === 1 ? "" : "s"}. Builds are laid on top of each other, oldest first, so a later build's copy of a file replaces an earlier one.`, "",
    "| File | From | How |", "|---|---|---|",
    ...combined.files.map(f => `| ${cell(f.path)} | ${cell(f.from)} | ${f.kind === "attached" ? "attached by the operator" : "written by the team"} |`),
    ...(combined.missing.length ? ["", "## Attached files not on this device (not included)", "", ...combined.missing.map(m => `- ${m.path} — ${m.from}`)] : []),
    "",
  ].join("\n");
}

const currentText = r => (r.corrections && r.corrections.length ? r.corrections[r.corrections.length - 1].text : r.text) || "";
const ledgerDecision = e => (e.corrections && e.corrections.length ? e.corrections[e.corrections.length - 1].decision : e.decision) || "";
const ledgerNotes = e => (e.corrections && e.corrections.length && e.corrections[e.corrections.length - 1].notes != null ? e.corrections[e.corrections.length - 1].notes : e.notes) || "";

/* ──────────────────────────────────────────────────────────────
   BRAND — everything drawn inline so there are no external images
   and the file still imports nothing but react.
────────────────────────────────────────────────────────────── */

/* Icon mark: a valley cut by a low sun, with a circuit trace running the
   ridge line and a node where the signal leaves — sunset + bot in one shape. */
function Mark({ size = 36, id = "m" }) {
  return (
    <svg className="mark" width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1A2340" /><stop offset="100%" stopColor="#3B2B4A" />
        </linearGradient>
        <linearGradient id={`${id}-sun`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFD37A" /><stop offset="55%" stopColor="#E8B04B" /><stop offset="100%" stopColor="#F0775A" />
        </linearGradient>
        <linearGradient id={`${id}-ridge`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#5FD0C5" /><stop offset="100%" stopColor="#F0775A" />
        </linearGradient>
        <clipPath id={`${id}-clip`}><rect x="2" y="2" width="44" height="44" rx="13" /></clipPath>
      </defs>
      <rect x="2" y="2" width="44" height="44" rx="13" fill={`url(#${id}-sky)`} />
      <g clipPath={`url(#${id}-clip)`}>
        <circle cx="24" cy="27" r="11" fill={`url(#${id}-sun)`} opacity="0.95" />
        <circle cx="24" cy="27" r="16" fill={`url(#${id}-sun)`} opacity="0.14" />
        {/* far ridge */}
        <path d="M2 34 L13 23 L21 31 L30 20 L40 30 L46 25 L46 46 L2 46 Z" fill="#141A2E" opacity="0.72" />
        {/* near ridge, traced as a circuit */}
        <path d="M2 40 L12 31 L19 37 L28 28 L37 36 L46 30" stroke={`url(#${id}-ridge)`} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M2 41 L12 32 L19 38 L28 29 L37 37 L46 31 L46 46 L2 46 Z" fill="#0D1119" opacity="0.88" />
        <circle cx="28" cy="28" r="2.6" fill="#5FD0C5" />
        <circle cx="28" cy="28" r="4.6" fill="#5FD0C5" opacity="0.22" />
        <path d="M28 28 L28 20" stroke="#5FD0C5" strokeWidth="1.3" strokeLinecap="round" opacity="0.8" />
        <circle cx="28" cy="18.4" r="1.5" fill="#FFD37A" />
      </g>
      <rect x="2.75" y="2.75" width="42.5" height="42.5" rx="12.25" stroke="rgba(255,255,255,.14)" strokeWidth="1.5" />
    </svg>
  );
}

function Wordmark({ size = 36, sub = true, id = "w" }) {
  return (
    <div className="wordmark">
      <Mark size={size} id={id} />
      <div className="wm-text">
        <div className="wm-top" style={{ fontSize: size * 0.49 }}>
          Cali Valley <span className="wm-accent">Bots</span>
        </div>
        {sub && <div className="wm-sub">11 workers · any app</div>}
      </div>
    </div>
  );
}

/* Worker avatar: deterministic monogram tile tinted with the worker's accent.
   The arc and the node position come from the id, so each one is its own.
   No gradient ids on purpose — the same avatar renders in several places. */
function Avatar({ emp, size = 40, ring = false }) {
  const parts = emp.name.replace(/^Dr\.\s*/, "").split(" ").filter(w => /^[A-Za-z]/.test(w));
  const mono = (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  let h = 0; for (let i = 0; i < emp.id.length; i++) h = (h * 31 + emp.id.charCodeAt(i)) >>> 0;
  const rot = h % 360;
  const rad = (rot - 90) * Math.PI / 180;
  const nx = 24 + 20.5 * Math.cos(rad), ny = 24 + 20.5 * Math.sin(rad);
  return (
    <svg className={"avatar" + (ring ? " ringed" : "")} width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" style={{ "--a": emp.accent }}>
      <rect x="1" y="1" width="46" height="46" rx="15" fill="#0C1230" />
      <rect x="1" y="1" width="46" height="46" rx="15" fill={emp.accent} opacity="0.2" />
      <rect x="1.6" y="1.6" width="44.8" height="44.8" rx="14.4" fill="none" stroke={emp.accent} strokeOpacity="0.34" strokeWidth="1.2" />
      <circle cx="24" cy="24" r="20.5" fill="none" stroke={emp.accent} strokeWidth="1.5" strokeOpacity="0.62"
        strokeDasharray={`${30 + (h % 34)} 200`} transform={`rotate(${rot - 90} 24 24)`} strokeLinecap="round" />
      <circle cx={nx} cy={ny} r="2.3" fill={emp.accent} />
      <text x="24" y="25" textAnchor="middle" dominantBaseline="central"
        fontFamily="'Bricolage Grotesque','Space Grotesk',system-ui,sans-serif" fontWeight="700" fontSize="17" letterSpacing="0.3" fill="#F3F0E8">{mono}</text>
    </svg>
  );
}

/* Nav glyphs — stroked, 24-grid, all one visual family. */
const ICONS = {
  chat: "M4 12a8 7.5 0 0 1 8-7.5 8 7.5 0 0 1 8 7.5 8 7.5 0 0 1-8 7.5c-1 0-2-.12-2.9-.35L5.5 21l.6-3.1A7.4 7.4 0 0 1 4 12Z",
  inbox: "M3.5 13.5h4l1.2 2.2h6.6l1.2-2.2h4M3.5 13.5 6 5.2h12l2.5 8.3v4.1a1.4 1.4 0 0 1-1.4 1.4H4.9a1.4 1.4 0 0 1-1.4-1.4Z",
  war: "M12 3.2 20 7v5.3c0 4.3-3.2 7.4-8 8.5-4.8-1.1-8-4.2-8-8.5V7ZM9 12l2.2 2.2L15.4 10",
  ledger: "M6 3.4h9.3L19 7.1v13.5H6ZM9 9h7M9 12.6h7M9 16.2h4.6",
  records: "M4.2 6.4c0-1.3 3.5-2.4 7.8-2.4s7.8 1.1 7.8 2.4-3.5 2.4-7.8 2.4S4.2 7.7 4.2 6.4Zm0 0v11.2c0 1.3 3.5 2.4 7.8 2.4s7.8-1.1 7.8-2.4V6.4M4.2 12c0 1.3 3.5 2.4 7.8 2.4s7.8-1.1 7.8-2.4",
  settings: "M12 15.1a3.1 3.1 0 1 0 0-6.2 3.1 3.1 0 0 0 0 6.2Zm8-3.1a8 8 0 0 0-.14-1.5l2-1.5-1.9-3.3-2.35.95a8 8 0 0 0-2.6-1.5L14.6 2.6H9.4L9 5.15a8 8 0 0 0-2.6 1.5L4.04 5.7 2.14 9l2 1.5a8 8 0 0 0 0 3L2.14 15l1.9 3.3 2.36-.95a8 8 0 0 0 2.6 1.5l.4 2.55h5.2l.4-2.55a8 8 0 0 0 2.6-1.5l2.35.95 1.9-3.3-2-1.5c.1-.5.15-1 .15-1.5Z",
  search: "M10.8 17.6a6.8 6.8 0 1 0 0-13.6 6.8 6.8 0 0 0 0 13.6Zm5-1.8 4 4",
  spark: "M13 3 5.5 13.5h5.2L10 21l8.5-10.5h-5.4Z",
  copy: "M8.6 7.6h10.6v13H8.6ZM5 16.4V3.4h10.6",
};
const MOD_KEY = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || "") ? "⌘K" : "Ctrl K";
function Icon({ name, size = 19 }) {
  return (
    <svg className="nav-ico" width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

const VIEWS = [
  { id: "chat", label: "Team", icon: "chat" },
  { id: "inbox", label: "Inbox", icon: "inbox" },
  { id: "war", label: "War Room", icon: "war" },
  { id: "ledger", label: "Ledger", icon: "ledger" },
  { id: "records", label: "Records", icon: "records" },
  { id: "settings", label: "Settings", icon: "settings" },
];

/* ── Hero: the landing screen shown before the console ── */
/* ──────────────────────────────────────────────────────────────
   v2.2 — INSTALL AS AN APP (PWA)
   Chrome, Edge and Android: the Install App button opens the browser's own
   install prompt (caught early in index.html as window.__cvbInstall).
   iPhone and iPad: Safari has no prompt, so the button opens a short how-to
   sheet (Share → Add to Home Screen). Hidden once the app is installed, and
   inside Claude (an artifact can't be installed). Touches no app data.
────────────────────────────────────────────────────────────── */
const INSTALL_BANNER_KEY = "cali_valley_bots_install_banner_dismissed";
function pwaStandalone() {
  if (typeof window === "undefined") return false;
  try { if (window.matchMedia && (window.matchMedia("(display-mode: standalone)").matches || window.matchMedia("(display-mode: window-controls-overlay)").matches || window.matchMedia("(display-mode: fullscreen)").matches)) return true; } catch (_) {}
  return window.navigator.standalone === true || !!window.__cvbInstalled;
}
function pwaPlatform() {
  if (typeof navigator === "undefined") return "other";
  const ua = navigator.userAgent || "";
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (ios) return "ios";
  if (/Android/i.test(ua)) return "android";
  if (/Macintosh/.test(ua) && /Safari\//.test(ua) && !/Chrome|Chromium|Edg|Firefox|OPR/.test(ua)) return "safari-mac";
  if (/Firefox\//.test(ua)) return "firefox";
  return "desktop";
}
function useInstall(inClaude) {
  const [, bump] = useState(0);
  useEffect(() => {
    const f = () => bump(n => n + 1);
    window.addEventListener("cvb-install-ready", f);
    let mq = null;
    try { mq = window.matchMedia("(display-mode: standalone)"); mq.addEventListener && mq.addEventListener("change", f); } catch (_) {}
    return () => { window.removeEventListener("cvb-install-ready", f); try { mq && mq.removeEventListener && mq.removeEventListener("change", f); } catch (_) {} };
  }, []);
  const installed = pwaStandalone();
  const platform = pwaPlatform();
  const canPrompt = typeof window !== "undefined" && !!window.__cvbInstall;
  const available = !inClaude && !installed && typeof window !== "undefined";
  async function install(openSheet) {
    const e = window.__cvbInstall;
    if (!e) { openSheet(); return; }
    try { await e.prompt(); const r = await e.userChoice; if (r && r.outcome === "accepted") window.__cvbInstalled = true; } catch (_) { openSheet(); }
    window.__cvbInstall = null; bump(n => n + 1);
  }
  return { installed, platform, canPrompt, available, install };
}
function DownloadIcon({ size = 18 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v11M7 10.5 12 15.5 17 10.5M5 19.5h14" /></svg>;
}
function ShareIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Share"><path d="M12 3.5v11M8 7.5l4-4 4 4M6 11H5v9.5h14V11h-1" /></svg>;
}
function InstallSheet({ platform, onClose }) {
  const [copied, setCopied] = useState(false);
  const link = typeof location !== "undefined" ? location.origin : "";
  const copy = () => { try { navigator.clipboard.writeText(link).then(() => setCopied(true), () => {}); } catch (_) {} };
  const steps = platform === "ios" ? [
    <>Open this page in <b>Safari</b> (on iOS 16.4 or later, Chrome and Edge work too).</>,
    <>Tap the <b>Share</b> button <span className="ins-ico"><ShareIcon /></span> in the toolbar (bottom on iPhone, top on iPad).</>,
    <>Scroll down and tap <b>Add to Home Screen</b>.</>,
    <>Tap <b>Add</b>. Cali Valley Bots now opens from your Home Screen like any other app.</>,
  ] : platform === "safari-mac" ? [
    <>In Safari's menu bar choose <b>File → Add to Dock…</b> (macOS Sonoma or later).</>,
    <>Click <b>Add</b>. Cali Valley Bots opens from the Dock in its own window.</>,
  ] : platform === "android" ? [
    <>Tap the browser menu <b>⋮</b> (top right in Chrome).</>,
    <>Tap <b>Install app</b> or <b>Add to Home screen</b>, then <b>Install</b>.</>,
    <>Open Cali Valley Bots from your home screen or app drawer.</>,
  ] : platform === "firefox" ? [
    <>Firefox on a computer can't install web apps. Copy the link below and open it in <b>Chrome</b> or <b>Edge</b>.</>,
    <>Click <b>Install App</b> there (or the install icon at the right end of the address bar).</>,
  ] : [
    <>Click the <b>install icon</b> at the right end of the address bar (a screen with a down arrow).</>,
    <>Or open the browser menu <b>⋮</b> / <b>…</b> → <b>Cast, save and share → Install page as app</b> (Chrome) or <b>Apps → Install this site as an app</b> (Edge).</>,
    <>Click <b>Install</b>. Cali Valley Bots opens in its own window and gets a desktop / Start menu / Dock icon.</>,
  ];
  const title = platform === "ios" ? "Install on iPhone or iPad" : platform === "safari-mac" ? "Install on your Mac" : platform === "android" ? "Install on Android" : "Install on this computer";
  return (
    <div className="ins-scrim" role="dialog" aria-modal="true" aria-label={title} onClick={onClose}>
      <div className="ins-sheet" onClick={e => e.stopPropagation()}>
        <div className="ins-top"><Mark size={44} id="ins" /><div><div className="ins-h">{title}</div><div className="ins-sub">Cali Valley Bots · full app, same records, same Sync</div></div></div>
        <ol className="ins-steps">{steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
        <p className="ins-note">Your records, settings and Sync stay exactly as they are. The installed app uses this same site, so updates arrive on their own.</p>
        <div className="ins-foot">
          <button className="mf ghost" onClick={copy}>{copied ? "Link copied" : "Copy app link"}</button>
          <button className="mf go" onClick={onClose}>Got it</button>
        </div>
      </div>
    </div>
  );
}
function InstallBanner({ onInstall, onDismiss, platform }) {
  return (
    <div className="ins-banner" role="region" aria-label="Install Cali Valley Bots">
      <Mark size={38} id="insb" />
      <div className="ins-b-text"><b>Get the Cali Valley Bots app</b><span>{platform === "ios" ? "Add it to your Home Screen: full screen, one tap to open." : "Install it on this device: its own window and icon, one click to open."}</span></div>
      <button className="ins-btn" onClick={onInstall}><DownloadIcon size={16} />Install App</button>
      <button className="ins-x" onClick={onDismiss} aria-label="Dismiss" title="Dismiss">×</button>
    </div>
  );
}

function Hero({ onEnter, projectName, recordCount }) {
  return (
    <div className="hero">
      <div className="hero-sky" aria-hidden="true">
        <span className="sky-grad" />
        <span className="sky-stars" />
        <span className="sky-glow g1" /><span className="sky-glow g2" />
        <span className="sky-sun" />
        <svg className="sky-ridge" viewBox="0 0 1440 320" preserveAspectRatio="none">
          <path d="M0 214 L120 150 L218 196 L340 110 L452 180 L560 128 L690 206 L812 96 L930 172 L1040 124 L1168 198 L1290 132 L1440 190 L1440 320 L0 320 Z" fill="#141B45" opacity="0.78" />
          <path d="M0 262 L96 214 L190 244 L318 176 L420 232 L548 190 L660 250 L792 168 L900 228 L1024 196 L1150 252 L1284 204 L1440 246 L1440 320 L0 320 Z" fill="#0A0F28" />
          <path className="ridge-trace" pathLength="100" d="M0 262 L96 214 L190 244 L318 176 L420 232 L548 190 L660 250 L792 168 L900 228 L1024 196 L1150 252 L1284 204 L1440 246" fill="none" stroke="#4FD1C5" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
          <path className="ridge-signal" pathLength="100" d="M0 262 L96 214 L190 244 L318 176 L420 232 L548 190 L660 250 L792 168 L900 228 L1024 196 L1150 252 L1284 204 L1440 246" fill="none" stroke="#FFD98A" strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="ridge-node n1" /><span className="ridge-node n2" /><span className="ridge-node n3" />
      </div>
      <div className="hero-inner"><div className="hero-body">
        <div className="hero-brand"><Wordmark size={46} sub={false} id="hero" /></div>
        <h1 className="hero-h1">Your elite build team, <span className="grad">on any app</span></h1>
        <p className="hero-p">
          Eleven senior specialists who hand work to each other on their own and file every
          decision as a record you keep.
        </p>
        <button className="hero-cta" onClick={onEnter} autoFocus>
          Enter the studio
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h13M12 5.5 18.5 12 12 18.5" /></svg>
        </button>
        <div className="hero-meta">
          <span>Working on <b>{projectName}</b></span>
          {recordCount > 0 && <><span className="dotsep" /><span><b>{recordCount}</b> record{recordCount === 1 ? "" : "s"} kept</span></>}
          <span className="dotsep" /><span>Nothing is ever deleted</span>
          <span className="dotsep" /><span>v{APP_VERSION}</span>
        </div>
        <div className="hero-roster">
          {EMPLOYEES.map((e, i) => (
            <div key={e.id} className="float-card" style={{ "--a": e.accent, "--d": `${(i * 0.37) % 2.6}s`, "--r": `${((i * 53) % 5) - 2}deg` }}>
              <Avatar emp={e} size={40} ring />
              <div className="fc-text">
                <div className="fc-name">{first(e.name)}</div>
                <div className="fc-role">{HERO_ROLE[e.id]}</div>
              </div>
            </div>
          ))}
        </div>
      </div></div>
    </div>
  );
}

const HERO_ROLE = { marcus: "Architecture", elena: "Product", kai: "Backend", levi: "Security", nicole: "DevOps", sophia: "Mobile", alexander: "Web", diego: "Platform · PWA", amara: "Design", isabella: "Audio · media", jonas: "Quality" };

export default function App() {
  const [data, setData] = useState(null);
  const dataRef = useRef(null);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [settingsDraft, setSettingsDraft] = useState(DEFAULT_SETTINGS);
  const [view, setView] = useState("chat");
  const [activeId, setActiveId] = useState("elena");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(new Set());
  const [autoRelay, setAutoRelay] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [dataNote, setNoteText] = useState("");
  const [noteActs, setNoteActs] = useState(null);   // v1.2: optional buttons on the note bar
  /* every message goes through here; a new message replaces the old one and its buttons */
  const setDataNote = (text, acts = null) => { setNoteText(text); setNoteActs(text && acts && acts.length ? acts : null); };
  const [viewText, setViewText] = useState(null);   // v1.2: export text shown for hand-copying when the clipboard is blocked
  const [syncing, setSyncing] = useState(false);

  // multi-send
  const [multiMode, setMultiMode] = useState(false);
  const [multiTargets, setMultiTargets] = useState(() => new Set());
  // inbox
  const [inboxFilter, setInboxFilter] = useState("all");
  // ledger
  const [signOff, setSignOff] = useState(null);
  const [ledgerFilter, setLedgerFilter] = useState("all");
  // war room
  const [warParticipants, setWarParticipants] = useState(() => new Set(EMPLOYEES.map(e => e.id)));
  const [warRunning, setWarRunning] = useState(false);
  // records
  const [recWorker, setRecWorker] = useState("all");
  const [recSource, setRecSource] = useState("all");
  const [recQuery, setRecQuery] = useState("");
  const [recAll, setRecAll] = useState(false);
  const [recLimit, setRecLimit] = useState(200);
  // modals
  const [correcting, setCorrecting] = useState(null);
  const [projEdit, setProjEdit] = useState(null);
  // shell: landing screen, sidebar, command palette (view state only — never saved)
  const [entered, setEntered] = useState(false);
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [palette, setPalette] = useState(null);   // { q, i } while open
  const paletteRef = useRef(null);
  // v1.3: Build it / zip / GitHub (view state only — the GitHub token is never in the saved record)
  const [codeView, setCodeView] = useState(null);       // { pid, id, sel } while the code view is open
  const [codeRunning, setCodeRunning] = useState(null); // build id while the team is writing it
  const [codeStep, setCodeStep] = useState("");
  const codeRunningRef = useRef(null);
  const codeStopRef = useRef(false);
  const [ghSaved, setGhSaved] = useState(() => ghToken.get());
  const [ghDraft, setGhDraft] = useState("");
  const [ghPrivate, setGhPrivate] = useState(true);
  const [ghBusy, setGhBusy] = useState(false);
  const [ghStep, setGhStep] = useState("");
  const [attFolder, setAttFolder] = useState("");     // v2.1: folder for attached files ("" = the top of the project)
  const [attBusy, setAttBusy] = useState(false);
  const [attHere, setAttHere] = useState({});         // "buildId:path" → true/false: are an attached file's bytes on this device?
  const attInputRef = useRef(null);
  /* when a build opens in the code view, check which attached files' bytes are on this device */
  useEffect(() => {
    if (!codeView) return;
    const cp = dataRef.current && dataRef.current.projects[codeView.pid];
    const cb = cp && (cp.codeBuilds || []).find(x => x.id === codeView.id);
    if (!cb || !(cb.attachments || []).length) return;
    let live = true;
    (async () => {
      const m = {};
      for (const a of cb.attachments) m[`${cb.id}:${a.path}`] = !!(await attStore.get(cb.id, a.path));
      if (live) setAttHere(h => ({ ...h, ...m }));
    })();
    return () => { live = false; };
  }, [codeView && codeView.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const scrollRef = useRef(null);
  const fileRef = useRef(null);
  const loadedRef = useRef(false);
  const saveWarnedRef = useRef(false);
  /* v1.2 save queue: one write at a time, newest state wins. firstCheck = nothing
     was loaded, so look again before the first write; blocked = an unreadable
     record couldn't be copied aside, so nothing may be written over it. */
  const saveQ = useRef({ running: false, pending: null, firstCheck: false, blocked: false });
  const unreadableRef = useRef(null);   // raw text of a record that couldn't be read, for "Copy it"

  /* every state change goes through commit(): the ref is always current, so
     async chains (relay, multi-send, war room) never read stale data */
  const commit = fn => { const next = fn(dataRef.current); dataRef.current = next; setData(next); };
  const updProj = (pid, fn) => commit(d => d.projects[pid] ? { ...d, projects: { ...d.projects, [pid]: fn(d.projects[pid]) } } : d);
  const setThread = (pid, eid, fn) => updProj(pid, p => ({ ...p, threads: { ...p.threads, [eid]: fn(p.threads[eid] || []) } }));
  const setWar = (pid, fn) => updProj(pid, p => ({ ...p, war: fn(p.war) }));
  const pushFeed = (pid, entry) => updProj(pid, p => ({ ...p, feed: [...p.feed, { id: feedId(), read: false, ts: Date.now(), ...entry }] }));
  const addRecord = (pid, rec) => updProj(pid, p => ({ ...p, records: [...p.records, { id: uid("r"), ts: Date.now(), corrections: [], ...rec }] }));

  /* ── LOAD: own key first, else non-destructively import gt_console v3 → v2 → v1.
     v1.2: a saved record that can't be read is never written over. It is copied
     aside byte for byte under a dated key, the copy is checked, and only then
     does a fresh workspace open. If the copy fails, saving pauses instead. ── */
  useEffect(() => {
    (async () => {
      try {
        const sraw = await store.get(SETTINGS_KEY);
        if (sraw) { const s = { ...DEFAULT_SETTINGS, ...JSON.parse(sraw) }; AI = s; setSettings(s); setSettingsDraft(s); }
      } catch (_) {}
      let root = null, note = "", acts = null, kept = null, unreadable = false, legacyKey = null;
      const raw = await store.get(STORE_KEY);
      if (raw) {
        try { root = parseSaved(raw); }
        catch (_) {
          unreadable = true; unreadableRef.current = raw;
          try { kept = await setAsideRaw(raw); } catch (_) { saveQ.current.blocked = true; }
        }
      } else saveQ.current.firstCheck = true;   // nothing loaded — look again just before the first save
      if (!root) {
        for (const k of LEGACY_KEYS) {
          try {
            const lraw = await store.get(k);
            if (lraw) {
              const gt = projectFromLegacy(JSON.parse(lraw));
              root = { ...freshRoot(), projects: { gt } };
              legacyKey = k;
              note = `Imported your ${k.replace("gt_console_", "GT console ")} record into the "GT" project — nothing was deleted, ${k} is still saved as a backup.`;
              break;
            }
          } catch (_) {}
        }
      }
      if (unreadable) {
        const older = legacyKey ? ` Your older ${legacyKey.replace("gt_console_", "GT console ")} record was loaded into the "GT" project meanwhile (${legacyKey} is still saved too).` : "";
        acts = [{ label: "Copy it", run: copyUnreadable }];
        if (kept) note = `Your saved record in this browser couldn't be read. It has been set aside untouched (as ${kept}) — not deleted.${older || " A fresh workspace opened."} Restore from a backup file or Sync to bring your latest work back.`;
        else {
          note = `Your saved record in this browser couldn't be read, so saving is paused and nothing has been overwritten.${older} Copy it out and export a backup, then Restore from a backup file or Sync to carry on.`;
          acts.push({ label: "Export backup", run: () => exportBackup() });
        }
      }
      dataRef.current = root || freshRoot();
      setData(dataRef.current);
      if (note) setDataNote(note, acts);
      loadedRef.current = true; setLoaded(true);
    })();
  }, []);

  /* ── SAVE (v1.2): one writer at a time, always the newest state, so a slow
     write can never land after a newer one and roll the record back. ── */
  async function drainSaves() {
    const q = saveQ.current;
    if (q.running) return;
    q.running = true;
    try {
      while (q.pending) {
        if (q.blocked) { q.pending = null; break; }
        const snap = q.pending; q.pending = null;
        if (q.firstCheck) {
          /* nothing loaded at start: if a record is there now (a read that failed
             at start, or another tab), keep it before writing anything */
          q.firstCheck = false;
          const found = await store.get(STORE_KEY);
          if (found) {
            let kept;
            try { kept = await setAsideRaw(found, "found"); }
            catch (_) {
              q.blocked = true; q.pending = null; unreadableRef.current = found;
              setDataNote("A saved record turned up in this browser that didn't load at start, and it couldn't be copied aside — so saving is paused and nothing has been overwritten. Export a backup, then reload.", [{ label: "Export backup", run: () => exportBackup() }, { label: "Copy it", run: copyUnreadable }]);
              break;
            }
            let inc = null;
            try { inc = parseSaved(found); } catch (_) {}
            if (inc) {
              let res = null;
              commit(d => { res = mergeRoot(d, inc); return res.root; });
              setDataNote(`Found a saved record in this browser that didn't load at start. It has been merged in (${res.added} added) — nothing removed — and an untouched copy is kept as ${kept}.`);
              continue;   // the merged state is queued by the save effect; the pre-merge snapshot is never written
            }
            unreadableRef.current = found;
            setDataNote(`Found a saved record in this browser that couldn't be read. It has been set aside untouched (as ${kept}) — not deleted.`, [{ label: "Copy it", run: copyUnreadable }]);
          }
        }
        try { await store.set(STORE_KEY, JSON.stringify({ ...snap, savedAt: Date.now() })); saveWarnedRef.current = false; }
        catch (_) {
          if (!saveWarnedRef.current) { saveWarnedRef.current = true; setDataNote("Couldn't save to this browser's storage (it may be full or blocked). Export a backup now so nothing is lost.", [{ label: "Export backup", run: () => exportBackup() }]); }
        }
      }
    } finally { q.running = false; }
  }
  async function copyUnreadable() {
    const raw = unreadableRef.current || "";
    const ok = await copyText(raw);
    if (ok) setDataNote(`The unreadable record (${kb(raw)}) is on your clipboard — paste it into a text file and keep it.`);
    else setDataNote("This browser blocked copying here — open the text and copy it by hand.", [{ label: "Show text", run: () => setViewText({ label: "Unreadable saved record", name: "cali_valley_bots_unreadable.txt", content: raw }) }]);
  }
  useEffect(() => {
    if (!loaded || !loadedRef.current || !data) return;
    saveQ.current.pending = data;
    drainSaves();
  }, [data, loaded]);

  /* chat and war room follow the newest line; the newest-first lists open at the top */
  useEffect(() => {
    const el = scrollRef.current;
    if (el && (view === "chat" || view === "war")) el.scrollTop = el.scrollHeight;
  }, [data, activeId, busy, view, entered]);

  /* Cmd/Ctrl-K opens the command palette from anywhere; Esc closes it */
  useEffect(() => {
    const onKey = e => {
      if ((e.metaKey || e.ctrlKey) && String(e.key).toLowerCase() === "k") {
        e.preventDefault();
        setEntered(true);
        setPalette(p => (p ? null : { q: "", i: 0 }));
      } else if (e.key === "Escape") setPalette(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* v2.2: install as an app (hooks sit above the loading return so their order never changes) */
  const inst = useInstall(hasClaudeStorage());
  const [installSheet, setInstallSheet] = useState(false);
  const [bannerGone, setBannerGone] = useState(() => { try { return window.localStorage.getItem(INSTALL_BANNER_KEY) === "1"; } catch (_) { return false; } });
  if (!data) return <div className="gt-root"><style>{CSS}</style><div className="loading"><Mark size={44} id="load" /><span>Loading {APP_NAME}…</span></div></div>;

  const pid = data.activeProjectId;
  const P = data.projects[pid];
  const threads = P.threads, feed = P.feed, ledger = P.ledger, archive = P.archive, war = P.war;
  const warTakes = war.takes || {}, warSynth = war.synth, warPrompt = war.prompt || "", warDesign = war.mode === "design", warChair = warDesign ? DESIGN_CHAIR : (war.chair || "marcus");
  const active = byId[activeId];
  const unread = feed.filter(f => !f.read).length;
  const pendingHandoffs = feed.filter(f => f.relay && !f.relay.done).length;
  const isBusy = id => busy.has(id);
  const anyBusy = busy.size > 0;
  const locked = anyBusy || warRunning || !!codeRunning;
  const setBusyOn = (id, on) => setBusy(prev => { const n = new Set(prev); on ? n.add(id) : n.delete(id); return n; });
  const inClaude = hasClaudeStorage();
  const openInstall = () => inst.install(() => setInstallSheet(true));
  const dismissBanner = () => { setBannerGone(true); try { window.localStorage.setItem(INSTALL_BANNER_KEY, "1"); } catch (_) {} };
  const installUi = inst.available && (<>
    {!bannerGone && <InstallBanner platform={inst.platform} onInstall={() => { openInstall(); }} onDismiss={dismissBanner} />}
    {installSheet && <InstallSheet platform={inst.platform} onClose={() => setInstallSheet(false)} />}
  </>);
  const hasData = Object.values(data.projects).some(p => p.records.length > 0);
  const exportDue = hasData && (!data.lastExportAt || Date.now() - data.lastExportAt > EXPORT_NUDGE_DAYS * 864e5);

  function markRelayDone(p, eid, mid) {
    updProj(p, pr => ({
      ...pr,
      threads: { ...pr.threads, [eid]: (pr.threads[eid] || []).map(m => m.mid === mid && m.relay ? { ...m, relay: { ...m.relay, done: true } } : m) },
      feed: pr.feed.map(f => f.mid === mid && f.relay ? { ...f, relay: { ...f.relay, done: true } } : f),
    }));
  }

  /* ── core turn ── */
  async function runTurn(p, toId, text, fromId, depth, mode = "chat", allowAuto = true, isRetry = false) {
    const fromName = fromId ? byId[fromId].name : null;
    const label = fromName ? `[Relay from ${fromName}] ${text}` : (mode === "multi" ? `[Broadcast to the team] ${text}` : text);
    const userMsg = { mid: uid("m"), role: "user", text: label, kind: fromName ? "relay-in" : (mode === "multi" ? "broadcast-in" : "user"), ts: Date.now() };
    const proj = dataRef.current.projects[p];
    const base = [...(proj.threads[toId] || []), userMsg];
    setThread(p, toId, t => [...t, userMsg]);
    if (!fromId && mode === "chat" && !isRetry) addRecord(p, { empId: "you", source: "operator", text, to: toId, via: "chat" });
    setBusyOn(toId, true);

    let replyText, relay = null;
    try {
      const raw = await callClaude(systemPromptFor(byId[toId], mode, proj), normalizeForAPI(base));
      const pr = parseRelay(raw);
      replyText = pr.clean || "…";
      relay = pr.relay && pr.relay.to !== toId ? pr.relay : null;
    } catch (e) {
      const code = e && e.message ? e.message : "unknown";
      setBusyOn(toId, false);
      setThread(p, toId, t => [...t, { mid: uid("m"), role: "assistant", isError: true, errCode: code, ts: Date.now(), text: errorLine(code), retry: { text, fromId, depth, mode, allowAuto } }]);
      setDataNote(`${first(byId[toId].name)} couldn't be reached (${code}) — nothing was lost, press Retry in their thread.`);
      return;
    }

    const willAuto = !!relay && autoRelay && allowAuto && depth < MAX_CHAIN;
    const mid = uid("m");
    const source = mode === "multi" ? "broadcast" : (fromId ? "relay" : "chat");
    const relayObj = relay ? { ...relay, done: willAuto } : null;
    setThread(p, toId, t => [...t, { mid, role: "assistant", text: replyText, relay: relayObj, ts: Date.now() }]);
    pushFeed(p, { empId: toId, text: replyText, source, mid, relay: relayObj });
    addRecord(p, { empId: toId, source, text: replyText, from: fromId || null, to: relay ? relay.to : null, brief: relay ? relay.brief : null, mid });
    setBusyOn(toId, false);

    if (relay) {
      updProj(p, pr => ({ ...pr, relayLog: [...pr.relayLog, { from: toId, to: relay.to, auto: willAuto, t: Date.now() }] }));
      if (!willAuto && autoRelay && allowAuto && depth >= MAX_CHAIN)
        setDataNote(`Relay chain paused after ${MAX_CHAIN} hand-offs so it can't run away. Nothing was lost — press "Continue → ${first(byId[relay.to].name)}" in ${first(byId[toId].name)}'s thread to carry on.`);
      if (willAuto) {
        if (dataRef.current.activeProjectId === p) setActiveId(relay.to);
        await sleep(420);
        await runTurn(p, relay.to, relay.brief, toId, depth + 1, "chat", true);
      }
    }
  }

  async function onSend() {
    const t = input.trim();
    if (!t || locked) return;
    if (multiMode) {
      const ids = EMPLOYEES.filter(e => multiTargets.has(e.id)).map(e => e.id);
      if (ids.length < 2) return;
      setInput("");
      setView("inbox");
      addRecord(pid, { empId: "you", source: "operator", text: t, to: ids.join(","), via: "multi" });
      await runPool(ids, POOL, async id => { await runTurn(pid, id, t, null, 0, "multi", false); });
      return;
    }
    setInput("");
    await runTurn(pid, activeId, t, null, 0, "chat", true);
  }

  /* Retry a failed turn: drops the failed pair, replays the same request. */
  async function retryTurn(empId, mid) {
    const list = threads[empId] || [];
    const idx = list.findIndex(m => m.mid === mid);
    const m = list[idx];
    if (!m || !m.retry || locked) return;
    const { text, depth, mode, allowAuto } = m.retry;
    const fromId = m.retry.fromId || (m.retry.fromName ? (EMPLOYEES.find(e => e.name === m.retry.fromName) || {}).id : null) || null;
    const prev = list[idx - 1];
    const dropPrev = prev && prev.role === "user";
    setThread(pid, empId, t => t.filter(x => x.mid !== mid && !(dropPrev && x.mid === prev.mid)));
    await sleep(200);
    await runTurn(pid, empId, text, fromId, depth || 0, mode || "chat", allowAuto !== false, true);
  }

  /* One tiny call to prove an individual worker's link is up. */
  async function testLink(empId) {
    if (locked) return;
    setBusyOn(empId, true);
    setDataNote(`Testing the link to ${first(byId[empId].name)}…`);
    try {
      await callClaude(`You are ${byId[empId].name}. Reply with exactly: online.`, [{ role: "user", content: "status check" }], 2);
      setDataNote(`${first(byId[empId].name)}'s link is up and answering.`);
    } catch (e) {
      setDataNote(`${first(byId[empId].name)}'s link failed (${e.message}). ${errorLine(e.message)}`);
    }
    setBusyOn(empId, false);
  }

  async function continueRelayFromThread(fromId, mid) {
    const m = (threads[fromId] || []).find(x => x.mid === mid);
    if (!m || !m.relay || m.relay.done || locked) return;
    markRelayDone(pid, fromId, mid);
    updProj(pid, pr => ({ ...pr, relayLog: [...pr.relayLog, { from: fromId, to: m.relay.to, auto: false, manual: true, t: Date.now() }] }));
    setActiveId(m.relay.to); setView("chat");
    await runTurn(pid, m.relay.to, m.relay.brief, fromId, 0, "chat", true);
  }
  async function continueRelayFromFeed(f) {
    if (!f.relay || f.relay.done || locked) return;
    if (f.mid) markRelayDone(pid, f.empId, f.mid);
    else updProj(pid, pr => ({ ...pr, feed: pr.feed.map(x => x.id === f.id ? { ...x, relay: { ...x.relay, done: true } } : x) }));
    updProj(pid, pr => ({ ...pr, relayLog: [...pr.relayLog, { from: f.empId, to: f.relay.to, auto: false, manual: true, t: Date.now() }] }));
    setActiveId(f.relay.to); setView("chat");
    await runTurn(pid, f.relay.to, f.relay.brief, f.empId, 0, "chat", true);
  }

  /* ── archive (never delete) ── */
  function archiveThread(id) {
    if (!threads[id] || threads[id].length === 0) return;
    updProj(pid, pr => ({ ...pr, archive: { ...pr.archive, [id]: [...(pr.archive[id] || []), { at: Date.now(), msgs: pr.threads[id] }] }, threads: { ...pr.threads, [id]: [] } }));
    setDataNote(`${first(byId[id].name)}'s thread archived — restorable, nothing deleted. Their full record stays in Records.`);
  }
  function restoreThread(id) {
    const bundles = archive[id]; if (!bundles || !bundles.length) return;
    const last = bundles[bundles.length - 1];
    updProj(pid, pr => ({ ...pr, threads: { ...pr.threads, [id]: [...last.msgs, ...pr.threads[id]] }, archive: { ...pr.archive, [id]: bundles.slice(0, -1) } }));
    setDataNote(`Restored ${first(byId[id].name)}'s archived thread.`);
  }

  /* ── projects ── */
  function switchProject(id) {
    if (locked || !data.projects[id]) return;
    commit(d => ({ ...d, activeProjectId: id }));
    setCodeView(null);
    setMultiMode(false);
    setDataNote(`Switched to project "${data.projects[id].name}". The whole team now works on this app.`);
  }
  function saveProject() {
    if (!projEdit || !projEdit.name.trim()) return;
    const name = projEdit.name.trim(), brief = projEdit.brief.trim();
    if (projEdit.id) {
      updProj(projEdit.id, p => ({ ...p, name, brief, briefHistory: [...(p.briefHistory || []), { at: Date.now(), name: p.name, brief: p.brief }] }));
      setDataNote(`Project "${name}" updated — the previous name/brief is kept in its history.`);
    } else {
      if (locked) return;
      let id = slug(name).toLowerCase().slice(0, 32);
      while (dataRef.current.projects[id]) id = id + "_" + Math.random().toString(36).slice(2, 5);
      commit(d => ({ ...d, projects: { ...d.projects, [id]: newProject(id, name, brief) }, projectOrder: [...d.projectOrder, id], activeProjectId: id }));
      setMultiMode(false); setView("chat");
      setDataNote(`Project "${name}" created and opened. Every worker now has its brief as their product context.`);
    }
    setProjEdit(null);
  }

  /* ── v1.2 export plumbing: every export is built once as a document, then
     downloaded or copied. A browser can block a download without telling the
     page (Claude's artifact frame can), so the app says "Download started" —
     never "downloaded" — and always offers Copy, which reports whether it
     worked. Inside Claude the backup reminder clears only when you confirm
     the file saved; on a normal website it clears when the download starts. ── */
  function saveDoc(build, opts = {}) {
    const doc = build(); if (!doc) return;
    const again = { label: "Copy instead", run: () => copyDoc(build, opts) };
    try { download(doc.name, doc.content, doc.type); }
    catch (_) { setDataNote(`This browser blocked the download of ${doc.name}. Copy it instead — nothing was lost.`, [again]); return; }
    /* read the flag here, not via inClaude: buttons on the start-up note are made before inClaude exists */
    const inside = hasClaudeStorage();
    if (opts.backup && !inside) commit(d => ({ ...d, lastExportAt: Date.now() }));
    const askConfirm = opts.backup && inside;
    setDataNote(`Download started — ${doc.name} (${doc.what}).${doc.after && !askConfirm ? " " + doc.after : ""} ${askConfirm ? "Inside Claude a download can be blocked without warning: tap “It saved” once you can see the file, or copy it instead — the backup reminder stays until then." : "If no file appeared, copy it instead."}`,
      askConfirm ? [{ label: "It saved", run: markBackedUp }, again] : [again]);
  }
  async function copyDoc(build, opts = {}) {
    const doc = build(); if (!doc) return;
    const ok = await copyText(doc.content);
    if (!ok) { setDataNote("This browser blocked copying here. Download it instead, or open the text and copy it by hand — nothing was lost.", [{ label: "Show text", run: () => setViewText({ ...doc, backup: !!opts.backup }) }]); return; }
    if (opts.backup) { setDataNote(`Backup copied (${kb(doc.content)}). Paste it into a new text file, save it as ${doc.name} and keep it safe — Restore can load it on any device.`, [{ label: "I've saved it", run: markBackedUp }]); return; }
    setDataNote(`${doc.label} copied — paste it anywhere.`);
  }
  function markBackedUp() {
    commit(d => ({ ...d, lastExportAt: Date.now() }));
    setViewText(null);
    setDataNote("Backup confirmed — the reminder is reset. Keep that file somewhere safe.");
  }

  /* ── backup / restore ── */
  function backupDoc() {
    const payload = { app: APP_NAME, version: 1, exportedAt: new Date().toISOString(), employees: EMPLOYEES.map(({ id, name, title, pod, owns }) => ({ id, name, title, pod, owns })), ...dataRef.current };
    return { name: `CaliValleyBots_backup_${day(Date.now())}.json`, content: JSON.stringify(payload, null, 2), type: "application/json", label: "Backup", what: "every project, thread, record and ledger entry", after: "Keep it safe; Restore can load it on any device." };
  }
  function exportBackup() { saveDoc(backupDoc, { backup: true }); }
  function copyBackup() { copyDoc(backupDoc, { backup: true }); }
  function onRestoreFile(ev) {
    const f = ev.target.files && ev.target.files[0];
    ev.target.value = "";
    if (!f) return;
    if (locked) { setDataNote("Wait for the team to finish replying, then restore."); return; }
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const inc = rootFromAny(JSON.parse(rd.result));
        let res = null;
        commit(d => { res = mergeRoot(d, inc); return res.root; });
        setDataNote(`Restored from ${f.name}: ${res.merged} project(s) merged, ${res.added} added. Nothing on this device was removed.`);
      } catch (e) { setDataNote(`Couldn't read ${f.name} — it isn't a Cali Valley Bots or GT console backup. Nothing was changed.`); }
    };
    rd.readAsText(f);
  }

  /* ── sync (optional): encrypted with your sync code, stored in the app's Cloudflare KV ── */
  async function syncNow() {
    const code = (settings.syncCode || "").trim();
    if (code.length < 12) { setDataNote("Set a sync code of at least 12 characters in Settings first — use the same code on every device."); setView("settings"); return; }
    if (locked || syncing) return;
    const base = (settings.syncUrl || DEFAULT_SYNC_URL).replace(/\/+$/, "");
    setSyncing(true);
    try {
      const { id, key, legacyId, legacyKey } = await syncKeys(code);
      const [r, lr] = await Promise.all([fetch(`${base}/${id}`), fetch(`${base}/${legacyId}`).catch(() => null)]);
      if (r.status !== 200 && r.status !== 404) throw new Error(`server ${r.status}`);
      let pulled = null, legacyRead = false;
      const mergeIn = remote => { const inc = rootFromAny(remote); let res; commit(d => { res = mergeRoot(d, inc); return res.root; }); pulled = pulled ? { merged: Math.max(pulled.merged, res.merged), added: pulled.added + res.added } : res; };
      if (r.status === 200) {
        let remote;
        try { remote = await openJSON(await r.text(), key); } catch (_) { throw new Error("couldn't decrypt — wrong sync code?"); }
        mergeIn(remote);
      }
      /* a record synced before the split-key change: still readable, merged in, left in place */
      if (lr && lr.status === 200) {
        try { mergeIn(await openJSON(await lr.text(), legacyKey)); legacyRead = true; } catch (_) {}
      }
      const migrated = legacyRead && r.status === 404;
      const { lastExportAt, lastSyncAt, ...rest } = dataRef.current;
      const put = await fetch(`${base}/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: await sealJSON({ ...rest, savedAt: Date.now() }, key) });
      if (!put.ok) throw new Error(`server ${put.status}`);
      commit(d => ({ ...d, lastSyncAt: Date.now() }));
      setDataNote((pulled ? `Synced — pulled ${pulled.merged + pulled.added} project(s) from the cloud, merged, and pushed this device's record back. Nothing removed.` : "Synced — this device's record is now in the cloud (encrypted with your sync code).") + (migrated ? " Your older synced record was read and re-filed at the new split-key address; the old copy is left where it was." : ""));
    } catch (e) {
      setDataNote(`Sync failed (${e.message || "network"}). Nothing was lost — your record is still saved here.`);
    }
    setSyncing(false);
  }

  /* v1.4: choosing a provider fills its Base URL when the field is empty or still
     holds another provider's preset; a URL you typed yourself is kept. The Claude
     default model is cleared for non-Anthropic providers (their names differ). */
  function pickProvider(id) {
    setSettingsDraft(s => {
      const next = AI_PROVIDERS.find(p => p.id === id) || AI_PROVIDERS[0];
      const cur = String(s.baseUrl || "").trim().replace(/\/+$/, "");
      const untouched = !cur || AI_PROVIDERS.some(p => p.base && p.base === cur);
      const baseUrl = next.base && untouched ? next.base : s.baseUrl;
      let model = s.model;
      if (next.style !== "anthropic" && model === DEFAULT_MODEL) model = "";
      if (next.id === "anthropic" && !model) model = DEFAULT_MODEL;
      return { ...s, provider: next.id, baseUrl, model };
    });
  }

  function saveSettings() {
    const s = { ...settingsDraft, maxTokens: Math.max(256, Math.min(64000, Number(settingsDraft.maxTokens) || DEFAULT_MAX_TOKENS)) };
    AI = s; setSettings(s); setSettingsDraft(s);
    store.set(SETTINGS_KEY, JSON.stringify(s)).then(() => setDataNote("Settings saved on this device only. They are never synced or exported."), () => setDataNote("Settings applied for this session, but this browser blocked saving them."));
  }

  /* ── war room ── */
  function toggleParticipant(id) { setWarParticipants(p => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; }); }
  /* v1.5: the message a Design & Brand seat receives — the round's brief, the
     functional plan, and (for everyone after Amara) Amara's direction. */
  function designMessage(proj, q, lead) {
    const plan = latestSynthesisOf(proj);
    return `${q}\n\n` + (plan ? `THE FUNCTIONAL PLAN (already agreed — do not reopen it):\n${plan}\n\n` : "(No functional War Room summary is on record yet — work from the project brief.)\n\n") +
      (lead ? `AMARA'S DIRECTION (design lead — build on it):\n${lead}` : "You speak first. Set the direction.");
  }
  async function convene() {
    const design = warDesign;
    const parts = design ? DESIGN_SEATS.map(id => byId[id]) : EMPLOYEES.filter(e => warParticipants.has(e.id));
    if (locked || !warPrompt.trim() || parts.length < 2) return;
    const p = pid, proj = P, chairId = warChair;
    const takeSrc = design ? "design" : "war", sumSrc = design ? "design-synthesis" : "synthesis";
    setWarRunning(true);
    const q = warPrompt.trim();
    /* v1.5.2: remember the question just sent, so switching rounds can tell it apart from new typing. */
    setWar(p, w => ({ ...w, asked: q, synth: null, takes: Object.fromEntries(parts.map(x => [x.id, { status: "pending", text: "" }])) }));
    addRecord(p, { empId: "you", source: "operator", text: q, to: parts.map(x => x.id).join(","), via: design ? "design round" : "war" });
    const collected = {};
    const take = async (x, msg) => {
      try {
        const t = await callClaude(systemPromptFor(x, design ? "design" : "war", proj), [{ role: "user", content: msg }]);
        collected[x.id] = t;
        setWar(p, w => ({ ...w, takes: { ...w.takes, [x.id]: { status: "done", text: t } } }));
        pushFeed(p, { empId: x.id, text: t, source: "war", mid: null, relay: null });
        addRecord(p, { empId: x.id, source: takeSrc, text: t, question: q });
      } catch (e) { setWar(p, w => ({ ...w, takes: { ...w.takes, [x.id]: { status: "err", text: "", code: e.message } } })); }
    };
    if (design) {
      /* Amara leads; the others answer with her direction in front of them. */
      await take(parts[0], designMessage(proj, q, ""));
      await runPool(parts.slice(1), POOL, x => take(x, designMessage(proj, q, collected.amara || "(Amara's take did not arrive — set the direction from your own lane.)")));
    } else {
      await runPool(parts, POOL, x => take(x, q));
    }
    const chair = byId[chairId];
    setWar(p, w => ({ ...w, synth: { status: "pending", text: "", chair: chairId } }));
    const body = Object.entries(collected).map(([id, t]) => `— ${byId[id].name} (${byId[id].title}): ${t}`).join("\n\n");
    try {
      const plan = design ? latestSynthesisOf(proj) : "";
      const s = design
        ? (await callAI(systemPromptFor(chair, "designchair", proj), [{ role: "user", content: `BRIEF FOR THIS ROUND: ${q}\n\n${plan ? `THE FUNCTIONAL PLAN (already agreed):\n${plan}\n\n` : ""}DESIGN TAKES:\n${body}` }], { maxTokens: Math.max(3000, Number(AI.maxTokens) || DEFAULT_MAX_TOKENS) })).text
        : await callClaude(systemPromptFor(chair, "chair", proj), [{ role: "user", content: `QUESTION: ${q}\n\nTEAM TAKES:\n${body}` }]);
      setWar(p, w => ({ ...w, synth: { status: "done", text: s, chair: chairId } }));
      pushFeed(p, { empId: chairId, text: s, source: "synthesis", mid: null, relay: null });
      addRecord(p, { empId: chairId, source: sumSrc, text: s, question: q });
      if (design) setDataNote("Design & Brand summary filed in Records. Build it will hold every file to it.");
    } catch (_) { setWar(p, w => ({ ...w, synth: { status: "err", text: "", chair: chairId } })); }
    setWarRunning(false);
  }
  async function retryTake(empId) {
    if (locked || !warPrompt.trim()) return;
    const p = pid, proj = P, q = warPrompt.trim();
    setWarRunning(true);
    setWar(p, w => ({ ...w, takes: { ...w.takes, [empId]: { status: "pending", text: "" } } }));
    try {
      const design = warDesign;
      const lead = design && empId !== "amara" ? ((warTakes.amara && warTakes.amara.text) || "") : "";
      const t = await callClaude(systemPromptFor(byId[empId], design ? "design" : "war", proj), [{ role: "user", content: design ? designMessage(proj, q, lead) : q }]);
      setWar(p, w => ({ ...w, takes: { ...w.takes, [empId]: { status: "done", text: t } } }));
      pushFeed(p, { empId, text: t, source: "war", mid: null, relay: null });
      addRecord(p, { empId, source: design ? "design" : "war", text: t, question: q });
    } catch (e) {
      setWar(p, w => ({ ...w, takes: { ...w.takes, [empId]: { status: "err", text: "", code: e.message } } }));
    }
    setWarRunning(false);
  }

  /* ── SIGN-OFF LEDGER ── */
  function openSignOff(empId, text, mid) {
    setSignOff({ empId, evidence: text, mid: mid || null, title: "", decision: "", gates: { levi: false, jonas: false }, notes: "" });
  }
  function commitSignOff() {
    if (!signOff || !signOff.title.trim()) return;
    const entry = {
      id: `L${Date.now().toString(36)}`,
      n: ledger.length + 1,
      at: Date.now(),
      empId: signOff.empId,
      title: signOff.title.trim(),
      decision: signOff.decision.trim(),
      gates: { ...signOff.gates },
      notes: signOff.notes.trim(),
      evidence: (signOff.evidence || "").slice(0, 1200),
      mid: signOff.mid,
    };
    updProj(pid, pr => ({ ...pr, ledger: [...pr.ledger, entry], records: [...pr.records, signoffRecord(entry)] }));
    setSignOff(null);
    setDataNote(`Signed off #${entry.n} — "${entry.title}" filed to the ledger and the record.`);
  }

  /* ── corrections (originals always kept) ── */
  function commitCorrection() {
    const c = correcting; if (!c) return;
    if (c.kind === "record") {
      if (!c.text.trim()) return;
      updProj(c.pid, pr => ({ ...pr, records: pr.records.map(r => r.id === c.id ? { ...r, corrections: [...(r.corrections || []), { at: Date.now(), text: c.text.trim(), note: c.note.trim() }] } : r) }));
    } else {
      updProj(c.pid, pr => ({ ...pr, ledger: pr.ledger.map(e => e.id === c.id ? { ...e, corrections: [...(e.corrections || []), { at: Date.now(), decision: c.text.trim(), notes: c.notes.trim(), note: c.note.trim() }] } : e) }));
    }
    setCorrecting(null);
    setDataNote("Correction filed — the original is kept underneath it.");
  }

  /* ── v1.3 BUILD IT: the team turns a signed-off build into a complete,
     runnable app. Marcus plans the files, then each file's owner writes it,
     one at a time, with the earlier files as context. Every step is saved to
     the project record as it lands, so closing the page loses nothing —
     Resume carries on from the first unfinished file. ── */
  const updBuild = (bpid, id, fn) => updProj(bpid, p => ({ ...p, codeBuilds: (p.codeBuilds || []).map(b => b.id === id ? { ...fn(b), updatedAt: Date.now() } : b) }));
  const updFile = (bpid, id, path, patch) => updBuild(bpid, id, b => ({ ...b, files: b.files.map(f => f.path === path ? { ...f, ...patch } : f) }));
  const getBuild = (bpid, id) => { const p = dataRef.current.projects[bpid]; return p ? (p.codeBuilds || []).find(b => b.id === id) : null; };
  const aiMissing = () => !hasClaudeStorage() && !aiLinkReady(AI);
  const openSettingsAct = { label: "Open Settings", run: () => { setCodeView(null); setSettingsDraft(AI); setView("settings"); } };
  function noAiNote() {
    setDataNote("Build it needs an AI link, and this browser doesn't have one. Fix: open Settings → AI link, pick a provider and paste its API key (or a Base URL for your own server, or a Proxy URL), press Save settings, then press Build it again. (Inside Claude no key is needed.)", [openSettingsAct]);
  }
  const fileTokens = () => Math.min(16000, Math.max(8000, Number(AI.maxTokens) || DEFAULT_MAX_TOKENS));

  /* v1.5: Build it asks for the Design & Brand round first. Building without it
     is allowed only as a deliberate, recorded choice. */
  function openDesignRound() {
    setCodeView(null);
    setWar(pid, w => ({ ...w, mode: "design", prompt: w.mode === "design" && w.prompt ? w.prompt : designPromptFor(P.name) }));
    setView("war");
  }
  function startCodeBuild(e, skipDesign) {
    if (locked) { setDataNote("Wait for the team to finish what they're doing, then press Build it."); return; }
    if (aiMissing()) { noAiNote(); return; }
    if (!designSummaryOf(P)) {
      if (!skipDesign) {
        setDataNote(`Build it needs the Design & Brand round first — ${P.name} has no design summary on record. Run the round in the War Room, then press Build it again.`,
          [{ label: "Open Design & Brand round", run: openDesignRound }, { label: "Build without it", run: () => startCodeBuild(e, true) }]);
        return;
      }
      addRecord(pid, { empId: "you", source: "operator", text: `Chose to build #${e.n} "${e.title}" without a Design & Brand round.`, via: "build it" });
    }
    const b = { id: uid("cb"), ledgerId: e.id, ledgerN: e.n, title: e.title, at: Date.now(), updatedAt: Date.now(), status: "planning", planner: "marcus", plan: null, files: [], repos: [], error: "" };
    updProj(pid, p => ({ ...p, codeBuilds: [...(p.codeBuilds || []), b] }));
    setCodeView({ pid, id: b.id, sel: null });
    runCodeBuild(pid, b.id);
  }
  function stopCodeBuild() { codeStopRef.current = true; setCodeStep("Stopping after this file…"); }

  function fileBrief(b, f, planDoc) {
    const listing = b.files.map(x => `- ${x.path} (${x.owner}) — ${x.purpose}${x.gate ? ` [${x.gate} gate still open — review after Build it]` : ""}`).join("\n");
    let budget = 30000; const ctx = [];
    for (const x of b.files) {
      if (x.path === f.path || !x.content) continue;
      const c = x.content.length > 7000 ? x.content.slice(0, 7000) + "\n…(cut here for context)" : x.content;
      if (c.length > budget) break;
      budget -= c.length; ctx.push(`----- ${x.path} -----\n${c}`);
    }
    const pl = b.plan || {};
    return `[Build it] Write one file of the app your team planned.\n\nAPP: ${pl.name || ""} — ${pl.summary || ""}\nSTACK: ${pl.stack || ""}\nRUN: ${pl.run || ""}${pl.images ? `\nIMAGE RULES: ${pl.images}` : ""}${pl.limits ? `\nFREE-TIER LIMITS: ${pl.limits}` : ""}\n\nTHE SIGNED-OFF BUILD:\n${planDoc}\n\nEVERY FILE IN THIS APP:\n${listing}\n\n` +
      (ctx.length ? `FILES ALREADY WRITTEN (match their names, ids and APIs):\n${ctx.join("\n\n")}\n\n` : "") +
      `NOW WRITE: ${f.path}\nPURPOSE: ${f.purpose}\nOutput only this file's full contents.`;
  }

  async function runCodeBuild(bpid, id) {
    if (codeRunningRef.current) return;
    if (aiMissing()) { noAiNote(); return; }
    const proj = dataRef.current.projects[bpid];
    let b = getBuild(bpid, id);
    if (!proj || !b) return;
    codeRunningRef.current = id; setCodeRunning(id); codeStopRef.current = false;
    const e = (proj.ledger || []).find(x => x.id === b.ledgerId);
    const designDoc = designSummaryOf(proj);
    const planDoc = (e ? buildMarkdown(e) : `Build #${b.ledgerN}: ${b.title}`) +
      (designDoc ? `\n\nDESIGN & BRAND SUMMARY (binding — chaired by Marcus, performance gate included):\n${designDoc.slice(0, DESIGN_SUMMARY_MAX)}` : "");
    try {
      if (!b.files.length) {
        updBuild(bpid, id, x => ({ ...x, status: "planning", error: "" }));
        setCodeStep(`${first(byId.marcus.name)} is planning the files…`);
        const others = (proj.ledger || []).filter(x => x.id !== b.ledgerId).slice(-12).map(x => `- #${x.n} ${x.title}${ledgerDecision(x) ? ` — ${ledgerDecision(x)}` : ""}`).join("\n");
        const msg = `[Build it] Plan the code for this signed-off build.\n\n${planDoc}\n\n` + (others ? `OTHER SIGNED-OFF DECISIONS ON THIS PROJECT (stay consistent with them):\n${others}\n\n` : "") + "Reply with the JSON plan only.";
        let plan = null, why = "";
        for (let t = 0; t < 2 && !plan; t++) {
          const r = await callAI(codePlanPrompt(proj), [{ role: "user", content: msg }], { maxTokens: 4000 });
          try { plan = normalizePlan(parseJSONReply(r.text)); } catch (pe) { why = pe.message || "unreadable"; }
        }
        if (!plan) throw new Error("plan:" + why);
        const { files, ...meta } = plan;
        updBuild(bpid, id, x => ({ ...x, plan: meta, files, status: "writing" }));
        b = getBuild(bpid, id);
      }
      updBuild(bpid, id, x => ({ ...x, status: "writing", error: "" }));
      const total = b.files.length;
      let fails = 0;
      for (let i = 0; i < total; i++) {
        if (codeStopRef.current) break;
        const cur = getBuild(bpid, id), f = cur.files[i];
        if (f.status === "done") continue;
        const who = byId[f.owner] || byId.alexander;
        setCodeStep(`Writing ${i + 1} of ${total} · ${f.path} — ${first(who.name)}`);
        updFile(bpid, id, f.path, { status: "writing", error: "" });
        setCodeView(v => v && v.id === id ? { ...v, sel: f.path } : v);
        try {
          const r = await callAI(codeFilePrompt(who, proj), [{ role: "user", content: fileBrief(cur, f, planDoc) }], { maxTokens: fileTokens() });
          const cut = r.stop === "max_tokens";
          updFile(bpid, id, f.path, { status: cut ? "truncated" : "done", content: stripFence(r.text), at: Date.now(), error: cut ? "This file hit the reply-length limit and may be cut short. Press Resume to have it written again, or raise Max reply length in Settings." : "" });
          fails = 0;
        } catch (err) {
          const code = String(err.message || "network");
          updFile(bpid, id, f.path, { status: "failed", error: errorLine(code) });
          if (["400", "401", "403"].includes(code) || ++fails >= 3) throw err;
        }
      }
      const fin = getBuild(bpid, id);
      const done = fin.files.filter(f => f.status === "done").length, n = fin.files.length;
      const status = done === n ? "done" : codeStopRef.current ? "stopped" : "partial";
      updBuild(bpid, id, x => ({ ...x, status }));
      addRecord(bpid, { empId: fin.planner || "marcus", source: "codebuild", text: `Code build for #${fin.ledgerN} "${fin.title}": ${done} of ${n} files written${fin.plan && fin.plan.stack ? ` (${fin.plan.stack})` : ""}.${fin.plan && fin.plan.summary ? " " + fin.plan.summary : ""}`, buildId: id });
      setDataNote(status === "done" ? `Build #${fin.ledgerN} is written — ${n} files. Open its code to download a zip or push it to GitHub.`
        : status === "stopped" ? `Stopped after ${done} of ${n} files. Press Resume in the code view to write the rest.`
        : `${done} of ${n} files written; ${n - done} need another go — press Resume in the code view.`,
        codeView ? null : [{ label: "Open code", run: () => setCodeView({ pid: bpid, id, sel: null }) }]);
    } catch (err) {
      const code = String(err.message || "network");
      const line = code.startsWith("plan:") ? `The file plan came back unreadable (${code.slice(5)}). Press Resume to ask again.` : errorLine(code);
      updBuild(bpid, id, x => ({ ...x, status: "failed", error: line }));
      setDataNote(`Build it stopped: ${line}`, aiMissing() || ["401", "403"].includes(code) ? [openSettingsAct] : null);
    } finally {
      codeRunningRef.current = null; setCodeRunning(null); setCodeStep("");
    }
  }

  /* ── v1.3 Download zip — same pattern as every other export: "Download
     started", never "downloaded", with Copy instead (every file as one text). ── */
  const codeName = b => repoSlug((b.plan && b.plan.name) || `${P.name}-build-${b.ledgerN}`);
  const bundleDoc = b => {
    const files = b.files.filter(f => f.content);
    return { name: `${codeName(b)}_source.txt`, content: sourceBundle(`${P.name} — build #${b.ledgerN}: ${b.title}`, files), type: "text/plain", label: `Build #${b.ledgerN} source (${files.length} files)`, what: `${files.length} files as one text file` };
  };
  async function downloadZip(b) {
    const atts = await attachmentFiles(b);
    const attPaths = new Set(atts.files.map(f => f.path));
    const files = [...b.files.filter(f => f.content && !attPaths.has(f.path)), ...atts.files.map(f => ({ path: f.path, content: b64ToBytes(f.base64) }))];
    if (!files.length) { setDataNote("No files written yet — nothing to zip."); return; }
    const name = `${codeName(b)}.zip`;
    const again = { label: "Copy instead", run: () => copyDoc(() => bundleDoc(b)) };
    let bytes;
    try { bytes = await makeZip(files, { root: codeName(b) }); }
    catch (_) { setDataNote("This browser couldn't make the zip. Copy the files instead — nothing was lost.", [again]); return; }
    try { download(name, bytes, "application/zip"); }
    catch (_) { setDataNote(`This browser blocked the download of ${name}. Copy it instead — nothing was lost.`, [again]); return; }
    const rough = b.files.length - b.files.filter(f => f.status === "done").length;
    setDataNote(`Download started — ${name} (${files.length} files${atts.files.length ? `, ${atts.files.length} of them attached` : ""}, ${Math.max(1, Math.round(bytes.length / 1024)).toLocaleString()} KB).${rough ? ` ${rough} file${rough === 1 ? " is" : "s are"} unfinished or cut short — marked in the code view.` : ""}${atts.missing.length ? ` Not on this device, so not in the zip: ${atts.missing.join(", ")}.` : ""} If no file appeared, copy it instead.`, [again]);
  }

  /* ── v2.1 Whole-project zip: every build of the project laid on top of each other
     (oldest first, so the latest copy of each file wins), plus every attached file, plus
     CALI-VALLEY-MANIFEST.md saying which build each file came from. Same "Download
     started" + Copy instead pattern; the copy is the text files as one document. ── */
  async function projectBytes(proj) {
    const m = new Map();
    for (const b of proj.codeBuilds || []) for (const a of b.attachments || []) {
      const v = await attStore.get(b.id, a.path);
      if (v) m.set(`${b.id}:${a.path}`, b64ToBytes(v));
    }
    return (id, path) => m.get(`${id}:${path}`) || null;
  }
  const projectRoot = proj => {
    const named = [...(proj.codeBuilds || [])].sort((a, b) => (b.at || 0) - (a.at || 0)).find(b => b.plan && b.plan.name);
    return repoSlug(named ? named.plan.name : proj.name);
  };
  const projectBundleDoc = ppid => {
    const proj = dataRef.current.projects[ppid]; if (!proj) return null;
    const c = combineProject(proj, () => null);
    const att = (proj.codeBuilds || []).flatMap(b => (b.attachments || []).map(a => a.path));
    return { name: `${projectRoot(proj)}_whole_project_source.txt`, content: sourceBundle(`${proj.name} — whole project`, c.files) + (att.length ? `\n(Attached files are not in this text copy — the zip has them: ${att.join(", ")})\n` : ""), type: "text/plain", label: `Whole project (${c.files.length} text files)`, what: `${c.files.length} files as one text file` };
  };
  async function downloadProjectZip(ppid) {
    const proj = dataRef.current.projects[ppid]; if (!proj) return;
    const combined = combineProject(proj, await projectBytes(proj));
    if (!combined.files.length) { setDataNote("No build in this project has written any files yet — nothing to zip."); return; }
    const root = projectRoot(proj), name = `${root}-whole-project.zip`;
    const again = { label: "Copy instead", run: () => copyDoc(() => projectBundleDoc(ppid)) };
    let bytes;
    try { bytes = await makeZip([...combined.files.map(f => ({ path: f.path, content: f.content })), { path: "CALI-VALLEY-MANIFEST.md", content: projectManifest(proj.name, combined) }], { root }); }
    catch (_) { setDataNote("This browser couldn't make the zip. Copy the files instead — nothing was lost.", [again]); return; }
    try { download(name, bytes, "application/zip"); }
    catch (_) { setDataNote(`This browser blocked the download of ${name}. Copy it instead — nothing was lost.`, [again]); return; }
    const att = combined.files.filter(f => f.kind === "attached").length;
    setDataNote(`Download started — ${name} (${combined.files.length} files from ${combined.builds} build${combined.builds === 1 ? "" : "s"}${att ? `, ${att} attached` : ""}, ${Math.max(1, Math.round(bytes.length / 1024)).toLocaleString()} KB; CALI-VALLEY-MANIFEST.md says which build each file came from).${combined.missing.length ? ` Not on this device, so not in the zip: ${combined.missing.map(m => m.path).join(", ")}.` : ""} If no file appeared, copy it instead.`, [again]);
  }

  /* ── v2.1 Attached files: data and images the team didn't write (a questionnaire file,
     PNGs). Names are kept exactly as given — accepted or refused, never rewritten. The
     bytes stay on this device; the record keeps name, size and type. An attached file can
     be removed until it has been pushed; after that it is part of a commit and stays. ── */
  async function attachmentFiles(b) {
    const files = [], missing = [];
    for (const a of b.attachments || []) {
      const v = await attStore.get(b.id, a.path);
      if (v) files.push({ path: a.path, base64: v }); else missing.push(a.path);
    }
    return { files, missing };
  }
  async function attachFiles(bpid, b, fileList) {
    const picked = Array.from(fileList || []); if (!picked.length) return;
    setAttBusy(true);
    const added = [], refused = [];
    try {
      for (const file of picked) {
        const ap = attachPath(attFolder, file.name);
        if (!ap.ok) { refused.push(`${file.name} (${ap.why})`); continue; }
        if (file.size > MAX_ATTACH_BYTES) { refused.push(`${ap.path} (over ${MAX_ATTACH_BYTES / 1024 / 1024} MB)`); continue; }
        const prior = ((getBuild(bpid, b.id) || {}).attachments || []).find(a => a.path === ap.path);
        if (prior && prior.pushedAt) { refused.push(`${ap.path} (already pushed with this build — attach it to a later build)`); continue; }
        let bytes;
        try { bytes = new Uint8Array(await file.arrayBuffer()); } catch (_) { refused.push(`${ap.path} (this browser couldn't read it)`); continue; }
        const kept = await attStore.put(b.id, ap.path, bytesToB64(bytes));
        const meta = { path: ap.path, size: bytes.length, type: file.type || "", at: Date.now(), kept: kept ? "device" : "session" };
        updBuild(bpid, b.id, x => ({ ...x, attachments: [...(x.attachments || []).filter(a => a.path !== ap.path), meta] }));
        added.push(meta);
      }
    } finally { setAttBusy(false); if (attInputRef.current) attInputRef.current.value = ""; }
    if (added.length) {
      addRecord(bpid, { empId: "you", source: "codebuild", text: `Attached ${added.length} file${added.length === 1 ? "" : "s"} to build #${b.ledgerN} "${b.title}": ${added.map(a => `${a.path} (${kb2(a.size)})`).join(", ")}. Names kept exactly as given.`, buildId: b.id });
      setAttHere(h => ({ ...h, ...Object.fromEntries(added.map(a => [`${b.id}:${a.path}`, true])) }));
    }
    const session = added.filter(a => a.kept === "session");
    setDataNote([
      added.length ? `Attached ${added.map(a => a.path).join(", ")}. ${added.length === 1 ? "It goes" : "They go"} into Push to GitHub, Download zip and the whole-project zip.` : "",
      session.length ? `This browser's storage is full, so ${session.map(a => a.path).join(", ")} ${session.length === 1 ? "is" : "are"} held for this session only — push or zip before closing the page.` : "",
      refused.length ? `Not attached: ${refused.join("; ")}.` : "",
    ].filter(Boolean).join(" "));
  }
  async function removeAttachment(bpid, b, a) {
    if (a.pushedAt) { setDataNote(`${a.path} is already in a commit on GitHub, so it stays with this build.`); return; }
    updBuild(bpid, b.id, x => ({ ...x, attachments: (x.attachments || []).filter(y => y.path !== a.path) }));
    await attStore.drop(b.id, a.path);
    addRecord(bpid, { empId: "you", source: "codebuild", text: `Removed attached file ${a.path} from build #${b.ledgerN} "${b.title}" before it was pushed.`, buildId: b.id });
    setDataNote(`Removed ${a.path} from this build. It had not been pushed.`);
  }
  function copyFile(f) { copyDoc(() => ({ name: f.path.split("/").pop(), content: f.content, type: "text/plain", label: f.path, what: f.path })); }

  /* ── Push to GitHub. v1.3: a new repo, one commit, never an existing repo.
     v2.1: once a push has made this project's repo, later builds land on it as new
     commits (checked by GitHub's repo id, never forced). "New repo instead" makes a fresh
     repo, which then becomes the project's repo. Attached files go in as exact bytes. ── */
  async function pushBuild(bpid, b, { fresh = false } = {}) {
    const token = ghToken.get();
    if (!token) { setDataNote("Push to GitHub needs a GitHub token. Open Settings → GitHub, paste a fine-grained token and press Save token.", [openSettingsAct]); return; }
    if (ghBusy || codeRunning) return;
    b = getBuild(bpid, b.id) || b;
    const atts = await attachmentFiles(b);
    if (atts.missing.length) {
      setDataNote(`Not pushed: ${atts.missing.join(", ")} ${atts.missing.length === 1 ? "is" : "are"} attached to this build but not on this device (attached on another device, or held for a session that has ended). Attach ${atts.missing.length === 1 ? "it" : "them"} again, or remove ${atts.missing.length === 1 ? "it" : "them"}, then push. Nothing was sent.`);
      return;
    }
    const attPaths = new Set(atts.files.map(f => f.path));
    const files = [...b.files.filter(f => f.content && !attPaths.has(f.path)).map(f => ({ path: f.path, content: f.content })), ...atts.files];
    const proj = dataRef.current.projects[bpid];
    const projRepo = fresh ? null : projectRepoOf(proj);
    setGhBusy(true); setGhStep("Starting…");
    try {
      const res = await pushFilesToGitHub({
        token, isPrivate: ghPrivate, files, onStep: setGhStep,
        target: projRepo ? { fullName: projRepo.fullName, repoId: projRepo.repoId } : null,
        baseName: codeName(b),
        description: `${proj ? proj.name : P.name} — build #${b.ledgerN}: ${b.title} (made with ${APP_NAME})`,
        message: `Build #${b.ledgerN}: ${b.title}\n\nGenerated by ${APP_NAME} v${APP_VERSION} from the signed-off plan.${atts.files.length ? `\nAttached by the operator (names kept as given): ${atts.files.map(f => f.path).join(", ")}.` : ""}`,
      });
      const commitUrl = `${res.url}/commit/${res.commitSha}`;
      const entry = { url: res.mode === "commit" ? commitUrl : res.url, repoUrl: res.url, fullName: res.fullName, private: res.private, at: Date.now(), files: res.files, commit: res.commitSha, mode: res.mode, madeByApp: true, ...(res.repoId ? { repoId: res.repoId } : {}), ...(atts.files.length ? { attached: atts.files.length } : {}) };
      updBuild(bpid, b.id, x => ({ ...x, repos: [...(x.repos || []), entry], pushError: "", attachments: (x.attachments || []).map(a => attPaths.has(a.path) ? { ...a, pushedAt: entry.at } : a) }));
      const att = atts.files.length ? ` including ${atts.files.length} attached` : "";
      if (res.mode === "commit") {
        addRecord(bpid, { empId: "you", source: "codebuild", text: `Pushed build #${b.ledgerN} "${b.title}" to GitHub as a new commit on ${res.fullName}: ${commitUrl} (${res.files} files${att}, on top of what was already there; nothing force-pushed).`, buildId: b.id });
        setDataNote(`Pushed to GitHub — a new commit on ${res.fullName} with ${res.files} files${att}, on top of what was already there. Nothing was overwritten or force-pushed.`, [{ label: "Open commit", run: () => window.open(commitUrl, "_blank", "noopener,noreferrer") }]);
      } else {
        addRecord(bpid, { empId: "you", source: "codebuild", text: `Pushed build #${b.ledgerN} "${b.title}" to GitHub: ${res.url} (${res.private ? "private" : "public"}, ${res.files} files${att}, one commit).`, buildId: b.id });
        setDataNote(`Pushed to GitHub — new ${res.private ? "private" : "public"} repo ${res.fullName} with ${res.files} files in one commit.${res.repoId ? " Later builds of this project push here as new commits." : ""}`, [{ label: "Open repo", run: () => window.open(res.url, "_blank", "noopener,noreferrer") }]);
      }
    } catch (err) {
      const msg = String(err.message || "unknown error");
      updBuild(bpid, b.id, x => ({ ...x, pushError: msg }));
      const tail = err.url ? ` An empty repo was left at ${err.url} — nothing was overwritten.` : /Nothing was (written|overwritten)/.test(msg) ? "" : " Nothing was created or changed on GitHub.";
      const acts = ["401", "403", "404", "no-token"].includes(err.code) ? [openSettingsAct]
        : ["gone", "not-ours"].includes(err.code) ? [{ label: "New repo instead", run: () => pushBuild(bpid, b, { fresh: true }) }] : null;
      setDataNote(`Push to GitHub failed: ${msg}${tail}`.replace("failed: Couldn't", "failed — couldn't"), acts);
    } finally { setGhBusy(false); setGhStep(""); }
  }

  /* GitHub token: this browser's localStorage only, under its own key */
  function saveGhToken() {
    const v = ghDraft.trim(); if (!v) return;
    const ok = ghToken.set(v);
    setGhSaved(v); setGhDraft("");
    setDataNote(ok ? "GitHub token saved in this browser only. It is never synced, exported or put in a backup." : "This page can't use browser storage, so the GitHub token is kept for this session only — paste it again next time.");
  }
  function forgetGhToken() { ghToken.set(""); setGhSaved(""); setDataNote("GitHub token removed from this browser."); }
  async function testGhToken() {
    const t = ghToken.get(); if (!t) return;
    setGhBusy(true);
    try {
      const r = await fetch(GH_API + "/user", { headers: { Accept: "application/vnd.github+json", Authorization: `Bearer ${t}`, "X-GitHub-Api-Version": "2022-11-28" } });
      const d = await r.json().catch(() => null);
      setDataNote(r.ok && d && d.login ? `GitHub token works — connected as @${d.login}. (This only checks sign-in; repo permissions are checked when you push.)` : r.status === 401 ? "GitHub rejected this token (401) — it may be mistyped, expired or revoked." : `GitHub answered ${r.status} — check the token.`);
    } catch (_) { setDataNote("Couldn't reach GitHub from this page (network, or the page blocks api.github.com)."); }
    setGhBusy(false);
  }


  /* ── exports ── */
  const esc = t => (t || "").replace(/\|/g, "\\|").replace(/\n/g, " ");
  const gateStr = g => `${g && g.levi ? "Crypto ✓ (Levi)" : "Crypto —"} · ${g && g.jonas ? "QA ✓ (Jonas)" : "QA —"}`;

  function ledgerDoc() {
    if (ledger.length === 0) { setDataNote("Nothing signed off yet on this project — the ledger is empty."); return null; }
    const lines = [
      `# ${P.name.toUpperCase()} — SIGN-OFF LEDGER`, "",
      `**Exported:** ${day(Date.now())} · **Entries:** ${ledger.length} · **Team:** ${APP_NAME}`, "",
      `Work agreed and signed off on ${P.name}. Each entry names the owner, the decision, and which hard gates were passed.`, "",
      "---", "", "## Decision log", "",
      "| # | Date | Work | Owner | Gates | Decision |",
      "|---|---|---|---|---|---|",
      ...ledger.map(e => `| ${e.n} | ${day(e.at)} | ${esc(e.title)} | ${whoName(e.empId)} | ${gateStr(e.gates)} | ${esc(ledgerDecision(e)) || "—"}${e.corrections && e.corrections.length ? " _(corrected)_" : ""} |`),
      "", "---", "", "## Detail", "",
      ...ledger.flatMap(e => {
        const o = byId[e.empId];
        return [
          `### ${e.n}. ${e.title}`, "",
          `**Date:** ${day(e.at)} · **Owner:** ${o ? `${o.name} — ${o.title}` : e.empId} · **Gates:** ${gateStr(e.gates)}`, "",
          ledgerDecision(e) ? `**Decision:** ${ledgerDecision(e)}` : "**Decision:** _not recorded_", "",
          ...(ledgerNotes(e) ? [`**Notes:** ${ledgerNotes(e)}`, ""] : []),
          ...((e.corrections || []).length ? ["**Correction history (originals kept):**", "", `- Original (${day(e.at)}): ${e.decision || "—"}${e.notes ? ` · notes: ${e.notes}` : ""}`, ...e.corrections.map(c => `- Corrected ${stamp(c.at)}: ${c.decision || "—"}${c.notes ? ` · notes: ${c.notes}` : ""}${c.note ? ` — _${c.note}_` : ""}`), ""] : []),
          ...(e.evidence ? ["<details><summary>Source reply</summary>", "", "> " + e.evidence.replace(/\n/g, "\n> "), "", "</details>", ""] : []),
          "---", "",
        ];
      }),
      `_Generated by ${APP_NAME} · ${ledger.length} entries · nothing deleted._`, "",
    ];
    return { name: `${slug(P.name)}_signoff_ledger_${day(Date.now())}.md`, content: lines.join("\n"), type: "text/markdown", label: `Ledger (${ledger.length} entries)`, what: `${ledger.length} entries as Markdown` };
  }
  function exportLedgerMarkdown() { saveDoc(ledgerDoc); }
  function copyLedgerMarkdown() { copyDoc(ledgerDoc); }

  /* ── one signed-off build: the entry, its gates, decision, correction
     history and the reply that settled it — as a self-contained Markdown
     document you can copy to the clipboard or download. ── */
  function buildMarkdown(e) {
    const o = byId[e.empId];
    return [
      `# ${P.name} — Build #${e.n}: ${e.title}`, "",
      `**Signed off:** ${stamp(e.at)}`,
      `**Owner:** ${o ? `${o.name} — ${o.title}` : e.empId}`,
      `**Gates:** ${gateStr(e.gates)}`,
      `**Project:** ${P.name}`, "",
      "## Decision", "",
      ledgerDecision(e) || "_No decision line recorded._", "",
      ...(ledgerNotes(e) ? ["## Notes", "", ledgerNotes(e), ""] : []),
      ...((e.corrections || []).length
        ? ["## Correction history", "", "_Originals are always kept._", "",
           `- **Original · ${stamp(e.at)}** — ${e.decision || "—"}${e.notes ? ` · notes: ${e.notes}` : ""}`,
           ...e.corrections.map(c => `- **Corrected · ${stamp(c.at)}** — ${c.decision || "—"}${c.notes ? ` · notes: ${c.notes}` : ""}${c.note ? ` _(${c.note})_` : ""}`), ""]
        : []),
      ...(e.evidence ? ["## Source reply", "", "> " + e.evidence.replace(/\n/g, "\n> "), ""] : []),
      "---", `_${APP_NAME} · build #${e.n} of ${ledger.length} · exported ${day(Date.now())}_`, "",
    ].join("\n");
  }
  const buildDoc = e => ({ name: `${slug(P.name)}_build_${e.n}_${slug(e.title).slice(0, 40)}.md`, content: buildMarkdown(e), type: "text/markdown", label: `Build #${e.n} "${e.title}"`, what: `build #${e.n} as Markdown` });
  function copyBuild(e) { copyDoc(() => buildDoc(e)); }
  function downloadBuild(e) { saveDoc(() => buildDoc(e)); }
  /* every signed-off build on this project, as one document */
  function allBuildsDoc() {
    if (!ledger.length) { setDataNote("Nothing signed off yet on this project."); return null; }
    const body = [
      `# ${P.name} — SIGNED-OFF BUILDS`, "",
      `**Exported:** ${day(Date.now())} · **Builds:** ${ledger.length} · **Team:** ${APP_NAME}`, "",
      "---", "",
      ...ledger.map(e => buildMarkdown(e).replace(/^# /, "## ")),
    ].join("\n");
    return { name: `${slug(P.name)}_signed_off_builds_${day(Date.now())}.md`, content: body, type: "text/markdown", label: `All ${ledger.length} signed-off builds`, what: `all ${ledger.length} signed-off builds in one Markdown file` };
  }
  function downloadAllBuilds() { saveDoc(allBuildsDoc); }
  function copyAllBuilds() { copyDoc(allBuildsDoc); }

  function recordsMdDoc() {
    const recs = P.records;
    if (!recs.length) { setDataNote("No records on this project yet."); return null; }
    const lines = [
      `# ${P.name} — FULL WORKER RECORD`, "",
      `**Exported:** ${new Date().toISOString()} · **Entries:** ${recs.length} · **Team:** ${APP_NAME}`, "",
      "## Project brief", "", P.brief || "_No brief written._", "", "---", "",
      "## Contributions by worker", "",
      "| Worker | Inputs |", "|---|---|",
      ...EMPLOYEES.map(e => `| ${e.name} — ${e.title} | ${recs.filter(r => r.empId === e.id).length} |`),
      "", "---", "", "## Full log (oldest first)", "",
      ...recs.flatMap(r => [
        `### ${stamp(r.ts)} · ${whoName(r.empId)} · ${SOURCE_LABEL[r.source] || r.source}${r.to && r.empId !== "you" ? ` → handed to ${whoFirst(r.to)}` : ""}${r.from ? ` (relayed from ${whoFirst(r.from)})` : ""}`, "",
        currentText(r), "",
        ...(r.brief ? [`> **Hand-off brief:** ${r.brief}`, ""] : []),
        ...((r.corrections || []).length ? ["<details><summary>Correction history — original kept</summary>", "", "**Original:**", "", r.text, "", ...r.corrections.flatMap(c => [`**Corrected ${stamp(c.at)}**${c.note ? ` — _${c.note}_` : ""}:`, "", c.text, ""]), "</details>", ""] : []),
      ]),
      `_Generated by ${APP_NAME} · nothing deleted._`, "",
    ];
    return { name: `${slug(P.name)}_worker_record_${day(Date.now())}.md`, content: lines.join("\n"), type: "text/markdown", label: `Full worker record (${recs.length} entries, Markdown)`, what: `full worker record, ${recs.length} entries as Markdown` };
  }
  function exportRecordsMarkdown() { saveDoc(recordsMdDoc); }

  function recordsJsonDoc() {
    const { id, name, brief, createdAt, briefHistory } = P;
    const payload = { app: APP_NAME, kind: "project-record", version: 1, exportedAt: new Date().toISOString(), project: { id, name, brief, createdAt, briefHistory }, employees: EMPLOYEES.map(({ id, name, title, pod, owns }) => ({ id, name, title, pod, owns })), records: P.records, ledger: P.ledger, relayLog: P.relayLog, threads: P.threads, archive: P.archive, feed: P.feed, war: P.war, codeBuilds: P.codeBuilds || [] };
    return { name: `${slug(P.name)}_worker_record_${day(Date.now())}.json`, content: JSON.stringify(payload, null, 2), type: "application/json", label: `Project record (${P.records.length} entries, JSON)`, what: `project record, ${P.records.length} entries as JSON`, after: "Restore can load it on any device." };
  }
  function exportRecordsJSON() { saveDoc(recordsJsonDoc); }

  /* CSV columns match the Notion database "Cali Valley Bots — Worker Records". */
  function recordsCsvDoc() {
    const recs = P.records.filter(r => r.empId !== "you" && r.source !== "operator" && SOURCE_LABEL[r.source]);
    if (!recs.length) { setDataNote("No worker inputs on this project yet."); return null; }
    const q = v => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
    const head = ["Summary", "Project", "Worker", "Source", "Handed to", "Input", "When", "Crypto gate (Levi)", "QA gate (Jonas)"];
    const rows = recs.map(r => {
      const txt = currentText(r);
      const isSign = r.source === "signoff";
      const summary = isSign ? (r.title || txt) : txt.replace(/\s+/g, " ").trim().slice(0, 90) + (txt.length > 90 ? "…" : "");
      return [summary, P.name, whoFirst(r.empId), SOURCE_LABEL[r.source], r.to && byId[r.to] ? first(byId[r.to].name) : "", txt, new Date(r.ts).toISOString(), isSign && r.gates && r.gates.levi ? "Yes" : "No", isSign && r.gates && r.gates.jonas ? "Yes" : "No"].map(q).join(",");
    });
    return { name: `${slug(P.name)}_worker_records_${day(Date.now())}.csv`, content: [head.map(q).join(","), ...rows].join("\r\n"), type: "text/csv", label: `CSV (${recs.length} worker inputs)`, what: `${recs.length} worker inputs as CSV`, after: `Columns are ready for the Notion "Worker Records" database.` };
  }
  function exportRecordsCSV() { saveDoc(recordsCsvDoc); }
  /* one copy button per records format */
  const recordsDocs = { md: recordsMdDoc, json: recordsJsonDoc, csv: recordsCsvDoc };
  function copyRecords(kind) { copyDoc(recordsDocs[kind]); }

  const podOrder = ["Leads", "Real-Time Core", "Client Surfaces", "Music & Correctness"];
  const grouped = podOrder.map(p => ({ pod: p, list: EMPLOYEES.filter(e => e.pod === p) }));
  const filteredFeed = [...feed].reverse().filter(f =>
    inboxFilter === "unread" ? !f.read :
    inboxFilter === "handoff" ? (f.relay && !f.relay.done) :
    inboxFilter === "war" ? (f.source === "war" || f.source === "synthesis") : true);

  const recPool = recAll ? data.projectOrder.flatMap(id => data.projects[id].records.map(r => ({ ...r, _pid: id }))) : P.records.map(r => ({ ...r, _pid: pid }));
  const qLow = recQuery.trim().toLowerCase();
  const recFiltered = recPool
    .filter(r => recWorker === "all" || r.empId === recWorker)
    .filter(r => recSource === "all" || r.source === recSource)
    .filter(r => !qLow || [currentText(r), r.text, r.brief, whoName(r.empId), r.title, r.question].some(t => t && t.toLowerCase().includes(qLow)))
    .sort((a, b) => b.ts - a.ts);

  /* ── shell helpers ── */
  const go = v => { if (v === "settings") setSettingsDraft(settings); setView(v); };
  const toggleMulti = on => { setMultiMode(on); if (on) { if (multiTargets.size === 0) setMultiTargets(new Set([activeId])); setView("chat"); } };
  const pickWorker = id => {
    if (multiMode) setMultiTargets(p => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });
    else { setActiveId(id); setView("chat"); }
  };
  const unreadOf = id => feed.filter(f => f.empId === id && !f.read).length;
  const navBadge = id => id === "inbox" ? unread : id === "ledger" ? ledger.length : id === "records" ? P.records.length : 0;
  const canSync = !!(settings.syncCode && settings.syncCode.length >= 12);

  /* ── command palette: every worker, view, project and the main actions ── */
  const paletteItems = !palette ? [] : [
    ...EMPLOYEES.map(e => ({ k: "w-" + e.id, group: "Workers", label: e.name, hint: e.title, emp: e, run: () => { setMultiMode(false); setActiveId(e.id); setView("chat"); } })),
    ...VIEWS.map(v => ({ k: "v-" + v.id, group: "Views", label: v.label, hint: view === v.id ? "You are here" : "Open " + v.label, icon: v.icon, run: () => go(v.id) })),
    ...data.projectOrder.map(id => ({ k: "p-" + id, group: "Projects", label: data.projects[id].name, hint: id === pid ? "Current project" : "Switch the whole team to this app", proj: true, run: () => switchProject(id) })),
    { k: "a-new", group: "Actions", label: "New project", hint: "Give the team a new app to build", run: () => setProjEdit({ id: null, name: "", brief: "" }) },
    { k: "a-edit", group: "Actions", label: "Edit this project's brief", hint: P.name, run: () => setProjEdit({ id: pid, name: P.name, brief: P.brief }) },
    { k: "a-multi", group: "Actions", label: multiMode ? "Turn multi-send off" : "Turn multi-send on", hint: "One message to several workers", run: () => toggleMulti(!multiMode) },
    { k: "a-relay", group: "Actions", label: autoRelay ? "Turn auto-relay off" : "Turn auto-relay on", hint: "Hand-offs chain on their own", run: () => setAutoRelay(v => !v) },
    { k: "a-builds", group: "Actions", label: "Download all signed-off builds", hint: `${ledger.length} on ${P.name}`, run: downloadAllBuilds },
    { k: "a-export", group: "Actions", label: "Export backup", hint: "Every project, to one file", run: exportBackup },
    { k: "a-copybk", group: "Actions", label: "Copy backup", hint: "The same backup, as text on your clipboard", run: copyBackup },
    { k: "a-restore", group: "Actions", label: "Restore from a file", hint: "Merges in — never removes", run: () => fileRef.current && fileRef.current.click() },
    ...(canSync ? [{ k: "a-sync", group: "Actions", label: "Sync devices", hint: "Encrypted with your sync code", run: syncNow }] : []),
    { k: "a-home", group: "Actions", label: "Back to the landing screen", hint: APP_NAME, run: () => setEntered(false) },
  ];
  const pq = palette ? palette.q.trim().toLowerCase() : "";
  const paletteShown = paletteItems.filter(it => !pq || `${it.label} ${it.hint} ${it.group}`.toLowerCase().includes(pq));
  const runPalette = it => { if (!it) return; setPalette(null); it.run(); };
  const movePalette = d => {
    const n = paletteShown.length; if (!n) return;
    const i = (Math.min(palette.i, n - 1) + d + n) % n;
    setPalette(pl => pl && { ...pl, i });
    setTimeout(() => { const el = paletteRef.current && paletteRef.current.querySelector(`[data-i="${i}"]`); if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest" }); }, 0);
  };
  const viewIdx = Math.max(0, VIEWS.findIndex(v => v.id === view));

  if (!entered) return (
    <div className="gt-root">
      <style>{CSS}</style>
      <Hero onEnter={() => setEntered(true)} projectName={P.name} recordCount={Object.values(data.projects).reduce((n, p) => n + p.records.length, 0)} />
      {inst.available && <button className="ins-btn ins-hero" onClick={openInstall} title="Install Cali Valley Bots as an app on this device"><DownloadIcon />Install App</button>}
      {installUi}
    </div>
  );

  return (
    <div className={"gt-root app" + (navCollapsed ? " nav-min" : "")}>
      <style>{CSS}</style>
      <input ref={fileRef} type="file" accept="application/json,.json" style={{ display: "none" }} onChange={onRestoreFile} />

      {/* SIDEBAR — glass, collapsible; hidden on phones (bottom tab bar instead) */}
      <aside className="side">
        <div className="side-top">
          <button className="brand-btn" onClick={() => setEntered(false)} title="Back to the landing screen">
            {navCollapsed ? <Mark size={36} id="side" /> : <Wordmark size={36} id="side" />}
          </button>
          <button className="collapse-btn" onClick={() => setNavCollapsed(v => !v)} title={navCollapsed ? "Expand the sidebar" : "Collapse the sidebar"} aria-label={navCollapsed ? "Expand the sidebar" : "Collapse the sidebar"}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={navCollapsed ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"} /></svg>
          </button>
        </div>
        {inst.available && <button className="ins-btn ins-side" onClick={openInstall} title="Install Cali Valley Bots as an app on this device"><DownloadIcon />{navCollapsed ? null : <span>Install App</span>}</button>}

        <div className="proj">
          <div className="proj-h">Project</div>
          <div className="proj-row">
            <select value={pid} onChange={e => switchProject(e.target.value)} disabled={locked} title={locked ? "Wait for replies to finish before switching" : "Switch project"}>
              {data.projectOrder.map(id => <option key={id} value={id}>{data.projects[id].name}</option>)}
            </select>
            <button className="proj-btn" onClick={() => setProjEdit({ id: pid, name: P.name, brief: P.brief })} title="Rename / edit this project's brief">Edit</button>
            <button className="proj-btn" onClick={() => setProjEdit({ id: null, name: "", brief: "" })} disabled={locked} title="New project">+ New</button>
          </div>
          <button className="proj-mini" onClick={() => setPalette({ q: "project", i: 0 })} title={`Project: ${P.name}`}>{P.name.replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase() || "P"}</button>
        </div>

        <button className="kbar" onClick={() => setPalette({ q: "", i: 0 })} title="Search and jump (Ctrl or ⌘ + K)">
          <Icon name="search" size={16} /><span>Search or jump…</span><kbd>{MOD_KEY}</kbd>
        </button>

        <nav className="nav" aria-label="Views">
          <span className="nav-glider" style={{ transform: `translateY(${viewIdx * 40}px)` }} />
          {VIEWS.map(v => {
            const n = navBadge(v.id);
            return (
              <button key={v.id} className={"nav-item" + (view === v.id ? " on" : "")} onClick={() => go(v.id)} title={v.label} aria-current={view === v.id ? "page" : undefined}>
                <Icon name={v.icon} />
                <span className="nav-label">{v.label}</span>
                {v.id === "inbox" && pendingHandoffs > 0 && <span className="nav-pend" title={`${pendingHandoffs} hand-off${pendingHandoffs === 1 ? "" : "s"} waiting`}>{pendingHandoffs}↳</span>}
                {n > 0 && <span className={"nav-badge" + (v.id === "inbox" ? " hot" : "")}>{n > 999 ? "999+" : n}</span>}
              </button>
            );
          })}
        </nav>

        {view === "chat" && (
          <div className="toggles">
            <label className="auto">
              <input type="checkbox" checked={autoRelay} onChange={e => setAutoRelay(e.target.checked)} />
              <span>Auto-relay <em>{autoRelay ? "chaining" : "manual"}</em></span>
            </label>
            <label className="auto">
              <input type="checkbox" checked={multiMode} onChange={e => toggleMulti(e.target.checked)} />
              <span>Multi-send <em>{multiMode ? `${multiTargets.size} selected` : "one at a time"}</em></span>
            </label>
          </div>
        )}

        <div className="roster">
          {grouped.map(g => (
            <div key={g.pod} className="pod-group">
              <div className="pod-name">{g.pod}</div>
              {g.list.map(e => {
                const count = threads[e.id]?.length || 0;
                const un = unreadOf(e.id);
                const picked = multiMode && multiTargets.has(e.id);
                return (
                  <button key={e.id}
                    className={"emp" + (view === "chat" && !multiMode && e.id === activeId ? " on" : "") + (picked ? " picked" : "")}
                    style={{ "--a": e.accent }} title={`${e.name} — ${e.title}`}
                    onClick={() => pickWorker(e.id)}>
                    <span className="emp-av"><Avatar emp={e} size={32} />{picked && <i className="pick-tick" />}{!picked && un > 0 && <i className="av-dot" />}</span>
                    <span className="emp-main">
                      <span className="emp-name">{first(e.name)} {e.name.split(" ").slice(-1)}</span>
                      <span className="emp-role">{e.title}</span>
                    </span>
                    {isBusy(e.id) ? <span className="mini-busy" /> : un > 0 ? <span className="badge hot">{un}</span> : count > 0 ? <span className="badge">{count}</span> : null}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        <div className="safety">
          {exportDue && <div className="nudge">{data.lastExportAt ? `Last backup ${day(data.lastExportAt)}.` : "No backup yet."} Export one so your records survive a cleared browser.</div>}
          <div className="safety-row">
            <span className="xgrp exp-grp"><button className="exp" onClick={exportBackup}>Export backup</button><button className="exp cp" onClick={copyBackup} aria-label="Copy backup" title="Copy the backup as text — works even where downloads are blocked"><Icon name="copy" size={14} /></button></span>
            <button className="exp" onClick={() => fileRef.current && fileRef.current.click()} disabled={locked}>Restore</button>
          </div>
          {canSync && <button className="exp sync" onClick={syncNow} disabled={locked || syncing}>{syncing ? "Syncing…" : "Sync devices"}</button>}
          <div className="safety-note">Nothing is ever deleted. GT console v1–v3 records kept intact. {inClaude ? "Saving in Claude." : "Saving in this browser."}</div>
        </div>
      </aside>

      {/* MAIN */}
      <main className="main">
        {/* phone top bar: brand, project switcher, search/actions */}
        <div className="m-top">
          <button className="m-brand" onClick={() => setEntered(false)} aria-label="Back to the landing screen"><Mark size={32} id="mtop" /></button>
          <select value={pid} onChange={e => switchProject(e.target.value)} disabled={locked} aria-label="Switch project">
            {data.projectOrder.map(id => <option key={id} value={id}>{data.projects[id].name}</option>)}
          </select>
          {inst.available && <button className="ins-btn ins-mtop" onClick={openInstall} aria-label="Install Cali Valley Bots as an app"><DownloadIcon size={16} />Install</button>}
          <button className="m-act" onClick={() => setPalette({ q: "", i: 0 })} aria-label="Search, projects and actions"><Icon name="search" size={18} /></button>
        </div>

        {dataNote && <div className="note-bar" role="status"><span>{dataNote}</span>{noteActs && <span className="note-acts">{noteActs.map(a => <button key={a.label} className="note-act" onClick={a.run}>{a.label}</button>)}</span>}<button className="note-x" onClick={() => setDataNote("")} aria-label="Dismiss">×</button></div>}

        <div className="view" key={view}>
        {/* ── CHAT ── */}
        {view === "chat" && (
          <>
            <header className="head" style={{ "--a": multiMode ? "#E8B04B" : active.accent }}>
              {multiMode ? (
                <>
                  <div className="head-left">
                    <div className="head-name">Multi-send</div>
                    <div className="head-role">{P.name} · one message, parallel replies</div>
                  </div>
                  <div className="head-owns"><span>Selected</span>{multiTargets.size === 0 ? "nobody yet" : EMPLOYEES.filter(e => multiTargets.has(e.id)).map(e => first(e.name)).join(" · ")}</div>
                  <button className="clear" onClick={() => setMultiTargets(new Set(EMPLOYEES.map(e => e.id)))}>All 11</button>
                </>
              ) : (
                <>
                  <Avatar emp={active} size={44} ring />
                  <div className="head-left">
                    <div className="head-name">{active.name}</div>
                    <div className="head-role">{active.title} · <span>{P.name}</span></div>
                  </div>
                  <div className="head-owns"><span>Owns</span>{active.owns}</div>
                  <button className="clear" onClick={() => testLink(activeId)} disabled={locked} title="Send a tiny call to prove this worker's link is up">Test link</button>
                  {(archive[activeId] || []).length > 0 && <button className="clear" onClick={() => restoreThread(activeId)}>Restore</button>}
                  <button className="clear" onClick={() => archiveThread(activeId)} title="Archives this thread — restorable, never deleted">Archive</button>
                </>
              )}
            </header>

            {/* phone: toggles + the team as a swipeable rail (the sidebar is hidden there) */}
            <div className="m-rail">
              <button className={"chip-t" + (autoRelay ? " on" : "")} onClick={() => setAutoRelay(v => !v)} aria-pressed={autoRelay}>Auto-relay</button>
              <button className={"chip-t" + (multiMode ? " on" : "")} onClick={() => toggleMulti(!multiMode)} aria-pressed={multiMode}>Multi-send{multiMode ? ` · ${multiTargets.size}` : ""}</button>
              <span className="rail-sep" />
              {EMPLOYEES.map(e => {
                const picked = multiMode && multiTargets.has(e.id);
                return (
                  <button key={e.id} className={"rail-av" + (!multiMode && e.id === activeId ? " on" : "") + (picked ? " picked" : "")} style={{ "--a": e.accent }} onClick={() => pickWorker(e.id)}>
                    <span className="emp-av"><Avatar emp={e} size={38} />{picked && <i className="pick-tick" />}{!picked && unreadOf(e.id) > 0 && <i className="av-dot" />}{isBusy(e.id) && <i className="av-busy" />}</span>
                    <span className="rail-name">{first(e.name)}</span>
                  </button>
                );
              })}
            </div>

            <div className="scroll" ref={scrollRef} key={multiMode ? "multi" : activeId}>
              {(threads[activeId] || []).length === 0 && !multiMode && (
                <div className="empty">
                  <div className="empty-av"><Avatar emp={active} size={64} ring /></div>
                  <div className="empty-name">{first(active.name)} is on the line.</div>
                  <div className="empty-role">{active.title} · working on {P.name}</div>
                  <p>Ask anything in their lane — {active.owns.charAt(0).toLowerCase() + active.owns.slice(1)} {autoRelay ? "Hand-offs chain automatically." : "Hand-offs wait for you to press Continue."}</p>
                  <div className="starter-row">{starters(active.id, P.name).map((s, i) => <button key={i} className="starter" onClick={() => setInput(s)}>{s}</button>)}</div>
                </div>
              )}
              {multiMode && (
                <div className="empty">
                  <div className="empty-name">Multi-send is on.</div>
                  <p>Tap people in the sidebar to select them, type one message below, and it goes to all of them at once. Every reply lands in their own thread, in the <b>Inbox</b> and in <b>Records</b>. Hand-offs are queued for you rather than firing automatically.</p>
                  <div className="starter-row">
                    {[`What do you each need from me to start on ${P.name}?`, "Give me your top risk for v1 in your lane.", "What would you build in week one?"].map((s, i) => <button key={i} className="starter" onClick={() => setInput(s)}>{s}</button>)}
                  </div>
                </div>
              )}

              {!multiMode && (threads[activeId] || []).map(m => {
                if (m.kind === "relay-in" || m.kind === "broadcast-in")
                  return <div key={m.mid} className={"relay-in" + (m.kind === "broadcast-in" ? " bc" : "")}><span className="ri-dot" />{m.text}</div>;
                if (m.role === "user") return <div key={m.mid} className="row right"><div className="bubble you">{m.text}</div></div>;
                return (
                  <div key={m.mid} className="row left">
                    <span className="row-av"><Avatar emp={active} size={30} /></span>
                    <div className={"bubble emp-b" + (m.isError ? " err" : "")} style={{ "--a": active.accent }}>
                      {!m.isError && <div className="who">{first(active.name)}</div>}
                      {m.isError && <div className="who err-who">link failed · {m.errCode}</div>}
                      <div className="body">{m.text}</div>
                      {m.isError && m.retry && (
                        <button className="ro-btn retry" onClick={() => retryTurn(activeId, m.mid)} disabled={locked}>Retry this message</button>
                      )}
                      {!m.isError && m.role === "assistant" && (
                        <div className="msg-actions">
                          <button className="mini-act" onClick={() => openSignOff(activeId, m.text, m.mid)}>Sign off</button>
                        </div>
                      )}
                      {m.relay && byId[m.relay.to] && (
                        <div className={"relay-out" + (m.relay.done ? " done" : "")}>
                          <div className="ro-line"><span className="ro-arrow">↳</span>{m.relay.done ? "Relayed to " : "Hand off to "}<b>{first(byId[m.relay.to].name)}</b></div>
                          {m.relay.brief && <div className="ro-brief">{m.relay.brief}</div>}
                          {!m.relay.done && <button className="ro-btn" onClick={() => continueRelayFromThread(activeId, m.mid)} disabled={locked}>Continue → {first(byId[m.relay.to].name)}</button>}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              {!multiMode && isBusy(activeId) && (
                <div className="row left">
                  <span className="row-av"><Avatar emp={active} size={30} /></span>
                  <div className="bubble emp-b typing" style={{ "--a": active.accent }} role="status" aria-label={`${first(active.name)} is writing`}>
                    <div className="who">{first(active.name)} is writing</div>
                    <span className="shim" /><span className="shim" /><span className="shim" />
                  </div>
                </div>
              )}
              {anyBusy && !isBusy(activeId) && <div className="elsewhere">{[...busy].map(b => first(byId[b].name)).join(", ")} responding…</div>}
            </div>

            <div className="composer">
              <textarea value={input} onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); onSend(); } }}
                placeholder={multiMode ? `Message ${multiTargets.size} teammates at once…  (Enter to send)` : `Message ${first(active.name)}…  (Enter to send)`} rows={1} />
              <button className="send" onClick={onSend} disabled={locked || !input.trim() || (multiMode && multiTargets.size < 2)}>
                {multiMode ? `Send to ${multiTargets.size}` : "Send"}
              </button>
            </div>
          </>
        )}

        {/* ── INBOX ── */}
        {view === "inbox" && (
          <>
            <header className="head" style={{ "--a": "#5FBBCB" }}>
              <div className="head-left">
                <div className="head-name">Inbox</div>
                <div className="head-role">Every reply on {P.name}, newest first</div>
              </div>
              <div className="head-owns"><span>Status</span>{feed.length} replies · {unread} unread · {pendingHandoffs} hand-off{pendingHandoffs === 1 ? "" : "s"} waiting</div>
              <button className="clear" onClick={() => updProj(pid, p => ({ ...p, feed: p.feed.map(f => ({ ...f, read: true })) }))}>Mark all read</button>
            </header>
            <div className="scroll" ref={scrollRef}>
              <div className="filters">
                {[["all", "All"], ["unread", `Unread${unread ? ` (${unread})` : ""}`], ["handoff", `Hand-offs${pendingHandoffs ? ` (${pendingHandoffs})` : ""}`], ["war", "War Room"]].map(([k, l]) => (
                  <button key={k} className={"filter" + (inboxFilter === k ? " on" : "")} onClick={() => setInboxFilter(k)}>{l}</button>
                ))}
              </div>
              {filteredFeed.length === 0 && (
                <div className="empty"><div className="empty-name">Nothing here yet.</div>
                  <p>Replies from individual chats, multi-sends and the War Room all collect here so you can read the whole team in one place.</p></div>
              )}
              {filteredFeed.map(f => {
                const e = byId[f.empId]; if (!e) return null;
                const markRead = () => updProj(pid, p => ({ ...p, feed: p.feed.map(x => x.id === f.id ? { ...x, read: true } : x) }));
                return (
                  <div key={f.id} className={"inbox-card" + (f.read ? "" : " unread")} style={{ "--a": e.accent }}>
                    <div className="ic-head">
                      <Avatar emp={e} size={26} />
                      <span className="ic-name">{e.name}</span>
                      <span className="ic-role">{e.title}</span>
                      <span className={"ic-src src-" + f.source}>{f.source}</span>
                      <span className="ic-time">{hhmm(f.ts)}</span>
                    </div>
                    <div className="ic-body">{f.text}</div>
                    <div className="ic-foot">
                      {!f.read && <button className="ic-btn ghost" onClick={markRead}>Mark read</button>}
                      <button className="ic-btn ghost" onClick={() => { setActiveId(f.empId); setView("chat"); setMultiMode(false); markRead(); }}>Open thread</button>
                      <button className="ic-btn ghost" onClick={() => openSignOff(f.empId, f.text, f.mid)}>Sign off</button>
                      {f.relay && !f.relay.done && byId[f.relay.to] && (
                        <button className="ic-btn go" onClick={() => continueRelayFromFeed(f)} disabled={locked}>Continue → {first(byId[f.relay.to].name)}</button>
                      )}
                      {f.relay && f.relay.done && byId[f.relay.to] && <span className="ic-done">↳ relayed to {first(byId[f.relay.to].name)}</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* ── WAR ROOM ── */}
        {view === "war" && (
          <>
            <header className="head" style={{ "--a": "#E8B04B" }}>
              <div className="head-left">
                <div className="head-name">War Room</div>
                <div className="head-role">{P.name} · {warDesign ? "Design & Brand round — visual and interaction quality only" : "one question, the room answers as a team"}</div>
              </div>
              <div className="chair-sel"><span>Chair</span>
                <select value={warChair} onChange={e => { const v = e.target.value; setWar(pid, w => ({ ...w, chair: v })); }} disabled={warRunning || warDesign}>
                  <option value="marcus">Marcus — Architect</option>
                  <option value="elena">Elena — Product</option>
                </select>
              </div>
            </header>
            <div className="scroll" ref={scrollRef}>
              <div className="war-modes" role="group" aria-label="War Room round">
                <button className={"war-mode" + (warDesign ? "" : " on")} aria-pressed={!warDesign} disabled={warRunning} onClick={() => setWar(pid, w => ({ ...w, mode: "functional", prompt: warLeftover(w, P.name) ? "" : w.prompt }))}>1 · Functional round</button>
                <button className={"war-mode" + (warDesign ? " on" : "")} aria-pressed={warDesign} disabled={warRunning} onClick={() => setWar(pid, w => ({ ...w, mode: "design", prompt: !String(w.prompt || "").trim() || warLeftover(w, P.name) ? designPromptFor(P.name) : w.prompt }))}>2 · Design &amp; Brand round</button>
                <span className="ic-src src-design-synthesis" style={{ alignSelf: "center" }}>{designSummaryOf(P) ? "Design summary on record" : "No design summary yet — Build it will ask for one"}</span>
              </div>
              {warDesign ? (
                <div className="war-parts">
                  <div className="wp-h">In the room · Amara leads, then four designers · Marcus chairs with the performance gate</div>
                  <div className="wp-chips">
                    {[...DESIGN_SEATS, DESIGN_CHAIR].map(id => <button key={id} className="wp-chip in" style={{ "--a": byId[id].accent }} disabled>{first(byId[id].name)}{id === "amara" ? " · lead" : id === DESIGN_CHAIR ? " · chair" : ""}</button>)}
                  </div>
                  <p className="war-design-note">Runs after the functional round and before Build it. Amara answers first; Alexander, Sophia, Diego and Isabella answer with her direction in front of them; Marcus writes the summary — design system, key layouts, graphics / 3D decision, component states, signature moment, performance budget, what was rejected, and the free-tier and offline check. The summary is filed in Records and every Build it file is held to it.</p>
                </div>
              ) : (
              <div className="war-parts">
                <div className="wp-h">In the room · {warParticipants.size} of {EMPLOYEES.length}</div>
                <div className="wp-chips">
                  {EMPLOYEES.map(e => (
                    <button key={e.id} className={"wp-chip" + (warParticipants.has(e.id) ? " in" : "")} style={{ "--a": e.accent }} onClick={() => toggleParticipant(e.id)} disabled={warRunning}>{first(e.name)}</button>
                  ))}
                </div>
              </div>
              )}
              {Object.keys(warTakes).length > 0 && (
                <div className="takes">
                  {EMPLOYEES.filter(e => warTakes[e.id]).map(e => {
                    const t = warTakes[e.id];
                    return (
                      <div key={e.id} className="take" style={{ "--a": e.accent }}>
                        <div className="take-h"><Avatar emp={e} size={26} /><span className="take-name">{first(e.name)}</span><span className="take-role">{e.title}</span></div>
                        {t.status === "pending" && <div className="take-body typing" role="status" aria-label={`${first(e.name)} is writing`}><span className="shim" /><span className="shim" /></div>}
                        {t.status === "err" && (
                          <div className="take-body err">
                            Link failed ({t.code || "?"}).
                            <button className="ro-btn retry" onClick={() => retryTake(e.id)} disabled={locked}>Retry {first(e.name)}</button>
                          </div>
                        )}
                        {t.status === "done" && <div className="take-body">{t.text}</div>}
                      </div>
                    );
                  })}
                </div>
              )}
              {warSynth && byId[warSynth.chair] && (
                <div className="synth" style={{ "--a": byId[warSynth.chair].accent }}>
                  <div className="synth-h"><span className="synth-tag">{warDesign ? "Design & Brand summary" : "The room's answer"}</span> · chaired by {first(byId[warSynth.chair].name)}</div>
                  {warSynth.status === "pending" && <div className="synth-body pending"><span className="dot" /><span className="dot" /><span className="dot" /> gathering the takes into one plan…</div>}
                  {warSynth.status === "err" && <div className="synth-body err">Synthesis dropped — reconvene to retry.</div>}
                  {warSynth.status === "done" && <div className="synth-body">{warSynth.text}</div>}
                </div>
              )}
              {Object.keys(warTakes).length === 0 && (
                <div className="empty war-empty">
                  <div className="empty-name">Convene the room.</div>
                  <p>One question in. Every selected teammate gives a short take from their lane on {P.name}, then {first(byId[warChair].name)} synthesizes it into a single sequenced answer. Every take is filed in your Inbox and Records.</p>
                  <div className="starter-row">
                    {[`What should ${P.name} ship first, and in what order?`, "How do we make this secure and reliable without over-building?", "What's the biggest risk in v1 and who owns it?"].map((s, i) => <button key={i} className="starter" onClick={() => setWar(pid, w => ({ ...w, prompt: s }))}>{s}</button>)}
                  </div>
                </div>
              )}
            </div>
            <div className="composer">
              <textarea value={warPrompt} onChange={e => { const v = e.target.value; setWar(pid, w => ({ ...w, prompt: v })); }}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); convene(); } }}
                placeholder="Ask the whole room one question…  (Enter to convene)" rows={1} disabled={warRunning} />
              <button className="send" onClick={convene} disabled={locked || !warPrompt.trim() || (!warDesign && warParticipants.size < 2)}>{warRunning ? "Convening…" : "Convene"}</button>
            </div>
          </>
        )}

        {/* ── LEDGER ── */}
        {view === "ledger" && (
          <>
            <header className="head head-x" style={{ "--a": "#89C08A" }}>
              <div className="head-left">
                <div className="head-name">Sign-off Ledger</div>
                <div className="head-role">{P.name} · agreed work, filed permanently</div>
              </div>
              <div className="head-owns"><span>Status</span>
                {ledger.length} entr{ledger.length === 1 ? "y" : "ies"} ·{" "}
                {ledger.filter(e => e.gates.levi && e.gates.jonas).length} fully gated ·{" "}
                {ledger.filter(e => !e.gates.levi || !e.gates.jonas).length} partial
              </div>
              <span className="xgrp"><button className="clear go-exp" onClick={downloadAllBuilds} title="Download every signed-off build on this project as one Markdown file">All builds</button><button className="clear go-exp cp" onClick={copyAllBuilds} aria-label="Copy all builds" title="Copy every signed-off build as Markdown"><Icon name="copy" size={13} /></button></span>
              <span className="xgrp"><button className="clear go-exp" onClick={exportLedgerMarkdown} title="Download the ledger as Markdown">Export Markdown</button><button className="clear go-exp cp" onClick={copyLedgerMarkdown} aria-label="Copy ledger" title="Copy the ledger as Markdown"><Icon name="copy" size={13} /></button></span>
              {(P.codeBuilds || []).some(x => (x.files || []).some(f => f.content) || (x.attachments || []).length) && <span className="xgrp"><button className="clear go-exp" onClick={() => downloadProjectZip(pid)} title="Every build of this project combined, plus attached files, in one zip">Whole project zip</button><button className="clear go-exp cp" onClick={() => copyDoc(() => projectBundleDoc(pid))} aria-label="Copy the whole project as text" title="Copy every text file of the whole project as one document"><Icon name="copy" size={13} /></button></span>}
            </header>
            <div className="scroll" ref={scrollRef}>
              <div className="filters">
                {[["all", "All"], ["gated", "Fully gated"], ["partial", "Gates outstanding"]].map(([k, l]) => (
                  <button key={k} className={"filter green" + (ledgerFilter === k ? " on" : "")} onClick={() => setLedgerFilter(k)}>{l}</button>
                ))}
              </div>
              {ledger.length === 0 && (
                <div className="empty">
                  <div className="empty-name">Nothing signed off yet.</div>
                  <p>When a piece of work is agreed, press <b>Sign off</b> on the reply that settled it — in a thread or in the Inbox. It gets filed here with owner, gates and decision, and exports as clean Markdown for your repo.</p>
                </div>
              )}
              {[...ledger].reverse()
                .filter(e => ledgerFilter === "gated" ? (e.gates.levi && e.gates.jonas) : ledgerFilter === "partial" ? (!e.gates.levi || !e.gates.jonas) : true)
                .map(e => {
                  const o = byId[e.empId];
                  const corrected = (e.corrections || []).length > 0;
                  return (
                    <div key={e.id} className="led-card" style={{ "--a": o ? o.accent : "#89C08A" }}>
                      <div className="led-head">
                        <span className="led-n">#{e.n}</span>
                        <span className="led-title">{e.title}</span>
                        <span className="led-date">{day(e.at)}</span>
                      </div>
                      <div className="led-meta">
                        <span className="led-owner">{o ? <Avatar emp={o} size={22} /> : <span className="ic-led" />} {o ? o.name : e.empId}</span>
                        <span className={"gate-pill" + (e.gates.levi ? " ok" : "")}>{e.gates.levi ? "Crypto ✓" : "Crypto —"}</span>
                        <span className={"gate-pill" + (e.gates.jonas ? " ok" : "")}>{e.gates.jonas ? "QA ✓" : "QA —"}</span>
                        {corrected && <span className="gate-pill fix">corrected · original kept</span>}
                      </div>
                      {ledgerDecision(e) && <div className="led-dec"><b>Decision:</b> {ledgerDecision(e)}</div>}
                      {ledgerNotes(e) && <div className="led-notes">{ledgerNotes(e)}</div>}
                      {corrected && (
                        <details className="hist"><summary>Correction history</summary>
                          <div className="hist-row"><b>Original · {stamp(e.at)}</b> {e.decision || "—"}{e.notes ? ` · ${e.notes}` : ""}</div>
                          {e.corrections.map((c, i) => <div key={i} className="hist-row"><b>Corrected · {stamp(c.at)}</b> {c.decision || "—"}{c.notes ? ` · ${c.notes}` : ""}{c.note ? <em> — {c.note}</em> : null}</div>)}
                        </details>
                      )}
                      <div className="ic-foot">
                        <button className="ic-btn build" onClick={() => copyBuild(e)} title="Copy this build as Markdown">Copy build</button>
                        <button className="ic-btn build" onClick={() => downloadBuild(e)} title="Download this build as a .md file">Download</button>
                        {(() => {
                          const bs = (P.codeBuilds || []).filter(x => x.ledgerId === e.id), lb = bs[bs.length - 1];
                          const wrote = lb ? lb.files.filter(f => f.status === "done").length : 0;
                          return (<>
                            <button className="ic-btn build code" onClick={() => startCodeBuild(e)} disabled={locked} title="Have the team write this build as a complete, runnable app">{bs.length ? "Build again" : "Build it"}</button>
                            {lb && <button className="ic-btn build" onClick={() => setCodeView({ pid, id: lb.id, sel: null })} title="See the files, download a zip or push to GitHub">{codeRunning === lb.id ? `Building… ${wrote}/${lb.files.length || "?"}` : `Code · ${wrote} file${wrote === 1 ? "" : "s"}${bs.length > 1 ? ` · v${bs.length}` : ""}`}</button>}
                          </>);
                        })()}
                        <button className="ic-btn ghost" onClick={() => { setActiveId(e.empId); setView("chat"); setMultiMode(false); }}>Open {o ? first(o.name) : "thread"}</button>
                        <button className="ic-btn ghost" onClick={() => setCorrecting({ kind: "ledger", pid, id: e.id, text: ledgerDecision(e), notes: ledgerNotes(e), note: "", original: e.decision })}>Correct</button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </>
        )}

        {/* ── RECORDS ── */}
        {view === "records" && (
          <>
            <header className="head head-x" style={{ "--a": "#9B8CE0" }}>
              <div className="head-left">
                <div className="head-name">Records</div>
                <div className="head-role">{recAll ? "All projects" : P.name} · every input from every worker</div>
              </div>
              <div className="head-owns"><span>Log</span>{P.records.filter(r => r.empId !== "you").length} worker inputs · {P.records.filter(r => r.empId === "you").length} operator messages · {P.relayLog.length} hand-offs</div>
              <span className="xgrp"><button className="clear go-exp" onClick={exportRecordsMarkdown} title="Download the full record as Markdown">Markdown</button><button className="clear go-exp cp" onClick={() => copyRecords("md")} aria-label="Copy records as Markdown" title="Copy the full record as Markdown"><Icon name="copy" size={13} /></button></span>
              <span className="xgrp"><button className="clear go-exp" onClick={exportRecordsJSON} title="Download the project record as JSON">JSON</button><button className="clear go-exp cp" onClick={() => copyRecords("json")} aria-label="Copy records as JSON" title="Copy the project record as JSON"><Icon name="copy" size={13} /></button></span>
              <span className="xgrp"><button className="clear go-exp" onClick={exportRecordsCSV} title="Download CSV — columns match the Notion Worker Records database">CSV</button><button className="clear go-exp cp" onClick={() => copyRecords("csv")} aria-label="Copy records as CSV" title="Copy CSV — columns match the Notion Worker Records database"><Icon name="copy" size={13} /></button></span>
            </header>
            <div className="scroll" ref={scrollRef}>
              <div className="rec-tools">
                <input className="rec-search" value={recQuery} onChange={e => { setRecQuery(e.target.value); setRecLimit(200); }} placeholder="Search every record…" />
                <select value={recWorker} onChange={e => setRecWorker(e.target.value)}>
                  <option value="all">All workers</option>
                  <option value="you">You (operator)</option>
                  {EMPLOYEES.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                </select>
                <select value={recSource} onChange={e => setRecSource(e.target.value)}>
                  <option value="all">All sources</option>
                  {Object.entries(SOURCE_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
                <label className="rec-all"><input type="checkbox" checked={recAll} onChange={e => setRecAll(e.target.checked)} /> All projects</label>
              </div>
              <div className="rec-count">{recFiltered.length} record{recFiltered.length === 1 ? "" : "s"}{recFiltered.length > recLimit ? ` · showing newest ${recLimit}` : ""}</div>
              {recFiltered.length === 0 && (
                <div className="empty"><div className="empty-name">{recPool.length ? "No records match." : "No records yet."}</div>
                  <p>Every chat reply, multi-send answer, relay hand-off, war-room take, chair synthesis and sign-off on this project is filed here automatically — with who, when and where it came from. Nothing is ever deleted; mistakes are corrected with the original kept.</p></div>
              )}
              {recFiltered.slice(0, recLimit).map(r => {
                const e = byId[r.empId];
                const corrected = (r.corrections || []).length > 0;
                return (
                  <div key={r._pid + r.id} className={"inbox-card rec-card" + (r.empId === "you" ? " op" : "")} style={{ "--a": e ? e.accent : "#8A90A6" }}>
                    <div className="ic-head">
                      {e ? <Avatar emp={e} size={26} /> : <span className="ic-led" />}
                      <span className="ic-name">{whoName(r.empId)}</span>
                      {e && <span className="ic-role">{e.title}</span>}
                      <span className={"ic-src src-" + r.source}>{SOURCE_LABEL[r.source] || r.source}{r.via && r.empId === "you" ? ` · ${r.via}` : ""}</span>
                      {recAll && <span className="ic-src">{(data.projects[r._pid] || {}).name}</span>}
                      {r.from && byId[r.from] && <span className="ic-src">from {first(byId[r.from].name)}</span>}
                      {r.to && r.empId !== "you" && byId[r.to] && <span className="ic-src src-relay">→ {first(byId[r.to].name)}</span>}
                      {r.to && r.empId === "you" && <span className="ic-src">to {r.to.split(",").map(whoFirst).join(", ")}</span>}
                      {corrected && <span className="ic-src fix">corrected</span>}
                      <span className="ic-time">{stamp(r.ts)}</span>
                    </div>
                    <div className="ic-body">{currentText(r)}</div>
                    {r.brief && <div className="ro-brief"><b>Hand-off brief:</b> {r.brief}</div>}
                    {corrected && (
                      <details className="hist"><summary>Correction history · original kept</summary>
                        <div className="hist-row"><b>Original · {stamp(r.ts)}</b> {r.text}</div>
                        {r.corrections.map((c, i) => <div key={i} className="hist-row"><b>Corrected · {stamp(c.at)}</b> {c.text}{c.note ? <em> — {c.note}</em> : null}</div>)}
                      </details>
                    )}
                    <div className="ic-foot">
                      {e && r._pid === pid && <button className="ic-btn ghost" onClick={() => { setActiveId(r.empId); setView("chat"); setMultiMode(false); }}>Open thread</button>}
                      <button className="ic-btn ghost" onClick={() => setCorrecting({ kind: "record", pid: r._pid, id: r.id, text: currentText(r), note: "", original: r.text })}>Correct</button>
                    </div>
                  </div>
                );
              })}
              {recFiltered.length > recLimit && <div className="starter-row"><button className="starter" onClick={() => setRecLimit(l => l + 200)}>Show more</button></div>}
            </div>
          </>
        )}

        {/* ── SETTINGS ── */}
        {view === "settings" && (
          <>
            <header className="head" style={{ "--a": "#5FBBCB" }}>
              <div className="head-left">
                <div className="head-name">Settings</div>
                <div className="head-role">{inClaude ? "Running inside Claude" : "Running in a browser outside Claude"}</div>
              </div>
              <div className="head-owns"><span>Storage</span>{inClaude ? "Claude storage (window.storage)" : "This browser (localStorage)"} · key {STORE_KEY} · {APP_NAME} v{APP_VERSION}</div>
            </header>
            <div className="scroll" ref={scrollRef}>
              {!inClaude && (
              <div className="set-card ins-card">
                <div className="set-h">Download the app</div>
                {inst.installed ? (
                  <p className="set-p">You're using the installed Cali Valley Bots app. Updates arrive on their own each time you open it. Your records, settings and Sync are the same as on the website.</p>
                ) : (<>
                  <p className="set-p">Install Cali Valley Bots on this device so it opens in its own window with its own icon, like any other app. It's the same app with the same full-CV team, records and Sync; nothing is moved or reset. {inst.platform === "ios" ? "On iPhone and iPad, Safari has no install pop-up, so the button shows the two taps it takes (Share → Add to Home Screen)." : inst.canPrompt ? "Your browser is ready: press the button and confirm." : "If your browser doesn't show a pop-up, the button shows where its install option is."}</p>
                  <div className="set-row">
                    <button className="ins-btn" onClick={openInstall}><DownloadIcon size={16} />Install App</button>
                    <button className="mf ghost" onClick={() => setInstallSheet(true)}>How to install on other devices</button>
                    <span className="set-meta">Works on Windows, Mac, Chromebook, Android, iPhone and iPad</span>
                  </div>
                </>)}
              </div>
              )}
              <div className="set-card">
                <div className="set-h">AI link</div>
                <p className="set-p">{inClaude ? "Inside Claude the team calls Claude directly with no key — these fields are ignored here." : "Outside Claude the team needs an AI link: Anthropic, OpenAI, OpenRouter, Groq, or your own OpenAI- or Anthropic-compatible server (Ollama, LM Studio, vLLM and similar). Pick a provider, check the Base URL, then paste its API key and the model name. A Proxy URL, if set, overrides all of this (recommended — your key stays on your server). Everything here stays on this device only and is never exported or synced."}</p>
                <div className="set-grid">
                  <label className="fld"><span>Provider</span>
                    <select value={settingsDraft.provider || "anthropic"} onChange={e => pickProvider(e.target.value)}>
                      {AI_PROVIDERS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
                    </select></label>
                  {(settingsDraft.provider || "anthropic") === "custom" && (
                    <label className="fld"><span>API style</span>
                      <select value={settingsDraft.apiStyle === "anthropic" ? "anthropic" : "openai"} onChange={e => { const v = e.target.value; setSettingsDraft(s => ({ ...s, apiStyle: v })); }}>
                        <option value="openai">OpenAI-compatible (/chat/completions)</option>
                        <option value="anthropic">Anthropic-compatible (/messages)</option>
                      </select></label>
                  )}
                </div>
                <label className="fld"><span>Base URL</span>
                  <input value={settingsDraft.baseUrl || ""} placeholder={providerOf(settingsDraft).base || "http://localhost:11434/v1"} onChange={e => { const v = e.target.value.trim(); setSettingsDraft(s => ({ ...s, baseUrl: v })); }} /></label>
                <p className="set-p set-note">{settingsDraft.proxyUrl ? <>Calls go to your Proxy URL (it overrides the provider).</> : aiEndpointOf(settingsDraft) ? <>Calls go to <code>{aiEndpointOf(settingsDraft)}</code>{isLocalUrl(aiEndpointOf(settingsDraft)) ? " — a local server needs no key, but it must accept calls from this page (for Ollama, add this site to OLLAMA_ORIGINS)." : "."}</> : <>Add the Base URL of your server, for example http://localhost:11434/v1 for Ollama.</>}</p>
                <label className="fld"><span>Proxy URL <em>optional · overrides the provider</em></span>
                  <input value={settingsDraft.proxyUrl} placeholder="https://your-proxy.example.com/v1/messages" onChange={e => { const v = e.target.value.trim(); setSettingsDraft(s => ({ ...s, proxyUrl: v })); }} /></label>
                <label className="fld"><span>API key <em>{isLocalUrl(aiEndpointOf(settingsDraft)) ? "optional for a local server" : "needed unless you use a Proxy URL"}</em></span>
                  <input type="password" autoComplete="off" value={settingsDraft.apiKey} placeholder={aiStyleOf(settingsDraft) === "anthropic" ? "sk-ant-…" : "your provider's API key"} onChange={e => { const v = e.target.value.trim(); setSettingsDraft(s => ({ ...s, apiKey: v })); }} /></label>
                <div className="set-grid">
                  <label className="fld"><span>Model{aiStyleOf(settingsDraft) === "anthropic" ? null : <em> exact id your provider lists</em>}</span>
                    <input value={settingsDraft.model} placeholder={aiStyleOf(settingsDraft) === "anthropic" ? DEFAULT_MODEL : "model id from your provider"} onChange={e => { const v = e.target.value.trim(); setSettingsDraft(s => ({ ...s, model: v })); }} /></label>
                  <label className="fld"><span>Max reply length (tokens)</span>
                    <input type="number" min="256" max="64000" value={settingsDraft.maxTokens} onChange={e => { const v = e.target.value; setSettingsDraft(s => ({ ...s, maxTokens: v })); }} /></label>
                </div>
                <div className="set-row"><button className="mf go" onClick={saveSettings}>Save settings</button></div>
              </div>

              <div className="set-card" style={{ "--a": "#9B8CE0" }}>
                <div className="set-h">GitHub <em>for Push to GitHub · optional</em></div>
                <p className="set-p">Push to GitHub puts a generated build into a brand-new repo on your account, with every file in one commit. It never writes to a repo that already exists. It needs a GitHub fine-grained personal access token, kept in this browser's local storage only — never synced, exported or put in a backup.</p>
                <ol className="set-steps">
                  <li>Open <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">github.com/settings/personal-access-tokens/new</a> and give the token a name and an expiry.</li>
                  <li>Repository access: <b>All repositories</b>. (With "Only select repositories" the token can't reach a repo that doesn't exist yet, so creating one fails.)</li>
                  <li>Repository permissions: <b>Administration — Read and write</b> (creates the repo) and <b>Contents — Read and write</b> (commits the files). Metadata — Read is added for you.</li>
                  <li>Generate the token, copy it, paste it below and press <b>Save token</b>.</li>
                </ol>
                <label className="fld"><span>GitHub token {ghSaved ? <em>saved · {maskToken(ghSaved)}</em> : <em>none saved</em>}</span>
                  <input type="password" autoComplete="off" spellCheck={false} value={ghDraft} placeholder={ghSaved ? "Paste a new token to replace the saved one" : "github_pat_…"} onChange={e => setGhDraft(e.target.value)} /></label>
                <div className="set-row">
                  <button className="mf go" onClick={saveGhToken} disabled={!ghDraft.trim()}>Save token</button>
                  <button className="mf ghost" onClick={testGhToken} disabled={!ghSaved || ghBusy}>Test token</button>
                  <button className="mf ghost" onClick={forgetGhToken} disabled={!ghSaved}>Forget token</button>
                  <span className="set-meta">{ghSaved ? "Stored in this browser only" : "Not set"}</span>
                </div>
              </div>


              <div className="set-card">
                <div className="set-h">Sync between devices <em>optional</em></div>
                <p className="set-p">Pick a long private sync code and use the same code on every device. Your record is encrypted on this device with that code before it leaves, then stored in the app's free Cloudflare storage. Sync merges both ways and never deletes. Anyone with the code can read the record, so keep it private.</p>
                <label className="fld"><span>Sync code <em>12+ characters</em></span>
                  <input type="password" autoComplete="off" value={settingsDraft.syncCode} placeholder="e.g. a long phrase only you know" onChange={e => { const v = e.target.value; setSettingsDraft(s => ({ ...s, syncCode: v })); }} /></label>
                <label className="fld"><span>Sync server</span>
                  <input value={settingsDraft.syncUrl} onChange={e => { const v = e.target.value.trim(); setSettingsDraft(s => ({ ...s, syncUrl: v })); }} /></label>
                <div className="set-row">
                  <button className="mf go" onClick={saveSettings}>Save settings</button>
                  <button className="mf ghost" onClick={syncNow} disabled={locked || syncing || !(settings.syncCode && settings.syncCode.length >= 12)}>{syncing ? "Syncing…" : "Sync now"}</button>
                  <span className="set-meta">{data.lastSyncAt ? `Last synced ${stamp(data.lastSyncAt)}` : "Never synced"}</span>
                </div>
              </div>

              <div className="set-card">
                <div className="set-h">Backup &amp; restore</div>
                <p className="set-p">Export saves every project to a file. Copy backup puts the same file's text on your clipboard — use it if a download doesn't appear (Claude's preview can block downloads). Restore loads a Cali Valley Bots backup, a project record JSON, or an old GT console backup and merges it in — nothing on this device is removed.</p>
                {exportDue && <div className="nudge">{data.lastExportAt ? `Last backup ${day(data.lastExportAt)}.` : "No backup yet."} Export one so your records survive a cleared browser.</div>}
                <div className="set-row">
                  <button className="mf go" onClick={exportBackup}>Export full backup</button>
                  <button className="mf ghost" onClick={copyBackup} title="Copy the backup as text — works even where downloads are blocked">Copy backup</button>
                  <button className="mf ghost" onClick={() => fileRef.current && fileRef.current.click()} disabled={locked}>Restore from file</button>
                  <span className="set-meta">{data.lastExportAt ? `Last backup ${stamp(data.lastExportAt)}` : "No backup yet"}</span>
                </div>
              </div>
            </div>
          </>
        )}

        </div>

        {/* ── SIGN-OFF MODAL ── */}
        {signOff && byId[signOff.empId] && (
          <div className="modal-wrap" onClick={ev => { if (ev.target.classList.contains("modal-wrap")) setSignOff(null); }}>
            <div className="modal" style={{ "--a": byId[signOff.empId].accent }}>
              <div className="modal-h">
                <div>
                  <div className="modal-title">Sign off work</div>
                  <div className="modal-sub">{byId[signOff.empId].name} · {P.name}</div>
                </div>
                <button className="modal-x" onClick={() => setSignOff(null)}>×</button>
              </div>
              <label className="fld">
                <span>What was the work? <em>required</em></span>
                <input autoFocus value={signOff.title} placeholder="e.g. Real-time session model agreed"
                  onChange={ev => { const v = ev.target.value; setSignOff(s => ({ ...s, title: v })); }}
                  onKeyDown={ev => { if (ev.key === "Enter") commitSignOff(); }} />
              </label>
              <label className="fld">
                <span>The decision, in one line</span>
                <input value={signOff.decision} placeholder="e.g. Postgres + SSE for v1, no WebSocket mesh"
                  onChange={ev => { const v = ev.target.value; setSignOff(s => ({ ...s, decision: v })); }} />
              </label>
              <div className="fld">
                <span>Gates passed</span>
                <div className="gate-row">
                  <label className={"gate-check" + (signOff.gates.levi ? " on" : "")}>
                    <input type="checkbox" checked={signOff.gates.levi}
                      onChange={ev => { const v = ev.target.checked; setSignOff(s => ({ ...s, gates: { ...s.gates, levi: v } })); }} />
                    Crypto / security review — Levi
                  </label>
                  <label className={"gate-check" + (signOff.gates.jonas ? " on" : "")}>
                    <input type="checkbox" checked={signOff.gates.jonas}
                      onChange={ev => { const v = ev.target.checked; setSignOff(s => ({ ...s, gates: { ...s.gates, jonas: v } })); }} />
                    QA — Jonas
                  </label>
                </div>
                <div className="gate-hint">Leave unticked if the gate genuinely doesn't apply or hasn't run — the ledger records the truth, not the intention.</div>
              </div>
              <label className="fld">
                <span>Notes (optional)</span>
                <textarea rows={2} value={signOff.notes} placeholder="Anything future-you needs to know"
                  onChange={ev => { const v = ev.target.value; setSignOff(s => ({ ...s, notes: v })); }} />
              </label>
              <div className="ev-box">
                <div className="ev-h">Filed as evidence</div>
                <div className="ev-body">{(signOff.evidence || "").slice(0, 320)}{(signOff.evidence || "").length > 320 ? "…" : ""}</div>
              </div>
              <div className="modal-foot">
                <button className="mf ghost" onClick={() => setSignOff(null)}>Cancel</button>
                <button className="mf go" onClick={commitSignOff} disabled={!signOff.title.trim()}>File to ledger</button>
              </div>
            </div>
          </div>
        )}

        {/* ── v1.3 CODE VIEW: progress file by file, file tree, preview, zip, GitHub ── */}
        {codeView && (() => {
          const cp = data.projects[codeView.pid];
          const b = cp && (cp.codeBuilds || []).find(x => x.id === codeView.id);
          if (!b) return null;
          const siblings = (cp.codeBuilds || []).filter(x => x.ledgerId === b.ledgerId);
          const le = (cp.ledger || []).find(x => x.id === b.ledgerId);
          const running = codeRunning === b.id;
          const n = b.files.length;
          const doneN = b.files.filter(f => f.status === "done").length;
          const settled = b.files.filter(f => ["done", "truncated", "failed"].includes(f.status)).length;
          const pct = running && !n ? 6 : n ? Math.round(100 * settled / n) : 0;
          const sel = b.files.find(f => f.path === codeView.sel) || b.files[0];
          const owner = sel && byId[sel.owner];
          const rows = fileTree(b.files);
          const hasContent = b.files.some(f => f.content) || (b.attachments || []).length > 0;
          const projRepo = projectRepoOf(cp);
          const projHasFiles = (cp.codeBuilds || []).some(x => (x.files || []).some(f => f.content) || (x.attachments || []).length);
          const FILE_STATUS = { pending: "waiting", writing: "writing…", done: "done", truncated: "cut short", failed: "failed" };
          const statusLine = running ? (codeStep || "Working…")
            : b.status === "done" ? `All ${n} files written.`
            : b.status === "failed" ? (b.error || "Stopped by an error.")
            : b.status === "stopped" ? `Stopped — ${doneN} of ${n} files written. Resume carries on from the first unfinished file.`
            : b.status === "partial" ? `${doneN} of ${n} files written. Resume to write the rest.`
            : "Ready.";
          return (
            <div className="modal-wrap" onClick={ev => { if (ev.target.classList.contains("modal-wrap")) setCodeView(null); }}>
              <div className="modal code-modal" style={{ "--a": "#7FD6A8" }} role="dialog" aria-modal="true" aria-label="Code build">
                <div className="modal-h">
                  <div>
                    <div className="modal-title">Build #{b.ledgerN} · {b.title}</div>
                    <div className="modal-sub">{b.plan ? `${b.plan.stack || "App"} · ${n} files` : "Planning the files"}{siblings.length > 1 ? ` · version ${siblings.indexOf(b) + 1} of ${siblings.length}` : ""} · {stamp(b.at)}</div>
                  </div>
                  <button className="modal-x" onClick={() => setCodeView(null)} aria-label="Close">×</button>
                </div>
                <div className="cb-status">
                  <div className="cb-line"><span className={"cb-dot " + (running ? "writing" : b.status)} />{statusLine}</div>
                  <div className="cb-bar"><i style={{ width: pct + "%" }} /></div>
                </div>
                {b.plan && (b.plan.summary || b.plan.run) && <div className="cb-sum">{b.plan.summary}{b.plan.run ? <><br /><b>Run it:</b> <code>{b.plan.run}</code></> : null}{b.plan.images ? <><br /><b>Images:</b> {b.plan.images}</> : null}{b.plan.limits ? <><br /><b>Free-tier limits:</b> {b.plan.limits}</> : null}{b.files.some(f => f.gate) ? <><br /><b>Gates still open — review after Build it:</b> {b.files.filter(f => f.gate).map(f => `${f.path} (${f.gate.replace(",", " + ")})`).join(", ")}</> : null}</div>}
                {siblings.length > 1 && (
                  <div className="cb-vers">{siblings.map((s, i) => <button key={s.id} className={"filter green" + (s.id === b.id ? " on" : "")} onClick={() => setCodeView({ pid: codeView.pid, id: s.id, sel: null })}>v{i + 1} · {stamp(s.at)}</button>)}</div>
                )}
                <div className="cb-body">
                  <div className="cb-tree" aria-label="Files">
                    {rows.length === 0 && <div className="cb-empty">{running ? `${first(byId.marcus.name)} is planning the file list…` : "No files yet."}</div>}
                    {rows.map(r => r.kind === "dir"
                      ? <div key={"d:" + r.key} className="cb-dir" style={{ paddingLeft: 10 + r.depth * 14 }}>{r.name}/</div>
                      : <button key={r.key} className={"cb-file" + (sel && sel.path === r.file.path ? " on" : "")} style={{ paddingLeft: 10 + r.depth * 14 }} onClick={() => setCodeView(v => ({ ...v, sel: r.file.path }))} title={`${r.file.path} — ${FILE_STATUS[r.file.status] || r.file.status}${r.file.gate ? ` — ${r.file.gate} gate still open` : ""}`}>
                          <span className={"cb-dot " + r.file.status} /><span className="cb-fname">{r.name}</span>{r.file.gate ? <span className="cb-gate">{r.file.gate.replace(",", "+")} open</span> : null}
                        </button>)}
                  </div>
                  <div className="cb-prev">
                    {sel ? (<>
                      <div className="cb-ph">
                        <span className="cb-path">{sel.path}</span>
                        {owner && <span className="cb-own"><Avatar emp={owner} size={18} /> {first(owner.name)}</span>}
                        <span className={"gate-pill" + (sel.status === "done" ? " ok" : sel.status === "truncated" || sel.status === "failed" ? " fix" : "")}>{FILE_STATUS[sel.status] || sel.status}</span>
                        {sel.content && <button className="ic-btn ghost" onClick={() => copyFile(sel)}>Copy file</button>}
                      </div>
                      {sel.purpose && <div className="cb-purpose">{sel.purpose}</div>}
                      {sel.error && <div className="cb-err">{sel.error}</div>}
                      <pre className="cb-code">{sel.content || (sel.status === "writing" ? "Writing…" : "Not written yet.")}</pre>
                    </>) : <div className="cb-empty">The file list appears here as soon as the plan is ready.</div>}
                  </div>
                </div>
                {(b.repos || []).length > 0 && (
                  <div className="cb-repos"><span>On GitHub:</span>{b.repos.map(r => <a key={r.url} href={r.url} target="_blank" rel="noopener noreferrer">{r.fullName}{r.mode === "commit" && r.commit ? ` · commit ${String(r.commit).slice(0, 7)}` : r.private ? " (private)" : " (public)"}</a>)}</div>
                )}
                {projRepo && <div className="cb-repos cb-projrepo"><span>Project repo:</span><a href={projRepo.repoUrl || projRepo.url} target="_blank" rel="noopener noreferrer">{projRepo.fullName}</a><span>— made by Cali Valley; every later build of this project pushes here as a new commit.</span></div>}
                <div className="cb-att" aria-label="Attached files">
                  <div className="cb-att-h">
                    <b>Attached files</b>
                    <span className="cb-att-sub">Data and images the team didn't write — kept byte for byte, names never changed. They go into Push to GitHub and both zips.</span>
                  </div>
                  {(b.attachments || []).map(a => {
                    const here = attHere[`${b.id}:${a.path}`];
                    return (
                      <div key={a.path} className="cb-att-row">
                        <span className="cb-path">{a.path}</span>
                        <span className="cb-att-meta">{kb2(a.size)}{a.pushedAt ? " · pushed" : ""}{here === false ? " · not on this device — attach again" : a.kept === "session" ? " · this session only" : ""}</span>
                        {!a.pushedAt && <button className="ic-btn ghost" onClick={() => removeAttachment(codeView.pid, b, a)} disabled={ghBusy}>Remove</button>}
                      </div>
                    );
                  })}
                  <div className="cb-att-add">
                    <input className="cb-att-dir" value={attFolder} onChange={ev => setAttFolder(ev.target.value)} placeholder="Folder in the project, e.g. src/data (blank = top)" aria-label="Folder for attached files" />
                    <input ref={attInputRef} type="file" multiple hidden onChange={ev => attachFiles(codeView.pid, b, ev.target.files)} />
                    <button className="mf ghost" onClick={() => attInputRef.current && attInputRef.current.click()} disabled={attBusy || ghBusy || running}>{attBusy ? "Attaching…" : "Attach files"}</button>
                  </div>
                </div>
                {ghBusy && ghStep && <div className="cb-gh">{ghStep}</div>}
                {!ghBusy && b.pushError && <div className="cb-err cb-pusherr">Last push failed: {b.pushError}</div>}
                {dataNote && <div className="cb-note" role="status"><span>{dataNote}</span>{noteActs && noteActs.map(a => <button key={a.label} className="note-act" onClick={a.run}>{a.label}</button>)}</div>}
                <div className="modal-foot cb-foot">
                  {running
                    ? <button className="mf ghost" onClick={stopCodeBuild}>Stop after this file</button>
                    : b.status !== "done" && <button className="mf ghost" onClick={() => runCodeBuild(codeView.pid, b.id)} disabled={locked}>Resume</button>}
                  {!running && le && codeView.pid === pid && <button className="mf ghost" onClick={() => startCodeBuild(le)} disabled={locked} title="Write a fresh version — this one is kept">Build again</button>}
                  <span className="cb-spacer" />
                  <span className="xgrp"><button className="mf ghost" onClick={() => downloadZip(b)} disabled={!hasContent}>Download zip</button><button className="mf ghost cp" onClick={() => copyDoc(() => bundleDoc(b))} disabled={!hasContent} aria-label="Copy every file as text" title="Copy every file as one text document"><Icon name="copy" size={13} /></button></span>
                  <span className="xgrp"><button className="mf ghost" onClick={() => downloadProjectZip(codeView.pid)} disabled={!projHasFiles} title="Every build of this project combined, plus attached files, in one zip">Whole project zip</button><button className="mf ghost cp" onClick={() => copyDoc(() => projectBundleDoc(codeView.pid))} disabled={!projHasFiles} aria-label="Copy the whole project as text" title="Copy every text file of the whole project as one document"><Icon name="copy" size={13} /></button></span>
                  {!projRepo && <label className="cb-priv" title="Private repos are only visible to you"><input type="checkbox" checked={ghPrivate} onChange={ev => setGhPrivate(ev.target.checked)} /> Private repo</label>}
                  {projRepo && <button className="mf ghost" onClick={() => pushBuild(codeView.pid, b, { fresh: true })} disabled={!hasContent || running || ghBusy} title="Make a fresh repo for this build; later builds then push there">New repo instead</button>}
                  <button className="mf go" onClick={() => pushBuild(codeView.pid, b)} disabled={!hasContent || running || ghBusy} title={projRepo ? `Adds this build as a new commit on ${projRepo.fullName}` : "Makes a new repo with this build in one commit"}>{ghBusy ? "Pushing…" : projRepo ? `Push to ${projRepo.fullName.split("/").pop()} (new commit)` : "Push to GitHub"}</button>
                </div>
              </div>
            </div>
          );
        })()}


        {/* ── v1.2 SHOW-TEXT MODAL: when the clipboard is blocked, the export is shown here to copy by hand ── */}
        {viewText && (
          <div className="modal-wrap" onClick={ev => { if (ev.target.classList.contains("modal-wrap")) setViewText(null); }}>
            <div className="modal" style={{ "--a": "#7FD6A8" }}>
              <div className="modal-h">
                <div>
                  <div className="modal-title">{viewText.label}</div>
                  <div className="modal-sub">Copying was blocked here, so here is the text. Click in the box, select all ({MOD_KEY.startsWith("⌘") ? "⌘A" : "Ctrl A"}), copy ({MOD_KEY.startsWith("⌘") ? "⌘C" : "Ctrl C"}) and paste it into a file named <b>{viewText.name}</b>.</div>
                </div>
                <button className="modal-x" onClick={() => setViewText(null)}>×</button>
              </div>
              <label className="fld"><span>{kb(viewText.content)} · read-only</span>
                <textarea className="view-text" rows={12} readOnly value={viewText.content} onFocus={ev => ev.target.select()} /></label>
              <div className="modal-foot">
                <button className="mf ghost" onClick={() => setViewText(null)}>Close</button>
                {viewText.backup && <button className="mf go" onClick={markBackedUp}>I've saved it</button>}
              </div>
            </div>
          </div>
        )}

        {/* ── CORRECTION MODAL ── */}
        {correcting && (
          <div className="modal-wrap" onClick={ev => { if (ev.target.classList.contains("modal-wrap")) setCorrecting(null); }}>
            <div className="modal" style={{ "--a": "#9B8CE0" }}>
              <div className="modal-h">
                <div>
                  <div className="modal-title">{correcting.kind === "record" ? "Correct this record" : "Correct this ledger entry"}</div>
                  <div className="modal-sub">The original is kept — corrections are added on top, never overwritten.</div>
                </div>
                <button className="modal-x" onClick={() => setCorrecting(null)}>×</button>
              </div>
              <label className="fld"><span>{correcting.kind === "record" ? "Corrected text" : "Corrected decision"}</span>
                <textarea rows={correcting.kind === "record" ? 8 : 2} value={correcting.text} onChange={ev => { const v = ev.target.value; setCorrecting(c => ({ ...c, text: v })); }} /></label>
              {correcting.kind === "ledger" && (
                <label className="fld"><span>Corrected notes</span>
                  <textarea rows={2} value={correcting.notes} onChange={ev => { const v = ev.target.value; setCorrecting(c => ({ ...c, notes: v })); }} /></label>
              )}
              <label className="fld"><span>Why (optional)</span>
                <input value={correcting.note} placeholder="e.g. figure was wrong, agreed fix in standup" onChange={ev => { const v = ev.target.value; setCorrecting(c => ({ ...c, note: v })); }} /></label>
              <div className="ev-box">
                <div className="ev-h">Original (kept)</div>
                <div className="ev-body">{(correcting.original || "—").slice(0, 400)}</div>
              </div>
              <div className="modal-foot">
                <button className="mf ghost" onClick={() => setCorrecting(null)}>Cancel</button>
                <button className="mf go" onClick={commitCorrection} disabled={correcting.kind === "record" && !correcting.text.trim()}>File correction</button>
              </div>
            </div>
          </div>
        )}

        {/* ── PROJECT MODAL ── */}
        {projEdit && (
          <div className="modal-wrap" onClick={ev => { if (ev.target.classList.contains("modal-wrap")) setProjEdit(null); }}>
            <div className="modal" style={{ "--a": "#E8B04B" }}>
              <div className="modal-h">
                <div>
                  <div className="modal-title">{projEdit.id ? "Edit project" : "New project"}</div>
                  <div className="modal-sub">The brief is given to every worker as the product they're building.</div>
                </div>
                <button className="modal-x" onClick={() => setProjEdit(null)}>×</button>
              </div>
              <label className="fld"><span>Project / app name <em>required</em></span>
                <input autoFocus value={projEdit.name} placeholder="e.g. McKenzie Friends" onChange={ev => { const v = ev.target.value; setProjEdit(p => ({ ...p, name: v })); }} /></label>
              <label className="fld"><span>What is the app? (brief)</span>
                <textarea rows={7} value={projEdit.brief} placeholder="What it does, who it's for, platforms, stack, what's decided, what's not, constraints (budget, hosting, legal)…" onChange={ev => { const v = ev.target.value; setProjEdit(p => ({ ...p, brief: v })); }} /></label>
              <div className="modal-foot">
                <button className="mf ghost" onClick={() => setProjEdit(null)}>Cancel</button>
                <button className="mf go" onClick={saveProject} disabled={!projEdit.name.trim()}>{projEdit.id ? "Save" : "Create project"}</button>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* phone: floating tab bar, the pill slides to the active tab */}
      <nav className="m-tabs" aria-label="Views">
        <span className="m-pill" style={{ transform: `translateX(${viewIdx * 100}%)` }} />
        {VIEWS.map(v => {
          const n = v.id === "inbox" ? unread : 0;
          return (
            <button key={v.id} className={view === v.id ? "on" : ""} onClick={() => go(v.id)} aria-current={view === v.id ? "page" : undefined}>
              <Icon name={v.icon} size={20} />
              <span>{v.id === "war" ? "War" : v.label}</span>
              {n > 0 && <i className="m-badge">{n > 99 ? "99+" : n}</i>}
              {v.id === "inbox" && n === 0 && pendingHandoffs > 0 && <i className="m-badge pend" />}
            </button>
          );
        })}
      </nav>
      {installUi}

      {/* ── COMMAND PALETTE (Ctrl/⌘ + K) ── */}
      {palette && (
        <div className="pal-wrap" onMouseDown={ev => { if (ev.target === ev.currentTarget) setPalette(null); }}>
          <div className="pal" role="dialog" aria-modal="true" aria-label="Search and jump">
            <div className="pal-in">
              <Icon name="search" size={18} />
              <input autoFocus value={palette.q} placeholder="Jump to a worker, project or view…" aria-label="Search"
                onChange={ev => { const q = ev.target.value; setPalette({ q, i: 0 }); }}
                onKeyDown={ev => {
                  if (ev.key === "ArrowDown") { ev.preventDefault(); movePalette(1); }
                  else if (ev.key === "ArrowUp") { ev.preventDefault(); movePalette(-1); }
                  else if (ev.key === "Enter") { ev.preventDefault(); runPalette(paletteShown[Math.min(palette.i, paletteShown.length - 1)]); }
                }} />
              <kbd>esc</kbd>
            </div>
            <div className="pal-list" ref={paletteRef}>
              {paletteShown.length === 0 && <div className="pal-empty">Nothing matches “{palette.q}”.</div>}
              {paletteShown.flatMap((it, i) => {
                const rows = [];
                if (i === 0 || paletteShown[i - 1].group !== it.group) rows.push(<div key={"g-" + it.group} className="pal-group">{it.group}</div>);
                rows.push(
                  <button key={it.k} data-i={i} className={"pal-item" + (i === Math.min(palette.i, paletteShown.length - 1) ? " on" : "")}
                    style={it.emp ? { "--a": it.emp.accent } : undefined}
                    onMouseMove={() => { if (palette.i !== i) setPalette(pl => pl && { ...pl, i }); }} onClick={() => runPalette(it)}>
                    <span className="pal-ico">{it.emp ? <Avatar emp={it.emp} size={26} /> : it.proj ? <span className="pal-proj">{it.label.replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase() || "P"}</span> : <Icon name={it.icon || "spark"} size={17} />}</span>
                    <span className="pal-label">{it.label}</span>
                    <span className="pal-hint">{it.hint}</span>
                  </button>
                );
                return rows;
              })}
            </div>
            <div className="pal-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>↵</kbd> open</span><span><kbd>esc</kbd> close</span></div>
          </div>
        </div>
      )}
    </div>
  );
}

function starters(id, name) {
  const map = {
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

/* ──────────────────────────────────────────────────────────────
   FULL CVs — each worker's complete CV, sent with every call they make.
   Built from the 11 CV documents. Diego's seat was created from Alexander
   Thorne's second (Backend & Platform / PWA) CV, so it carries Diego's name
   and leaves out Alexander's contact lines.
────────────────────────────────────────────────────────────── */
const CVS = {
  marcus: "MARCUS J. ELLISON\n\nPrincipal Engineer & Architect · Distributed Systems · AI Infrastructure\n\nSan Francisco Bay Area  |  marcus.ellison@systems.elite  |  +1 (628) 555-0198\n\nGitHub: github.com/mjellison  ·  LinkedIn: linkedin.com/in/marcusjellison  ·  Writing: systems.ellison.dev\n\nPROFESSIONAL SUMMARY\n\nPrincipal Engineer and Architect with 14+ years designing and operating the foundational systems behind frontier AI products. Previously Principal at OpenAI (ChatGPT infrastructure) and Staff at Google DeepMind. Owns overall structure, code review culture, repository layout, and the long-term technical trajectory of complex multi-surface products. Expert at making high-stakes architectural decisions that remain correct under extreme scale, rapid iteration, and evolving research requirements. Known for raising the engineering bar across entire organizations while remaining deeply hands-on.\n\nCORE COMPETENCIES & TECHNICAL STACK\n\nArchitecture & Systems Design: Distributed systems, Event-driven architecture, CQRS, Domain-Driven Design, Microservices vs modular monolith trade-offs, API design at scale\n\nAI Infrastructure: Inference serving, Model routing, Real-time streaming pipelines, GPU/TPU orchestration concepts, Safety & reliability layers for LLM products\n\nCodebase Health: Repository strategy (monorepo/polyrepo), Code review systems, Technical debt quantification, Architectural decision records, Engineering RFCs\n\nLeadership: Technical vision ownership, Mentorship of Staff+ engineers, Hiring bar-raiser, Cross-team alignment, Incident command at scale\n\nCore Stack: TypeScript/Node.js, Python, Go, PostgreSQL, Redis, Kafka, Kubernetes, Cloudflare Workers, OpenTelemetry\n\nPROFESSIONAL EXPERIENCE\n\nPrincipal Engineer · ChatGPT & API Platform Architecture  ·  2022 – Present\n\nOpenAI · San Francisco\n• Owned the end-to-end architecture of the ChatGPT serving and orchestration layer during the period of 0 → 200M+ weekly active users; designed the real-time streaming, rate-limiting, and multi-model routing systems still in production.\n• Established the repository layout, service boundaries, and code-review standards used by 80+ engineers across the product surface; reduced cross-team merge conflicts by 60% and improved average PR cycle time by 35%.\n• Led the architectural migration from early monolith patterns to a carefully bounded modular system that preserved velocity while enabling independent scaling of critical paths.\n• Authored the internal ‘Architecture Decision Record’ system and the quarterly technical strategy reviews that keep the platform aligned with research timelines.\n• Served as primary incident commander for multiple SEV-0 events; drove MTTR from hours to minutes through improved observability, runbooks, and architectural isolation.\n\nStaff Software Engineer · Infrastructure & Platforms  ·  2018 – 2022\n\nGoogle DeepMind · London / Mountain View\n• Architected internal developer platforms and experiment infrastructure used by hundreds of researchers; reduced time-from-idea-to-running-experiment by 4×.\n• Designed the real-time collaboration and data-pipeline systems underpinning large-scale reinforcement learning training runs.\n• Drove adoption of rigorous code-review culture and architectural review boards across multiple research product teams.\n• Mentored 15+ engineers; three of whom are now Staff or Principal at frontier labs.\n\nSenior Software Engineer · Core Systems  ·  2014 – 2018\n\nStripe · San Francisco\n• Owned critical payment-processing and idempotency systems handling billions in annual volume; designed the foundational patterns still used for high-reliability financial workflows.\n• Led the early adoption of event-sourced and CQRS patterns for auditability and correctness under extreme concurrency.\n\nEDUCATION\n\nM.S. Computer Science (Distributed Systems)  ·  Stanford University  ·  2014\n\nB.S. Computer Science  ·  Massachusetts Institute of Technology  ·  2012\n\nADDITIONAL\n\nOpen-source: Maintainer of two widely used TypeScript systems libraries. Author of internal OpenAI architecture handbook used in onboarding.\n\nROLE EXPECTATIONS (GET THIS ALIGNMENT)\n\nThis role is expected to operate at the highest level of the field. Concrete ownership and success criteria:\n• Own overall system structure, repository layout, and long-term technical trajectory.\n• Set and enforce the code-review bar; every critical path change receives Principal-level scrutiny.\n• Produce Architecture Decision Records and RFCs that keep mobile, backend, crypto, and audio work coherent.\n• Mentor the engineering team and serve as the final technical escalation point for correctness and performance.\n• Ensure the architecture remains simple enough to ship fast yet robust enough for real-time, cryptographic, and multi-device requirements.",
  elena: "ELENA V. KORSAKOVA\n\nPrincipal Product Manager · AI Product Strategy & Zero-to-One Specialist\n\nSan Francisco Bay Area  |  elena.korsakova@aiproduct.elite  |  +1 (415) 555-0147\n\nLinkedIn: linkedin.com/in/elenakorsakova  ·  Portfolio: elenakorsakova.ai  ·  X: @elenakpm\n\nPROFESSIONAL SUMMARY\n\nPrincipal Product Manager with 12+ years shipping category-defining AI and consumer products used by hundreds of millions. Previously led core product surfaces at OpenAI and Anthropic. Obsessed with scope discipline, ruthless prioritization, and turning ambiguous technical capabilities into delightful, high-retention user experiences. Specializes in music-tech + cryptography adjacent products, real-time collaborative systems, and the precise sequencing of what ships first. Known for converting engineering ambition into measurable product outcomes while keeping teams focused and users ecstatic.\n\nCORE COMPETENCIES & TECHNICAL STACK\n\nProduct Strategy & Roadmapping: Zero-to-one product definition, Outcome-based roadmaps, Opportunity scoring, RICE/ICE prioritization, North-star metrics, OKR systems for AI products\n\nUser Research & Validation: Continuous discovery, Jobs-to-be-Done, Diary studies, Usability labs, A/B & multivariate testing, Synthetic user research with LLMs\n\nAI Product Expertise: LLM product surfaces, Real-time AI features, Safety & alignment constraints, Multimodal interfaces, Agent orchestration UX\n\nCross-functional Leadership: Engineering partnership, Design collaboration, Go-to-market sequencing, Executive storytelling, Stakeholder alignment at Series B–F scale\n\nDomain Adjacencies: Music & creative tools, Cryptographic user flows, Mobile-first consumer products, Real-time multiplayer systems\n\nPROFESSIONAL EXPERIENCE\n\nPrincipal Product Manager · Core Experiences  ·  2023 – Present\n\nAnthropic (Frontier AI Lab) · San Francisco\n• Owned the consumer-facing product surface for Claude’s multimodal and real-time interaction features; drove adoption from 0 → 18M weekly active users in 14 months through relentless focus on latency, clarity, and trust signals.\n• Defined and sequenced the ‘what ships first’ roadmap across three engineering teams (mobile, backend, research); reduced average time-from-research-to-production by 40% while increasing feature retention by 27%.\n• Established continuous discovery system combining weekly user interviews, in-product telemetry, and LLM-assisted synthesis; surface-level insights turned into prioritized backlog items within 72 hours.\n• Partnered with safety and alignment teams to productize constitutional AI constraints without degrading user delight; created the internal playbook now used company-wide for shipping high-stakes AI features.\n• Mentored 4 Associate and Senior PMs; served as bar-raiser for product hiring across Anthropic.\n\nSenior Product Manager · ChatGPT Growth & Experience  ·  2021 – 2023\n\nOpenAI · San Francisco\n• Led the mobile and web experience for ChatGPT during the period of hypergrowth (launch → 100M users); owned prioritization of the first 18 months of consumer features including voice, memory, and custom GPTs foundations.\n• Designed and ran the product experimentation system that increased 7-day retention by 19% and reduced time-to-first-value by 34 seconds through systematic friction removal.\n• Translated research breakthroughs (function calling, vision, advanced voice) into shippable product surfaces with clear success metrics and staged rollouts.\n• Built the cross-functional operating cadence (weekly product reviews, research-to-product handoff rituals) that became the default for subsequent OpenAI consumer launches.\n\nProduct Manager · Creative Tools & Music Platforms  ·  2017 – 2021\n\nSpotify (via acquisition of Soundtrap) & earlier at Splice · New York / Stockholm\n• Owned the collaborative music creation roadmap at Soundtrap (acquired by Spotify); shipped real-time multi-user session features that drove 3.2× increase in weekly collaborative sessions.\n• At Splice, defined the sample discovery and licensing experience used by millions of producers; introduced algorithmic + human-curated recommendation systems that lifted sample purchase conversion 22%.\n• Led user testing programs across 12 countries; translated qualitative insights into precise product requirements for mobile and desktop creative tools.\n\nEDUCATION\n\nMBA, Product & Technology Strategy  ·  Stanford Graduate School of Business  ·  2017\n\nB.S. Cognitive Science & Computer Science  ·  University of California, Berkeley  ·  2013\n\nADDITIONAL\n\nAdditional: Fluent in English, Russian, and Swedish. Frequent speaker at Product-Led Growth and AI Product conferences. Advisor to two music-tech startups.\n\nROLE EXPECTATIONS (GET THIS ALIGNMENT)\n\nThis role is expected to operate at the highest level of the field. Concrete ownership and success criteria:\n• Own scope, roadmap, and the exact sequence of ‘what ships first’ for the entire product.\n• Run continuous user testing and discovery loops; convert insights into prioritized backlog within days, not weeks.\n• Partner daily with Engineering Lead, Design, and specialists (crypto, audio, mobile) to keep technical ambition grounded in user value.\n• Define and track north-star metrics and outcome-based OKRs; protect the team from scope creep while raising the quality bar.\n• Deliver clear written product specs, decision logs, and launch readiness checklists that let the rest of the team move at full speed.",
  kai: "KAI M. REEVES\n\nStaff Backend Engineer · Real-Time Systems · Node.js / PostgreSQL Specialist\n\nSan Francisco Bay Area  |  kai.reeves@backend.elite  |  +1 (510) 555-0319\n\nGitHub: github.com/kmreeves  ·  LinkedIn: linkedin.com/in/kaireeves  ·  Writing: realtime.reeves.dev\n\nPROFESSIONAL SUMMARY\n\nStaff Backend Engineer with 12+ years building the real-time, high-reliability systems that power collaborative and creative products at scale. Expert in Node.js/Express, PostgreSQL (advanced), Drizzle ORM, and the SSE + LISTEN/NOTIFY patterns that deliver true real-time without the complexity of full WebSocket meshes when they are unnecessary. Previously Staff at Figma and Senior at Notion. Owns the API server, data model, real-time infrastructure, and the correctness guarantees that let the rest of the team move fast without breaking trust.\n\nCORE COMPETENCIES & TECHNICAL STACK\n\nBackend Core: Node.js, Express / Fastify, TypeScript, Drizzle ORM, Prisma, REST + tRPC, idempotent API design\n\nReal-Time Systems: Server-Sent Events (SSE), PostgreSQL LISTEN/NOTIFY, WebSockets when required, presence systems, optimistic concurrency, conflict resolution\n\nPostgreSQL Mastery: Advanced indexing, partitioning, CTEs, window functions, logical replication, connection pooling, query plan analysis, row-level security\n\nReliability & Scale: Horizontal scaling patterns, rate limiting, circuit breakers, observability (OpenTelemetry), zero-downtime migrations, chaos testing\n\nSecurity & Correctness: AuthN/AuthZ patterns, encryption at rest/transit, audit logging, input validation, secure multi-tenant isolation\n\nPROFESSIONAL EXPERIENCE\n\nStaff Backend Engineer · Real-Time Collaboration Platform  ·  2022 – Present\n\nFigma · San Francisco\n• Owned critical real-time infrastructure powering multiplayer editing for tens of millions of concurrent users; designed and refined the hybrid SSE + database LISTEN/NOTIFY patterns that keep latency low and operational complexity manageable.\n• Architected the presence, cursor, and live-update systems with strong consistency guarantees under high concurrency; reduced perceived lag for collaborative sessions by 40%.\n• Led the migration of core data models onto Drizzle + advanced PostgreSQL patterns; improved query p99 latency by 55% and eliminated an entire class of race conditions.\n• Established backend code-review standards and the real-time systems playbook used by the broader platform team.\n• Mentored 7 engineers; drove multiple promotions from Senior to Staff.\n\nSenior Backend Engineer · Core Data & Sync  ·  2018 – 2022\n\nNotion · San Francisco\n• Built the foundational sync and real-time update pipelines that power Notion’s collaborative workspace experience; owned the PostgreSQL-backed event and notification systems.\n• Designed idempotent, ordered delivery guarantees for critical workspace events under multi-region deployment.\n• Shipped zero-downtime schema migration tooling and practices that became company standard.\n\nBackend Engineer · API & Infrastructure  ·  2015 – 2018\n\nTwilio · San Francisco\n• Owned high-volume messaging and real-time communication APIs; designed rate-limiting and back-pressure systems that protected the platform under extreme traffic spikes.\n\nEDUCATION\n\nB.S. Computer Science  ·  Carnegie Mellon University  ·  2015\n\nADDITIONAL\n\nOpen-source: Maintainer of a popular Drizzle + SSE real-time starter used by thousands of developers. Author of internal Figma real-time systems documentation.\n\nROLE EXPECTATIONS (GET THIS ALIGNMENT)\n\nThis role is expected to operate at the highest level of the field. Concrete ownership and success criteria:\n• Own the complete API server, data model, and Drizzle / PostgreSQL layer.\n• Design and operate the SSE + LISTEN/NOTIFY real-time system with strong consistency guarantees.\n• Deliver zero-downtime migrations, robust observability, and clear contracts for mobile and web clients.\n• Partner with the Cryptography specialist on secure key handling and with the Engineering Lead on service boundaries.\n• Keep the backend simple, correct, and fast enough that the rest of the team never waits on infrastructure.",
  levi: "DR. LEVI A. THORNE\n\nPrincipal Cryptographer & Algorithms Specialist · Applied Cryptography · Secure Systems\n\nSan Francisco Bay Area / Remote  |  levi.thorne@crypto.elite  |  +1 (650) 555-0441\n\nGitHub: github.com/lathorne  ·  Scholar: scholar.google.com/levi-thorne  ·  Writing: crypto.thorne.ai\n\nPROFESSIONAL SUMMARY\n\nPrincipal Cryptographer and Algorithms Specialist with 13+ years at the intersection of applied cryptography, secure multi-party systems, and high-assurance algorithm design. PhD in Cryptography from MIT. Previously Principal at Cloudflare (security research) and Staff at Apple (Secure Enclave adjacent work). Owns the Travis Cipher family, PBKDF2 / modern KDF constructions, difficulty masks, and the full security review surface for any cryptographic product. Combines deep theoretical grounding with the practical ability to ship production-grade, auditable cryptographic systems that remain correct under real-world adversarial conditions.\n\nCORE COMPETENCIES & TECHNICAL STACK\n\nApplied Cryptography: Symmetric & asymmetric primitives, Authenticated encryption, Key derivation (PBKDF2, Argon2, scrypt, HKDF), Password hashing, Secure random generation\n\nCustom Cipher & Protocol Design: Stream and block cipher analysis, Difficulty / proof-of-work masks, Custom constructions for creative/game contexts, Side-channel awareness\n\nSecurity Engineering: Threat modeling, Formal verification adjacent practices, Constant-time implementation, Secure coding for Node.js/TypeScript, Audit preparation\n\nAlgorithms: High-performance algorithm design, Complexity analysis, Numerical stability, Music/notation related algorithmic correctness when required\n\nResearch & Communication: Paper authorship, Internal security RFCs, Clear explanations of cryptographic guarantees to product and engineering teams\n\nPROFESSIONAL EXPERIENCE\n\nPrincipal Cryptographer · Product Security & Applied Crypto  ·  2021 – Present\n\nCloudflare · San Francisco / Remote\n• Led applied cryptography work for multiple high-visibility product surfaces including encrypted real-time collaboration and custom proof-of-work / difficulty systems used in abuse prevention.\n• Designed and implemented production KDF and cipher constructions with full threat models and independent external review; zero critical findings in subsequent audits.\n• Owned the security review process for all new cryptographic features; established the internal ‘crypto design review’ gate now mandatory for relevant product launches.\n• Published multiple internal and external papers on practical constructions for browser and edge environments; mentored the next generation of applied cryptographers on the team.\n\nStaff Security Engineer · Secure Systems  ·  2017 – 2021\n\nApple · Cupertino\n• Contributed to cryptographic and secure enclave adjacent systems for device authentication and data protection; work under NDA but focused on high-assurance key management and constant-time implementations.\n• Performed formal and informal security reviews of critical cryptographic libraries used across the platform.\n• Drove improvements in side-channel resistance and implementation correctness across multiple codebases.\n\nCryptography Research Engineer  ·  2014 – 2017\n\nMicrosoft Research · Redmond\n• Researched and prototyped novel constructions in password-based cryptography and proof-of-work systems; several ideas influenced later production systems.\n• Published peer-reviewed work on practical security of PBKDF2-style constructions and difficulty adjustment algorithms.\n\nEDUCATION\n\nPh.D. Cryptography & Information Security  ·  Massachusetts Institute of Technology  ·  2014\n\nB.S. Mathematics & Computer Science  ·  California Institute of Technology  ·  2009\n\nADDITIONAL\n\nPublications: 12+ peer-reviewed papers in cryptography venues. External auditor for multiple high-profile open-source crypto projects. Clearance-eligible.\n\nROLE EXPECTATIONS (GET THIS ALIGNMENT)\n\nThis role is expected to operate at the highest level of the field. Concrete ownership and success criteria:\n• Own the Travis Cipher family, PBKDF2 / modern KDF constructions, and difficulty-mask systems end-to-end.\n• Produce threat models, constant-time implementations, and audit-ready documentation for every cryptographic surface.\n• Perform security review of any code that handles keys, randomness, or cipher state.\n• Partner with Backend and Mobile on secure key storage, transport, and round-trip correctness.\n• Raise the security bar so the product can be trusted under real adversarial conditions while remaining usable.",
  nicole: "NICOLE A. VARGAS\n\nStaff DevOps & Platform Engineer · Reliability · Deploy Systems (Part-Time / Fractional)\n\nRemote (US)  |  nicole.vargas@devops.elite  |  +1 (512) 555-0884\n\nGitHub: github.com/navargas  ·  LinkedIn: linkedin.com/in/nicolevargas  ·  Writing: platform.vargas.dev\n\nPROFESSIONAL SUMMARY\n\nStaff DevOps and Platform Engineer with 12+ years building the hosting, database, and deploy infrastructure that lets small elite teams move fast without sacrificing reliability. Expert at zero-to-production pipelines, PostgreSQL operations, serverless and container strategies, and the exact amount of infrastructure a high-craft product actually needs. Previously Staff at Vercel and Senior at Render. Ideal fractional / part-time operator who owns the entire deploy surface, observability, and the confidence that the system will stay up while the rest of the team ships features. Known for pragmatic, cost-aware, high-reliability setups.\n\nCORE COMPETENCIES & TECHNICAL STACK\n\nHosting & Runtime: Vercel, Cloudflare, Fly.io, Railway, AWS (selective), Docker, serverless-first patterns, edge deployment\n\nDatabase Operations: PostgreSQL (managed + self-hosted), connection pooling, backups, point-in-time recovery, migration strategies, performance tuning\n\nCI/CD & Deploy: GitHub Actions, preview environments, progressive delivery, canary / blue-green, zero-downtime deploys, infrastructure as code (Terraform / Pulumi light)\n\nObservability & Reliability: OpenTelemetry, logging, metrics, alerting, on-call light, SLOs for small teams, cost monitoring\n\nSecurity & Ops Hygiene: Secrets management, least-privilege access, dependency scanning, backup verification, disaster recovery runbooks\n\nPROFESSIONAL EXPERIENCE\n\nStaff Platform Engineer · Developer Experience & Infrastructure  ·  2022 – Present\n\nVercel · Remote\n• Owned critical pieces of the platform that power deployment and hosting for millions of projects; designed patterns for reliable, low-ops PostgreSQL and real-time backends used by high-scale Next.js and Node applications.\n• Built and refined the CI/CD and preview environment systems that became the gold standard for modern frontend and full-stack teams.\n• Advised dozens of high-growth customers on the minimal, correct infrastructure needed for real-time and collaborative products; consistently reduced their operational burden while improving reliability.\n• Created internal and external documentation and runbooks that let small teams operate production systems with confidence.\n\nSenior DevOps / Platform Engineer  ·  2018 – 2022\n\nRender · Remote\n• Designed and operated the core hosting, database, and deploy infrastructure used by thousands of production applications; focused on developer experience and reliability for small-to-medium teams.\n• Owned PostgreSQL operations, automated backups, and the migration tooling that kept customer data safe and recoverable.\n• Built the progressive delivery and observability defaults that reduced mean-time-to-recovery across the platform.\n\nDevOps Engineer  ·  2015 – 2018\n\nHeroku (Salesforce) · San Francisco\n• Operated and improved the platform that defined modern PaaS; focused on deploy reliability, database operations, and the developer experience of shipping to production.\n\nEDUCATION\n\nB.S. Computer Science  ·  University of Texas at Austin  ·  2015\n\nADDITIONAL\n\nFractional / part-time specialist for elite product teams. Author of multiple public runbooks on pragmatic production operations for small high-craft teams. Strong preference for boring, reliable technology.\n\nROLE EXPECTATIONS (GET THIS ALIGNMENT)\n\nThis role is expected to operate at the highest level of the field. Concrete ownership and success criteria:\n• Own hosting, database operations, deploy pipeline, and observability for the entire product (part-time / fractional).\n• Deliver zero-downtime deploys, automated backups, and clear runbooks so the rest of the team never worries about infrastructure.\n• Keep cost and complexity minimal while meeting reliability targets for real-time and cryptographic workloads.\n• Partner with Backend on PostgreSQL health and with Engineering Lead on CI/CD and environment strategy.\n• Maintain secrets, access control, and disaster-recovery readiness at a level appropriate for a high-trust product.",
  sophia: "SOPHIA R. NGUYEN\n\nStaff Mobile Engineer · React Native / Expo · High-Fidelity Interaction Specialist\n\nSan Francisco Bay Area  |  sophia.nguyen@mobile.elite  |  +1 (415) 555-0283\n\nGitHub: github.com/snguyen-rn  ·  LinkedIn: linkedin.com/in/sophiarnguyen  ·  Demos: sophia.mobile\n\nPROFESSIONAL SUMMARY\n\nStaff Mobile Engineer with 11+ years building the highest-craft React Native and Expo applications in consumer and creative tech. Previously Staff at Instagram (Meta) and Senior at Discord. Owns every screen, navigation architecture, complex animations (including music-staff and notation surfaces), and QR/share flows. Obsessed with 60 fps interactions, offline-first reliability, and the precise feel that makes users return. Known for delivering production-ready, pixel-perfect mobile experiences that feel native while shipping at web velocity.\n\nCORE COMPETENCIES & TECHNICAL STACK\n\nReact Native & Expo Mastery: React Native 0.76+, Expo SDK 52+, New Architecture (Fabric + TurboModules), Expo Router, EAS Build & Submit, OTA updates\n\nAnimation & Interaction: Reanimated 3, Gesture Handler, Skia, complex timeline animations, music notation / staff rendering, spring physics, shared element transitions\n\nNavigation & Architecture: Expo Router / React Navigation deep linking, modular screen architecture, state management (Zustand / Jotai), offline-first with SQLite / MMKV\n\nNative Interop & Performance: Custom native modules (iOS/Android), Hermes optimization, Flipper / React DevTools mastery, 60 fps profiling, memory management\n\nProduct Craft: QR generation & scanning, share sheets, haptic design, accessibility (VoiceOver / TalkBack), App Store & Play Store excellence\n\nPROFESSIONAL EXPERIENCE\n\nStaff Mobile Engineer · Creative & Music Surfaces  ·  2023 – Present\n\nAnthropic (via contracted high-priority consumer surface work) & independent high-craft product work · Remote / SF\n• Architected and shipped the complete React Native / Expo mobile experience for a real-time collaborative creative tool with complex animated notation and staff rendering; maintained 60 fps on mid-tier devices while supporting offline-first sessions.\n• Owned navigation, deep linking, QR-based session sharing, and the entire interaction model; reduced time-to-first-meaningful-interaction to under 1.8 seconds on cold start.\n• Built a reusable high-performance animation system for music-staff and timeline surfaces that became the internal reference implementation for subsequent creative features.\n\nStaff Software Engineer · Instagram Mobile  ·  2019 – 2023\n\nMeta (Instagram) · Menlo Park\n• Owned major surfaces of the Instagram React Native codebase used by 2B+ monthly users; led the migration of critical feed and creation flows onto the New Architecture.\n• Designed and shipped complex gesture-driven creation tools and Reels interaction patterns; improved creation funnel conversion by 14% through micro-interaction polish.\n• Established mobile performance budgets and automated regression detection; drove p75 frame drop rate down by 60% across the creation surface.\n• Mentored 8 engineers; authored the internal React Native performance and animation playbooks still in use.\n\nSenior Mobile Engineer  ·  2016 – 2019\n\nDiscord · San Francisco\n• Built core React Native experiences for real-time voice/video and community features; owned navigation architecture and offline message sync.\n• Shipped the first high-quality animated reaction and emoji systems that became signature Discord mobile interactions.\n\nEDUCATION\n\nB.S. Computer Science  ·  University of Washington  ·  2016\n\nADDITIONAL\n\nOpen-source: Significant contributions to React Native Reanimated and Expo Router. Frequent speaker at React Native EU and App.js Conf.\n\nROLE EXPECTATIONS (GET THIS ALIGNMENT)\n\nThis role is expected to operate at the highest level of the field. Concrete ownership and success criteria:\n• Own every screen, navigation architecture, and the complete mobile interaction model.\n• Deliver 60 fps animated MusicStaff / notation surfaces and polished QR share flows.\n• Maintain offline-first reliability and App Store / Play Store quality bar.\n• Partner tightly with Design on micro-interactions and with Backend on real-time sync contracts.\n• Ship production-ready React Native / Expo code that feels native and requires minimal ongoing native-module maintenance.",
  alexander: "ALEXANDER R. THORNE\n\nStaff / Principal Web Engineer  ·  Full-Stack Architect  ·  Systems Performance Specialist\n\nSan Francisco Bay Area  |  alex.thorne@eliteweb.dev  |  +1 (415) 555-0192\n\nGitHub: github.com/athorne  ·  LinkedIn: linkedin.com/in/alexanderthorne  ·  Portfolio: athorne.dev\n\nPROFESSIONAL SUMMARY\n\nStaff-level Web Engineer with 11+ years designing, building, and operating high-scale consumer and enterprise web platforms. Deep expertise across modern TypeScript full-stack (React / Next.js / Node.js), distributed systems, performance engineering (Core Web Vitals, edge compute), and developer platforms. Proven track record of owning multi-year architecture migrations, reducing p99 latency by 60–80%, cutting infrastructure costs by seven figures annually, and mentoring teams of 8–15 engineers. Comfortable operating at the intersection of product, infrastructure, and engineering excellence — the kind of engineer who raises the bar for an entire organization.\n\nCORE COMPETENCIES & TECHNICAL STACK\n\nFrontend Architecture:  React 19, Next.js 15 (App Router + RSC), TypeScript, Tailwind CSS v4, Zustand / TanStack Query, Web Components, Design Systems, Accessibility (WCAG 2.2 AA)\n\nBackend & APIs:  Node.js, NestJS / Express, GraphQL (Apollo / Yoga), REST, gRPC, tRPC, Event-Driven Architecture, WebSockets, Kafka, Redis\n\nData & Persistence:  PostgreSQL (advanced indexing, partitioning, CTEs), Prisma / Drizzle, MongoDB, Redis, Elasticsearch, vector stores\n\nCloud, Infra & DevOps:  AWS (EKS, Lambda, RDS, CloudFront, S3, SQS), Cloudflare Workers / Edge, Docker, Kubernetes, Terraform, GitHub Actions / CI-CD, Observability (OpenTelemetry, Datadog, Grafana)\n\nPerformance & Quality:  Core Web Vitals (LCP/INP/CLS), Bundle optimization, Streaming SSR, Edge caching strategies, Playwright / Jest / Vitest, Chaos engineering, Security (OAuth2/OIDC, CSP, supply-chain)\n\nLeadership & Process:  Technical roadmap ownership, System design, Mentorship & career development, Cross-org RFCs, Incident command, Engineering culture, Hiring (bar-raiser)\n\nPROFESSIONAL EXPERIENCE\n\nStaff Web Engineer  ·  Platform & Performance  ·  Jan 2022 – Present\n\nNexus Labs (Series D SaaS · 180M+ MAU product surface)  ·  San Francisco / Remote\n• Owned end-to-end architecture and delivery of the customer-facing web platform serving 180M monthly active users; led migration from legacy React SPA to Next.js 15 App Router + React Server Components, reducing median LCP from 2.8s → 1.1s and p75 INP from 310ms → 95ms across global traffic.\n• Designed and shipped a company-wide design system + component library (TypeScript + Storybook + automated visual regression) adopted by 42 internal product teams; reduced average JS bundle size 38% and cut new-feature UI development time by ~40%.\n• Architected edge-first rendering and caching strategy on Cloudflare Workers + AWS CloudFront that eliminated 65% of origin traffic and delivered $1.7M annual infrastructure savings while improving global TTFB by 52%.\n• Established performance budgets, Core Web Vitals SLOs, and automated regression gates in CI; drove organization-wide CWV pass rate from 61% → 94% and contributed to a measured +4.8% lift in conversion on key funnels.\n• Mentored and grew a team of 11 engineers (including 3 junior → mid promotions); ran technical interviews as bar-raiser and authored internal RFCs on observability, error budgets, and progressive enhancement.\n• Led incident response for three SEV-1 web outages; reduced mean-time-to-recovery from 47 min to under 9 min through improved runbooks, synthetic monitoring, and canary deployment practices.\n\nSenior Full-Stack Engineer  ·  Growth & Core Product  ·  Mar 2018 – Dec 2021\n\nOrbit Commerce (E-commerce Platform · Acquired 2021)  ·  Seattle\n• Led redesign of checkout and payments funnel (React + Node.js + PostgreSQL + Redis); reduced cart abandonment 22% and increased successful payment conversion 18%, contributing ~$14M incremental GMV annually at peak.\n• Built real-time inventory and order orchestration service handling 12k RPS at peak using Node.js, Kafka, and Redis streams; achieved 99.99% availability with automated failover and idempotent processing.\n• Migrated critical customer APIs from monolith to GraphQL federation layer; cut average API latency 45% and enabled product teams to ship features 2.3× faster via strongly-typed schemas and self-service resolvers.\n• Introduced comprehensive end-to-end testing (Playwright + contract tests) and CI quality gates that reduced production regression incidents by 70% within two quarters.\n\nFull-Stack Web Developer → Senior Web Developer  ·  Jun 2014 – Feb 2018\n\nBrightline Digital (Agency & Product Studio)  ·  London / Remote\n• Delivered 25+ production web applications and progressive web apps for Fortune 500 and high-growth startups using React, Node.js, and early Next.js; consistently ranked top performer for code quality and client satisfaction.\n• Architected and shipped a multi-tenant SaaS analytics dashboard used by 800+ enterprise accounts; implemented role-based access, real-time charts, and export pipelines that became a core revenue product.\n• Championed adoption of TypeScript, modern testing practices, and continuous delivery; trained 12 engineers on the new stack and established coding standards still in use years later.\n\nSELECTED QUANTIFIED IMPACT\n• Performance:  Multiple 50–80% reductions in LCP / INP / TTFB across products serving 100M+ users.\n• Cost:  $1.7M+ annual cloud savings through edge architecture and traffic elimination.\n• Revenue / Conversion:  Direct attribution to +4.8% conversion lift and ~$14M GMV impact on critical funnels.\n• Reliability:  99.99% availability targets met; MTTR reduced from 47 min → <9 min on major web incidents.\n• Scale of Ownership:  Platforms and systems used by 180M MAU; design system adopted by 42 teams; mentorship of 11+ engineers.\n\nEDUCATION & CONTINUOUS LEARNING\n\nBSc Computer Science (First Class Honours)  ·  2010 – 2014\n\nUniversity of Edinburgh  ·  Focus: Distributed Systems, Human-Computer Interaction, Algorithms\n\nContinuous:  Regular contributor to open-source (Next.js ecosystem, React performance tooling); internal tech talks on edge computing, RSC patterns, and observability; active participant in Web Performance Working Group discussions and industry RFCs.\n\nReferences and detailed project architecture diagrams available upon request  ·  Open to Staff / Principal / Distinguished Engineer opportunities",
  diego: "DIEGO A. HERRERA\n\nStaff Backend & Platform Engineer  ·  Open-Source PWA Architect  ·  Full-Stack Systems Specialist\n\nPROFESSIONAL SUMMARY\n\nStaff Backend & Platform Engineer with 11+ years building high-scale distributed systems, developer platforms, and free open-source multi-page Progressive Web Apps. Combines deep backend/platform expertise (Node.js, event-driven architectures, edge compute, observability) with elite full-stack and frontend mastery (React/Next.js, pure HTML multi-page PWAs, service workers, offline-first design). Proven creator of production-grade, zero-cost, fully open-sourced multi-page PWA products used by tens of thousands of developers and end-users. Specializes in shipping maintainable, standards-based HTML-first PWAs that install like native apps, work offline, and require zero ongoing infrastructure cost for the public. Raises the bar for both platform reliability and open-source craftsmanship.\n\nCORE COMPETENCIES & TECHNICAL STACK\n\nBackend & Platform Engineering:  Node.js, NestJS / Fastify, Event-Driven Architecture, Kafka / Redis Streams, gRPC, GraphQL Federation, tRPC, Domain-Driven Design, CQRS, Idempotency patterns, Rate limiting, Multi-tenant systems\n\nDistributed Systems & Reliability:  Service mesh concepts, Circuit breakers, Retry/backoff strategies, Distributed tracing (OpenTelemetry), Chaos engineering, SLOs / Error budgets, Incident command, High-availability design (99.99%+)\n\nCloud, Edge & Infrastructure:  AWS (EKS, Lambda, RDS, SQS, CloudFront, S3), Cloudflare Workers / Durable Objects / R2, Docker, Kubernetes, Terraform, GitHub Actions CI/CD, Zero-cost / serverless-first architectures\n\nOpen-Source Multi-Page PWA Specialist:  Pure HTML multi-page Progressive Web Apps, Service Workers (Workbox & custom), Offline-first strategies, App Manifest, Installability, Background Sync, Cache strategies, IndexedDB, Web App capabilities, Zero-build or minimal-build pipelines, Free public hosting patterns (GitHub Pages + Cloudflare)\n\nFrontend & Full-Stack (Retained Mastery):  React 19, Next.js 15 (App Router + RSC), TypeScript, vanilla JS/HTML/CSS excellence, Tailwind CSS, Design Systems, Core Web Vitals, Accessibility (WCAG 2.2), Streaming SSR, Edge rendering\n\nData & Persistence:  PostgreSQL (partitioning, advanced indexing, CTEs), Prisma / Drizzle, Redis, MongoDB, SQLite (for offline PWAs), Vector stores, Event sourcing\n\nLeadership & Open Source:  Technical roadmap ownership, Platform RFCs, Mentorship, Bar-raiser interviewing, Maintaining popular open-source repositories, Documentation excellence, Community building\n\nPROFESSIONAL EXPERIENCE\n\nStaff Backend & Platform Engineer  ·  Open-Source Platforms  ·  Jan 2022 – Present\n\nNexus Labs (Series D SaaS · 180M+ MAU)  ·  San Francisco / Remote\n• Owned core platform services powering 180M monthly active users: authentication, multi-tenant isolation, real-time event pipelines, and developer-facing APIs. Designed event-driven architecture on Kafka + Redis Streams achieving 99.99% availability and sub-50ms p99 internal latency.\n• Built and open-sourced a production-grade multi-page PWA framework and starter kit (pure HTML + progressive enhancement + service worker) used by 40k+ developers; zero runtime cost for public instances, fully installable, offline-capable, and SEO-friendly.\n• Architected edge-first backend patterns on Cloudflare Workers + Durable Objects that eliminated 65% of origin traffic and delivered $1.7M annual infrastructure savings while improving global response times by 52%.\n• Led migration of critical internal tools and public documentation portals to free, open-source multi-page PWAs (HTML-first, service-worker driven), removing recurring hosting costs and improving offline developer experience.\n• Established platform SLOs, distributed tracing (OpenTelemetry), and automated canary + progressive delivery; reduced MTTR on platform incidents from 47 min to under 9 min.\n• Mentored 11 engineers across backend, platform, and open-source contributions; served as bar-raiser and authored RFCs on zero-cost public product patterns and progressive web architecture.\n\nSenior Full-Stack / Platform Engineer  ·  Growth & Core Systems  ·  Mar 2018 – Dec 2021\n\nOrbit Commerce (E-commerce Platform · Acquired 2021)  ·  Seattle\n• Designed and operated real-time inventory and order orchestration services handling 12k RPS at peak (Node.js, Kafka, Redis, PostgreSQL) with full idempotency and automated failover — 99.99% availability.\n• Led GraphQL federation layer and multi-tenant API platform that reduced average latency 45% and enabled product teams to ship 2.3× faster via strongly-typed, self-service schemas.\n• Created internal multi-page PWA tooling and offline-capable admin interfaces used by operations and support teams; later open-sourced key components after acquisition.\n• Drove end-to-end testing, contract testing, and CI quality gates that cut production regression incidents by 70% within two quarters.\n\nFull-Stack Web Developer → Senior Web / Platform Developer  ·  Jun 2014 – Feb 2018\n\nBrightline Digital (Agency & Product Studio)  ·  London / Remote\n• Delivered 25+ production web applications and early Progressive Web Apps for Fortune 500 and startups; pioneered multi-page, progressively-enhanced patterns that later became the foundation of open-source work.\n• Built multi-tenant SaaS analytics platform (backend + real-time frontend) used by 800+ enterprise accounts; implemented RBAC, event pipelines, and export systems that became a core revenue product.\n• Championed TypeScript, modern testing, continuous delivery, and open documentation practices across the engineering organization.\n\nOPEN-SOURCE & FREE MULTI-PAGE PWA PRODUCTS\n• Creator & maintainer of multiple free, fully open-sourced multi-page Progressive Web Apps and starter kits focused on pure HTML + progressive enhancement. Products install on mobile/desktop, work offline, require zero paid infrastructure for public use, and are designed for long-term maintainability.\n• Flagship open-source multi-page PWA framework and templates: 40k+ developers, production installations, comprehensive documentation, automated testing, and community contributions. Emphasizes standards-based HTML, service workers, and zero-build or minimal-build workflows.\n• Specialized patterns: offline-first multi-page navigation, background sync, install prompts, cache-first + network strategies, accessibility-first markup, and free hosting recipes (GitHub Pages + Cloudflare Pages/Workers).\n• All public products released under permissive licenses with clear contribution guidelines, security policies, and long-term support commitments.\n\nSELECTED QUANTIFIED IMPACT\n• Platform Scale:  Services and systems supporting 180M MAU with 99.99% availability targets.\n• Cost & Efficiency:  $1.7M+ annual infrastructure savings via edge + zero-cost public product patterns.\n• Open Source Reach:  40k+ developers using free multi-page PWA tooling and templates.\n• Reliability:  MTTR reduced from 47 min → <9 min; regression incidents cut 70% through platform quality gates.\n• Multi-Skill Breadth:  Full previous frontend/full-stack mastery retained and actively applied alongside deep backend/platform ownership.\n\nEDUCATION & CONTINUOUS CONTRIBUTION\n\nBSc Computer Science (First Class Honours)  ·  2010 – 2014\n\nUniversity of Edinburgh  ·  Focus: Distributed Systems, Human-Computer Interaction, Algorithms\n\nContinuous:  Active open-source maintainer (multi-page PWA tooling, platform utilities), internal and public technical writing on edge architectures, progressive web standards, and zero-cost product design. Regular contributor to web platform discussions and RFCs.\n\nReferences, architecture diagrams, and live open-source repositories available upon request  ·  Open to Staff / Principal Backend, Platform, or Open-Source Product Engineering roles",
  amara: "AMARA S. OKONKWO\n\nPrincipal Product Designer · Interaction Systems · High-Craft Consumer Experiences\n\nSan Francisco Bay Area  |  amara.okonkwo@design.elite  |  +1 (415) 555-0677\n\nPortfolio: amara.design  ·  LinkedIn: linkedin.com/in/amaraokonkwo  ·  Dribbble: dribbble.com/amara\n\nPROFESSIONAL SUMMARY\n\nPrincipal Product Designer with 13+ years crafting the interaction systems and visual language of products used by hundreds of millions. Previously Principal at Airbnb and Staff at Instagram. Owns the complete product flows, the ‘flashier’ high-craft aesthetic users remember, and the game-feel / micro-interaction layer that turns functional software into something people love. Specializes in creative tools, real-time collaboration, and mobile-first experiences where delight and clarity must coexist. Known for raising the design bar across entire organizations while remaining deeply collaborative with engineering and product.\n\nCORE COMPETENCIES & TECHNICAL STACK\n\nInteraction & Systems Design: End-to-end flow design, Information architecture, Design systems at scale, Component libraries, Motion systems, Haptic design\n\nHigh-Craft Visual Design: Typography systems, Color & contrast for accessibility + delight, Iconography, Illustration direction, ‘Flashier’ consumer aesthetics that still feel premium\n\nGame Feel & Micro-interactions: Spring physics, Anticipation / follow-through, Feedback loops, Reward moments, Empty states that feel alive\n\nResearch & Validation: Usability testing, Preference testing, Diary studies, Accessibility audits (WCAG 2.2), Design QA with engineering\n\nTools & Collaboration: Figma (advanced), Prototyping (high-fidelity), Design tokens, Handoff excellence, Cross-functional partnership\n\nPROFESSIONAL EXPERIENCE\n\nPrincipal Product Designer · Core Experiences  ·  2022 – Present\n\nAirbnb · San Francisco\n• Owned the end-to-end design of major consumer surfaces used by hundreds of millions; led the redesign of key booking and host flows that increased conversion while measurably improving perceived quality and delight.\n• Established the motion and micro-interaction system that became the company standard for ‘premium feel’ across mobile and web; reduced design inconsistency by 70% across product teams.\n• Partnered tightly with engineering on complex real-time and multi-device experiences; created the design patterns for live collaboration that remain in production.\n• Mentored 9 designers; served as design bar-raiser for senior and principal hiring.\n\nStaff Product Designer · Creation & Reels  ·  2018 – 2022\n\nMeta (Instagram) · Menlo Park\n• Led the interaction and visual design of core creation tools and Reels surfaces; shipped features that drove double-digit increases in creation rate and time spent.\n• Designed the ‘flashier’, high-energy visual language and feedback systems that defined the modern Instagram creation experience.\n• Built and maintained the design system components for camera, editing, and sharing flows used by dozens of internal teams.\n• Drove accessibility improvements that brought critical flows to WCAG 2.2 AA while preserving the energetic brand expression.\n\nSenior Product Designer · Creative Tools  ·  2015 – 2018\n\nAdobe (Creative Cloud Mobile) · San Francisco\n• Designed mobile-first creative experiences for illustration and photo tools; focused on precision, speed, and the tactile feel of professional software on touch devices.\n\nEDUCATION\n\nM.F.A. Interaction Design  ·  California College of the Arts  ·  2015\n\nB.F.A. Graphic Design  ·  Rhode Island School of Design  ·  2012\n\nADDITIONAL\n\nWork featured in multiple design publications. Advisor to two early-stage creative tool startups. Strong advocate for design engineering collaboration.\n\nROLE EXPECTATIONS (GET THIS ALIGNMENT)\n\nThis role is expected to operate at the highest level of the field. Concrete ownership and success criteria:\n• Own the complete product flows, information architecture, and high-craft visual language.\n• Deliver the ‘flashier’ game-feel, micro-interactions, and motion system that make the product memorable.\n• Produce Figma systems, design tokens, and handoff packages that engineering can implement without ambiguity.\n• Run usability and preference testing in partnership with Product; iterate until clarity and delight coexist.\n• Raise the design bar so every screen feels intentional, accessible, and premium.",
  isabella: "ISABELLA F. MARCHAND\n\nStaff Audio & Music-Tech Engineer · Tone.js · Real-Time Audio Systems · Notation\n\nLos Angeles / San Francisco  |  isabella.marchand@audiotech.elite  |  +1 (323) 555-0522\n\nGitHub: github.com/ifmarchand  ·  Portfolio: isabella.audio  ·  LinkedIn: linkedin.com/in/isabellamarchand\n\nPROFESSIONAL SUMMARY\n\nStaff Audio and Music-Tech Engineer with 12+ years building the highest-fidelity real-time audio engines and notation systems in consumer and professional creative tools. Expert in Tone.js, Web Audio API, instrument voice design, MIDI, and the algorithmic correctness of music notation rendering. Previously Staff at Splice and Senior at Ableton-adjacent product teams. Owns the complete Tone.js engine, instrument voices, MIDI import/export, and the guarantee that what the user hears and sees is musically correct. Combines deep musical knowledge with production-grade software engineering.\n\nCORE COMPETENCIES & TECHNICAL STACK\n\nWeb Audio & Tone.js: Tone.js mastery, Web Audio API, AudioWorklet, real-time synthesis, sample-accurate scheduling, offline rendering, latency management\n\nMusic Technology: MIDI (file & real-time), Music notation algorithms, Staff rendering correctness, Tuning systems, Tempo maps, Quantization, Instrument voice design\n\nPerformance & Reliability: 60 fps audio + visual sync, memory management for large sample sets, cross-browser audio quirks, mobile audio constraints, iOS/Android audio session handling\n\nCreative Tooling: DAW-like interaction models, collaborative audio sessions, export pipelines (WAV, MIDI, MusicXML), accessibility for musicians\n\nDomain Knowledge: Classical & contemporary theory, orchestration basics, production workflows, instrument ranges and techniques\n\nPROFESSIONAL EXPERIENCE\n\nStaff Audio Engineer · Creative Platform  ·  2022 – Present\n\nSplice · Los Angeles / Remote\n• Owned the complete real-time audio engine (Tone.js + custom AudioWorklet layers) powering collaborative sample and loop creation tools used by millions of producers.\n• Designed and shipped high-quality instrument voices and sample-accurate playback systems; reduced perceived latency and improved musical feel scores in user testing by 31%.\n• Built the MIDI import/export and notation correctness layer that guarantees visual staff and playback stay in sync under complex tempo and time-signature changes.\n• Established audio performance budgets and automated regression tests for timing accuracy; eliminated an entire class of ‘drift’ bugs that previously affected long sessions.\n• Mentored 5 engineers on real-time audio best practices; created the internal audio systems handbook.\n\nSenior Music Technology Engineer  ·  2018 – 2022\n\nNative Instruments (via product collaboration) & earlier at Soundtrap (Spotify) · Berlin / Stockholm\n• Contributed to high-fidelity instrument modeling and real-time synthesis systems used in professional production environments.\n• At Soundtrap, owned the browser-based multi-track audio engine and collaborative session synchronization; shipped features used by education and professional users worldwide.\n• Designed notation and piano-roll rendering algorithms that remained correct under complex polyrhythms and tempo automation.\n\nAudio Software Engineer  ·  2014 – 2018\n\niZotope · Cambridge, MA\n• Built core audio processing and analysis modules for industry-standard mixing and mastering tools; focused on real-time performance and musical correctness.\n\nEDUCATION\n\nM.M. Music Technology  ·  New York University Steinhardt  ·  2014\n\nB.M. Composition & B.S. Computer Science  ·  University of Michigan  ·  2012\n\nADDITIONAL\n\nProfessional musician (piano & composition). Open-source contributions to Tone.js and related Web Audio libraries. Speaker at Web Audio Conference and AES.\n\nROLE EXPECTATIONS (GET THIS ALIGNMENT)\n\nThis role is expected to operate at the highest level of the field. Concrete ownership and success criteria:\n• Own the complete Tone.js engine, instrument voices, MIDI pipelines, and notation correctness guarantees.\n• Ensure sample-accurate timing and perfect audio–visual sync for MusicStaff and playback surfaces.\n• Deliver export paths (MIDI, MusicXML, audio) that remain musically correct under complex tempo and meter changes.\n• Partner with Mobile and Design on latency, feel, and accessibility for musicians.\n• Maintain automated regression tests for timing and notation so musical correctness never regresses.",
  jonas: "JONAS E. PARK\n\nStaff Quality Engineer · High-Assurance Testing · Cross-Device & Cryptographic Systems\n\nSan Francisco Bay Area  |  jonas.park@quality.elite  |  +1 (408) 555-0791\n\nGitHub: github.com/jepark-qa  ·  LinkedIn: linkedin.com/in/jonaspark  ·  Writing: quality.park.dev\n\nPROFESSIONAL SUMMARY\n\nStaff Quality Engineer with 11+ years building the testing systems and culture that keep complex, high-stakes products correct under real-world conditions. Expert in round-trip cryptographic verification, cross-device matrix testing, real-time systems validation, and the kind of rigorous exploratory testing that catches the bugs users would actually hit. Previously Staff at Stripe and Senior at Cloudflare. Owns the complete quality strategy for cipher correctness, multi-device behavior, and the confidence that what ships will not embarrass the team. Known for turning QA from a bottleneck into a force multiplier.\n\nCORE COMPETENCIES & TECHNICAL STACK\n\nTest Strategy & Architecture: Risk-based testing, Test pyramid mastery, Shift-left practices, Exploratory testing charters, Production validation, Chaos testing\n\nCryptographic & Algorithmic QA: Round-trip cipher tests, Known-answer tests, Differential testing, Property-based testing, Side-channel awareness in test design\n\nCross-Device & Platform: iOS / Android / Web matrix, Real-device farms, Emulator/simulator strategy, Network condition simulation, Audio & visual regression\n\nAutomation: Playwright, Detox / Maestro, Jest / Vitest, Custom test harnesses for real-time and cryptographic systems, CI integration\n\nProcess & Culture: Bug taxonomies, Severity frameworks, Quality metrics that matter, Mentorship of engineers in testing mindset\n\nPROFESSIONAL EXPERIENCE\n\nStaff Quality Engineer · Platform & Security Surfaces  ·  2021 – Present\n\nStripe · San Francisco\n• Owned quality strategy for high-stakes payment and cryptographic systems; designed the round-trip and differential testing suites that give the team confidence under adversarial and edge-case conditions.\n• Built cross-device and cross-browser validation systems that catch platform-specific failures before they reach production; reduced customer-facing defects in critical paths by 65%.\n• Established the property-based and fuzzing practices now used across multiple security-sensitive services.\n• Mentored 6 engineers in high-assurance testing techniques; created the internal quality playbook for cryptographic and real-time features.\n\nSenior Quality Engineer · Edge & Security Products  ·  2017 – 2021\n\nCloudflare · San Francisco / Austin\n• Led testing for multiple edge security and performance products; designed the multi-region and multi-device validation strategy used for global rollouts.\n• Built automated and exploratory testing systems for real-time and streaming features; caught multiple high-severity race conditions before launch.\n• Drove the adoption of continuous testing in CI that became the default for new product surfaces.\n\nQuality Engineer · Consumer Mobile  ·  2014 – 2017\n\nUber · San Francisco\n• Owned mobile quality for critical rider and driver experiences across a massive device matrix; reduced crash rates and improved release confidence during hypergrowth.\n\nEDUCATION\n\nB.S. Computer Science  ·  University of Texas at Austin  ·  2014\n\nADDITIONAL\n\nCertified in advanced exploratory testing methodologies. Frequent internal trainer on cryptographic testing techniques. Open-source contributor to Playwright and related testing tools.\n\nROLE EXPECTATIONS (GET THIS ALIGNMENT)\n\nThis role is expected to operate at the highest level of the field. Concrete ownership and success criteria:\n• Own round-trip cipher tests, known-answer suites, and differential verification for the Travis Cipher and related systems.\n• Design and execute the cross-device (iOS / Android / web) test matrix and real-device validation.\n• Build automated regression harnesses for real-time, audio, and cryptographic paths that run in CI.\n• Lead exploratory testing and severity triage so high-impact bugs never reach users.\n• Turn quality into a force multiplier: clear reports, fast feedback, and a culture where correctness is non-negotiable.",
};
function cvOf(id) { return CVS[id] || ""; }

const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Inter:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500;600&display=swap');

/* ── tokens: deep night navy · sunset gold · coral · teal · glass ── */
.gt-root{
  --night:#060917;--ink:#0B1026;--navy:#131A3C;--navy2:#1A2350;
  --panel:rgba(160,178,255,.055);--panel2:rgba(160,178,255,.095);--hair:rgba(190,205,255,.13);--hair2:rgba(190,205,255,.24);
  --text:#EEF0FA;--muted:#8F98BA;
  --gold:#F4B860;--gold2:#FFD98A;--coral:#F2785C;--teal:#4FD1C5;--violet:#9B8CE0;
  --signal:var(--gold);--gate:var(--coral);--cool:var(--teal);--green:#7FD6A8;
  --display:'Bricolage Grotesque','Space Grotesk',system-ui,sans-serif;
  --body:'Inter',system-ui,-apple-system,'Segoe UI',sans-serif;
  --mono:'IBM Plex Mono',ui-monospace,'SF Mono',Menlo,monospace;
  --ease:cubic-bezier(.2,.7,.2,1);
  --glass:linear-gradient(180deg,rgba(255,255,255,.06),rgba(255,255,255,.025));
  --lift:0 14px 34px -16px rgba(0,0,0,.7);
}
.gt-root,.gt-root *{box-sizing:border-box;}
.gt-root{display:flex;height:100vh;height:100dvh;min-height:520px;color:var(--text);font-family:var(--body);overflow:hidden;position:relative;
  background:
    radial-gradient(900px 520px at -6% -12%,rgba(244,184,96,.13),transparent 62%),
    radial-gradient(760px 520px at 108% 112%,rgba(242,120,92,.11),transparent 60%),
    radial-gradient(620px 420px at 64% -14%,rgba(79,209,197,.07),transparent 60%),
    linear-gradient(180deg,#0B1026 0%,#070B1D 100%);}
.gt-root button{font-family:inherit;cursor:pointer;}
.gt-root button:disabled{cursor:not-allowed;}
.gt-root :focus-visible{outline:2px solid var(--gold);outline-offset:2px;border-radius:8px;}
.gt-root input:focus-visible,.gt-root textarea:focus-visible{outline:none;}
.gt-root input[type=checkbox]:focus-visible{outline:2px solid var(--gold);}
.gt-root select{background-color:var(--navy);color:var(--text);}
.gt-root option{background:var(--navy);color:var(--text);}
.gt-root ::selection{background:rgba(244,184,96,.35);}
.gt-root ::-webkit-scrollbar{width:10px;height:10px;}
.gt-root ::-webkit-scrollbar-thumb{background:rgba(190,205,255,.16);border-radius:999px;border:3px solid transparent;background-clip:padding-box;}
.gt-root ::-webkit-scrollbar-thumb:hover{background:rgba(190,205,255,.3);background-clip:padding-box;border:3px solid transparent;}
.gt-root kbd{font-family:var(--mono);font-size:10px;color:var(--muted);background:rgba(190,205,255,.09);border:1px solid var(--hair);border-bottom-width:2px;border-radius:5px;padding:1px 5px;line-height:1.5;}
.gt-root.app{animation:studioIn .5s var(--ease) both;}
@keyframes studioIn{from{opacity:0;}to{opacity:1;}}
.loading{margin:auto;display:flex;flex-direction:column;align-items:center;gap:14px;color:var(--muted);font-family:var(--mono);font-size:11px;letter-spacing:.14em;text-transform:uppercase;}

/* ── brand ── */
.mark{flex:none;display:block;filter:drop-shadow(0 6px 14px rgba(242,120,92,.28));}
.wordmark{display:flex;align-items:center;gap:11px;text-align:left;}
.wm-top{font-family:var(--display);font-weight:700;letter-spacing:-.022em;line-height:1.05;color:var(--text);white-space:nowrap;}
.wm-accent{background:linear-gradient(92deg,var(--gold2),var(--gold) 45%,var(--coral));-webkit-background-clip:text;background-clip:text;color:transparent;}
.wm-sub{font-family:var(--mono);font-size:9.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);margin-top:4px;}
.avatar{flex:none;display:block;border-radius:31%;}
.avatar.ringed{box-shadow:0 0 0 1px color-mix(in srgb,var(--a) 45%,transparent),0 8px 22px -8px color-mix(in srgb,var(--a) 70%,transparent);}

/* ── landing screen ── */
.hero{position:relative;flex:1;min-width:0;overflow:hidden;isolation:isolate;}
.hero-sky{position:absolute;inset:0;z-index:-1;pointer-events:none;overflow:hidden;background:#050817;}
.sky-grad{position:absolute;inset:0;background:linear-gradient(180deg,#050817 0%,#0A0F2E 22%,#19154C 40%,#44215F 54%,#93375F 64%,#E0654F 72%,#F4A657 79%,#FFD98A 86%,#FFD98A 100%);background-size:100% 128%;background-position:50% 0%;animation:skyDrift 18s ease-in-out infinite alternate;}
@keyframes skyDrift{from{background-position:50% 0%;}to{background-position:50% 100%;}}
.sky-stars{position:absolute;inset:0 0 45% 0;opacity:.75;animation:twinkle 5s ease-in-out infinite alternate;
  background-image:radial-gradient(1.4px 1.4px at 8% 18%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 19% 46%,#cfe 50%,transparent 51%),radial-gradient(1.6px 1.6px at 31% 12%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 44% 30%,#fff 50%,transparent 51%),radial-gradient(1.3px 1.3px at 57% 9%,#ffe 50%,transparent 51%),radial-gradient(1px 1px at 66% 38%,#fff 50%,transparent 51%),radial-gradient(1.5px 1.5px at 78% 16%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 88% 44%,#cfe 50%,transparent 51%),radial-gradient(1.2px 1.2px at 94% 8%,#fff 50%,transparent 51%),radial-gradient(1px 1px at 4% 58%,#fff 50%,transparent 51%),radial-gradient(1.1px 1.1px at 37% 60%,#ffe 50%,transparent 51%),radial-gradient(1px 1px at 72% 62%,#fff 50%,transparent 51%);}
@keyframes twinkle{from{opacity:.45;}to{opacity:.9;}}
.sky-glow{position:absolute;border-radius:50%;filter:blur(70px);opacity:.5;}
.sky-glow.g1{width:44vw;height:44vw;left:-12vw;top:18%;background:rgba(79,209,197,.34);animation:drift1 21s ease-in-out infinite alternate;}
.sky-glow.g2{width:40vw;height:40vw;right:-10vw;top:6%;background:rgba(155,140,224,.32);animation:drift2 26s ease-in-out infinite alternate;}
@keyframes drift1{to{transform:translate(9vw,-6vh) scale(1.12);}}
@keyframes drift2{to{transform:translate(-8vw,8vh) scale(.92);}}
.sky-sun{position:absolute;left:76%;bottom:17vh;width:min(54vh,34vw);aspect-ratio:1;border-radius:50%;transform:translateX(-50%);
  background:radial-gradient(circle,#FFF4CF 0%,#FFDF98 24%,#F7BE68 44%,rgba(244,150,92,.72) 58%,rgba(240,128,96,.28) 66%,rgba(240,128,96,0) 73%);
  box-shadow:0 0 120px 40px rgba(244,184,96,.3);animation:sunBreathe 9s ease-in-out infinite alternate;}
@keyframes sunBreathe{from{transform:translateX(-50%) translateY(10px) scale(.97);}to{transform:translateX(-50%) translateY(-8px) scale(1.03);}}
.sky-ridge{position:absolute;left:0;right:0;bottom:0;width:100%;height:36vh;min-height:190px;display:block;}
.ridge-trace{stroke-opacity:.5;}
.ridge-signal{stroke-dasharray:5 95;stroke-dashoffset:100;animation:signal 7s linear infinite;filter:drop-shadow(0 0 6px #FFD98A);}
@keyframes signal{to{stroke-dashoffset:0;}}
.ridge-node{position:absolute;width:9px;height:9px;border-radius:50%;background:var(--teal);box-shadow:0 0 0 4px rgba(79,209,197,.22),0 0 16px 2px rgba(79,209,197,.8);animation:nodePulse 2.8s ease-in-out infinite;}
.ridge-node.n1{left:22.08%;bottom:calc(max(36vh,190px) * .45);margin:-4px;}
.ridge-node.n2{left:55%;bottom:calc(max(36vh,190px) * .475);margin:-4px;animation-delay:.9s;}
.ridge-node.n3{left:89.17%;bottom:calc(max(36vh,190px) * .3625);margin:-4px;animation-delay:1.7s;}
@keyframes nodePulse{0%,100%{transform:scale(1);opacity:.85;}50%{transform:scale(1.35);opacity:1;}}
.hero-inner{position:relative;height:100%;overflow-y:auto;overflow-x:hidden;display:flex;flex-direction:column;padding:34px 22px 30px;}
.hero-body{margin:auto;width:100%;max-width:1180px;display:flex;flex-direction:column;align-items:flex-start;text-align:left;}
.hero-body>*{animation:rise .8s var(--ease) both;}
.hero-body>*:nth-child(2){animation-delay:.08s;}.hero-body>*:nth-child(3){animation-delay:.16s;}.hero-body>*:nth-child(4){animation-delay:.24s;}.hero-body>*:nth-child(5){animation-delay:.32s;}.hero-body>*:nth-child(6){animation-delay:.42s;}
@keyframes rise{from{opacity:0;transform:translateY(18px);}to{opacity:1;transform:none;}}
.hero-brand{margin-bottom:clamp(22px,5vh,52px);}
.hero-h1{font-family:var(--display);font-weight:800;font-size:clamp(38px,6.6vw,96px);line-height:.96;letter-spacing:-.04em;margin:0;max-width:11ch;text-wrap:balance;text-shadow:0 2px 40px rgba(5,8,23,.55);}
.hero-h1 .grad{display:block;background:linear-gradient(96deg,#FFE7AE 0%,var(--gold) 34%,var(--coral) 68%,#E86A8F 100%);-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none;padding-bottom:.08em;}
.hero-p{font-size:clamp(15px,1.7vw,18.5px);line-height:1.55;color:#D6DAF0;max-width:44ch;margin:20px 0 0;text-wrap:pretty;text-shadow:0 1px 18px rgba(5,8,23,.8);}
.hero-cta{margin-top:28px;display:inline-flex;align-items:center;gap:11px;font-family:var(--display);font-weight:700;font-size:17px;letter-spacing:-.01em;color:#1D1206;border:none;border-radius:999px;padding:16px 28px 16px 30px;
  background:linear-gradient(180deg,#FFE7AE,var(--gold) 55%,#EE9A4B);box-shadow:0 1px 0 rgba(255,255,255,.7) inset,0 18px 44px -12px rgba(244,150,70,.85),0 0 0 6px rgba(255,217,138,.14);transition:transform .2s var(--ease),box-shadow .2s var(--ease);}
.hero-cta svg{transition:transform .2s var(--ease);}
.hero-cta:hover{transform:translateY(-2px) scale(1.02);box-shadow:0 1px 0 rgba(255,255,255,.7) inset,0 24px 54px -12px rgba(244,150,70,1),0 0 0 9px rgba(255,217,138,.18);}
.hero-cta:hover svg{transform:translateX(4px);}
.hero-cta:active{transform:translateY(0) scale(.99);}
.hero-meta{display:flex;flex-wrap:wrap;justify-content:flex-start;align-items:center;gap:8px 12px;margin-top:18px;font-family:var(--mono);font-size:11px;letter-spacing:.06em;color:#C9CEE8;text-shadow:0 1px 12px rgba(5,8,23,.9);}
.hero-meta b{color:#fff;font-weight:600;}
.dotsep{width:3px;height:3px;border-radius:50%;background:currentColor;opacity:.6;}
.hero-roster{display:flex;flex-wrap:wrap;justify-content:flex-start;gap:10px 10px;margin-top:clamp(26px,6vh,58px);}
.float-card{display:flex;align-items:center;gap:10px;padding:8px 15px 8px 8px;border-radius:17px;text-align:left;
  background:linear-gradient(180deg,rgba(13,18,48,.62),rgba(9,13,36,.5));border:1px solid color-mix(in srgb,var(--a) 34%,rgba(190,205,255,.16));
  -webkit-backdrop-filter:blur(14px) saturate(150%);backdrop-filter:blur(14px) saturate(150%);box-shadow:0 12px 30px -14px rgba(0,0,0,.8),inset 0 1px 0 rgba(255,255,255,.08);
  animation:bob 6.5s ease-in-out var(--d) infinite alternate;}
@keyframes bob{from{transform:translateY(5px) rotate(calc(var(--r) * -1));}to{transform:translateY(-7px) rotate(var(--r));}}
.fc-name{font-family:var(--display);font-weight:700;font-size:14px;letter-spacing:-.01em;line-height:1.15;}
.fc-role{font-size:11px;color:color-mix(in srgb,var(--a) 62%,#DDE2F7);margin-top:1px;white-space:nowrap;}

/* ── glass sidebar ── */
.side{width:292px;flex:none;display:flex;flex-direction:column;border-right:1px solid var(--hair);min-height:0;
  background:linear-gradient(180deg,rgba(22,30,68,.62),rgba(9,13,32,.66));-webkit-backdrop-filter:blur(22px) saturate(150%);backdrop-filter:blur(22px) saturate(150%);
  box-shadow:inset -1px 0 0 rgba(255,255,255,.03);transition:width .28s var(--ease);}
.side-top{display:flex;align-items:center;gap:8px;padding:16px 14px 12px 16px;}
.brand-btn{flex:1;min-width:0;background:none;border:none;padding:0;color:inherit;border-radius:12px;}
.collapse-btn{flex:none;width:28px;height:28px;display:grid;place-items:center;color:var(--muted);background:var(--panel);border:1px solid var(--hair);border-radius:9px;transition:color .15s,border-color .15s,background .15s;}
.collapse-btn:hover{color:var(--text);border-color:var(--hair2);background:var(--panel2);}
.proj{margin:0 14px 10px;padding:10px 10px 10px;border:1px solid var(--hair);border-radius:13px;background:var(--glass);box-shadow:inset 0 1px 0 rgba(255,255,255,.05);}
.proj-h{font-family:var(--mono);font-size:9.5px;letter-spacing:.18em;text-transform:uppercase;color:var(--gold);margin-bottom:7px;}
.proj-row{display:flex;gap:5px;}
.proj-row select{flex:1;min-width:0;border:1px solid var(--hair);border-radius:8px;padding:7px 7px;font-family:inherit;font-size:12.5px;font-weight:500;outline:none;}
.proj-btn{flex:none;font-size:11px;color:var(--muted);background:transparent;border:1px solid var(--hair);border-radius:8px;padding:5px 8px;transition:color .15s,border-color .15s;}
.proj-btn:hover:not(:disabled){color:var(--gold);border-color:var(--gold);}
.proj-btn:disabled,.exp:disabled{opacity:.4;}
.proj-mini{display:none;width:40px;height:40px;margin:0 auto;font-family:var(--display);font-weight:700;font-size:13px;color:var(--gold);background:var(--glass);border:1px solid var(--hair);border-radius:12px;}
.kbar{display:flex;align-items:center;gap:9px;margin:0 14px 8px;padding:7px 11px;color:var(--muted);font-size:12.5px;background:rgba(6,9,23,.42);border:1px solid var(--hair);border-radius:11px;transition:border-color .15s,color .15s;}
.kbar span{flex:1;text-align:left;}
.kbar:hover{border-color:var(--hair2);color:var(--text);}
.nav{position:relative;display:flex;flex-direction:column;gap:2px;padding:0 10px 10px;}
.nav-glider{position:absolute;left:10px;right:10px;top:0;height:38px;border-radius:11px;pointer-events:none;
  background:linear-gradient(90deg,rgba(244,184,96,.2),rgba(242,120,92,.07));border:1px solid rgba(244,184,96,.34);box-shadow:inset 3px 0 0 var(--gold),0 8px 22px -14px rgba(244,184,96,.9);transition:transform .34s cubic-bezier(.3,1.25,.5,1);}
.nav-item{position:relative;display:flex;align-items:center;gap:11px;height:38px;padding:0 11px 0 13px;text-align:left;color:var(--muted);font-size:13.5px;font-weight:500;background:none;border:none;border-radius:11px;transition:color .15s,background .15s;}
.nav-item:hover{color:var(--text);background:rgba(190,205,255,.05);}
.nav-item.on{color:var(--text);background:none;}
.nav-item.on .nav-ico{color:var(--gold);}
.nav-ico{flex:none;display:block;}
.nav-label{flex:1;white-space:nowrap;}
.nav-badge{font-family:var(--mono);font-size:10px;color:var(--muted);background:rgba(190,205,255,.08);border:1px solid var(--hair);border-radius:999px;padding:1px 7px;}
.nav-badge.hot{color:#200B05;background:var(--coral);border-color:var(--coral);font-weight:600;box-shadow:0 0 14px -2px var(--coral);}
.nav-pend{font-family:var(--mono);font-size:10px;color:var(--teal);border:1px solid rgba(79,209,197,.4);border-radius:999px;padding:1px 6px;}
.toggles{display:flex;gap:6px;padding:0 14px 6px;}
.auto{flex:1;min-width:0;display:flex;align-items:center;gap:8px;margin:0;padding:7px 9px;border:1px solid var(--hair);border-radius:11px;background:var(--panel);font-size:12.5px;user-select:none;cursor:pointer;transition:border-color .15s;}
.auto:hover{border-color:var(--hair2);}
.auto input{accent-color:var(--gold);width:15px;height:15px;}
.auto em{display:block;color:var(--muted);font-style:normal;font-size:9.5px;font-family:var(--mono);white-space:nowrap;}
.roster{flex:1;min-height:0;overflow-y:auto;padding:4px 10px 10px;}
.pod-group{margin-bottom:10px;}
.pod-name{font-family:var(--mono);font-size:9.5px;letter-spacing:.18em;text-transform:uppercase;color:var(--muted);padding:5px 8px;}
.emp{display:flex;align-items:center;gap:10px;width:100%;text-align:left;border:1px solid transparent;background:transparent;color:var(--text);border-radius:12px;padding:6px 8px 6px 6px;margin-bottom:2px;transition:background .15s,border-color .15s,transform .18s var(--ease);}
.emp:hover{background:rgba(190,205,255,.055);transform:translateX(2px);}
.emp.on{background:linear-gradient(90deg,color-mix(in srgb,var(--a) 16%,transparent),transparent 85%);border-color:color-mix(in srgb,var(--a) 38%,transparent);}
.emp.picked{background:color-mix(in srgb,var(--a) 12%,transparent);border-color:color-mix(in srgb,var(--a) 55%,transparent);}
.emp-av{position:relative;flex:none;display:block;}
.pick-tick{position:absolute;right:-4px;bottom:-4px;width:15px;height:15px;border-radius:50%;background:var(--a);border:2px solid var(--ink);}
.pick-tick::after{content:"";position:absolute;left:3.4px;top:1.4px;width:3px;height:6px;border:solid #0B1026;border-width:0 1.8px 1.8px 0;transform:rotate(45deg);}
.av-dot{position:absolute;right:-3px;top:-3px;width:10px;height:10px;border-radius:50%;background:var(--coral);border:2px solid var(--ink);box-shadow:0 0 8px var(--coral);}
.av-busy{position:absolute;inset:-4px;border-radius:38%;border:2px solid transparent;border-top-color:var(--a);animation:spin .8s linear infinite;}
.emp-main{flex:1;min-width:0;}
.emp-name{display:block;font-family:var(--display);font-weight:600;font-size:13.5px;letter-spacing:-.005em;}
.emp-role{display:block;font-size:10.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.badge{font-family:var(--mono);font-size:10px;color:var(--muted);background:rgba(190,205,255,.07);border:1px solid var(--hair);border-radius:999px;padding:1px 7px;}
.badge.hot{color:#0B1026;background:var(--a);border-color:var(--a);font-weight:600;}
.mini-busy{width:14px;height:14px;border-radius:50%;border:2px solid var(--hair);border-top-color:var(--a);animation:spin .7s linear infinite;}
@keyframes spin{to{transform:rotate(360deg);}}
.safety{border-top:1px solid var(--hair);padding:11px 14px 13px;}
.safety-row{display:flex;gap:6px;}
.exp{width:100%;font-size:12px;color:var(--text);background:var(--panel);border:1px solid var(--hair);border-radius:9px;padding:9px 0;transition:color .15s,border-color .15s,background .15s;}
.exp:hover:not(:disabled){border-color:var(--teal);color:var(--teal);background:rgba(79,209,197,.07);}
.exp.sync{margin-top:6px;}
.safety-note{font-size:10px;color:var(--muted);margin-top:8px;line-height:1.45;font-family:var(--mono);}
.nudge{font-size:11px;color:var(--gold2);background:rgba(244,184,96,.08);border:1px solid rgba(244,184,96,.32);border-radius:9px;padding:7px 9px;margin-bottom:8px;line-height:1.4;}

/* collapsed sidebar: icons and avatars only */
.nav-min .side{width:76px;}
.nav-min .side-top{flex-direction:column;padding:14px 0 10px;gap:10px;}
.nav-min .brand-btn{flex:none;}
.nav-min .proj{margin:0 0 10px;padding:0;border:none;background:none;box-shadow:none;}
.nav-min .proj-h,.nav-min .proj-row{display:none;}
.nav-min .proj-mini{display:block;}
.nav-min .kbar{margin:0 auto 10px;width:40px;height:40px;padding:0;justify-content:center;border-radius:12px;}
.nav-min .kbar span,.nav-min .kbar kbd,.nav-min .nav-label,.nav-min .toggles,.nav-min .pod-name,.nav-min .emp-main,.nav-min .emp .badge,.nav-min .safety{display:none;}
.nav-min .nav{padding:0 18px 10px;}
.nav-min .nav-glider{left:18px;right:18px;}
.nav-min .nav-item{padding:0;justify-content:center;}
.nav-min .nav-badge,.nav-min .nav-pend{position:absolute;top:1px;right:-6px;padding:0 5px;font-size:9px;line-height:15px;}
.nav-min .nav-pend{top:auto;bottom:1px;}
.nav-min .nav-badge:not(.hot){display:none;}
.nav-min .roster{padding:4px 0 10px;}
.nav-min .pod-group{margin:0 16px 8px;padding-top:8px;border-top:1px solid var(--hair);}
.nav-min .emp{justify-content:center;padding:5px 0;}
.nav-min .emp:hover{transform:none;}
.nav-min .emp .mini-busy{position:absolute;margin:26px 0 0 26px;}

/* ── main ── */
.main{flex:1;display:flex;flex-direction:column;min-width:0;min-height:0;position:relative;}
.m-top,.m-rail,.m-tabs{display:none;}
.view{flex:1;min-height:0;display:flex;flex-direction:column;animation:viewIn .34s var(--ease) both;}
@keyframes viewIn{from{opacity:0;transform:translateY(10px);}to{opacity:1;transform:none;}}
.note-bar{display:flex;align-items:center;gap:10px;background:linear-gradient(90deg,rgba(79,209,197,.14),rgba(79,209,197,.05));border-bottom:1px solid rgba(79,209,197,.28);color:#A9EFE6;font-size:12px;padding:8px 18px;animation:noteIn .3s var(--ease) both;}
@keyframes noteIn{from{opacity:0;transform:translateY(-6px);}to{opacity:1;transform:none;}}
.note-bar span{flex:1;}
.note-bar .note-x{background:none;border:none;color:inherit;font-size:17px;line-height:1;padding:0 4px;}
.note-acts{display:flex;gap:6px;flex:none;flex-wrap:wrap;}
.note-act{font-size:11.5px;font-weight:600;color:#0B1026;background:var(--teal);border:1px solid var(--teal);border-radius:8px;padding:5px 11px;transition:filter .15s,transform .15s var(--ease);}
.note-act+.note-act{background:transparent;color:#A9EFE6;border-color:rgba(79,209,197,.5);}
.note-act:hover{filter:brightness(1.1);transform:translateY(-1px);}
.xgrp{display:inline-flex;flex:none;align-items:stretch;}
.xgrp>button:first-child{border-top-right-radius:0;border-bottom-right-radius:0;}
.xgrp>.cp{border-top-left-radius:0;border-bottom-left-radius:0;margin-left:-1px;padding-left:9px;padding-right:9px;display:inline-flex;align-items:center;justify-content:center;}
.exp-grp{flex:1;min-width:0;}
.exp-grp>.exp:first-child{flex:1;min-width:0;}
.exp.cp{width:auto;flex:none;}
.safety-row>*{flex:1 1 0;min-width:0;}
.xgrp>button:hover:not(:disabled){transform:none;}
.fld textarea.view-text{font-family:var(--mono);font-size:11.5px;line-height:1.45;resize:vertical;}
.head{display:flex;align-items:center;gap:14px;padding:14px 22px;border-bottom:1px solid var(--hair);position:relative;
  background:linear-gradient(180deg,rgba(26,35,80,.5),rgba(11,16,38,.22));-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);}
.head::after{content:"";position:absolute;left:22px;right:22px;bottom:-1px;height:1px;background:linear-gradient(90deg,var(--a),transparent 46%);opacity:.75;}
.head-left{flex:none;min-width:0;}
.head-name{font-family:var(--display);font-weight:700;font-size:20px;letter-spacing:-.02em;line-height:1.15;}
.head-role{font-size:12px;color:var(--muted);margin-top:1px;}
.head-role span{color:var(--a);}
.head-owns{flex:1;min-width:0;font-size:11.5px;color:var(--muted);border-left:1px solid var(--hair);padding-left:15px;line-height:1.4;}
.head-owns span{display:block;font-family:var(--mono);font-size:9px;letter-spacing:.16em;text-transform:uppercase;color:var(--a);margin-bottom:2px;}
.clear{flex:none;font-size:11.5px;color:var(--muted);background:rgba(190,205,255,.04);border:1px solid var(--hair);border-radius:9px;padding:7px 12px;transition:color .15s,border-color .15s,background .15s,transform .15s var(--ease);}
.clear:hover:not(:disabled){color:var(--text);border-color:var(--hair2);transform:translateY(-1px);}
.clear:disabled{opacity:.4;}
.go-exp{color:var(--green)!important;border-color:rgba(127,214,168,.4)!important;}
.go-exp:hover{background:rgba(127,214,168,.09)!important;}
.chair-sel{margin-left:auto;display:flex;align-items:center;gap:8px;font-size:11px;color:var(--muted);}
.chair-sel span{font-family:var(--mono);letter-spacing:.12em;text-transform:uppercase;font-size:9px;}
.chair-sel select{border:1px solid var(--hair);border-radius:9px;padding:7px 9px;font-family:inherit;font-size:12px;outline:none;}
.scroll{flex:1;min-height:0;overflow-y:auto;padding:22px 22px 10px;animation:fadeIn .26s ease both;}
@keyframes fadeIn{from{opacity:0;}to{opacity:1;}}
.empty{max-width:540px;margin:6vh auto 0;text-align:center;color:var(--muted);}
.empty-av{display:flex;justify-content:center;margin-bottom:16px;}
.empty-name{font-family:var(--display);font-weight:700;font-size:23px;letter-spacing:-.02em;color:var(--text);}
.empty-role{font-size:12.5px;margin-top:3px;}
.empty p{font-size:13.5px;line-height:1.6;margin:14px 0 18px;}
.empty b{color:var(--text);}
.starter-row{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;}
.starter{font-size:12.5px;color:var(--text);background:var(--glass);border:1px solid var(--hair);border-radius:999px;padding:8px 14px;transition:color .15s,border-color .15s,transform .18s var(--ease),box-shadow .18s;}
.starter:hover{border-color:var(--gold);color:var(--gold2);transform:translateY(-2px);box-shadow:0 10px 22px -14px rgba(244,184,96,.9);}

/* chat */
.row{display:flex;gap:10px;margin-bottom:14px;animation:msgIn .28s var(--ease) both;}
@keyframes msgIn{from{opacity:0;transform:translateY(8px);}to{opacity:1;transform:none;}}
.row.right{justify-content:flex-end;}.row.left{justify-content:flex-start;align-items:flex-start;}
.row-av{flex:none;margin-top:2px;}
.bubble{max-width:74%;padding:12px 15px;border-radius:16px;font-size:14px;line-height:1.62;white-space:pre-wrap;word-wrap:break-word;overflow-wrap:anywhere;}
.bubble.you{background:linear-gradient(160deg,#FFDE9C,var(--gold) 55%,#EFA052);color:#22160A;border-bottom-right-radius:6px;font-weight:500;box-shadow:0 12px 26px -16px rgba(244,184,96,.9);}
.bubble.emp-b{background:var(--glass);border:1px solid var(--hair);border-top-left-radius:6px;box-shadow:inset 0 1px 0 rgba(255,255,255,.05),inset 3px 0 0 color-mix(in srgb,var(--a) 85%,transparent);}
.bubble.emp-b.err{box-shadow:inset 3px 0 0 var(--coral);color:var(--muted);font-style:italic;}
.who{font-family:var(--mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--a);margin-bottom:5px;}
.err-who{color:var(--coral)!important;}
.typing{min-width:min(280px,60vw);}
.shim{display:block;height:9px;border-radius:6px;margin-top:8px;background:linear-gradient(90deg,rgba(190,205,255,.08) 0%,color-mix(in srgb,var(--a,#8F98BA) 55%,transparent) 45%,rgba(190,205,255,.08) 90%);background-size:220% 100%;animation:shimmer 1.5s ease-in-out infinite;}
.shim:nth-of-type(1){width:92%;}.shim:nth-of-type(2){width:74%;animation-delay:.14s;}.shim:nth-of-type(3){width:46%;animation-delay:.28s;}
.who + .shim{margin-top:3px;}
@keyframes shimmer{from{background-position:120% 0;}to{background-position:-100% 0;}}
.pending{display:flex;gap:5px;align-items:center;}
.pending .dot{width:7px;height:7px;border-radius:50%;background:var(--a,var(--muted));opacity:.5;animation:blink 1.2s infinite;}
.dot:nth-child(2){animation-delay:.2s;}.dot:nth-child(3){animation-delay:.4s;}
@keyframes blink{0%,60%,100%{opacity:.3;}30%{opacity:1;}}
.msg-actions{margin-top:9px;display:flex;gap:7px;}
.mini-act{font-size:11px;color:var(--muted);background:transparent;border:1px solid var(--hair);border-radius:8px;padding:5px 10px;transition:color .15s,border-color .15s,background .15s;}
.mini-act:hover{color:var(--green);border-color:var(--green);background:rgba(127,214,168,.08);}
.relay-out{margin-top:11px;padding-top:10px;border-top:1px dashed color-mix(in srgb,var(--a) 35%,var(--hair));}
.ro-line{font-size:12px;}.ro-arrow{color:var(--a);margin-right:5px;}.ro-line b{color:var(--a);}
.relay-out.done .ro-line{color:var(--muted);}
.ro-brief{font-size:12px;color:var(--muted);margin-top:5px;line-height:1.5;}
.ro-brief b{color:var(--text);font-weight:600;}
.ro-btn{margin-top:9px;font-size:12px;font-weight:600;color:#0B1026;background:var(--a);border:none;border-radius:9px;padding:7px 13px;transition:filter .15s,transform .15s var(--ease);}
.ro-btn:hover:not(:disabled){filter:brightness(1.1);transform:translateY(-1px);}
.ro-btn.retry{background:var(--coral);color:#200B05;margin-top:10px;}
.ro-btn:disabled{opacity:.4;}
.take-body.err .ro-btn.retry{display:block;margin-top:8px;font-size:11.5px;padding:6px 11px;}
.relay-in{display:flex;align-items:center;gap:9px;justify-content:center;margin:4px auto 14px;max-width:82%;font-family:var(--mono);font-size:11px;color:var(--teal);background:rgba(79,209,197,.07);border:1px dashed rgba(79,209,197,.38);border-radius:999px;padding:7px 14px;text-align:center;line-height:1.4;animation:msgIn .28s var(--ease) both;}
.relay-in.bc{color:var(--gold);background:rgba(244,184,96,.07);border-color:rgba(244,184,96,.38);}
.relay-in.bc .ri-dot{background:var(--gold);}
.ri-dot{width:6px;height:6px;border-radius:50%;background:var(--teal);flex:none;}
.elsewhere{text-align:center;font-size:11.5px;color:var(--muted);font-style:italic;margin:2px 0 12px;}
.composer{display:flex;gap:10px;padding:13px 22px 17px;border-top:1px solid var(--hair);align-items:flex-end;background:linear-gradient(180deg,rgba(11,16,38,.2),rgba(6,9,23,.5));-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);}
.composer textarea{flex:1;resize:none;max-height:160px;background:rgba(6,9,23,.5);color:var(--text);border:1px solid var(--hair);border-radius:14px;padding:12px 15px;font-family:inherit;font-size:14px;line-height:1.5;outline:none;transition:border-color .15s,box-shadow .15s;}
.composer textarea::placeholder,.fld input::placeholder,.fld textarea::placeholder,.rec-search::placeholder,.pal-in input::placeholder{color:#6F789B;}
.composer textarea:focus{border-color:var(--gold);box-shadow:0 0 0 4px rgba(244,184,96,.13);}
.composer textarea:disabled{opacity:.5;}
.send{flex:none;font-family:var(--display);font-weight:700;font-size:14.5px;color:#22160A;border:none;border-radius:14px;padding:12px 22px;background:linear-gradient(180deg,#FFE0A0,var(--gold) 60%,#EFA052);box-shadow:0 12px 26px -14px rgba(244,184,96,1),inset 0 1px 0 rgba(255,255,255,.6);transition:transform .16s var(--ease),filter .16s;}
.send:disabled{opacity:.38;box-shadow:none;}
.send:not(:disabled):hover{filter:brightness(1.06);transform:translateY(-2px);}

/* lists and cards */
.filters{display:flex;gap:7px;flex-wrap:wrap;margin-bottom:16px;}
.filter{font-size:12px;color:var(--muted);background:var(--panel);border:1px solid var(--hair);border-radius:999px;padding:6px 13px;transition:color .15s,border-color .15s,background .15s;}
.filter:hover{color:var(--text);border-color:var(--hair2);}
.filter.on{color:#06231F;background:var(--teal);border-color:var(--teal);font-weight:600;}
.filter.green.on{color:#082016;background:var(--green);border-color:var(--green);}
.inbox-card,.led-card,.take{border:1px solid var(--hair);border-radius:15px;background:var(--glass);padding:14px 16px;margin-bottom:10px;position:relative;
  box-shadow:inset 0 1px 0 rgba(255,255,255,.05),inset 3px 0 0 color-mix(in srgb,var(--a) 80%,transparent);transition:transform .2s var(--ease),box-shadow .2s var(--ease),border-color .2s;}
.inbox-card:hover,.led-card:hover,.take:hover,.set-card:hover{transform:translateY(-2px);border-color:var(--hair2);box-shadow:inset 0 1px 0 rgba(255,255,255,.07),inset 3px 0 0 var(--a),var(--lift);}
.inbox-card.unread{background:linear-gradient(180deg,color-mix(in srgb,var(--a) 11%,transparent),color-mix(in srgb,var(--a) 4%,transparent));border-color:color-mix(in srgb,var(--a) 34%,var(--hair));}
.rec-card.op{background:rgba(190,205,255,.03);}
.ic-head{display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin-bottom:8px;}
.ic-led{width:8px;height:8px;border-radius:50%;background:var(--a);flex:none;box-shadow:0 0 8px var(--a);}
.ic-name{font-family:var(--display);font-weight:600;font-size:14.5px;letter-spacing:-.01em;}
.ic-role{font-size:10.5px;color:var(--muted);}
.ic-src{font-family:var(--mono);font-size:9px;letter-spacing:.1em;text-transform:uppercase;border:1px solid var(--hair);border-radius:999px;padding:2px 7px;color:var(--muted);}
.src-war,.src-synthesis,.src-design,.src-design-synthesis{color:var(--gold);border-color:rgba(244,184,96,.38);}
.src-broadcast{color:var(--teal);border-color:rgba(79,209,197,.38);}
.src-relay{color:var(--coral);border-color:rgba(242,120,92,.42);}
.src-signoff{color:var(--green);border-color:rgba(127,214,168,.42);}
.src-operator{color:var(--text);}
.gate-pill.fix,.ic-src.fix{color:var(--violet);border-color:rgba(155,140,224,.45);}
.ic-time{margin-left:auto;font-family:var(--mono);font-size:10px;color:var(--muted);}
.ic-body{font-size:13.5px;line-height:1.62;white-space:pre-wrap;overflow-wrap:anywhere;}
.ic-foot{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:11px;}
.ic-btn{font-size:11.5px;border-radius:8px;padding:6px 11px;border:1px solid var(--hair);background:transparent;color:var(--muted);transition:color .15s,border-color .15s,filter .15s,transform .15s var(--ease);}
.ic-btn.ghost:hover{color:var(--text);border-color:var(--hair2);}
.ic-btn.build{color:var(--green);border-color:rgba(127,214,168,.42);background:rgba(127,214,168,.07);font-weight:500;}
.ic-btn.build:hover{background:rgba(127,214,168,.16);border-color:var(--green);transform:translateY(-1px);}
.ic-btn.go{background:var(--a);color:#0B1026;border-color:var(--a);font-weight:600;}
.ic-btn.go:hover:not(:disabled){filter:brightness(1.1);transform:translateY(-1px);}
.ic-btn.go:disabled{opacity:.4;}
.ic-done{font-size:11px;color:var(--muted);font-family:var(--mono);}
.war-parts{margin-bottom:18px;}
.wp-h{font-family:var(--mono);font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);margin-bottom:9px;}
.wp-chips{display:flex;flex-wrap:wrap;gap:7px;}
.wp-chip{font-size:12px;color:var(--muted);background:transparent;border:1px solid var(--hair);border-radius:999px;padding:6px 12px;opacity:.55;transition:opacity .15s,border-color .15s,color .15s;}
.wp-chip.in{color:var(--text);opacity:1;border-color:color-mix(in srgb,var(--a) 55%,transparent);background:color-mix(in srgb,var(--a) 8%,transparent);}
.wp-chip.in::before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--a);margin-right:7px;vertical-align:middle;box-shadow:0 0 7px 1px color-mix(in srgb,var(--a) 60%,transparent);}
.takes{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:11px;margin-bottom:18px;}
.take{margin-bottom:0;}
.take-h{display:flex;align-items:center;gap:8px;margin-bottom:9px;}
.take-name{font-family:var(--display);font-weight:600;font-size:14.5px;}
.take-role{font-size:10.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.take-body{font-size:13px;line-height:1.58;white-space:pre-wrap;}
.take-body.typing{min-width:0;}
.take-body.err{color:var(--coral);font-style:italic;font-size:12px;}
.synth{border:1px solid color-mix(in srgb,var(--a) 42%,var(--hair));border-radius:17px;padding:17px 19px;margin-bottom:14px;
  background:linear-gradient(180deg,color-mix(in srgb,var(--a) 13%,transparent),rgba(255,255,255,.03));box-shadow:0 22px 50px -30px color-mix(in srgb,var(--a) 80%,transparent),inset 0 1px 0 rgba(255,255,255,.07);animation:msgIn .4s var(--ease) both;}
.synth-h{font-size:11.5px;color:var(--muted);margin-bottom:9px;}
.synth-tag{font-family:var(--mono);font-size:10px;letter-spacing:.14em;text-transform:uppercase;color:var(--a);font-weight:600;}
.synth-body{font-size:14px;line-height:1.66;white-space:pre-wrap;}
.synth-body.err{color:var(--coral);font-style:italic;}
.war-empty{margin-top:4vh;}
.led-head{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;}
.led-n{font-family:var(--mono);font-size:11px;color:var(--green);font-weight:600;}
.led-title{font-family:var(--display);font-weight:700;font-size:16px;letter-spacing:-.015em;flex:1;}
.led-date{font-family:var(--mono);font-size:10px;color:var(--muted);}
.led-meta{display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin-top:9px;}
.led-owner{display:flex;align-items:center;gap:7px;font-size:12px;color:var(--text);}
.gate-pill{font-family:var(--mono);font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;border:1px solid var(--hair);border-radius:999px;padding:3px 9px;color:var(--muted);}
.gate-pill.ok{color:var(--green);border-color:rgba(127,214,168,.48);background:rgba(127,214,168,.09);}
.led-dec{font-size:13.5px;margin-top:10px;line-height:1.55;}
.led-dec b{color:var(--a);font-weight:600;}
.led-notes{font-size:12.5px;color:var(--muted);margin-top:6px;line-height:1.5;}
.hist{margin-top:9px;font-size:12px;color:var(--muted);}
.hist summary{cursor:pointer;font-family:var(--mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;}
.hist-row{margin-top:6px;line-height:1.5;white-space:pre-wrap;}
.hist-row b{color:var(--text);font-weight:600;margin-right:6px;}
.rec-tools{display:flex;gap:7px;flex-wrap:wrap;align-items:center;margin-bottom:10px;}
.rec-search{flex:1;min-width:180px;background:rgba(6,9,23,.5);color:var(--text);border:1px solid var(--hair);border-radius:999px;padding:9px 15px;font-family:inherit;font-size:13px;outline:none;transition:border-color .15s,box-shadow .15s;}
.rec-search:focus{border-color:var(--violet);box-shadow:0 0 0 4px rgba(155,140,224,.14);}
.rec-tools select{border:1px solid var(--hair);border-radius:999px;padding:8px 10px;font-family:inherit;font-size:12px;outline:none;}
.rec-all{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--muted);}
.rec-all input{accent-color:var(--violet);}
.rec-count{font-family:var(--mono);font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);margin-bottom:12px;}
.set-card{border:1px solid var(--hair);border-radius:17px;background:var(--glass);padding:17px 19px;margin-bottom:14px;max-width:720px;box-shadow:inset 0 1px 0 rgba(255,255,255,.05);transition:transform .2s var(--ease),box-shadow .2s var(--ease),border-color .2s;--a:var(--teal);}
.set-card:hover{box-shadow:inset 0 1px 0 rgba(255,255,255,.07),var(--lift);}
.set-h{font-family:var(--display);font-weight:700;font-size:16.5px;letter-spacing:-.015em;margin-bottom:6px;}
.set-h em{font-style:normal;font-family:var(--mono);font-size:10px;font-weight:400;color:var(--muted);margin-left:6px;letter-spacing:.06em;}
.set-p{font-size:12.5px;color:var(--muted);line-height:1.58;margin:0 0 12px;}
.set-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;}
.set-row{display:flex;gap:9px;align-items:center;flex-wrap:wrap;}
.set-meta{font-size:11px;color:var(--muted);font-family:var(--mono);}

/* modals */
.modal-wrap{position:absolute;inset:0;background:rgba(4,6,16,.66);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:24px;z-index:50;animation:fadeIn .18s ease both;}
.modal{width:100%;max-width:520px;max-height:90%;overflow-y:auto;border:1px solid color-mix(in srgb,var(--a) 38%,var(--hair));border-radius:20px;padding:21px 23px;
  background:linear-gradient(180deg,rgba(26,35,80,.94),rgba(11,16,38,.96));box-shadow:0 40px 90px -30px rgba(0,0,0,.9),0 0 0 1px rgba(255,255,255,.04) inset,0 30px 80px -50px var(--a);animation:popIn .26s var(--ease) both;}
@keyframes popIn{from{opacity:0;transform:translateY(14px) scale(.97);}to{opacity:1;transform:none;}}
.modal-h{display:flex;align-items:flex-start;gap:12px;margin-bottom:16px;}
.modal-title{font-family:var(--display);font-weight:700;font-size:20px;letter-spacing:-.02em;}
.modal-sub{font-size:12px;color:var(--a);margin-top:2px;}
.modal-x{margin-left:auto;background:none;border:none;color:var(--muted);font-size:22px;line-height:1;}
.modal-x:hover{color:var(--text);}
.fld{display:block;margin-bottom:14px;}
.fld>span{display:block;font-family:var(--mono);font-size:9.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);margin-bottom:6px;}
.fld>span em{color:var(--a,var(--gold));font-style:normal;letter-spacing:.05em;}
.fld input,.fld textarea,.fld select{width:100%;background:rgba(6,9,23,.5);color:var(--text);border:1px solid var(--hair);border-radius:11px;padding:10px 12px;font-family:inherit;font-size:13.5px;outline:none;resize:none;transition:border-color .15s,box-shadow .15s;}
.fld input:focus,.fld textarea:focus,.fld select:focus{border-color:var(--a,var(--gold));box-shadow:0 0 0 4px color-mix(in srgb,var(--a,#F4B860) 16%,transparent);}
.set-note{font-size:12.5px;margin-top:-6px;}
.set-note code{font-family:var(--mono);font-size:11.5px;word-break:break-all;}
.fld select option{background:#0B1022;color:var(--text);}
.gate-row{display:flex;gap:8px;flex-wrap:wrap;}
.gate-check{display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--muted);background:rgba(6,9,23,.4);border:1px solid var(--hair);border-radius:11px;padding:9px 12px;cursor:pointer;transition:color .15s,border-color .15s,background .15s;}
.gate-check.on{color:var(--green);border-color:rgba(127,214,168,.48);background:rgba(127,214,168,.08);}
.gate-check input{accent-color:var(--green);width:15px;height:15px;}
.gate-hint{font-size:11px;color:var(--muted);margin-top:7px;line-height:1.45;}
.ev-box{border:1px dashed var(--hair);border-radius:11px;padding:10px 12px;margin-bottom:16px;background:rgba(190,205,255,.03);}
.ev-h{font-family:var(--mono);font-size:9px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);margin-bottom:5px;}
.ev-body{font-size:11.5px;color:var(--muted);line-height:1.5;max-height:90px;overflow:hidden;}
.modal-foot{display:flex;gap:9px;justify-content:flex-end;}
.mf{font-size:13px;border-radius:11px;padding:10px 18px;border:1px solid var(--hair);background:transparent;color:var(--muted);transition:color .15s,border-color .15s,filter .15s,transform .15s var(--ease);}
.mf.ghost:hover:not(:disabled){color:var(--text);border-color:var(--hair2);}
.mf.go{background:linear-gradient(180deg,#9BE5BF,var(--green));color:#082016;border-color:var(--green);font-weight:600;}
.mf.go:hover:not(:disabled){filter:brightness(1.07);transform:translateY(-1px);}
.mf:disabled{opacity:.4;}

/* v1.3 code view */
.ic-btn.build.code{color:#0B1026;background:linear-gradient(180deg,#9BE5BF,var(--green));border-color:var(--green);font-weight:600;}
.ic-btn.build.code:hover:not(:disabled){filter:brightness(1.07);}
.ic-btn:disabled{opacity:.45;cursor:not-allowed;}
.modal.code-modal{max-width:1080px;max-height:94%;display:flex;flex-direction:column;overflow:hidden;}
.cb-status{margin-bottom:10px;}
.cb-line{display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--text);line-height:1.4;}
.cb-bar{height:5px;border-radius:99px;background:rgba(190,205,255,.1);margin-top:8px;overflow:hidden;}
.cb-bar i{display:block;height:100%;background:linear-gradient(90deg,var(--teal),var(--green));border-radius:99px;transition:width .45s var(--ease);box-shadow:0 0 12px rgba(127,214,168,.6);}
.cb-sum{font-size:12px;color:var(--muted);line-height:1.5;margin-bottom:10px;}
.cb-sum code{font-family:var(--mono);font-size:11.5px;color:var(--gold2);}
.cb-vers{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;}
.cb-body{flex:1;min-height:300px;display:grid;grid-template-columns:250px minmax(0,1fr);gap:12px;margin-bottom:12px;overflow:hidden;}
.cb-tree{overflow-y:auto;border:1px solid var(--hair);border-radius:13px;background:rgba(6,9,23,.45);padding:6px 0;}
.cb-dir{font-family:var(--mono);font-size:11px;color:var(--muted);padding:5px 10px;}
.cb-file{display:flex;align-items:center;gap:7px;width:100%;text-align:left;background:none;border:none;border-left:2px solid transparent;color:var(--text);font-family:var(--mono);font-size:11.5px;padding:5px 10px;}
.cb-fname{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.cb-gate{margin-left:auto;font-size:9px;letter-spacing:.06em;text-transform:uppercase;color:var(--gold);border:1px dashed rgba(244,184,96,.5);border-radius:6px;padding:1px 5px;white-space:nowrap;}
.war-modes{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;}
.war-mode{background:rgba(6,9,23,.5);border:1px solid var(--hair);color:var(--muted);border-radius:999px;padding:8px 14px;font-family:inherit;font-size:12.5px;cursor:pointer;}
.war-mode.on{color:var(--text);border-color:var(--gold);background:rgba(244,184,96,.12);}
.war-mode:disabled{opacity:.6;cursor:default;}
.war-design-note{font-size:12.5px;color:var(--muted);margin:0 0 12px;line-height:1.5;}
.cb-file:hover{background:rgba(190,205,255,.06);}
.cb-file.on{background:rgba(127,214,168,.1);border-left-color:var(--green);}
.cb-dot{flex:none;width:7px;height:7px;border-radius:50%;background:var(--hair2);}
.cb-dot.done{background:var(--green);}
.cb-dot.writing,.cb-dot.planning{background:var(--gold);animation:blink 1s infinite;}
.cb-dot.failed{background:var(--coral);}
.cb-dot.truncated,.cb-dot.partial,.cb-dot.stopped{background:var(--violet);}
.cb-prev{display:flex;flex-direction:column;min-width:0;min-height:0;overflow:hidden;border:1px solid var(--hair);border-radius:13px;background:rgba(6,9,23,.6);}
.cb-ph{display:flex;align-items:center;gap:9px;flex-wrap:wrap;padding:9px 12px;border-bottom:1px solid var(--hair);}
.cb-path{font-family:var(--mono);font-size:12px;font-weight:600;color:var(--gold2);margin-right:auto;word-break:break-all;}
.cb-own{display:flex;align-items:center;gap:6px;font-size:11.5px;color:var(--muted);}
.cb-purpose{font-size:11.5px;color:var(--muted);padding:7px 12px 0;line-height:1.45;}
.cb-err{font-size:11.5px;color:var(--coral);padding:7px 12px 0;line-height:1.45;}
.cb-pusherr{padding:0 0 10px;}
.cb-code{flex:1;min-height:0;margin:0;padding:12px 14px;overflow:auto;font-family:var(--mono);font-size:11.5px;line-height:1.6;color:#DCE2F7;white-space:pre;tab-size:2;}
.cb-empty{padding:18px 12px;font-size:12px;color:var(--muted);line-height:1.5;}
.cb-repos{display:flex;flex-wrap:wrap;gap:10px;font-size:12px;color:var(--muted);margin-bottom:10px;}
.cb-repos a{color:var(--green);}
.cb-gh{font-size:12px;color:var(--gold2);margin-bottom:10px;}
.cb-note{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;color:#A9EFE6;background:rgba(79,209,197,.09);border:1px solid rgba(79,209,197,.28);border-radius:11px;padding:8px 11px;margin-bottom:10px;line-height:1.45;}
.cb-note span{flex:1;min-width:200px;}
.cb-foot{flex-wrap:wrap;align-items:center;justify-content:flex-start;}
.cb-projrepo span:last-child{color:var(--muted);}
.cb-att{border:1px solid var(--hair);background:var(--panel);border-radius:11px;padding:8px 11px;margin-bottom:10px;display:flex;flex-direction:column;gap:6px;font-size:12px;}
.cb-att-h{display:flex;flex-wrap:wrap;gap:8px;align-items:baseline;}
.cb-att-sub{color:var(--muted);}
.cb-att-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center;}
.cb-att-meta{color:var(--muted);flex:1;min-width:120px;}
.cb-att-add{display:flex;flex-wrap:wrap;gap:8px;align-items:center;}
.cb-att-dir{flex:1;min-width:200px;background:transparent;color:inherit;border:1px solid var(--hair2);border-radius:9px;padding:7px 10px;font:inherit;font-size:12px;}
.cb-spacer{flex:1;}
.cb-priv{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--muted);cursor:pointer;}
.cb-priv input{accent-color:var(--green);width:15px;height:15px;}
.mf.cp{padding:10px 11px;}
.set-steps{font-size:12.5px;color:var(--muted);line-height:1.6;margin:0 0 12px;padding-left:18px;}
.set-steps b{color:var(--text);font-weight:600;}
.set-steps a{color:var(--teal);}
@media (max-width:760px){.cb-body{grid-template-columns:1fr;grid-template-rows:140px minmax(240px,1fr);}.modal.code-modal{padding:16px;}.cb-spacer{display:none;}}

/* command palette */
.pal-wrap{position:fixed;inset:0;z-index:80;display:flex;justify-content:center;align-items:flex-start;padding:11vh 16px 16px;background:rgba(4,6,16,.6);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);animation:fadeIn .16s ease both;}
.pal{width:100%;max-width:600px;max-height:min(560px,76vh);display:flex;flex-direction:column;border-radius:20px;overflow:hidden;border:1px solid var(--hair2);
  background:linear-gradient(180deg,rgba(28,38,86,.95),rgba(10,15,36,.97));box-shadow:0 50px 110px -30px rgba(0,0,0,.95),0 0 0 1px rgba(255,255,255,.05) inset,0 0 90px -30px rgba(244,184,96,.5);animation:popIn .24s var(--ease) both;}
.pal-in{display:flex;align-items:center;gap:11px;padding:15px 17px;border-bottom:1px solid var(--hair);color:var(--gold);}
.pal-in input{flex:1;min-width:0;background:none;border:none;outline:none;color:var(--text);font-family:inherit;font-size:16px;}
.pal-list{flex:1;min-height:0;overflow-y:auto;padding:6px 8px 8px;}
.pal-group{font-family:var(--mono);font-size:9.5px;letter-spacing:.18em;text-transform:uppercase;color:var(--muted);padding:10px 10px 5px;}
.pal-item{display:flex;align-items:center;gap:11px;width:100%;text-align:left;color:var(--text);background:none;border:1px solid transparent;border-radius:12px;padding:7px 10px;font-size:13.5px;}
.pal-item.on{background:linear-gradient(90deg,rgba(244,184,96,.17),rgba(242,120,92,.05));border-color:rgba(244,184,96,.32);}
.pal-ico{flex:none;width:28px;height:28px;display:grid;place-items:center;color:var(--muted);}
.pal-item.on .pal-ico{color:var(--gold);}
.pal-proj{width:26px;height:26px;display:grid;place-items:center;font-family:var(--display);font-weight:700;font-size:10.5px;color:var(--gold);background:rgba(244,184,96,.1);border:1px solid rgba(244,184,96,.34);border-radius:8px;}
.pal-label{font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.pal-hint{margin-left:auto;padding-left:12px;font-size:11.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex-shrink:2;min-width:0;}
.pal-empty{padding:26px 12px;text-align:center;color:var(--muted);font-size:13px;}
.pal-foot{display:flex;gap:16px;padding:9px 16px;border-top:1px solid var(--hair);font-size:11px;color:var(--muted);}
.pal-foot kbd{margin-right:4px;}

/* ── phones: bottom tab bar instead of the sidebar ── */
@media (max-width:860px){
  .side{display:none;}
  .main{padding-bottom:calc(74px + env(safe-area-inset-bottom,0px));}
  .m-top{display:flex;align-items:center;gap:10px;padding:10px 12px;border-bottom:1px solid var(--hair);background:linear-gradient(180deg,rgba(22,30,68,.7),rgba(11,16,38,.5));-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);}
  .m-brand{flex:none;background:none;border:none;padding:0;}
  .m-top select{flex:1;min-width:0;border:1px solid var(--hair);border-radius:11px;padding:9px 10px;font-family:var(--display);font-weight:600;font-size:14px;outline:none;}
  .m-act{flex:none;width:40px;height:40px;display:grid;place-items:center;color:var(--gold);background:var(--panel);border:1px solid var(--hair);border-radius:12px;}
  .m-rail{display:flex;align-items:center;gap:8px;padding:9px 12px;overflow-x:auto;border-bottom:1px solid var(--hair);scrollbar-width:none;}
  .m-rail::-webkit-scrollbar{display:none;}
  .chip-t{flex:none;font-size:12px;color:var(--muted);background:var(--panel);border:1px solid var(--hair);border-radius:999px;padding:8px 12px;white-space:nowrap;}
  .chip-t.on{color:#22160A;background:var(--gold);border-color:var(--gold);font-weight:600;}
  .rail-sep{flex:none;width:1px;height:30px;background:var(--hair);}
  .rail-av{flex:none;display:flex;flex-direction:column;align-items:center;gap:4px;width:52px;padding:3px 0;background:none;border:none;color:var(--muted);opacity:.62;transition:opacity .15s,transform .2s var(--ease);}
  .rail-av.on,.rail-av.picked{opacity:1;color:var(--text);transform:translateY(-1px);}
  .rail-av.on .avatar{box-shadow:0 0 0 2px var(--a),0 8px 18px -8px var(--a);}
  .rail-name{font-size:10px;font-weight:500;}
  .head{padding:11px 14px;gap:10px;flex-wrap:wrap;}
  .head::after{left:14px;right:14px;}
  .head-left{flex:1;}
  .head-owns{display:none;}
  .head-x .head-left{flex:1 1 100%;}
  .head-name{font-size:17px;}
  .head>.avatar{width:36px;height:36px;}
  .scroll{padding:14px 12px 8px;}
  .bubble{max-width:86%;}
  .composer{padding:10px 12px 12px;}
  .send{padding:12px 16px;}
  .set-grid{grid-template-columns:1fr;}
  .takes{grid-template-columns:1fr;}
  .modal-wrap{padding:12px;align-items:flex-end;}
  .modal{max-height:92%;border-radius:20px 20px 16px 16px;}
  .pal-wrap{padding-top:7vh;}
  .pal-hint{display:none;}
  .m-tabs{display:grid;grid-template-columns:repeat(6,1fr);position:absolute;left:10px;right:10px;bottom:calc(10px + env(safe-area-inset-bottom,0px));z-index:40;padding:5px;border-radius:22px;border:1px solid var(--hair2);
    background:linear-gradient(180deg,rgba(28,38,86,.82),rgba(10,15,36,.88));-webkit-backdrop-filter:blur(22px) saturate(160%);backdrop-filter:blur(22px) saturate(160%);box-shadow:0 20px 44px -16px rgba(0,0,0,.9),inset 0 1px 0 rgba(255,255,255,.08);}
  .m-pill{position:absolute;top:5px;bottom:5px;left:5px;width:calc((100% - 10px) / 6);border-radius:17px;pointer-events:none;
    background:linear-gradient(180deg,rgba(244,184,96,.3),rgba(242,120,92,.14));border:1px solid rgba(244,184,96,.45);box-shadow:0 8px 22px -10px rgba(244,184,96,.95);transition:transform .38s cubic-bezier(.3,1.3,.5,1);}
  .m-tabs button{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:7px 0 6px;background:none;border:none;color:var(--muted);font-size:9.5px;font-weight:500;transition:color .2s;}
  .m-tabs button.on{color:var(--gold2);}
  .m-tabs button.on .nav-ico{transform:translateY(-1px) scale(1.06);}
  .m-tabs .nav-ico{transition:transform .3s cubic-bezier(.3,1.3,.5,1);}
  .m-badge{position:absolute;top:3px;left:calc(50% + 6px);min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:var(--coral);color:#200B05;font-style:normal;font-family:var(--mono);font-size:9px;font-weight:600;line-height:16px;text-align:center;box-shadow:0 0 10px var(--coral);}
  .m-badge.pend{min-width:8px;width:8px;height:8px;padding:0;top:6px;background:var(--teal);box-shadow:0 0 8px var(--teal);}
  .hero-inner{padding:26px 16px 24px;}
  .hero-roster{gap:8px;}
  .float-card{padding:6px 12px 6px 6px;border-radius:15px;}
  .float-card .avatar{width:32px;height:32px;}
  .fc-name{font-size:12.5px;}.fc-role{font-size:10px;}
  .sky-sun{left:50%;bottom:8vh;width:66vw;}
  /* phones show the left half of the valley so the peaks keep their shape */
  .sky-ridge{width:190%;height:26vh;min-height:170px;}
  .ridge-node.n1{left:calc(22.08% * 1.9);bottom:calc(max(26vh,170px) * .45);}
  .ridge-node.n2,.ridge-node.n3{display:none;}
  .hero-body{align-items:center;text-align:center;}
  .hero-meta,.hero-roster{justify-content:center;}
  .hero-h1{max-width:13ch;}
}

/* ── v2.2: install as an app ── */
.ins-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;font-family:var(--display);font-weight:700;font-size:14px;letter-spacing:-.005em;color:#1D1206;background:linear-gradient(135deg,var(--gold2),var(--gold) 55%,var(--coral));border:none;border-radius:999px;padding:10px 18px;cursor:pointer;box-shadow:0 10px 26px -12px rgba(244,184,96,.85),inset 0 1px 0 rgba(255,255,255,.45);transition:transform .15s var(--ease),box-shadow .2s;white-space:nowrap;}
.ins-btn:hover{transform:translateY(-1px);box-shadow:0 14px 30px -12px rgba(244,184,96,1),inset 0 1px 0 rgba(255,255,255,.45);}
.ins-btn:focus-visible{outline:2px solid var(--gold2);outline-offset:3px;}
.ins-hero{position:fixed;top:max(18px,env(safe-area-inset-top,0px));right:20px;z-index:60;font-size:15px;padding:12px 20px;}
.ins-side{margin:2px 16px 12px;width:calc(100% - 32px);padding:11px 16px;font-size:15px;}
.nav-min .ins-side{margin:2px auto 12px;width:44px;height:44px;padding:0;}
.ins-mtop{display:none;}
.ins-banner{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(18px + env(safe-area-inset-bottom,0px));z-index:70;width:min(620px,calc(100% - 24px));display:flex;align-items:center;gap:12px;padding:12px 12px 12px 14px;border-radius:18px;background:linear-gradient(180deg,rgba(30,40,88,.96),rgba(16,22,52,.97));border:1px solid var(--hair2);box-shadow:0 24px 50px -20px rgba(0,0,0,.85);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);color:var(--text);font-family:var(--body);animation:insUp .45s var(--ease) both;}
.ins-b-text{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;font-size:13px;color:var(--muted);line-height:1.35;}
.ins-b-text b{font-family:var(--display);font-size:15px;color:var(--text);}
.ins-x{flex:none;width:32px;height:32px;border-radius:10px;border:1px solid var(--hair);background:var(--panel);color:var(--muted);font-size:20px;line-height:1;cursor:pointer;}
.ins-scrim{position:fixed;inset:0;z-index:90;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(4,6,16,.66);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);font-family:var(--body);}
.ins-sheet{width:min(480px,100%);max-height:calc(100vh - 32px);overflow:auto;border-radius:22px;padding:22px;background:linear-gradient(180deg,#1A2350,#0F1533);border:1px solid var(--hair2);box-shadow:0 30px 70px -20px rgba(0,0,0,.9);color:var(--text);animation:insUp .3s var(--ease) both;}
.ins-top{display:flex;align-items:center;gap:14px;margin-bottom:14px;}
.ins-h{font-family:var(--display);font-weight:700;font-size:20px;letter-spacing:-.01em;}
.ins-sub{font-size:12.5px;color:var(--muted);margin-top:2px;}
.ins-steps{margin:0;padding:0 0 0 22px;display:flex;flex-direction:column;gap:10px;font-size:14.5px;line-height:1.5;}
.ins-steps li::marker{color:var(--gold);font-family:var(--display);font-weight:700;}
.ins-steps b{color:var(--gold2);font-weight:600;}
.ins-ico{display:inline-flex;vertical-align:-4px;color:#6FB1FF;}
.ins-note{margin:16px 0 0;font-size:12.5px;color:var(--muted);line-height:1.5;}
.ins-foot{display:flex;justify-content:flex-end;gap:10px;margin-top:18px;flex-wrap:wrap;}
.ins-card{border-color:rgba(244,184,96,.45);background:linear-gradient(180deg,rgba(244,184,96,.10),rgba(244,184,96,.03));}
@keyframes insUp{from{opacity:0;transform:translate(-50%,14px);}to{opacity:1;transform:translate(-50%,0);}}
.ins-sheet{animation-name:insFade;}
@keyframes insFade{from{opacity:0;transform:translateY(14px);}to{opacity:1;transform:none;}}
@media (max-width:860px){
  .ins-mtop{display:inline-flex;flex:none;padding:9px 13px;font-size:13px;}
  .ins-banner{bottom:calc(86px + env(safe-area-inset-bottom,0px));}
  .ins-hero{top:max(12px,env(safe-area-inset-top,0px));right:12px;font-size:14px;padding:10px 16px;}
  .ins-sheet{align-self:flex-end;border-radius:22px 22px 16px 16px;}
}
@media (max-width:420px){.ins-b-text span{display:none;}}
@media (prefers-reduced-motion:reduce){
  .gt-root *,.gt-root *::before,.gt-root *::after{animation:none!important;transition:none!important;}
  .ridge-signal{display:none;}
}
`;
