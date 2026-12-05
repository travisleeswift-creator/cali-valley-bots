# Cali Valley Bots — phone app (Expo)

> **v3.0 — Art 1.5 standard.** The 11 specialists work on one development line (Line tab, Start the line). Relay rules 1.3–1.5, neon look, and text-file attach in the War Room and at station 1. Storage key stays `cali_valley_bots_v1`. App version 3.0.0.

The same 11-worker team console as the web app, built natively with Expo Router, TypeScript, `react-native-svg` and Reanimated.

## Run it

```bash
cd expo
npm install
npx expo start
```

Scan the QR code with **Expo Go** (Android) or the Camera app (iOS).

This project targets **Expo SDK 58**. Expo Go from the app stores only opens projects built on its own SDK, so if Expo Go says the project is incompatible, update Expo Go — or, if a newer SDK is out, run `npx expo install expo@latest --fix`.

## First use

1. Open **Settings** and add an **Anthropic API key** or a **proxy URL**. There is no keyless Claude on a phone; this works the way the web app does outside Claude. The key stays on the phone and is never exported or synced.
2. To share records with the web app, set the **same sync code** on both and press **Sync now**.

## What it shares with the web app

| | |
|---|---|
| Storage key | `cali_valley_bots_v1` in AsyncStorage (same JSON as the web app) |
| Team, prompts, relay rules | identical — `src/lib/core.ts` mirrors the data layer of `src/App.jsx` |
| Sync | same `/api/sync/<id>` endpoint, same encryption, same merge |
| Backups and exports | same files — a backup made on either restores on the other |

Rules carried over unchanged: nothing is ever deleted; threads archive; records and ledger entries are corrected with the original kept; restore and sync only ever add. Auto-relay stops after 8 hand-offs and waits for Continue.

## Phone-specific notes

- **"Download" is the share sheet.** Builds, the ledger, records and backups are written to the app's cache and handed to the system share sheet (Save to Files, Drive, mail, AirDrop).
- **Restore** takes a file, or a backup pasted from the clipboard.
- **Sync keys take a few seconds the first time.** Expo Go has no WebCrypto, so the 150,000 PBKDF2 rounds run in JavaScript (`@noble/hashes`, `@noble/ciphers`). The result is kept in memory for the session only.
- **Large records are stored in parts.** Android can refuse to read back one very large row, so a record over ~900 KB is split across `cali_valley_bots_v1#…` part-keys with a small pointer in the main key. The JSON is the same.
- **An unreadable saved record is never overwritten.** It is moved aside under `cali_valley_bots_v1__unreadable_<date>` and a fresh workspace opens.

## Layout

```
src/app/_layout.tsx          fonts, providers
src/app/index.tsx            landing screen
src/app/(tabs)/_layout.tsx   top bar with the project switcher, animated tab bar
src/app/(tabs)/*.tsx         Team, Inbox, War Room, Ledger, Records, Settings
src/lib/core.ts              team, prompts, data model, merge   (mirror of the web app)
src/lib/store.tsx            state and every action
src/lib/crypto.ts            sync encryption (byte-compatible with the web app)
src/lib/ai.ts                Anthropic / proxy call
src/lib/storage.ts           AsyncStorage
src/lib/exports.ts           Markdown / JSON / CSV documents, share sheet, file picker
src/ui/*                     brand marks, theme, UI kit, sheets
```

## Check

```bash
npm run typecheck
```
