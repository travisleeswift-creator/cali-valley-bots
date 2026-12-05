// v3.0 checks: the Cali Valley Art 1.5 standard in Bots, with every saved record, the Sync
// namespace and the ledger gates unchanged. Run: node tests/v30-unit.mjs
import fs from "node:fs";
import path from "node:path";
import { transformSync } from "esbuild";

const raw = fs.readFileSync("src/App.jsx", "utf8");
const src = raw + "\nexport { EMPLOYEES, PHASES, CVS, GATES, STORE_KEY, SETTINGS_KEY, LEGACY_KEYS, APP_NAME, APP_VERSION, DEFAULT_SYNC_URL, ATT_KEY, RELAY_RULES, LINE_TEXT, DESIGN_SEATS, DESIGN_CHAIR, baseIdentity, normalizeProject, normalizeRoot, freshRoot, syncKeys, cvOf };\n";
const out = transformSync(src, { loader: "jsx", format: "esm", jsx: "automatic" }).code;
const tmp = path.resolve("tests/.app-under-test-v30.mjs");
fs.writeFileSync(tmp, out);
const M = await import(tmp + "?" + Date.now());
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log("  ✓", m); } else { fail++; console.log("  ✗", m); } };
const team = JSON.parse(fs.readFileSync("team/team.json", "utf8"));
const IDS = ["marcus", "elena", "kai", "levi", "nicole", "sophia", "alexander", "diego", "amara", "isabella", "jonas"];

console.log("identity and data safety (nothing a saved record depends on moved)");
ok(M.APP_NAME === "Cali Valley Bots" && M.APP_VERSION === "3.0", "Cali Valley Bots 3.0");
ok(M.STORE_KEY === "cali_valley_bots_v1" && M.SETTINGS_KEY === "cali_valley_bots_settings_v1" && M.ATT_KEY === "cali_valley_bots_files_v1", "storage keys unchanged");
ok(JSON.stringify(M.LEGACY_KEYS) === JSON.stringify(["gt_console_v3", "gt_console_v2", "gt_console_v1"]), "GT console import keys kept");
ok(M.DEFAULT_SYNC_URL === "https://cali-valley-bots.travisleeswift.workers.dev/api/sync", "sync URL unchanged");
ok(/salt: enc\.encode\("cali-valley-bots-sync-v1"\)/.test(raw) && /enc\.encode\("cvb-sync-v2"\)/.test(raw) && /"cvb:storage-id"/.test(raw) && /"cvb:record-encryption"/.test(raw), "sync key derivation labels unchanged (existing Sync blobs still open)");
ok(JSON.stringify(M.GATES.map(g => g.key)) === JSON.stringify(["levi", "jonas"]), "ledger gate keys stay levi + jonas");
const k1 = await M.syncKeys("test-code"), k2 = await M.syncKeys("test-code");
ok(k1.id === k2.id && k1.id.length === 64, "sync id is deterministic");
ok(M.freshRoot().activeProjectId === "gt" && M.freshRoot().projects.gt.name === "GT · Get This", "fresh record still starts with the GT project");

console.log("an old (v2.2) record loads, with its threads and ledger intact");
const old = { v: 1, app: "Cali Valley Bots", activeProjectId: "gt", projectOrder: ["gt", "p2"], projects: {
  gt: { id: "gt", name: "GT · Get This", brief: "b", threads: { marcus: [{ id: "m1", role: "user", text: "hi", ts: 1 }] }, archive: {}, feed: [], relayLog: [], ledger: [{ id: "l1", n: 1, at: 5, empId: "levi", title: "Auth", decision: "ok", notes: "", gates: { levi: true, jonas: false }, corrections: [] }], records: [], war: { prompt: "q", chair: "marcus", takes: {}, synth: null } },
  p2: { id: "p2", name: "Other", brief: "", threads: {}, war: { chair: "elena" } } } };
const r = M.normalizeRoot(JSON.parse(JSON.stringify(old)));
ok(r.projects.gt.threads.marcus.length === 1 && r.projects.gt.threads.elena.length === 0, "thread kept; every worker has a thread");
ok(r.projects.gt.ledger[0].gates.levi === true && r.projects.gt.ledger[0].gates.jonas === false, "ledger gates kept");
ok(r.projects.p2.war.chair === "elena" && r.projects.gt.war.chair === "marcus", "War Room chairs kept");

console.log("the team and the development line");
ok(M.EMPLOYEES.length === 11 && IDS.every(id => M.EMPLOYEES.some(e => e.id === id)), "the same 11 specialists");
ok(M.EMPLOYEES.map(e => e.station).join() === "1,2,3,4,5,6,7,8,9,10,11", "stations 1 to 11 in order");
ok(M.EMPLOYEES[0].id === "elena" && M.EMPLOYEES[10].id === "jonas" && M.EMPLOYEES[0].prev === null && M.EMPLOYEES[10].next === null, "line runs Elena → Jonas");
ok(M.EMPLOYEES.every((e, i) => (i === 0 || e.prev === M.EMPLOYEES[i - 1].id) && (i === 10 || e.next === M.EMPLOYEES[i + 1].id)), "prev/next links agree");
ok(M.EMPLOYEES.every(e => e.responsibilities.length >= 4 && e.qualityStandards.length >= 3 && e.definitionOfDone.length >= 3 && e.escalation.length >= 2 && e.handoffs.length >= 3 && e.takes && e.output), "every station has duties, standards, done, escalation, hand-offs, inputs and outputs");
ok(M.EMPLOYEES.every(e => e.handoffs.every(h => IDS.includes(h.with) && h.with !== e.id)), "hand-offs name real teammates, never the owner");
ok(M.EMPLOYEES.find(e => e.id === "levi").gate === "G3 Crypto gate" && M.EMPLOYEES.find(e => e.id === "jonas").gate === "G5 QA & release", "Levi signs the Crypto gate, Jonas the QA gate");
ok(team.employees.length === 11 && team.employees.every(e => fs.existsSync("team/" + e.cv) && fs.existsSync("team/" + e.avatar)), "team.json, 11 CVs and 11 avatars exist");
ok(fs.existsSync("team/TEAM.md"), "TEAM.md handbook exists");

console.log("existing roster text kept word for word");
const orig = JSON.parse(fs.readFileSync("team/source/roster.json", "utf8"));
ok(IDS.every(id => { const e = M.EMPLOYEES.find(x => x.id === id), o = orig[id]; return e.name === o.name && e.title === o.title && e.pod === o.pod && e.owns === o.owns && e.dossier === o.dossier; }), "name, title, pod, owns and dossier unchanged for all 11");

console.log("full CVs in the Art format, original record kept");
ok(IDS.every(id => (M.CVS[id] || "").length > 8500), "every CV is at least 8,500 characters (v2.2 had 4,200 to 7,900)");
ok(IDS.every(id => ["## Personal statement", "## Background", "## Career highlights", "## Professional experience", "## Education", "## Awards and honours", "## Skills", "## Job role and responsibilities", "## Career record (original)"].every(h => M.CVS[id].includes(h))), "every CV has the Art sections");
ok(IDS.every(id => { const t = fs.readFileSync(`team/source/original-cvs/${id}.txt`, "utf8").trim(); return M.CVS[id].includes(t); }), "every original CV is carried unchanged inside the new one");
ok(IDS.every(id => M.CVS[id].includes("AI team persona, not a real person")), "persona notice on every CV");
ok(IDS.every(id => !/!\[[^\]]*\]\(/.test(M.CVS[id])), "avatar image line stripped from the in-app CV");
const prompt = M.baseIdentity(M.EMPLOYEES.find(e => e.id === "levi"), { name: "T", brief: "x" });
ok(prompt.indexOf("YOUR FULL CV") > 0 && prompt.includes(M.CVS.levi) && prompt.includes("YOUR STATION ON THE DEVELOPMENT LINE: #5 of 11"), "the CV and the station are in every prompt");
ok(prompt.includes("Cali Valley Bots build team") && !/Cali Valley Art|Isolde|games studio/.test(prompt), "prompt says Bots, no Art leftovers");

console.log("relay rules (Art 1.3 to 1.5)");
ok(/full reply/.test(M.RELAY_RULES) && /Open items/.test(M.RELAY_RULES) && /already had it/.test(M.RELAY_RULES) && /Never write "unchanged"/.test(M.RELAY_RULES) && /last station/.test(M.RELAY_RULES) && M.RELAY_RULES.includes("jonas is the last station"), "full hand-off, open items, no ping-pong, carry lists, end-of-line stop");
ok(/LOOP_VISITS = 2/.test(raw) && /MAX_CHAIN = 8/.test(raw), "loop guard and the 8-hand-off pause");
ok(M.DESIGN_CHAIR === "marcus" && M.DESIGN_SEATS.join() === "amara,alexander,sophia,diego,isabella", "Design & Brand round seats unchanged");
ok(!/Cali Valley Art|cali_valley_art|isolde|Look Lock/i.test(raw.slice(raw.indexOf("*/")).split("/* @@CVS-START")[0]), "no Art names left in the app code");

console.log(`\n${pass} passed, ${fail} failed`);
fs.rmSync(tmp, { force: true });
process.exit(fail ? 1 : 0);
