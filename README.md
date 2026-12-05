# Cali Valley Bots — Team Console (v2.1)

An 11-person AI build team (Marcus, Elena, Kai, Levi, Nicole, Sophia, Alexander, Diego, Amara, Isabella, Jonas) that can work on **any app**, and (v1.3) turn a signed-off build into a runnable app, a zip and a GitHub repo. Built on GT Team Console v3.2. Each worker carries their **full CV** in every call (v1.2), plus a short team summary and what they own.

Everything lives in one file: **`src/App.jsx`**. It only imports `react`, so you can paste it straight into Claude as an artifact, or run it as a normal website. The logo, avatars and icons are inline SVG — there are no image files.

There is also a native phone app in **`/expo`** (Expo, opens in Expo Go) with the same team, data shape and sync. See `expo/README.md`.

## What it does

- **Projects:** create, rename and switch projects. Each one has its own name and app brief, which every worker gets as their product context. Each project also keeps its own threads, inbox, relay log, war room, ledger and archive. Your old GT console data moves into the **GT · Get This** project.
- **Team chat, auto-relay hand-offs, multi-send, inbox and war room:** these work the same as v3.2.
  - Auto-relay chains at most **8 hand-offs** per send, then pauses with a Continue button so a chain can't run away.
- **Landing screen, glass sidebar and command palette:** press **Ctrl/⌘ + K** to jump to any worker, project, view or action. On phones the sidebar becomes a floating bottom tab bar. Motion respects the system "reduce motion" setting.
- **Signed-off builds:** in the Ledger, **Copy build** or **Download** any entry as a self-contained Markdown document (decision, gates, correction history, source reply), or **All builds** for one file.
- **Copy beside every Download (v1.2):** backup, All builds, ledger, and records Markdown / JSON / CSV each have a copy button that puts exactly the same document on the clipboard. Browsers can block a download without telling the page (Claude's artifact preview can), so the app says **"Download started"**, never "downloaded", and offers **Copy instead**. If copying is blocked too, **Show text** opens the document to copy by hand.
  - Inside Claude, the backup reminder only clears when you tap **It saved** (after a download) or **I've saved it** (after a copy). On a normal website it clears when the download starts.
- **Build it, Download zip, Push to GitHub (v1.3):** on any signed-off build in the Ledger, **Build it** has the team write a complete, runnable app. Marcus plans the files, then each owner writes theirs one at a time. The code view shows progress, a file tree and a preview of every file. The result is kept in the project record, and **Resume** finishes an interrupted build.
  - **Download zip** makes the zip in the browser, with **Copy instead** (every file as one text document) if the download doesn't appear.
  - **Push to GitHub** (first push of a project) creates a **new** repo on your account (private by default) and commits every file in one commit. It never writes to a repo that already existed. It needs a fine-grained token in Settings → GitHub (All repositories; Administration and Contents read/write). The token stays in this browser only and is never in the saved record, a backup, an export or Sync.
  - **Later builds go to the same repo (v2.1).** Once a push has made a project's repo, every later build of that project pushes to it as a **new commit**: the repo's current files with this build's files laid on top, so nothing already there is dropped. The button says **Push to *repo* (new commit)**. Cali Valley only ever writes to a repo it made itself. It records GitHub's repo id when it makes the repo, checks that id before every later push, and refuses (writing nothing) if the repo has gone or a different repo now has that name. It never force-pushes: if someone else pushed in the meantime, it stops and asks you to push again. **New repo instead** makes a fresh repo, which then becomes the project's repo. Repo links from v1.3–v2.0 pushes carry no id, so they are never written to again; the next push makes a fresh repo.
  - **Whole project zip (v2.1),** in the code view and the Ledger: one zip with every build of the project combined, plus every attached file. Builds are laid on top of each other, oldest first, so the latest copy of each file wins. `CALI-VALLEY-MANIFEST.md` lists every file and which build it came from, and names any attached file that isn't on this device. It shows **Download started** and offers **Copy instead**; the copy is every text file as one document.
  - **Attached files (v2.1):** in the code view, **Attach files** adds data and images the team didn't write (a questionnaire file, PNG icons, fonts) to a build. Type a folder first (for example `src/data`), or leave it blank for the top of the project.
    - Names are kept **exactly** as given. A name is accepted or refused, never rewritten: it is refused if it has `..`, an absolute or drive path, a backslash, control characters, or points inside `.git`.
    - Each file can be up to 20 MB, and is copied byte for byte into Push to GitHub, Download zip and the whole-project zip.
    - The bytes stay on this device, under their own key (`cali_valley_bots_files_v1:…`), outside the saved record. The record, backups, exports and Sync carry only each file's name, size and type. If the browser's storage is full, the file is held for this session only and the code view says so.
    - A file attached on another device shows as "not on this device — attach again". A push with a missing attached file stops before sending anything.
    - An attached file can be removed until it has been pushed; after that it is part of a commit and stays. Attaching and removing are both logged in Records.
  - **File names are kept as written — approved and required (v2.0, approved by Travis 15 Nov 2026).** Build it keeps `( )` route groups and `[ ]` dynamic routes in file names, for example `app/(portal)/tickets/[id].tsx` and `app/(onboarding)/index.tsx`. Expo Router and Next.js apps need these names: if they were turned into underscores, as before v2.0, the app's routes would break. This is approved behaviour, covered by `tests/v151-unit.mjs` and `tests/v21-unit.mjs`, and must not be reverted or weakened. Paths are still cleaned of `..`, absolute and drive paths and anything inside `.git`.
  - Build it needs an AI link: inside Claude, none; on the live site, any AI link in Settings (v1.4 — see **Any AI link** below). Push to GitHub works on the live site. Claude's artifact preview may block calls to api.github.com, so use Download zip there.
- **Design & Brand round (v1.5):** the War Room has a second round that runs after the functional round and before Build it. Amara leads; Alexander, Sophia, Diego and Isabella answer with her direction in front of them; Marcus chairs with the performance gate.
  - The round locks the design system, 3–5 key layouts at phone and desktop, the graphics / 3D decision, component states and one signature moment. Marcus's summary adds the performance budget, what was rejected, and the free-tier and offline check.
  - The summary is filed in Records. Build it gives it to Marcus's file plan and to every file writer, and asks for the round first if none is on record ("Build without it" is a recorded choice).
  - Amara, Alexander and Sophia also state type scale, spacing, layout rules and component states in the first round.
  - Every file plan names `.gitignore` (Nicole), image rules and free-tier limits, and marks security / QA gates "still open — review after Build it".
- **Any AI link (v1.4):** outside Claude, Settings → AI link works with any Anthropic-compatible or OpenAI-compatible service. Pick a **Provider** — Anthropic, OpenAI, OpenRouter, Groq or **Custom** (your own server: Ollama, LM Studio, vLLM and similar) — check the **Base URL**, then paste the **API key** and the **model** name.
  - Choosing a provider fills its Base URL (when the field is empty or still holds another provider's preset). A URL you typed is kept. The screen shows exactly where calls will go.
  - Two request styles only: Anthropic (`/messages`, `x-api-key`) and OpenAI (`/chat/completions`, `Authorization: Bearer`). **Custom** lets you pick the style. A Base URL that already ends in `/messages` or `/chat/completions` is used as it is.
  - A server on `localhost` (or `127.x`, `::1`) needs no key. It must accept calls from the page's address (CORS) — for Ollama, add the site to `OLLAMA_ORIGINS`.
  - A **Proxy URL** still overrides everything and gets exactly the v1.3 request. Inside Claude the keyless call is unchanged, whatever Settings say.
  - Default provider is Anthropic, so an existing set-up behaves exactly as before. Settings stay on that device only — never in the record, a backup, an export or Sync.
  - If OpenAI answers that a model needs `max_completion_tokens` instead of `max_tokens`, the call is resent once with that name.
- **Records:** every input from every worker on the project is filed with its time, worker and source. That covers chat replies, multi-send answers, relay hand-offs, war-room takes, chair syntheses and sign-offs, plus your own messages.
  - Filter by worker or source, and search one project or all of them.
  - Export as **Markdown**, **JSON** or **CSV**. The CSV columns match the Notion "Cali Valley Bots — Worker Records" database: Summary, Project, Worker, Source, Handed to, Input, When, Crypto gate (Levi), QA gate (Jonas).
- **Corrections, never deletes:** you can correct any record or ledger entry, and the original is always kept underneath.
- **Backup and restore:** export everything to one file, or restore from a Cali Valley Bots backup, a project JSON or an old GT console backup. Restoring merges the data in and never removes anything.
- **Damaged-record guard (v1.2):** if the saved record can't be read, it is copied aside byte for byte under `cali_valley_bots_v1__unreadable_<time>`, the copy is read back and checked, and only then does a fresh workspace open (an older GT console record is still imported if there is one). If the copy can't be made, saving pauses and nothing is written over it. Either way the note offers **Copy it**.
  - If nothing loaded at start, the first save reads the key again; a record found then is kept as `cali_valley_bots_v1__found_<time>` and merged in.
  - Saves run one at a time with the newest state last, so a slow write can never land after a newer one.
- **Optional device sync:** set the same private sync code on each device and press **Sync devices**.
  - Your record is encrypted in the browser with that code (AES-GCM) before it's stored in the app's free Cloudflare KV.
  - The storage address and the encryption key are derived separately: one PBKDF2 master (150,000 rounds), then HKDF with two different labels. The address reveals nothing about the key, and every guess at the code costs the full PBKDF2 work.
  - Records synced before this change (address = SHA-256 of the code) are still read and merged on every sync, then re-filed at the new address. The old blob is never written to or deleted.
  - Sync merges both ways and never deletes.
- **Longer replies:** the default is 4,000 tokens, and you can change it in Settings.

## Where it runs

| | Storage | AI calls |
|---|---|---|
| Inside Claude (artifact) | `window.storage` | Keyless Claude calls, as before |
| Any browser / the live site | `localStorage` | Settings → AI link: a proxy URL (recommended), or Anthropic, OpenAI, OpenRouter, Groq or your own compatible server with its key — kept on that device only |

Data key: `cali_valley_bots_v1`. The old `gt_console_v3`, `v2` and `v1` keys are read once on first run and are never written to or deleted.

## Develop

```bash
npm install
npm run dev      # local
npm run build    # production build in dist/
npm run test:v13 # v1.3 unit checks (zip + mocked GitHub; no network)
npm run test:v14 # v1.4 unit checks (any AI link, mocked; no network)
npm run test:v15 # v1.5 unit checks (Design & Brand round, file plan; no network)
npm run test:v151 # file names kept as written: ( ) and [ ] (approved v2.0)
npm run test:v21 # v2.1 unit checks: new commits on the project repo, whole-project zip, attached files (stateful mocked GitHub; no network)
python3 tests/v21-e2e.py # v2.1 browser checks (needs vite preview on 4173; GitHub mocked, no real token)
python3 tests/v152-e2e.py # War Room round buttons never reuse the last question (needs vite preview on 4173)
python3 tests/v15-e2e.py && python3 tests/v15-records-e2e.py # v1.5 browser checks: the round, and record keeping (need vite preview on 4173)
python3 tests/v14-e2e.py # v1.4 browser checks (needs `npx vite preview --port 4173` running; AI mocked)
```

## Deploy (Cloudflare Workers, free tier)

`scripts/deploy-gen.mjs` embeds `dist/` in a single Worker. The same Worker also serves the sync API at `/api/sync/<id>`, using a KV binding named `SYNC`.

```bash
npm run build
KV_ID=<kv namespace id> node scripts/deploy-gen.mjs
```

Upload `.deploy/worker.js` as a module Worker with the `SYNC` KV binding. Live preview: https://cali-valley-bots.travisleeswift.workers.dev

## v3.0 — Art 1.5 standard
The team works on one development line (Line view, `team/TEAM.md`). Each CV lives in `team/cvs/<id>.md` and is generated into the app with `python3 team/source/render_bots.py && node scripts/gen-team.mjs` (`npm run team` runs the second step). See CHANGELOG.md for what changed; rollback tag `v2.2-pre-art-standard`.
