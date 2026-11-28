# Cali Valley Art — Graphics & Games Studio Console

**A new, separate app. It is not Cali Valley Bots and does not replace it.**
Cali Valley Bots (repo `cali-valley-bots`, worker `cali-valley-bots`, KV `cali-valley-bots-sync`) is untouched. This app was built from a read-only copy of the current Bots console (**v2.1**: Design & Brand round, Build it, zip, GitHub, attached files, any AI link, phone app) with a completely new team, its own development line, its own storage keys, its own Worker and its own KV namespace.

Live: https://cali-valley-art.travisleeswift.workers.dev

## The team and the development line

14 specialists. Each one owns exactly one station on the line, in build order:

| # | Station | Owner | Phase / gate |
|---|---|---|---|
| 1 | Brief & Look Lock | Isolde R. Vance — Art Director | Direct · G0 Brief, G1 Look Lock |
| 2 | Tech-art standards & budgets | Tomás E. Ibarra — Technical Art Director | Direct · G1 (technical half) |
| 3 | World & level blockout | Eamon T. Callaghan — Level & World | Prove the fun |
| 4 | Core gameplay loop | Rafael O. Lindqvist — Gameplay | Prove the fun · G2 Fun Gate |
| 5 | Game AI & encounters | Dmitri V. Sokolov — Game AI | Prove the fun |
| 6 | Physics & simulation | Dr. Anika P. Rao — Physics | Prove the fun |
| 7 | Environments & props | Odalys M. Fontaine — Environment | Build the world |
| 8 | Characters, rigs & animation | Kwame B. Asante — Character/Anim/Rig | Build the world |
| 9 | Rendering & lighting | Dr. Yuki S. Hayashida — Rendering | Light & feel · G3 Vertical Slice |
| 10 | VFX & post | Zainab K. Mirza — VFX | Light & feel |
| 11 | UI, HUD & motion | Priya N. Venkataraman — UI & Motion | Light & feel |
| 12 | Audio & adaptive music | Linnea H. Brandt — Audio | Light & feel |
| 13 | Performance gate | Ngozi C. Eze — Performance | Lock & ship · G4 (veto) |
| 14 | QA & release gate | Mateo R. Salgado — QA & Playtest | Lock & ship · G5 Release |

**Standalone:** the studio has no standing hand-offs to Cali Valley Bots or any other team. Anything outside the 14 stations (app shell, backend, security review, hosting) is flagged to Travis, who decides whether to add someone.

The **Line** tab shows every station (what it takes in, what it hands on, the gate it signs). **Start the line** sends a brief to station 1; auto-relay hands it down the line.

## Full CVs, not a paragraph

Every agent has a full fictional CV in `team/cvs/<id>.md` (life story, education, career history, shipped work, publications, awards, skills). All employers, games and achievements are fictional.

The wiring follows the Bots v2.1 pattern exactly:
- **Web:** `const CVS` inside `src/App.jsx` (the file still only imports `react`, so it can be pasted into Claude as an artifact).
- **Phone:** `expo/src/lib/cvs.ts`, used by `expo/src/lib/core.ts`.
- **Every prompt sends `YOUR FULL CV` first**, word for word, then the agent's station on the line (what they take in, what they hand on, the gate they sign), responsibilities, quality standards, definition of done, escalation, standing hand-offs (from `team/team.json`), the whole development line, the roster and the project brief. This applies to chat, multi-send, War Room, the Design & Brand round, and every Build it planning and file-writing call.
- **Full CV** opens the complete CV in the app (Line tab, chat header, or an empty chat).
- After editing a CV or `team/team.json`, run `npm run team` (`scripts/gen-team.mjs`) to regenerate both the web and phone copies.

The studio handbook is in `team/TEAM.md`.

## Who does what in the Bots features that name a person
- **Build it:** Tomás plans the files (was Marcus); README and `.gitignore` default to Tomás.
- **Design & Brand round:** Isolde leads, then Yuki, Zainab, Priya and Linnea; Tomás chairs with the performance gate.
- **War Room chair:** Isolde, Tomás or Mateo.
- **Ledger gates:** Look Lock (Isolde), Performance (Ngozi), QA (Mateo).

## What else it does (same engine as the Bots console)

Landing screen, command palette (Ctrl/⌘ K), projects with briefs, one-to-one chat, auto-relay hand-offs (up to 8 per send), multi-send, inbox, War Room plus the Design & Brand round, sign-off ledger, Build it (plan and write a runnable app), whole-project zip, push to a GitHub repo, attached files, records with corrections (never deletes), backup/restore and optional encrypted device sync. The phone app in `/expo` (Expo SDK 58, opens in Expo Go) has the same team, CVs and data shape.

Storage keys: `cali_valley_art_v1` and `cali_valley_art_settings_v1`. It never reads or writes Cali Valley Bots data.

## AI link

In a browser, open **Settings → AI link** and pick a provider (Anthropic, OpenAI, OpenRouter, Groq or your own server) with its API key, or a proxy URL. They stay on that device only and are never exported or synced. No API key is stored on the server.

## Develop and deploy

```bash
npm install
npm run dev
npm run team     # regenerate team + CVs (web and phone) from team/
npm run build
KV_ID=<cali-valley-art-sync namespace id> node scripts/deploy-gen.mjs
```

`scripts/deploy-gen.mjs` embeds `dist/` into one Worker named `cali-valley-art`, which also serves the sync API at `/api/sync/<id>` from the `SYNC` KV binding (`cali-valley-art-sync`).
