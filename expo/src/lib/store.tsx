/* ── app state + every action, shared by all screens ──
   A straight port of the web console's logic. Every change goes through
   commit(): the ref is always current, so async chains (relay, multi-send,
   war room) never read stale data. */
import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import * as Crypto from "expo-crypto";
import { callClaude, errorLine, setAI } from "./ai";
import {
  APP_NAME, DEFAULT_MAX_TOKENS, DEFAULT_SETTINGS, DEFAULT_SYNC_URL, EMPLOYEES, EXPORT_NUDGE_DAYS, LOOP_VISITS, MAX_CHAIN, POOL, SETTINGS_KEY, STORE_KEY,
  byId, feedId, first, freshRoot, mergeRoot, newProject, normalizeForAPI, normalizeRoot, parseRelay, relayPacket, rootFromAny, runPool, signoffRecord, sleep, slug,
  systemPromptFor, uid,
  type FeedItem, type Gates, type LedgerEntry, type Mode, type Msg, type Project, type Rec, type Root, type Settings , type War
} from "./core";
import { openJSON, sealJSON, syncKeys } from "./crypto";
import { backupDoc, pickBackupText, shareDoc, type Doc } from "./exports";
import { loadString, saveString, setAside } from "./storage";

export type SignOffDraft = { empId: string; evidence: string; mid: string | null; title: string; decision: string; gates: Gates; notes: string };
export type CorrectionDraft = { kind: "record" | "ledger"; pid: string; id: string; text: string; notes?: string; note: string };

type Store = {
  ready: boolean;
  data: Root; P: Project; pid: string;
  settings: Settings;
  note: string; setNote: (s: string) => void;
  activeId: string; setActiveId: (id: string) => void;
  autoRelay: boolean; setAutoRelay: (v: boolean) => void;
  multiMode: boolean; multiTargets: Set<string>; toggleMulti: (on: boolean) => void; pickWorker: (id: string) => void; selectAllTargets: () => void;
  busy: Set<string>; warRunning: boolean; syncing: boolean; locked: boolean;
  unread: number; pendingHandoffs: number; exportDue: boolean; canSync: boolean;
  send: (text: string) => Promise<void>;
  startLine: (text: string) => Promise<void>;
  retryTurn: (empId: string, mid: string) => Promise<void>;
  testLink: (empId: string) => Promise<void>;
  continueRelayFromThread: (fromId: string, mid: string) => Promise<void>;
  continueRelayFromFeed: (f: FeedItem) => Promise<void>;
  archiveThread: (id: string) => void; restoreThread: (id: string) => void;
  switchProject: (id: string) => boolean;
  saveProject: (p: { id: string | null; name: string; brief: string }) => boolean;
  warParticipants: Set<string>; toggleParticipant: (id: string) => void;
  setWarPrompt: (s: string) => void; setWarChair: (id: string) => void;
  convene: (prompt?: string) => Promise<void>; retryTake: (empId: string) => Promise<void>;
  commitSignOff: (d: SignOffDraft) => void;
  commitCorrection: (c: CorrectionDraft) => void;
  markRead: (feedItemId: string) => void; markAllRead: () => void;
  share: (doc: Doc | null, done: string, empty?: string) => Promise<void>;
  exportBackup: () => Promise<void>;
  restoreFromFile: () => Promise<void>;
  restoreFromText: (name: string, text: string) => void;
  syncNow: () => Promise<void>;
  saveSettings: (s: Settings) => Promise<void>;
};

const Ctx = createContext<Store | null>(null);
export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside <StoreProvider>");
  return s;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Root | null>(null);
  const dataRef = useRef<Root>(freshRoot());
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const settingsRef = useRef(settings); settingsRef.current = settings;
  const [note, setNote] = useState("");
  const [activeId, setActiveId] = useState("elena");
  const [autoRelay, setAutoRelay] = useState(true);
  const autoRelayRef = useRef(autoRelay); autoRelayRef.current = autoRelay;
  const [multiMode, setMultiMode] = useState(false);
  const [multiTargets, setMultiTargets] = useState<Set<string>>(() => new Set());
  const [busy, setBusy] = useState<Set<string>>(() => new Set());
  const [warParticipants, setWarParticipants] = useState<Set<string>>(() => new Set(EMPLOYEES.map(e => e.id)));
  const [warRunning, setWarRunning] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const lockedRef = useRef(false);

  /* ── persistence: one writer at a time, always the newest state ── */
  const save = useRef({ running: false, pending: null as Root | null, timer: null as ReturnType<typeof setTimeout> | null, warned: false, blocked: false });
  const drain = useCallback(async () => {
    const s = save.current;
    if (s.running) return;
    s.running = true;
    while (s.pending != null) {
      const v = s.pending; s.pending = null;
      try { await saveString(STORE_KEY, JSON.stringify({ ...v, savedAt: Date.now() })); s.warned = false; }
      catch (_) { if (!s.warned) { s.warned = true; setNote("Couldn't save to this phone's storage (it may be full). Export a backup now so nothing is lost."); } }
    }
    s.running = false;
  }, []);

  /* leaving the app writes straight away instead of waiting for the short batching delay */
  useEffect(() => {
    const sub = AppState.addEventListener("change", state => {
      if (state === "active") return;
      const s = save.current;
      if (s.timer) { clearTimeout(s.timer); s.timer = null; }
      drain();
    });
    return () => sub.remove();
  }, [drain]);

  const commit = useCallback((fn: (d: Root) => Root) => {
    const next = fn(dataRef.current);
    dataRef.current = next;
    setData(next);
    /* a burst of changes (one turn makes several) is written once, with the newest state */
    const s = save.current;
    if (!s.blocked) {
      s.pending = next;
      if (!s.timer) s.timer = setTimeout(() => { s.timer = null; drain(); }, 120);
    }
  }, [drain]);

  const updProj = useCallback((pid: string, fn: (p: Project) => Project) => commit(d => d.projects[pid] ? { ...d, projects: { ...d.projects, [pid]: fn(d.projects[pid]) } } : d), [commit]);
  const setThread = (pid: string, eid: string, fn: (t: Msg[]) => Msg[]) => updProj(pid, p => ({ ...p, threads: { ...p.threads, [eid]: fn(p.threads[eid] || []) } }));
  const setWar = (pid: string, fn: (w: War) => War) => updProj(pid, p => ({ ...p, war: fn(p.war) }));
  const pushFeed = (pid: string, entry: Omit<FeedItem, "id" | "read" | "ts">) => updProj(pid, p => ({ ...p, feed: [...p.feed, { id: feedId(), read: false, ts: Date.now(), ...entry }] }));
  const addRecord = (pid: string, rec: Omit<Rec, "id" | "ts" | "corrections">) => updProj(pid, p => ({ ...p, records: [...p.records, { id: uid("r"), ts: Date.now(), corrections: [], ...rec }] }));
  const setBusyOn = (id: string, on: boolean) => setBusy(prev => { const n = new Set(prev); if (on) n.add(id); else n.delete(id); return n; });

  /* ── load ── */
  useEffect(() => {
    (async () => {
      try {
        const sraw = await loadString(SETTINGS_KEY);
        if (sraw) { const s = { ...DEFAULT_SETTINGS, ...JSON.parse(sraw) } as Settings; setAI(s); setSettings(s); }
      } catch (_) {}
      let root: Root | null = null;
      try {
        const raw = await loadString(STORE_KEY);
        if (raw) root = normalizeRoot(JSON.parse(raw));
      } catch (_) {
        /* a record exists but could not be read: never write over it — move it aside untouched */
        try {
          const kept = await setAside(STORE_KEY);
          setNote(`Your saved record on this phone couldn't be read. It has been set aside untouched${kept ? ` (as ${kept})` : ""} — not deleted — and a fresh workspace opened. Restore from a backup file or Sync to bring your work back.`);
        } catch (_) {
          save.current.blocked = true;
          setNote("Your saved record on this phone couldn't be read, so saving is paused and nothing has been overwritten. Restore from a backup file or Sync to carry on.");
        }
      }
      dataRef.current = root || freshRoot();
      setData(dataRef.current);
    })();
  }, []);

  const d = data || dataRef.current;
  const pid = d.activeProjectId;
  const P = d.projects[pid];
  const anyBusy = busy.size > 0;
  const locked = anyBusy || warRunning;
  lockedRef.current = locked;
  const unread = P.feed.filter(f => !f.read).length;
  const pendingHandoffs = P.feed.filter(f => f.relay && !f.relay.done).length;
  const hasData = Object.values(d.projects).some(p => p.records.length > 0);
  const exportDue = hasData && (!d.lastExportAt || Date.now() - d.lastExportAt > EXPORT_NUDGE_DAYS * 864e5);
  const canSync = !!(settings.syncCode && settings.syncCode.trim().length >= 12);

  function markRelayDone(p: string, eid: string, mid: string) {
    updProj(p, pr => ({
      ...pr,
      threads: { ...pr.threads, [eid]: (pr.threads[eid] || []).map(m => m.mid === mid && m.relay ? { ...m, relay: { ...m.relay, done: true } } : m) },
      feed: pr.feed.map(f => f.mid === mid && f.relay ? { ...f, relay: { ...f.relay, done: true } } : f),
    }));
  }

  /* ── core turn (same flow as the web console) ── */
  async function runTurn(p: string, toId: string, text: string, fromId: string | null, depth: number, mode: Mode = "chat", allowAuto = true, isRetry = false, brief?: string, chainPath?: string[]): Promise<void> {
    const fromName = fromId ? byId[fromId].name : null;
    const label = fromName ? `[Relay from ${fromName}] ${text}` : (mode === "multi" ? `[Broadcast to the team] ${text}` : text);
    const userMsg: Msg = { mid: uid("m"), role: "user", text: label, kind: fromName ? "relay-in" : (mode === "multi" ? "broadcast-in" : "user"), ts: Date.now() };
    if (fromName && brief) userMsg.displayText = `[Relay from ${fromName}] ${brief}`;
    const proj = dataRef.current.projects[p];
    const base = [...(proj.threads[toId] || []), userMsg];
    setThread(p, toId, t => [...t, userMsg]);
    if (!fromId && mode === "chat" && !isRetry) addRecord(p, { empId: "you", source: "operator", text, to: toId, via: "chat" });
    setBusyOn(toId, true);

    let replyText: string, relay = null as ReturnType<typeof parseRelay>["relay"];
    try {
      const raw = await callClaude(systemPromptFor(byId[toId], mode, proj), normalizeForAPI(base));
      const pr = parseRelay(raw);
      replyText = pr.clean || "…";
      relay = pr.relay && pr.relay.to !== toId ? pr.relay : null;
    } catch (e: any) {
      const code = e && e.message ? String(e.message) : "unknown";
      setBusyOn(toId, false);
      setThread(p, toId, t => [...t, { mid: uid("m"), role: "assistant", isError: true, errCode: code, ts: Date.now(), text: errorLine(code), retry: { text, fromId, depth, mode, allowAuto, ...(brief ? { brief } : {}) } }]);
      setNote(`${first(byId[toId].name)} couldn't be reached (${code}) — nothing was lost, press Retry in their thread.`);
      return;
    }

    /* the chain stops on its own after MAX_CHAIN automatic hand-offs, or the moment auto-relay is switched off */
    /* v1.4 loop guard: every station this chain has reached, in order */
    const path = [...(chainPath || []), toId];
    const loopHit = !!relay && path.filter(id => id === relay!.to).length >= LOOP_VISITS;
    /* v1.5 end-of-line stop: the last station's hand-offs wait for the operator */
    const endOfLine = !!relay && toId === EMPLOYEES[EMPLOYEES.length - 1].id;
    const willAuto = !!relay && autoRelayRef.current && allowAuto && depth < MAX_CHAIN && !loopHit && !endOfLine;
    const mid = uid("m");
    const source = mode === "multi" ? "broadcast" : (fromId ? "relay" : "chat");
    const relayObj = relay ? { ...relay, done: willAuto } : null;
    setThread(p, toId, t => [...t, { mid, role: "assistant", text: replyText, relay: relayObj, ts: Date.now() }]);
    pushFeed(p, { empId: toId, text: replyText, source, mid, relay: relayObj });
    addRecord(p, { empId: toId, source, text: replyText, from: fromId || null, to: relay ? relay.to : null, brief: relay ? relay.brief : null, mid });
    setBusyOn(toId, false);

    if (relay) {
      updProj(p, pr => ({ ...pr, relayLog: [...pr.relayLog, { from: toId, to: relay!.to, auto: willAuto, t: Date.now() }] }));
      if (willAuto) {
        if (dataRef.current.activeProjectId === p) setActiveId(relay.to);
        await sleep(420);
        await runTurn(p, relay.to, relayPacket(relay.brief, replyText, byId[toId].name), toId, depth + 1, "chat", true, false, relay.brief, path);
      } else if (autoRelayRef.current && allowAuto && endOfLine) {
        setNote(`${first(byId[toId].name)} is the last station on the line, so the run stops here. Their open items are in their reply. Nothing was lost: press "Continue → ${first(byId[relay.to].name)}" in ${first(byId[toId].name)}'s thread only if you want another lap.`);
      } else if (autoRelayRef.current && allowAuto && loopHit) {
        setNote(`Hand-offs paused: the work was going back to ${first(byId[relay.to].name)} for a third time in this chain (${[...path, relay.to].map(id => first(byId[id].name)).join(" → ")}). Nothing was lost. To move the line on, message the next station yourself, or press "Continue → ${first(byId[relay.to].name)}" in ${first(byId[toId].name)}'s thread if you want that hand-off.`);
      } else if (autoRelayRef.current && allowAuto && depth >= MAX_CHAIN) {
        setNote(`Relay chain paused after ${MAX_CHAIN} hand-offs so it can't run away. Nothing was lost — press "Continue → ${first(byId[relay.to].name)}" in ${first(byId[toId].name)}'s thread to carry on.`);
      }
    }
  }


  /* Cali Valley Bots: feed a brief into station 1; auto-relay carries it down the line. */
  async function startLine(text: string) {
    const t = text.trim();
    if (!t || lockedRef.current) return;
    const p = dataRef.current.activeProjectId;
    setMultiMode(false); setAutoRelay(true);
    setActiveId(EMPLOYEES[0].id);
    addRecord(p, { empId: "you", source: "operator", text: t, to: EMPLOYEES[0].id, via: "line" });
    await runTurn(p, EMPLOYEES[0].id, `LINE START — take this brief through your station, then relay to station 2 so it moves down the development line.\n\n${t}`, null, 0, "chat", true, true);
  }

  async function send(text: string) {
    const t = text.trim();
    if (!t || lockedRef.current) return;
    const p = dataRef.current.activeProjectId;
    if (multiMode) {
      const ids = EMPLOYEES.filter(e => multiTargets.has(e.id)).map(e => e.id);
      if (ids.length < 2) return;
      addRecord(p, { empId: "you", source: "operator", text: t, to: ids.join(","), via: "multi" });
      await runPool(ids, POOL, async id => { await runTurn(p, id, t, null, 0, "multi", false); });
      return;
    }
    await runTurn(p, activeId, t, null, 0, "chat", true);
  }

  /* Retry a failed turn: drops the failed pair, replays the same request. */
  async function retryTurn(empId: string, mid: string) {
    const p = dataRef.current.activeProjectId;
    const list = dataRef.current.projects[p].threads[empId] || [];
    const idx = list.findIndex(m => m.mid === mid);
    const m = list[idx];
    if (!m || !m.retry || lockedRef.current) return;
    const { text, depth, mode, allowAuto } = m.retry;
    const fromId = m.retry.fromId || (m.retry.fromName ? (EMPLOYEES.find(e => e.name === m.retry!.fromName) || { id: null }).id : null) || null;
    const prev = list[idx - 1];
    const dropPrev = !!prev && prev.role === "user";
    setThread(p, empId, t => t.filter(x => x.mid !== mid && !(dropPrev && x.mid === prev.mid)));
    await sleep(200);
    await runTurn(p, empId, text, fromId, depth || 0, mode || "chat", allowAuto !== false, true, m.retry.brief);
  }

  /* One tiny call to prove an individual worker's link is up. */
  async function testLink(empId: string) {
    if (lockedRef.current) return;
    setBusyOn(empId, true);
    setNote(`Testing the link to ${first(byId[empId].name)}…`);
    try {
      await callClaude(`You are ${byId[empId].name}. Reply with exactly: online.`, [{ role: "user", content: "status check" }], 2);
      setNote(`${first(byId[empId].name)}'s link is up and answering.`);
    } catch (e: any) {
      setNote(`${first(byId[empId].name)}'s link failed (${e.message}). ${errorLine(String(e.message))}`);
    }
    setBusyOn(empId, false);
  }

  async function continueRelayFromThread(fromId: string, mid: string) {
    const p = dataRef.current.activeProjectId;
    const m = (dataRef.current.projects[p].threads[fromId] || []).find(x => x.mid === mid);
    if (!m || !m.relay || m.relay.done || lockedRef.current) return;
    const relay = m.relay;
    markRelayDone(p, fromId, mid);
    updProj(p, pr => ({ ...pr, relayLog: [...pr.relayLog, { from: fromId, to: relay.to, auto: false, manual: true, t: Date.now() }] }));
    setMultiMode(false); setActiveId(relay.to);
    await runTurn(p, relay.to, relayPacket(relay.brief, m.text, byId[fromId].name), fromId, 0, "chat", true, false, relay.brief);
  }
  async function continueRelayFromFeed(f: FeedItem) {
    if (!f.relay || f.relay.done || lockedRef.current) return;
    const p = dataRef.current.activeProjectId;
    const relay = f.relay;
    if (f.mid) markRelayDone(p, f.empId, f.mid);
    else updProj(p, pr => ({ ...pr, feed: pr.feed.map(x => x.id === f.id && x.relay ? { ...x, relay: { ...x.relay, done: true } } : x) }));
    updProj(p, pr => ({ ...pr, relayLog: [...pr.relayLog, { from: f.empId, to: relay.to, auto: false, manual: true, t: Date.now() }] }));
    setMultiMode(false); setActiveId(relay.to);
    await runTurn(p, relay.to, relayPacket(relay.brief, f.text, byId[f.empId].name), f.empId, 0, "chat", true, false, relay.brief);
  }

  /* ── archive (never delete) ── */
  function archiveThread(id: string) {
    const t = P.threads[id];
    if (!t || t.length === 0) return;
    updProj(pid, pr => ({ ...pr, archive: { ...pr.archive, [id]: [...(pr.archive[id] || []), { at: Date.now(), msgs: pr.threads[id] }] }, threads: { ...pr.threads, [id]: [] } }));
    setNote(`${first(byId[id].name)}'s thread archived — restorable, nothing deleted. Their full record stays in Records.`);
  }
  function restoreThread(id: string) {
    const bundles = P.archive[id]; if (!bundles || !bundles.length) return;
    const last = bundles[bundles.length - 1];
    updProj(pid, pr => ({ ...pr, threads: { ...pr.threads, [id]: [...last.msgs, ...pr.threads[id]] }, archive: { ...pr.archive, [id]: bundles.slice(0, -1) } }));
    setNote(`Restored ${first(byId[id].name)}'s archived thread.`);
  }

  /* ── projects ── */
  function switchProject(id: string) {
    if (lockedRef.current) { setNote("Wait for the team to finish replying, then switch project."); return false; }
    if (!d.projects[id]) return false;
    commit(x => ({ ...x, activeProjectId: id }));
    setMultiMode(false);
    setNote(`Switched to project "${d.projects[id].name}". The whole team now works on this app.`);
    return true;
  }
  function saveProject(pe: { id: string | null; name: string; brief: string }) {
    const name = pe.name.trim(), brief = pe.brief.trim();
    if (!name) return false;
    if (pe.id) {
      updProj(pe.id, p => ({ ...p, name, brief, briefHistory: [...(p.briefHistory || []), { at: Date.now(), name: p.name, brief: p.brief }] }));
      setNote(`Project "${name}" updated — the previous name/brief is kept in its history.`);
    } else {
      if (lockedRef.current) { setNote("Wait for the team to finish replying, then create the project."); return false; }
      let id = slug(name).toLowerCase().slice(0, 32);
      while (dataRef.current.projects[id]) id = id + "_" + Math.random().toString(36).slice(2, 5);
      commit(x => ({ ...x, projects: { ...x.projects, [id]: newProject(id, name, brief) }, projectOrder: [...x.projectOrder, id], activeProjectId: id }));
      setMultiMode(false);
      setNote(`Project "${name}" created and opened. Every worker now has its brief as their product context.`);
    }
    return true;
  }

  /* ── multi-send ── */
  const toggleMulti = (on: boolean) => { setMultiMode(on); if (on && multiTargets.size === 0) setMultiTargets(new Set([activeId])); };
  const pickWorker = (id: string) => {
    if (multiMode) setMultiTargets(p => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
    else setActiveId(id);
  };
  const selectAllTargets = () => setMultiTargets(new Set(EMPLOYEES.map(e => e.id)));

  /* ── war room ── */
  const toggleParticipant = (id: string) => setWarParticipants(p => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const setWarPrompt = (s: string) => setWar(pid, w => ({ ...w, prompt: s }));
  const setWarChair = (id: string) => setWar(pid, w => ({ ...w, chair: id }));
  async function convene(prompt?: string) {
    const parts = EMPLOYEES.filter(e => warParticipants.has(e.id));
    const q = (prompt != null ? prompt : P.war.prompt || "").trim();
    if (lockedRef.current || !q || parts.length < 2) return;
    const p = pid, proj = P, chairId = P.war.chair || "marcus";
    setWarRunning(true);
    setWar(p, w => ({ ...w, prompt: q, synth: null, takes: Object.fromEntries(parts.map(x => [x.id, { status: "pending" as const, text: "" }])) }));
    addRecord(p, { empId: "you", source: "operator", text: q, to: parts.map(x => x.id).join(","), via: "war" });
    const collected: Record<string, string> = {};
    await runPool(parts, POOL, async x => {
      try {
        const t = await callClaude(systemPromptFor(x, "war", proj), [{ role: "user", content: q }]);
        collected[x.id] = t;
        setWar(p, w => ({ ...w, takes: { ...w.takes, [x.id]: { status: "done", text: t } } }));
        pushFeed(p, { empId: x.id, text: t, source: "war", mid: null, relay: null });
        addRecord(p, { empId: x.id, source: "war", text: t, question: q });
      } catch (e: any) { setWar(p, w => ({ ...w, takes: { ...w.takes, [x.id]: { status: "err", text: "", code: String(e.message) } } })); }
    });
    const chair = byId[chairId];
    setWar(p, w => ({ ...w, synth: { status: "pending", text: "", chair: chairId } }));
    const body = Object.entries(collected).map(([id, t]) => `— ${byId[id].name} (${byId[id].title}): ${t}`).join("\n\n");
    try {
      const s = await callClaude(systemPromptFor(chair, "chair", proj), [{ role: "user", content: `QUESTION: ${q}\n\nTEAM TAKES:\n${body}` }]);
      setWar(p, w => ({ ...w, synth: { status: "done", text: s, chair: chairId } }));
      pushFeed(p, { empId: chairId, text: s, source: "synthesis", mid: null, relay: null });
      addRecord(p, { empId: chairId, source: "synthesis", text: s, question: q });
    } catch (_) { setWar(p, w => ({ ...w, synth: { status: "err", text: "", chair: chairId } })); }
    setWarRunning(false);
  }
  async function retryTake(empId: string) {
    const q = (P.war.prompt || "").trim();
    if (lockedRef.current || !q) return;
    const p = pid, proj = P;
    setWarRunning(true);
    setWar(p, w => ({ ...w, takes: { ...w.takes, [empId]: { status: "pending", text: "" } } }));
    try {
      const t = await callClaude(systemPromptFor(byId[empId], "war", proj), [{ role: "user", content: q }]);
      setWar(p, w => ({ ...w, takes: { ...w.takes, [empId]: { status: "done", text: t } } }));
      pushFeed(p, { empId, text: t, source: "war", mid: null, relay: null });
      addRecord(p, { empId, source: "war", text: t, question: q });
    } catch (e: any) {
      setWar(p, w => ({ ...w, takes: { ...w.takes, [empId]: { status: "err", text: "", code: String(e.message) } } }));
    }
    setWarRunning(false);
  }

  /* ── sign-off ledger ── */
  function commitSignOff(so: SignOffDraft) {
    if (!so.title.trim()) return;
    const entry: LedgerEntry = {
      id: `L${Date.now().toString(36)}`,
      n: P.ledger.length + 1,
      at: Date.now(),
      empId: so.empId,
      title: so.title.trim(),
      decision: so.decision.trim(),
      gates: { ...so.gates },
      notes: so.notes.trim(),
      evidence: (so.evidence || "").slice(0, 1200),
      mid: so.mid,
    };
    updProj(pid, pr => ({ ...pr, ledger: [...pr.ledger, entry], records: [...pr.records, signoffRecord(entry)] }));
    setNote(`Signed off #${entry.n} — "${entry.title}" filed to the ledger and the record.`);
  }

  /* ── corrections (originals always kept) ── */
  function commitCorrection(c: CorrectionDraft) {
    if (c.kind === "record") {
      if (!c.text.trim()) return;
      updProj(c.pid, pr => ({ ...pr, records: pr.records.map(r => r.id === c.id ? { ...r, corrections: [...(r.corrections || []), { at: Date.now(), text: c.text.trim(), note: c.note.trim() }] } : r) }));
    } else {
      updProj(c.pid, pr => ({ ...pr, ledger: pr.ledger.map(e => e.id === c.id ? { ...e, corrections: [...(e.corrections || []), { at: Date.now(), decision: c.text.trim(), notes: (c.notes || "").trim(), note: c.note.trim() }] } : e) }));
    }
    setNote("Correction filed — the original is kept underneath it.");
  }

  const markRead = (id: string) => updProj(pid, p => ({ ...p, feed: p.feed.map(x => x.id === id ? { ...x, read: true } : x) }));
  const markAllRead = () => updProj(pid, p => ({ ...p, feed: p.feed.map(f => ({ ...f, read: true })) }));

  /* ── export / backup / restore ── */
  async function share(doc: Doc | null, done: string, empty = "Nothing to export yet.") {
    if (!doc) { setNote(empty); return; }
    try { await shareDoc(doc); setNote(done); }
    catch (e: any) { setNote(`Couldn't open the share sheet (${e && e.message ? e.message : "unknown"}). Nothing was lost.`); }
  }
  async function exportBackup() {
    try {
      await shareDoc(backupDoc(dataRef.current));
      commit(x => ({ ...x, lastExportAt: Date.now() }));
      setNote("Backup file made — every project, thread, record and ledger entry. Save it somewhere safe; Restore can load it on any device.");
    } catch (e: any) { setNote(`Couldn't make the backup file (${e && e.message ? e.message : "unknown"}). Your record is still saved on this phone.`); }
  }
  function restoreFromText(name: string, text: string) {
    if (lockedRef.current) { setNote("Wait for the team to finish replying, then restore."); return; }
    try {
      const inc = rootFromAny(JSON.parse(text));
      let res = { merged: 0, added: 0 };
      commit(x => { const r = mergeRoot(x, inc); res = r; return r.root; });
      setNote(`Restored from ${name}: ${res.merged} project(s) merged, ${res.added} added. Nothing on this phone was removed.`);
    } catch (_) { setNote(`Couldn't read ${name} — it isn't a Cali Valley Bots or GT console backup. Nothing was changed.`); }
  }
  async function restoreFromFile() {
    try {
      const picked = await pickBackupText();
      if (picked) restoreFromText(picked.name, picked.text);
    } catch (e: any) { setNote(`Couldn't open that file (${e && e.message ? e.message : "unknown"}). Nothing was changed — you can also paste a backup from the clipboard.`); }
  }

  /* ── sync (optional): encrypted with the sync code, same server and format as the web app ── */
  async function syncNow() {
    const s = settingsRef.current;
    const code = (s.syncCode || "").trim();
    if (code.length < 12) { setNote("Set a sync code of at least 12 characters in Settings first — use the same code on every device."); return; }
    if (lockedRef.current || syncing) return;
    const base = (s.syncUrl || DEFAULT_SYNC_URL).replace(/\/+$/, "");
    setSyncing(true);
    setNote("Syncing — working out the keys from your sync code (a few seconds the first time)…");
    try {
      const { id, key, legacyId, legacyKey } = await syncKeys(code);
      const [r, lr] = await Promise.all([fetch(`${base}/${id}`), fetch(`${base}/${legacyId}`).catch(() => null)]);
      if (r.status !== 200 && r.status !== 404) throw new Error(`server ${r.status}`);
      let pulled: { merged: number; added: number } | null = null, legacyRead = false;
      const mergeIn = (remote: unknown) => {
        const inc = rootFromAny(remote);
        let res = { merged: 0, added: 0 };
        commit(x => { const m = mergeRoot(x, inc); res = m; return m.root; });
        pulled = pulled ? { merged: Math.max(pulled.merged, res.merged), added: pulled.added + res.added } : res;
      };
      if (r.status === 200) {
        let remote: unknown;
        try { remote = openJSON(await r.text(), key); } catch (_) { throw new Error("couldn't decrypt — wrong sync code?"); }
        mergeIn(remote);
      }
      /* a record synced before the split-key change: still readable, merged in, left in place */
      if (lr && lr.status === 200) {
        try { mergeIn(openJSON(await lr.text(), legacyKey)); legacyRead = true; } catch (_) {}
      }
      const migrated = legacyRead && r.status === 404;
      const { lastExportAt: _e, lastSyncAt: _s, ...rest } = dataRef.current;
      const put = await fetch(`${base}/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: sealJSON({ ...rest, savedAt: Date.now() }, key, Crypto.getRandomBytes(12)) });
      if (!put.ok) throw new Error(`server ${put.status}`);
      commit(x => ({ ...x, lastSyncAt: Date.now() }));
      const got = pulled as { merged: number; added: number } | null;
      setNote((got ? `Synced — pulled ${got.merged + got.added} project(s) from the cloud, merged, and pushed this phone's record back. Nothing removed.` : "Synced — this phone's record is now in the cloud (encrypted with your sync code).") + (migrated ? " Your older synced record was read and re-filed at the new split-key address; the old copy is left where it was." : ""));
    } catch (e: any) {
      setNote(`Sync failed (${e && e.message ? e.message : "network"}). Nothing was lost — your record is still saved here.`);
    }
    setSyncing(false);
  }

  async function saveSettings(draft: Settings) {
    const s: Settings = { ...draft, proxyUrl: (draft.proxyUrl || "").trim(), apiKey: (draft.apiKey || "").trim(), model: (draft.model || "").trim(), syncUrl: (draft.syncUrl || "").trim() || DEFAULT_SYNC_URL, maxTokens: Math.max(256, Math.min(64000, Number(draft.maxTokens) || DEFAULT_MAX_TOKENS)) };
    setAI(s); setSettings(s);
    try { await saveString(SETTINGS_KEY, JSON.stringify(s)); setNote("Settings saved on this phone only. They are never synced or exported."); }
    catch (_) { setNote("Settings applied for this session, but this phone couldn't save them."); }
  }

  const value: Store = {
    ready: !!data, data: d, P, pid, settings, note, setNote, activeId, setActiveId, autoRelay, setAutoRelay,
    multiMode, multiTargets, toggleMulti, pickWorker, selectAllTargets,
    busy, warRunning, syncing, locked, unread, pendingHandoffs, exportDue, canSync,
    send, startLine, retryTurn, testLink, continueRelayFromThread, continueRelayFromFeed, archiveThread, restoreThread,
    switchProject, saveProject, warParticipants, toggleParticipant, setWarPrompt, setWarChair, convene, retryTake,
    commitSignOff, commitCorrection, markRead, markAllRead, share, exportBackup, restoreFromFile, restoreFromText, syncNow, saveSettings,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export { APP_NAME };
