# Changelog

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
