# Cali Valley Bots

## 3.1.3 — 13 Dec 2026 · Live on the main site, NVIDIA NIM, xAI Grok and Qwen in the AI link
Travis's request: put the v3.1 console on the live site and make it work with an NVIDIA NIM key, free Grok and Qwen.
- **Settings → AI link** now lists **NVIDIA NIM**, **xAI Grok** and **Qwen (Alibaba Cloud Model Studio)** next to Anthropic, OpenAI, OpenRouter and Groq. Picking one fills its Base URL and a suggested model; the Model box offers that provider's current models and still takes any model id typed in. The API key box shows each provider's key shape (nvapi-…, xai-…, sk-…, sk-or-…).
- **NVIDIA NIM goes through the site's relay.** NVIDIA doesn't accept calls straight from a web page, so the Worker has a pass-through at /api/ai/nvidia/chat/completions. It forwards the caller's own key to NVIDIA and never stores or logs it. xAI, Qwen and OpenRouter accept calls from the page, so they go direct.
- **OpenRouter** suggests a free model (":free" ids).
- A 400 reply now also mentions a wrong key (xAI answers a wrong key with 400).
- **Deploy:** scripts/deploy-gen.mjs targets the live Worker (cali-valley-bots) and writes a service worker (scripts/sw.template.js, same rules as the live v2.2 one) with a new cache name, so installed phones pick up v3.1. index.html registers it outside Claude.
- Unchanged: the design, wording, team, CVs, line, storage keys and sync.

## 3.1.2 — 11 Dec 2026 · Build it: big files written in sections
- A file that came back empty, or failed last time, is written in sections: its writer lists the sections (3 to 6), then writes one per reply, each carrying on from the file so far, and the app joins them. The writer still writes every line.
- A section cut off by the reply-length limit carries on from where it stopped. If a section fails, the finished sections are kept and Resume carries on from the next one.

## 3.1.1 — 11 Dec 2026 · Build it: a window that scrolls, files you can watch being written, cut-off files carried on
- The code window fits the visible screen and scrolls; its bottom row (Resume, Build again, Download zip, Copy, Whole project zip, Push to GitHub) is pinned on screen.
- On the Claude page, the file being written fills in as the text arrives, with a cursor at the end. Only finished or cut-off text is saved.
- A file cut off by the reply-length limit carries on from its last unfinished line (up to four more parts per run); pieces are joined with repeated text removed. Resume carries on a cut-off file instead of writing it again.
- If a carry-on call fails, the part already written is kept.
- The wordmark still reads "Cali Valley Bots v3.1".

## 3.1 — 9 Dec 2026 · Briefs by upload or paste, War Room answers onto the line, advice notes, Claude Opus 5.5
Travis's request: upload options for briefs (as in Cali Valley Art), Convene's answer pushed onto the line, upload or paste text, Opus 5.5 plugged in, and advice notes in the Edit options.
- **Start the line takes files and pasted text.** Use the clip (text, PDF or Word), drop a file on the box, or use **Paste** to add long text as a named document. Elena receives the documents with the brief, and their names are filed in Records.
- **Paste text everywhere a document can go:** Start the line, Elena's chat, and the War Room. Pasted text is sent like an uploaded file (named "Pasted text 1", or a name you choose).
- **War Room → the line.** Under the room's answer (and the Design & Brand summary) there are now two buttons. **Send to the line → Elena** starts the line with the answer, and the question it answered. **Edit it first in Start the line** puts it in the box to change before sending.
- **Edit project has advice notes.** A new "Advice notes for the team" field holds your standing rules for the project. Every member receives the notes with the brief on every reply, and they are kept in the project's history when edited.
- **Edit project helps with the brief:**
  - Short advice on what makes a strong brief and what to put in advice notes.
  - A character count, with a warning when the brief is long.
  - **Add text from a file**, which reads a text, PDF or Word file into the brief box to check before saving.
- **Claude model (Claude page only):** the team now asks for **Claude Opus 5.5** at **high** effort by default. In Settings → Claude model you can change it to the most capable tier or your account's everyday model, and set the effort to high, medium or low. Settings shows which model answered last. If Opus 5.5 isn't available to the account, Claude answers on the most capable tier instead, without an error.
- The Design & Brand round's lead label now follows the lead's name instead of a fixed one.
- **The name on the front matches the zip:** the wordmark on the landing screen and in the sidebar reads "Cali Valley Bots v3.1", the same as `cali-valley-bots-v3.1.zip`, and the page is titled the same.
- **The bottom of the app always shows.** In Claude's full view the page could sit lower than the window, hiding the end of the sidebar (Export backup, Restore) and the message box. The app now measures how much of its bottom the window hides and makes itself that much shorter. The sidebar also ends with extra space below its last item.
- Version 3.1. Phone app 3.1.0 (advice notes reach the team's prompts on the phone too; the phone's edit screen is unchanged).

## 3.0 — 9 Dec 2026 · Built like Cali Valley Art v1.5
Travis's request: build Cali Valley Bots "the same as cali vali art v1.5 is built".
- **New engine.** Bots now runs on the Cali Valley Art v1.5 console. This brings the neon development Line view, Start the line, the full-reply hand-offs, the text-and-code line rule, the loop guard, the end-of-line stop, the size guard, and document upload in the War Room and station 1. It also keeps the Design & Brand round, Build it, zip, GitHub, Records, the Ledger, backups and Sync.
- **Same team, same CVs.** The 11 Bots specialists. Their names, titles, pods, what they own, dossiers and full CVs are copied word for word from v2.2.
- **Station details written for v3.0 from each CV.** The Art engine's line needs a motto, responsibilities, quality standards, definition of done, escalation and hand-offs for each agent (`team/team.json`).
- **The app development line** (ASSUMPTION, for Travis to confirm):
  - Elena (brief, G0) → Amara (design, G1) → Marcus (architecture, G1).
  - Levi (security) → Kai (backend) → Diego (PWA and offline, G2).
  - Alexander (web) → Sophia (mobile) → Isabella (media and data correctness, G3).
  - Nicole (deploy and cost, G4) → Jonas (QA and release, G5).
  - Four phases: Define, Build the core, Build the experience, Launch & ship.
- **Named roles:**
  - Build it: Marcus plans the files.
  - Design & Brand round: Amara leads with Alexander, Sophia, Diego and Isabella; Marcus chairs.
  - War Room chair: Marcus, Elena or Jonas.
  - Ledger gates: Design Lock (Amara), Security (Levi) and QA (Jonas).
- **Own data.**
  - New storage keys (`cali_valley_bots_v3`, `cali_valley_bots_v3_settings`) and sync salts.
  - The v2 record is never read, written or changed.
  - A v2 backup file restores into v3, and its Security and QA gate ticks are kept.
- **Phone app** updated to match: Expo app `Cali Valley Bots`, slug `cali-valley-bots-v3`, version 3.0.0.
- **Deploy:** its own Worker name (`cali-valley-bots-v3`), so the live v2 site is never replaced.
- Version shown in the app: 3.0.

---

# Engine history (Cali Valley Art 1.0–1.5)
The engine v3.0 runs on, as recorded in the Cali Valley Art changelog. The names in it are Art's team.

## 1.5 — 1 Dec 2026 · End-of-line stop and full carried lists
Travis's request ("Yes, add both") after the line reached Mateo (station 14) and started a second lap on its own, and after Dmitri's 14-item list was passed along as "unchanged" and never arrived.
- **End-of-line stop.** A hand-off from the last station on the line (Mateo) no longer fires on its own. The run stops, the note says so, and the hand-off waits behind its Continue button if Travis wants another lap. Web and phone.
- **Two new relay rules.** Carried lists and open items are copied in full, never written as "unchanged" (the next teammate sees only the sender's reply). The last station ends the run with the open items and owners and doesn't relay unless the operator asks. Web and phone.
- Version shown in the app: 1.5. Phone app 1.5.0.
- Unchanged: data, storage keys, CVs, team, gates, full hand-offs, the loop guard, the size guard and the pause after 8 hand-offs.

## 1.4 — 1 Dec 2026 · Loop guard and size guard
Travis's request ("yes make the 2 fixes") after the line looped: Tomás, Mateo, Dmitri and Rafael passed work between themselves 11 times in 8 minutes on one topic, and stations 6–13 were never reached.
- **Loop guard.** A chain now remembers who it has reached. If a hand-off would take the work to someone for a third time in the same chain, the chain pauses and the note shows the path (e.g. Rafael → Dmitri → Mateo → Tomás → Dmitri → Mateo → Tomás → Mateo). Nothing is lost: the hand-off waits behind its Continue button. The path is kept through a Retry. Web and phone.
- **Two new relay rules.** Items that need a real run (measurements, captures, generated test vectors, device tests) or the operator's decision go under "Open items" with an owner, and are not a reason to hand off. Don't send work back to someone who has already had it in this run unless the work can't continue without them. Web and phone.
- **Size guard for long chats (Claude console only, `claude-chat-console` branch).** When one call would pass Claude's size limit, the oldest messages of that member's thread are left out of that call only, with a note telling the member. The CV, the brief and the newest messages stay. The thread and Records keep every message. This runs after the existing steps for attached documents and War Room takes.
- Version shown in the app: 1.4. Phone app 1.4.0.
- Unchanged: data, storage keys, CVs, team, gates, full hand-offs and the pause after 8 hand-offs.

## 1.3 — 1 Dec 2026 · Full hand-offs and the text-and-code line rule
Travis's request ("fix both") after the line stalled at station 7 (Odalys).
- **Hand-offs carry the full reply.** A relay used to send the next station only the sender's one-line brief, so Odalys never saw Isolde's frame C camera and palette numbers. Now the next station receives the brief plus the sender's full reply (up to 12,000 characters; anything longer is noted as being in the sender's thread). The thread still shows only the brief. Applies to automatic relays and to the Continue buttons in a thread and in the feed. Web (`src/App.jsx`) and phone (`expo/src/lib/core.ts`, `store.tsx`).
- **Line rule: text and code only.** Every prompt now tells each agent that nobody in the console can make, send or open 3D models, images, screenshots, captures, recordings or commits. They must put the whole deliverable in the reply as a spec with exact numbers or as code, mark missing inputs as ASSUMPTION and keep the line moving. Real files come from Build it.
- Relay rules gain one line: use the details in the sender's full reply; never ask them to resend.
- The version shown in the app is now 1.3 (it had stayed at 1.1 through 1.2). Phone app version 1.3.0.
- Nothing else changed: data, storage keys, CVs, team, gates and the chain limit of 8 are the same.

## 1.2 — 28 Nov 2026 · Standalone studio
- Travis's decision: Cali Valley Art is separate from Cali Valley Bots. If more staff are needed, they are added to this studio.
- Removed all 24 standing hand-offs to Cali Valley Bots members from `team/team.json`; escalations that went to Bots members now go to Travis.
- `team/TEAM.md`: section 6 is now "A standalone studio"; the Bots group and its dotted lines are gone from the org chart; the Ship stage and G5 gate no longer name Bots members.
- CVs: Isolde's and Priya's lines that named Cali Valley Bots were reworded.
- `npm run team` regenerated the web and phone copies. Nothing else changed.

## 1.1 — 27 Nov 2026 · Neon studio identity
- Its own development company, not a Bots reskin: new neon logo (a valley "V" drawn as the development line), new favicon, web app icons + manifest (Add to Home Screen), new Expo icon, adaptive icon and splash.
- Neon look: near-black navy base, cyan / magenta / electric-violet neon with Cali gold, glowing borders and text, glass panels, drifting aurora background with a faint grid (transform-only; off under reduced motion; lighter on phones).
- Line view: a neon development line across the top — 14 lit stations joined by an animated light path showing the hand-off flow; a station pulses while its agent is working; tap a station to open that agent's chat. Phases get glowing rails.
- Neon agent accents (team.json → gen-team), avatar glow rings, neon send / CTA buttons, chat bubbles, cards, modals, command palette and phone tab bar.
- Landing: synthwave sun and moving neon grid, studio kicker, new copy, 3-step onboarding (connect AI key → brief Isolde → watch it ship). `/#studio` opens straight into the studio.
- Type: Space Grotesk + Inter + JetBrains Mono (lighter than before).
- Own sync namespace: sync keys now derive from `cali-valley-art-sync-v1` / `cva-sync-v1` (web and Expo). The app's sync store was empty when this changed, so nothing was stranded.
- Removed leftover Bots wording in the sidebar. Storage keys, full-CV prompting, data shape, merge rules and the Worker's SYNC binding are unchanged.
- Expo: theme colours match the web app; fonts unchanged in the phone app (still Bricolage/Inter/Plex — switching needs new font packages).

## 1.0 — 27 Nov 2026
- New app, separate from Cali Valley Bots. Built on the Bots v2.1 engine (web + Expo).
- 14-agent graphics & games team on a 14-station development line; Line view; Start the line.
- Full CVs wired into every prompt (web `const CVS`, phone `cvs.ts`), viewable in the app.
- Studio gates in the ledger: Look Lock, Performance, QA.
- Fixes: hard-coded "All 11", setup banner when no AI link, phone tab bar fits 7 views, favicon.

---

# Inherited Cali Valley Bots history (for reference)

# Changelog

## v2.1 — 15 Nov 2026

**Push to GitHub grows up: one repo per project, the whole project in one zip, and attached data and images.** These are the gaps the Cali Valley Studios full build exposed (five builds became five partial repos, and the questionnaire file and the icons couldn't travel). The data key and shape, merge rules, no-delete rules, the damaged-record guard, the inside-Claude keyless call and the GitHub token path are unchanged. `src/App.jsx` still imports only `react`. No new dependencies.

### Later builds are new commits on the project's own repo
- The first push of a project makes a new repo, exactly as before, and now also records GitHub's repo id with the link.
- Every later push of the same project adds **one new commit** to that repo. The commit holds the repo's current tree with this build's files laid on top (`base_tree`), so nothing already there is dropped. The button reads **Push to *repo* (new commit)**, and the code view shows **Project repo**.
- Cali Valley writes only to a repo it made itself. Before every later push it checks GitHub's repo id against the one it recorded.
  - If the repo is gone, it refuses with a plain reason and writes nothing.
  - If a different repo now has that name, it does the same.
  - Either way it offers **New repo instead**.
- No force-push, ever. If the branch moved while pushing, it stops ("press Push again"); the other person's commit is kept.
- **New repo instead** makes a fresh repo for this build; that repo becomes the project's repo from then on.
- Repo links from v1.3–v2.0 have no recorded id, so they are never written to again; the next push makes a fresh repo.
- The rule that an existing repo is never written to stays: a new repo still skips every name that is taken.
- Commit links are kept per build (`…/commit/<sha>`), so merging records keeps every push.

### Whole-project zip
- **Whole project zip**, in the code view and the Ledger: every build of the project combined, oldest first, so the latest copy of each file wins. Attached files are included, plus `CALI-VALLEY-MANIFEST.md` (each file, the build it came from, and any attached file not on this device).
- Same pattern as every export: **Download started**, never "downloaded", with **Copy instead** (every text file as one document).

### Attached files
- **Attach files** in the code view adds data and images to a build, into a folder you type (or the top).
- Names are kept **exactly**. They never go through the path cleaner used for generated files; an unsafe name (`..`, absolute or drive path, backslash, control characters, `.git`) is refused, never rewritten. Up to 20 MB each.
- Attached files go into Push to GitHub (as base64 blobs, byte for byte), Download zip and the whole-project zip.
- The bytes stay on this device under `cali_valley_bots_files_v1:<build>:<path>`, outside the saved record. The record, backups, exports and Sync carry only the name, size and type.
  - If storage is full, the file is held for this session only and the code view says so.
  - A push with a missing attached file stops before sending anything.
- A file can be removed until it is pushed, then it stays. Attaching and removing are logged in Records.

### File-name fix: approved and locked
- Travis approved the v2.0 rule (15 Nov 2026), and it is now **required**: Build it keeps `( )` route groups and `[ ]` dynamic routes in file names (`app/(portal)/tickets/[id].tsx`). Without it, Expo Router and Next.js routes break. The rule is covered by `tests/v151-unit.mjs` and by new checks in `tests/v21-unit.mjs`, including a full file plan with route groups and dynamic routes.

### Tests
- New `tests/v21-unit.mjs` (48 checks), against a stateful mocked GitHub with repo ids, blobs, trees, commits and branch heads:
  - the second and third builds land as new commits on the first repo;
  - a repo with the same name but another id is refused with no writes, as is a deleted repo;
  - a moved branch is never forced;
  - the whole-project zip holds files from both builds and is valid under `unzip -t`;
  - attached PNG and JSON files survive byte for byte into both the commit and the zip;
  - the token is never in a URL, a body or a result.
- New `tests/v21-e2e.py` (33 checks) does the same in the browser, plus:
  - the record and backup hold no token and no attached bytes;
  - **New repo instead** works;
  - attached files survive a reload.
- Existing tests brought up to date where they still expected v1.3 behaviour, with each change noted in the test:
  - `tests/v13-e2e.py` builds without the design round, which v1.5 requires, and expects 7 files, since v1.5 adds `.gitignore`;
  - `tests/v13-unit.mjs` "duplicates removed" also expects the `.gitignore` v1.5 adds;
  - the version checks in `tests/v13-e2e.py` and `tests/v14-e2e.py` now read the version from `App.jsx`.

All suites pass:

| Suite | Result |
|---|---|
| `v13-unit` | 41/41 |
| `v14-unit` | 56/56 |
| `v15-unit` | 44/44 |
| `v151-unit` | 12/12 |
| `v21-unit` | 48/48 |
| `v13-e2e` | pass |
| `v14-e2e` | pass |
| `v15-e2e` | pass |
| `v15-records-e2e` | pass |
| `v15-sync-e2e` (against a local Worker) | pass |
| `v152-e2e` | pass |
| `v21-e2e` | pass |

## v2.0 — 15 Nov 2026

Travis's OK: "rename file v2 and keep design and brand button fix".
- **Build it keeps file names as written** (was v1.5.1): `( )` route groups and `[ ]` dynamic routes are no longer turned into underscores. Expo Router and Next.js apps (such as Cali Valley Studios) need this; it is approved and required (see v2.1).
- **The War Room round buttons never reuse the question just sent** (was v1.5.2): switching to the Design & Brand round puts its own prompt in the box; anything newly typed is kept.
- Data key and shape unchanged; v1.5 records and backups load as they are.

## v1.5 — 14 Nov 2026

**Design & Brand round and a higher bar.** From Travis's v1.5 brief: Cali Valley should no longer ship "the first functional plan that works". Part 1 of that brief (any AI provider) was already delivered in v1.4. The data key and shape, merge rules, no-delete rules, the damaged-record guard, the inside-Claude keyless call and the GitHub token path are unchanged. `src/App.jsx` still imports only `react`. No new dependencies. The Expo app stays at 1.2.0.

### Design & Brand round (War Room)

- The War Room has two rounds: **1 · Functional round** (as before) and **2 · Design & Brand round**, which runs after the functional round and before Build it.
- **Seats:** Amara leads, then Alexander, Sophia, Diego and Isabella. Marcus chairs and holds the performance gate. The seats are fixed in this round.
- **Order:** Amara answers first. The other four then answer **with Amara's direction and the functional summary in front of them**, so the round builds on itself.
- **Operator prompt** (filled in, editable) forces:
  - a locked design system (colour roles, type scale, spacing, motion rules, reduced-motion behaviour);
  - 3–5 key layouts at phone and desktop;
  - an explicit graphics / 3D decision (where, cost, fallback, or "not used, and why");
  - component states (empty, loading, error, success);
  - one designed signature moment.
- **Marcus's summary** must use fixed headings: DESIGN SYSTEM, KEY LAYOUTS, GRAPHICS / 3D, COMPONENT STATES, SIGNATURE MOMENT, PERFORMANCE BUDGET (LCP, total JS, CLS, any 3D limit), REJECTED, and FREE TIER AND OFFLINE (restating the concrete limits).
- **Where it is kept:** the round is filed as ordinary records with two new sources, "Design & Brand take" and "Design & Brand summary". Earlier summaries are kept; the latest one (with corrections respected) is the one in force.
- **Build it sees it:** the plan call and **every file call** carry the full summary, marked binding.

### Build it asks for the round first

- With no design summary on record, Build it stops and offers **Open Design & Brand round** or **Build without it**.
- "Build without it" is written into Records as the operator's choice. Resume is not affected.

### Higher bar in the first War Room

- Amara, Alexander and Sophia get a compact take (up to 140 words) that must state, with real values:
  - Amara: the type scale, the spacing system, colour roles, and how placeholders are styled so they look deliberate;
  - Alexander: phone and desktop layout rules, and the empty, loading, error and success state of every component he owns;
  - Sophia: phone-first layout rules, and the same four states for every screen she owns.
- The other eight seats keep the short 2–4 sentence take.

### File plan and sign-off

- `.gitignore` is always a named file owned by Nicole, covering `.data/`, `.dev.vars`, `.env`. If the plan forgets it, the app adds it.
- The plan must state **image rules** (format, max size after resize on the device, storage key) and the **free-tier limits** (storage writes per day, form throttle, no writes on page views). Both show in the code view and go to every file writer.
- Each file can carry a **gate** (`security`, `qa`). Gated files are marked "still open — review after Build it" in the code view, in the file tree and in what the writers see; the README must list them as open.
- The plan may now list up to 20 files (was 18).

### Tests

- `npm run test:v15` (`tests/v15-unit.mjs`, 44 checks): the round's prompts and headings, the higher bar for the three seats only, the design summary lookup, `.gitignore`, gates, image rules and limits.
- `tests/v15-e2e.py` (26 checks, AI mocked): the Build it stop, the round's order and context, records, reload, the summary reaching every Build it call, the tightened plan, the functional round unchanged, and "Build without it" recorded.
- `tests/v15-records-e2e.py` (12 checks): every reply filed; two design rounds keep both summaries; the store identical after reload; backup holds everything; restore on a fresh device; restore into a device with its own records keeps both; a damaged store is set aside byte for byte.
- `tests/v15-sync-e2e.py` (5 checks): three browsers sharing records through the real sync Worker and a local KV store — encrypted on the wire, nothing dropped.
- `test:v14` 56 of 56; `tests/v14-e2e.py` 27 of 27 (its seed and file counts updated for v1.5).
- Travis's v1.3 tests were left unchanged and now show their age: `test:v13` 40 of 41 (it counts files, and plans now gain `.gitignore`); `tests/v13-e2e.py` stops at Build it, which now asks for the design round.

## v1.4 — 14 Nov 2026

**Any AI link outside Claude.** Settings → AI link now works with any Anthropic-compatible or OpenAI-compatible service, from Travis's v1.4 brief. Inside Claude nothing changes: the call stays keyless. Data key, data shape, merge rules, the no-delete rules, the damaged-record guard, Build it, zip and Push to GitHub are unchanged. `src/App.jsx` still imports only `react`. The Expo app stays at 1.2.0.

### Settings → AI link

- New **Provider** (Anthropic, OpenAI, OpenRouter, Groq, Custom), **Base URL** and, for Custom, **API style** (OpenAI-compatible or Anthropic-compatible). Proxy URL, API key, Model and Max reply length stay.
- Base URL presets:
  - Anthropic `https://api.anthropic.com/v1`
  - OpenAI `https://api.openai.com/v1`
  - OpenRouter `https://openrouter.ai/api/v1`
  - Groq `https://api.groq.com/openai/v1`
  - Custom: blank (for example `http://localhost:11434/v1` for Ollama).
- Choosing a provider fills its preset when the Base URL is empty **or still holds another provider's preset**, so switching OpenAI → Groq doesn't leave the OpenAI address behind. A URL you typed is kept.
- Choosing a non-Anthropic provider clears the default Claude model name, because their model names differ. Switching back to Anthropic puts it back.
- The card shows exactly where calls will go, says when a local server needs no key, and notes that a local server must allow the page's address (for Ollama, `OLLAMA_ORIGINS`).
- Default provider is **Anthropic**, so a saved v1.3 set-up sends exactly the same request as before (checked by test).
- All of this stays on the device only (`cali_valley_bots_settings_v1`). It is never in the record, a backup, an export or Sync (checked by test).

### How calls are made (`callAI`)

- **Proxy URL set:** used exactly as before, receiving the v1.3 Anthropic-style request, with no key headers.
- **Otherwise, two styles:**
  - **Anthropic:** `<base>/messages`, with `x-api-key`, `anthropic-version: 2023-06-01` and `anthropic-dangerous-direct-browser-access: true`. Body `{ model, max_tokens, system, messages }`. The reply text comes from `content[].text`, and `stop_reason` is passed through.
  - **OpenAI:** `<base>/chat/completions` (or the Base URL itself if it already ends that way), with `Authorization: Bearer <key>` (left out when the key is empty). Body `{ model, max_tokens, messages: [system, ...messages] }`. The reply text comes from `choices[0].message.content`.
- **Stop reason:** still returns `{ text, stop }`. OpenAI's `length` is reported as `max_tokens` and `stop` as `end_turn`, so Build it still marks a cut-short file and **Resume** rewrites it.
- **No key on a local server:** an empty key is allowed when the Base URL is `localhost`, `*.localhost`, `127.x`, `::1` or `0.0.0.0`.
- **Retries:** retry, backoff and the stop-at-once rule for 400/401/403 are unchanged.
- **One addition (not in the brief):** if an OpenAI-style server answers 400 saying `max_completion_tokens` is needed (newer OpenAI models refuse `max_tokens`), the call is resent once with that name. This doesn't use up a retry.

### Messages

- **No AI link:** the message now says to add a Base URL and API key (a local server needs no key), or a Proxy URL. It no longer mentions only an Anthropic key. The Build it note was changed the same way.
- **Outside Claude:**
  - a failed connection says to check the Base URL, the server, CORS, or to use a Proxy URL;
  - 404 points to the Base URL and model name;
  - 400 points to the model name or account credit.
- **Inside Claude:** messages are unchanged.

### Tests

- `npm run test:v14` (`tests/v14-unit.mjs`, 56 checks, mocked fetch, no network):
  - the Anthropic body and headers for the default provider, and a saved v1.3 settings object sending the identical v1.3 request;
  - the OpenAI body and headers for openai, openrouter, groq and custom;
  - an empty key allowed for localhost, with no Authorization header;
  - the Proxy URL overriding everything;
  - inside Claude unchanged for every provider;
  - reply parsing and the `length` → `max_tokens` mapping;
  - the `max_completion_tokens` resend, the 401/400 stop-at-once rule and 429 retries;
  - the new messages, and the react-only import.
- `tests/v14-e2e.py` (Playwright, headless Chromium, every AI server mocked, 27 checks):
  - Settings presets and rules, plus save and reload;
  - the "no AI link" note;
  - the War Room (11 takes plus synthesis) and Build it through a key-less local OpenAI-style server, with a cut-short file detected and the zip downloaded;
  - OpenAI with a Bearer key and the `max_completion_tokens` resend;
  - Proxy override;
  - inside Claude (simulated `window.storage`) still keyless with the default model;
  - backup and record free of AI settings, and no page errors.
- `npm run test:v13`: 41 of 41 still pass. `tests/v13-e2e.py`: 21 of 22. The one failure is its check that the Settings header says "v1.3", which now reads v1.4. That test file was left unchanged.

## v1.3 — 13 Nov 2026

Turn a signed-off build into a real app: **Build it**, **Download zip** and **Push to GitHub**. Approved by Tony at 23:50 UK on 13 Nov 2026. Data key, merge rules and the no-delete rules are unchanged. `src/App.jsx` still imports only `react` (the zip writer and the GitHub client are inline), so it still pastes straight into Claude. Fix 4 (a Sync-blocked message inside Claude) is still on hold.

### Build it (Ledger)

- Every signed-off build in the Ledger has **Build it**. Marcus plans the files (4–18, README always included; a PWA manifest and service worker for phone/installable web apps), then each file's owner writes it, one file at a time, with the files already written as context so names and APIs line up.
- Uses the same AI link as the rest of the app: keyless Claude inside Claude; outside Claude the proxy URL or Anthropic API key in Settings. With no AI link it says so and offers **Open Settings**. Each file asks for at least 8,000 tokens (up to 16,000 if Max reply length is higher).
- The code view shows progress file by file, a file tree (folders first) and a preview of each file with **Copy file**. Files cut short by the length limit are marked, and **Resume** writes any unfinished, failed or cut-short file again.
- Everything is kept in the project record as it lands (`codeBuilds` on each project). Closing the page mid-build loses nothing; the build reopens as stopped and **Resume** carries on. **Build again** makes a new version and keeps the old one. Builds are in the backup, the project record JSON and Sync, and they merge by id (newer copy wins; repo links from both sides are kept). Records log each build and each push (source "Code build").
- Paths from the plan are cleaned: relative only, no `..`, no `.git`, no duplicates, at most 24 files.

### Download zip

- A standard zip made in the browser (inline writer: UTF-8 names, CRC-32, deflated with the browser's own CompressionStream where available, else stored), with all files under one folder named after the app.
- The note says **"Download started"**, never "downloaded", and offers **Copy instead**, which copies every file as one text document. If copying is blocked too, **Show text** opens it, as in v1.2.

### Push to GitHub

- **Settings → GitHub**: paste a fine-grained personal access token (Repository access: All repositories; permissions: Administration read/write and Contents read/write). It is masked, stored under its own browser-only key (`cali_valley_bots_github_v1`), and is never part of the saved record, a backup, an export or Sync. **Test token** checks sign-in only. **Forget token** removes it from the browser.
- **Push to GitHub** (code view) creates a **new** repo named after the app (private by default; untick **Private repo** for public). If the name is taken it tries `-2`, `-3`… and never writes to a repo that already exists. All files go in through the git data API (blobs → tree → one commit → branch moved with `force: false`). GitHub's starter commit comes first, because the git data API can't write to an empty repo. The new commit's tree holds exactly the generated files.
- Success shows the repo link in the code view and in Records. Failures say what happened and what to tick (401 expired or wrong token, 403 missing permission, network or page blocking api.github.com). If GitHub never finished setting up a new repo, nothing is written and the empty repo's link is shown.

### Tests

- `npm run test:v13` (`tests/v13-unit.mjs`): zip output checked with `unzip -l` / `unzip -t` and byte-for-byte extraction (deflate and store), path and plan cleaning, merge, and the whole GitHub flow against a mocked fetch: skips existing names, never writes to them, one blob per file, exact tree, one commit, `force: false`, token only in the Authorization header, and every error path. No network, no real token.
- `tests/v13-e2e.py` (Playwright, headless Chromium, AI and GitHub mocked): no-AI message, Build it end to end, file tree and preview, zip download, push, token kept out of the record/settings/backup, Records entries, reload survival, phone layout.

### Versions

- Web header comment and runtime: v1.3 (shown in Settings and on the landing screen). package.json 1.3.0.
- The phone app (`/expo`) is unchanged at 1.2.0 and doesn't have Build it yet. It doesn't remove builds: web merges keep them.

## v1.2 — 12 Nov 2026

Three approved fixes from the v1.1 test run (4 — a Sync-blocked message inside Claude — is on hold until Sync is tested inside Claude). Data key, data shape, merge rules and the no-delete rules are unchanged. `src/App.jsx` still imports only `react` and still uses `window.storage` plus the keyless call inside Claude.

### Fix 1 — exports never claim a save that didn't happen (web)

- **Copy** beside every **Download**: sidebar backup, Settings (**Copy backup**), Ledger (**All builds**, **Export Markdown**), Records (**Markdown**, **JSON**, **CSV**), and the palette (**Copy backup**). Each copy is exactly the document the download would save (tested: only the export time differs).
- Notes now say **"Download started — <file>"** with a **Copy instead** button, instead of "downloaded".
- Copying reports honestly: the clipboard API first, then the older copy route with its result checked. If both are blocked the note says so and **Show text** opens the document to copy by hand.
- Backup reminder: inside Claude it clears only when you tap **It saved** / **I've saved it**. On a normal website it clears when the download starts, as before.
- Every export now builds its document once and either downloads or copies it, so the two can't drift. The phone app's share sheet is unchanged (it can't confirm a save either; noted for later).

### Fix 2 — every worker carries their full CV (web + phone)

- Each worker's complete CV (about 4–8k characters each, 11 in all) is sent in every call, under "YOUR FULL CV", followed by their team summary and what they own. Their CV's GT duties are kept, with a line asking them to hold the same standard on any other project.
- Diego's seat comes from Alexander Thorne's second CV, so it carries Diego's name and leaves out Alexander's contact lines.
- Cost: each system prompt grows from about 4.5k to about 9.8k characters on average (8.9k–12.8k by worker), roughly 1,300 more input tokens per reply.
- Phone app: same CVs in `expo/src/lib/cvs.ts`; prompts are identical to the web app (parity test, 88 prompts).

### Fix 3 — a damaged saved record is never written over (web)

- At load, a record that doesn't parse or holds no projects is copied aside under `cali_valley_bots_v1__unreadable_<time>`, read back to prove the copy, and only then does a fresh workspace open. If an older GT console record exists it is still imported, as in v1.1. If the copy fails, saving pauses and nothing is overwritten. The note offers **Copy it** (and **Export backup** when paused).
- If nothing loaded at start (for example a read that failed), the first save reads again. A good record found then is kept as `cali_valley_bots_v1__found_<time>` and merged in; a damaged one is set aside.
- Saves now run one at a time, newest state last. Before, two writes could overlap inside Claude, and a slow older write could land after a newer one (reproduced against v1.1 in testing).
- This matches the phone app, which already set unreadable records aside.

### Versions

- Web header comment: v1.2. Phone app: 1.2.0.

## v1.1 — 12 Nov 2026

Data key (`cali_valley_bots_v1`), data shape, merge, records and the no-delete rules are unchanged. `src/App.jsx` still imports only `react` and still uses `window.storage` plus the keyless call inside Claude.

### Web (`src/App.jsx`, `index.html`)

- **Brand:** inline-SVG logo (sunset over a valley, ridge drawn as a circuit trace), generated monogram avatar per worker, one icon set. No image files.
- **Landing screen** before the console: animated dusk sky, the 11 workers as floating cards, "Enter the studio".
- **Navigation:** collapsible glass sidebar with icons, badges and the project switcher at the top; floating bottom tab bar with a sliding pill on phones; **Ctrl/⌘ + K** command palette for every worker, project, view and main action.
- **Motion:** view transitions, typing shimmer, hover lift. All of it stops under `prefers-reduced-motion`.
- **Ledger:** **Copy build** and **Download** on every signed-off entry, and **All builds** for one file.
- **Sync keys split:** one PBKDF2 master, then HKDF with separate labels for the storage address and the encryption key. Blobs synced before this change are still read and merged on every sync and re-filed at the new address; the old blob is never written to or deleted.
- **Relay cap:** auto-relay stops after **8** hand-offs per send (was 5), shows a note, and leaves a Continue button.
- Newest-first lists (Inbox, Ledger, Records, Settings) now open at the top; chat and War Room still follow the newest line.
- Fonts: Bricolage Grotesque for display (Inter and IBM Plex Mono kept).

### Phone app (`/expo`, new)

- Expo SDK 58, Expo Router, TypeScript. Opens in Expo Go with `npx expo start`.
- Same brand, landing screen, avatars; animated bottom tabs (Team, Inbox, War Room, Ledger, Records, Settings); project switcher in the header.
- AsyncStorage under the same key and data shape; same backups and exports; same sync endpoint and encryption.
- AI link through Settings (API key or proxy URL).

### Deploy note

Nothing changes in `scripts/deploy-gen.mjs` or the Worker. `/expo` is not part of the web build.
