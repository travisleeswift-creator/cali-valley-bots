# Changelog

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
