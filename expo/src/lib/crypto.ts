/* ── sync encryption — byte-for-byte compatible with the web app ──
   The web app uses WebCrypto. Expo Go has no crypto.subtle, so this uses
   audited pure-JS primitives (@noble/hashes, @noble/ciphers) to produce the
   exact same bytes:

   · master = PBKDF2-HMAC-SHA256(code, "cali-valley-bots-sync-v1", 150 000) → 32 bytes
   · id     = hex( HKDF-SHA256(master, salt "cvb-sync-v2", info "cvb:storage-id") )
   · key    =      HKDF-SHA256(master, salt "cvb-sync-v2", info "cvb:record-encryption")
   · blob   = { v:1, iv: base64(12 random bytes), ct: base64(AES-256-GCM ciphertext ‖ tag) }

   The storage id and the encryption key are independent HKDF outputs, so the
   id tells you nothing about the key.

   Legacy (records synced before the split): id = SHA-256("cvb-sync-id:" + code),
   key = the PBKDF2 master itself. Still read and merged, never written to,
   never deleted. */
import { gcm } from "@noble/ciphers/aes.js";
import { hkdf } from "@noble/hashes/hkdf.js";
import { pbkdf2Async } from "@noble/hashes/pbkdf2.js";
import { sha256 } from "@noble/hashes/sha2.js";

export type SyncKeys = { id: string; key: Uint8Array; legacyId: string; legacyKey: Uint8Array };

const enc = (s: string) => utf8Encode(s);
const hex = (b: Uint8Array) => Array.from(b).map(x => x.toString(16).padStart(2, "0")).join("");

const cache = new Map<string, SyncKeys>();

/* 150 000 PBKDF2 rounds in JS takes a few seconds on a phone, so the result is
   kept in memory for the session (never written to disk). */
export async function syncKeys(code: string): Promise<SyncKeys> {
  const hit = cache.get(code);
  if (hit) return hit;
  const master = await pbkdf2Async(sha256, enc(code), enc("cali-valley-bots-sync-v1"), { c: 150000, dkLen: 32, asyncTick: 24 });
  const salt = enc("cvb-sync-v2");
  const id = hex(hkdf(sha256, master, salt, enc("cvb:storage-id"), 32));
  const key = hkdf(sha256, master, salt, enc("cvb:record-encryption"), 32);
  const legacyId = hex(sha256(enc("cvb-sync-id:" + code)));
  const out = { id, key, legacyId, legacyKey: master };
  cache.set(code, out);
  return out;
}

export function sealJSON(obj: unknown, key: Uint8Array, iv: Uint8Array): string {
  const ct = gcm(key, iv).encrypt(enc(JSON.stringify(obj)));
  return JSON.stringify({ v: 1, iv: b64encode(iv), ct: b64encode(ct) });
}

export function openJSON(text: string, key: Uint8Array): any {
  const o = JSON.parse(text);
  const pt = gcm(key, b64decode(o.iv)).decrypt(b64decode(o.ct));
  return JSON.parse(utf8Decode(pt));
}

/* ── small, dependency-free codecs (Hermes-safe, fine for multi-megabyte blobs) ── */
const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const B64_LOOKUP = (() => { const t = new Uint8Array(128).fill(255); for (let i = 0; i < 64; i++) t[B64.charCodeAt(i)] = i; return t; })();

export function b64encode(bytes: Uint8Array): string {
  const parts: string[] = [];
  let chunk = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i], b = i + 1 < bytes.length ? bytes[i + 1] : 0, c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    chunk += B64[a >> 2] + B64[((a & 3) << 4) | (b >> 4)] + (i + 1 < bytes.length ? B64[((b & 15) << 2) | (c >> 6)] : "=") + (i + 2 < bytes.length ? B64[c & 63] : "=");
    if (chunk.length >= 8192) { parts.push(chunk); chunk = ""; }
  }
  parts.push(chunk);
  return parts.join("");
}

export function b64decode(s: string): Uint8Array {
  let len = s.length;
  while (len > 0 && s[len - 1] === "=") len--;
  const out = new Uint8Array(Math.floor((len * 3) / 4));
  let o = 0, buf = 0, bits = 0;
  for (let i = 0; i < len; i++) {
    const v = B64_LOOKUP[s.charCodeAt(i) & 127];
    if (v === 255) continue;
    buf = (buf << 6) | v; bits += 6;
    if (bits >= 8) { bits -= 8; out[o++] = (buf >> bits) & 255; }
  }
  return o === out.length ? out : out.subarray(0, o);
}

export function utf8Encode(str: string): Uint8Array {
  const out = new Uint8Array(str.length * 3);
  let o = 0;
  for (let i = 0; i < str.length; i++) {
    let c = str.charCodeAt(i);
    if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
      const d = str.charCodeAt(i + 1);
      if (d >= 0xdc00 && d <= 0xdfff) { c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00); i++; }
    }
    if (c < 0x80) out[o++] = c;
    else if (c < 0x800) { out[o++] = 0xc0 | (c >> 6); out[o++] = 0x80 | (c & 63); }
    else if (c < 0x10000) { out[o++] = 0xe0 | (c >> 12); out[o++] = 0x80 | ((c >> 6) & 63); out[o++] = 0x80 | (c & 63); }
    else { out[o++] = 0xf0 | (c >> 18); out[o++] = 0x80 | ((c >> 12) & 63); out[o++] = 0x80 | ((c >> 6) & 63); out[o++] = 0x80 | (c & 63); }
  }
  return out.slice(0, o);
}

export function utf8Decode(bytes: Uint8Array): string {
  const parts: string[] = [];
  let chunk: number[] = [];
  const flush = () => { if (chunk.length) { parts.push(String.fromCharCode.apply(null, chunk)); chunk = []; } };
  for (let i = 0; i < bytes.length;) {
    const b = bytes[i++];
    let cp = b;
    if (b >= 0xf0) cp = ((b & 7) << 18) | ((bytes[i++] & 63) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63);
    else if (b >= 0xe0) cp = ((b & 15) << 12) | ((bytes[i++] & 63) << 6) | (bytes[i++] & 63);
    else if (b >= 0xc0) cp = ((b & 31) << 6) | (bytes[i++] & 63);
    if (cp >= 0x10000) { cp -= 0x10000; chunk.push(0xd800 + (cp >> 10), 0xdc00 + (cp & 1023)); }
    else chunk.push(cp);
    if (chunk.length >= 4096) flush();
  }
  flush();
  return parts.join("");
}
