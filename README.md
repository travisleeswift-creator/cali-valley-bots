# Cali Valley Bots v3.0 — App Development Studio Console

**Cali Valley Bots, rebuilt on the Cali Valley Art v1.5 engine.**
v3.0 uses the same engine, neon development Line, hand-off rules and Claude chat console as Cali Valley Art v1.5, with the Bots team: 11 specialists who plan, design, build, secure, deploy and test real, working apps.

- **Bots v2.2 is unchanged.** Its repo (`49-art/cali-valley-bots-v2.1-claude`), its live page and its Worker are untouched. v3.0 is a separate app with its own storage keys and sync namespace.
- **Cali Valley Art is unchanged.** v3.0 was made from a copy of the Art v1.5 source.

## The team and the development line

There are 11 specialists, and each owns one station on the line, in build order. The station order is an ASSUMPTION for Travis to confirm.

| # | Station | Owner | Phase / gate |
|---|---|---|---|
| 1 | Brief, scope & spec | Elena V. Korsakova — Principal Product Manager | Define · G0 Brief |
| 2 | UX flows & design system | Amara S. Okonkwo — Principal Product Designer | Define · G1 (design half) |
| 3 | Architecture & build plan | Marcus J. Ellison — Principal Engineer & Architect | Define · G1 (technical half) |
| 4 | Security & privacy | Dr. Levi A. Thorne — Principal Cryptographer | Build the core |
| 5 | Backend, data & API | Kai M. Reeves — Staff Backend Engineer | Build the core |
| 6 | Platform, PWA & offline | Diego A. Herrera — Staff Backend & Platform / PWA Architect | Build the core · G2 Working Core |
| 7 | Web front end | Alexander R. Thorne — Staff/Principal Web Engineer | Build the experience |
| 8 | Mobile app | Sophia R. Nguyen — Staff Mobile Engineer | Build the experience |
| 9 | Media, timing & data correctness | Isabella F. Marchand — Staff Audio & Music-Tech Engineer | Build the experience · G3 Feature Complete |
| 10 | Deploy, ops & cost | Nicole A. Vargas — Staff DevOps (fractional) | Launch & ship · G4 Launch Lock |
| 11 | QA & release gate | Jonas E. Park — Staff Quality Engineer | Launch & ship · G5 Release |

The **Line** tab shows every station: what it takes in, what it hands on, and the gate it signs. **Start the line** sends a brief to station 1 (Elena), and auto-relay hands it down the line. The run stops at Jonas, the last station. A further lap waits for **Continue**.

## Full CVs

Every agent has a full fictional CV in `team/cvs/<id>.md`. It is copied word for word from Bots v2.2. All employers and achievements are fictional.

`team/team.json` holds each agent's details:
- **Copied word for word from v2.2:** name, title, pod, owns and dossier.
- **Written for v3.0 from each CV:** motto, responsibilities, quality standards, definition of done, escalation and hand-offs. The Art engine's line needs these.

Every prompt sends **YOUR FULL CV** first, then:
- the agent's station: what they take in, what they hand on, and the gate they sign;
- their responsibilities, quality standards, definition of done, escalation and hand-offs;
- the whole line, the roster and the project brief.

After editing a CV or `team/team.json`, run `npm run team`. It regenerates both the web copy (`src/App.jsx`) and the phone copy (`expo/src/lib/core.ts`, `cvs.ts`).

The studio handbook is in `team/TEAM.md`.

## Who does what in the features that name a person
- **Build it:** Marcus plans the files. README and `.gitignore` default to Marcus.
- **Design & Brand round:** Amara leads. Alexander, Sophia, Diego and Isabella follow with her direction in front of them. Marcus chairs and holds the performance gate.
- **War Room chair:** Marcus (default), Elena or Jonas.
- **Ledger gates:** Design Lock (Amara), Security (Levi), QA (Jonas). The Security and QA gate keys are the same as v2's (`levi`, `jonas`), so a v2 backup keeps its gate ticks.
- **Briefs by upload or paste (3.1):** in Start the line, station 1's chat (Elena) and the War Room. Text, PDF and Word files are read on this device; **Paste** adds long text as a named document. Their names are filed in Records.
- **War Room → the line (3.1):** under the room's answer, **Send to the line** starts the line with it; **Edit it first** puts it in the Start the line box.
- **Advice notes (3.1):** Edit project has an "Advice notes for the team" field. Every member follows them on every reply. The dialog also gives advice on writing a strong brief and can read a file into the brief.
- **Claude model (3.1, Claude page):** Claude Opus 5.5 at high effort by default; change it in Settings → Claude model.

## Data
- **Storage keys:** `cali_valley_bots_v3` and `cali_valley_bots_v3_settings`. v3.0 never reads, writes or changes the v2 record (`cali_valley_bots_v1`).
- **Restore takes a v2 backup file.** It is merged in, nothing is removed, and its projects, threads, records and ledger appear in v3.0.
- **Sync** uses the existing Bots Worker's `/api/sync` endpoint with its own v3 encryption salts (`cali-valley-bots-v3-sync`). v3 sync data never mixes with v2's.
- **Nothing is ever deleted.** Threads archive. Records and ledger entries are corrected, and the original is kept. Restore and Sync only ever add.

## Using it inside Claude
The `claude-chat-console` branch builds one self-contained page for Claude (`npm run build:chat` → `.deploy/chat/cali-valley-bots.html`). Inside Claude it talks to Claude directly, with no API key. It needs the artifact capabilities `sample` (ask Claude) and `downloads` (save files).

## AI link (outside Claude)
In a browser, open **Settings → AI link** and pick a provider (Anthropic, OpenAI, OpenRouter, Groq or your own server) with its API key, or a proxy URL. The key stays on that device only and is never exported or synced.

## Develop and deploy

```bash
npm install
npm run dev
npm run team        # regenerate team + CVs (web and phone) from team/
npm run build
KV_ID=<sync namespace id> node scripts/deploy-gen.mjs
```

`scripts/deploy-gen.mjs` embeds `dist/` into one Worker named **`cali-valley-bots-v3`**, which is its own Worker, so the live v2 site is never replaced. It also serves the sync API at `/api/sync/<id>` from the `SYNC` KV binding.

The phone app is in `/expo` (Expo SDK 58, opens in Expo Go). It has the same team, CVs, keys and data shape; see `expo/README.md`.
