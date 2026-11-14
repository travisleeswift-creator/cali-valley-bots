/* ── storage: AsyncStorage under the SAME key as the web app ──
   The web app keeps everything in one string under cali_valley_bots_v1, and so
   does this. One addition for safety: Android can refuse to read back a single
   very large row, so a record over ~900 KB is split across numbered part-keys
   and the main key holds a small pointer to them. Loading puts it back together
   — the data itself is the same JSON either way. The previous copy is only
   replaced after the new one is fully written. */
import AsyncStorage from "@react-native-async-storage/async-storage";

const PART = 900_000;
const partKey = (k: string, gen: string, i: number) => `${k}#${gen}#${i}`;

export async function loadString(key: string): Promise<string | null> {
  const head = await AsyncStorage.getItem(key);
  if (head == null) return null;
  if (!head.startsWith('{"__parts":')) return head;
  const { __parts: n, gen } = JSON.parse(head) as { __parts: number; gen: string };
  const pairs = await AsyncStorage.multiGet(Array.from({ length: n }, (_, i) => partKey(key, gen, i)));
  if (pairs.some(([, v]) => v == null)) throw new Error("stored record is incomplete");
  return pairs.map(([, v]) => v).join("");
}

export async function saveString(key: string, value: string): Promise<void> {
  const prev = await AsyncStorage.getItem(key);
  const prevParts = prev && prev.startsWith('{"__parts":') ? (JSON.parse(prev) as { __parts: number; gen: string }) : null;
  let gen: string | null = null;
  if (value.length <= PART) {
    await AsyncStorage.setItem(key, value);
  } else {
    gen = Date.now().toString(36);
    if (prevParts && prevParts.gen === gen) gen += "x";
    const n = Math.ceil(value.length / PART);
    for (let i = 0; i < n; i++) await AsyncStorage.setItem(partKey(key, gen, i), value.slice(i * PART, (i + 1) * PART));
    await AsyncStorage.setItem(key, JSON.stringify({ __parts: n, gen }));
  }
  // only now clear the superseded part-keys — the record they held has already been re-saved above
  if (prevParts && prevParts.gen !== gen) await AsyncStorage.multiRemove(Array.from({ length: prevParts.__parts }, (_, i) => partKey(key, prevParts.gen, i))).catch(() => {});
}

/** A stored record that can't be read is never written over: it is moved aside,
    byte for byte, under a dated key (its part-keys stay where they are), and the
    main key is freed for a fresh start. Returns the rescue key, or null if there
    was nothing to move. */
export async function setAside(key: string): Promise<string | null> {
  const head = await AsyncStorage.getItem(key);
  if (head == null) return null;
  const rescue = `${key}__unreadable_${new Date().toISOString().replace(/[:.]/g, "-")}`;
  await AsyncStorage.setItem(rescue, head);
  if ((await AsyncStorage.getItem(rescue)) !== head) throw new Error("could not copy the record aside");
  await AsyncStorage.removeItem(key);
  return rescue;
}
