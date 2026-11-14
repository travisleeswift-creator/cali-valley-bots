/* ── AI link ──
   There is no keyless Claude on a phone, so this works the way the web app
   does outside Claude: a proxy URL if one is set (recommended — the key stays
   on your server), otherwise straight to Anthropic with the key from Settings.
   Both stay on this device only; they are never exported or synced. */
import { DEFAULT_MAX_TOKENS, DEFAULT_MODEL, DEFAULT_SETTINGS, type Settings, sleep } from "./core";

let AI: Settings = { ...DEFAULT_SETTINGS };
export const setAI = (s: Settings) => { AI = s; };
export const hasAILink = () => !!(AI.proxyUrl || AI.apiKey);

/* Retries transient failures (429, 5xx, network) with backoff + jitter. */
export async function callClaude(system: string, messages: { role: string; content: string }[], attempts = 4): Promise<string> {
  const useProxy = !!AI.proxyUrl;
  const url = useProxy ? AI.proxyUrl : "https://api.anthropic.com/v1/messages";
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (!useProxy && AI.apiKey) {
    headers["x-api-key"] = AI.apiKey;
    headers["anthropic-version"] = "2023-06-01";
  }
  if (!useProxy && !AI.apiKey) throw new Error("nolink");
  const body = JSON.stringify({ model: AI.model || DEFAULT_MODEL, max_tokens: Math.max(256, Number(AI.maxTokens) || DEFAULT_MAX_TOKENS), system, messages });
  let last = "unknown";
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, { method: "POST", headers, body });
      if (res.ok) {
        const data: any = await res.json();
        const txt = (data.content || []).filter((b: any) => b.type === "text").map((b: any) => b.text).join("\n").trim();
        if (txt) return txt;
        last = "empty";
      } else {
        last = String(res.status);
        if (res.status === 400 || res.status === 401 || res.status === 403) throw new Error(last);
      }
    } catch (e: any) {
      if (["400", "401", "403"].includes(e && e.message)) throw e;
      last = last === "unknown" ? "network" : last;
    }
    if (i < attempts - 1) await sleep(Math.round((700 * Math.pow(2, i)) + Math.random() * 400));
  }
  throw new Error(last);
}

export function errorLine(code: string): string {
  if (code === "nolink") return "No AI link set up on this phone. Open Settings and add your Anthropic API key or a proxy URL, then press Retry.";
  if (code === "429") return "Hit the rate limit — too many of us calling at once. I retried a few times and it still bounced. Wait a few seconds and press Retry.";
  if (code === "empty") return "The link opened but came back empty. Press Retry.";
  if (code === "network") return "Network dropped mid-call. Nothing was lost — press Retry.";
  if (/^5\d\d$/.test(code)) return `Server error ${code} upstream. Press Retry in a moment.`;
  if (["401", "403"].includes(code)) return `Request rejected (${code}). Check the API key or proxy URL in Settings, then press Retry.`;
  if (code === "400") return "Request rejected (400). This one won't fix itself by retrying — check the model name in Settings.";
  return `Call failed (${code}). Press Retry.`;
}
