// v1.4 unit checks: any AI link outside Claude (Anthropic- or OpenAI-style), proxy override,
// keyless local servers, reply parsing, and callAI's retries — all with mocked fetch, no network.
// Run: node tests/v14-unit.mjs
import fs from "node:fs";
import path from "node:path";
import { transformSync } from "esbuild";

const src = fs.readFileSync("src/App.jsx", "utf8") +
  "\nexport { AI_PROVIDERS, DEFAULT_SETTINGS, DEFAULT_MODEL, DEFAULT_MAX_TOKENS, providerOf, aiStyleOf, aiBaseOf, aiEndpointOf, aiLinkReady, isLocalUrl, buildAIRequest, parseAIReply, callAI, errorLine };" +
  "\nexport function __setAI(s) { AI = { ...DEFAULT_SETTINGS, ...s }; }\n";
const out = transformSync(src, { loader: "jsx", format: "esm", jsx: "automatic" }).code;
const tmp = path.resolve("tests/.app-under-test-v14.mjs");
fs.writeFileSync(tmp, out);
const M = await import(tmp + "?" + Date.now());
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log("  ✓", m); } else { fail++; console.log("  ✗", m); } };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const system = "You are a worker.";
const messages = [{ role: "user", content: "Hello" }];
const S = (extra) => ({ ...M.DEFAULT_SETTINGS, ...extra });
const req = (s, outside = true, maxTokens) => M.buildAIRequest(s, { outside, system, messages, maxTokens });

// What v1.3 sent, rebuilt by hand, so v1.4's defaults can be checked against it.
function v13Request(s, outside) {
  const useProxy = outside && !!s.proxyUrl;
  const headers = { "Content-Type": "application/json" };
  if (outside && !useProxy && s.apiKey) { headers["x-api-key"] = s.apiKey; headers["anthropic-version"] = "2023-06-01"; headers["anthropic-dangerous-direct-browser-access"] = "true"; }
  return { url: useProxy ? s.proxyUrl : "https://api.anthropic.com/v1/messages", headers,
    body: { model: (outside && s.model) || M.DEFAULT_MODEL, max_tokens: Math.max(256, Number(s.maxTokens) || M.DEFAULT_MAX_TOKENS), system, messages } };
}

console.log("defaults: current behaviour unchanged");
{
  ok(M.DEFAULT_SETTINGS.provider === "anthropic", "default provider is anthropic");
  const legacy = { apiKey: "sk-ant-TEST", proxyUrl: "", model: "claude-sonnet-4-6", maxTokens: 4000 }; // a saved v1.3 settings object
  const merged = { ...M.DEFAULT_SETTINGS, ...legacy };
  const r = req(merged), v = v13Request(merged, true);
  ok(r.style === "anthropic" && r.url === v.url && eq(r.headers, v.headers) && eq(r.body, v.body), "a saved v1.3 settings object sends exactly the v1.3 request");
  ok(!("Authorization" in r.headers), "no Authorization header in Anthropic style");
}

console.log("anthropic style");
{
  const r = req(S({ provider: "anthropic", apiKey: "sk-ant-TEST", model: "claude-x" }), true, 9000);
  ok(r.url === "https://api.anthropic.com/v1/messages", "endpoint is <base>/messages");
  ok(r.headers["x-api-key"] === "sk-ant-TEST" && r.headers["anthropic-version"] === "2023-06-01" && r.headers["anthropic-dangerous-direct-browser-access"] === "true", "x-api-key, anthropic-version and direct-browser headers");
  ok(eq(Object.keys(r.body), ["model", "max_tokens", "system", "messages"]) && r.body.max_tokens === 9000 && r.body.system === system, "body { model, max_tokens, system, messages }");
  const c = req(S({ provider: "custom", apiStyle: "anthropic", baseUrl: "https://my-gateway.example/v1/messages/", apiKey: "k" }));
  ok(c.style === "anthropic" && c.url === "https://my-gateway.example/v1/messages", "custom + Anthropic style; a URL already ending in /messages is used as-is");
}

console.log("openai style");
for (const [provider, base] of [["openai", "https://api.openai.com/v1"], ["openrouter", "https://openrouter.ai/api/v1"], ["groq", "https://api.groq.com/openai/v1"]]) {
  const r = req(S({ provider, baseUrl: "", apiKey: "KEY-" + provider, model: "some-model" }));
  ok(r.style === "openai" && r.url === `${base}/chat/completions`, `${provider}: preset base → ${base}/chat/completions`);
  ok(r.headers.Authorization === `Bearer KEY-${provider}` && !("x-api-key" in r.headers) && !("anthropic-version" in r.headers), `${provider}: Bearer key, no Anthropic headers`);
  ok(eq(r.body, { model: "some-model", max_tokens: 4000, messages: [{ role: "system", content: system }, ...messages] }), `${provider}: body { model, max_tokens, messages } with the system prompt first`);
}
{
  const c = req(S({ provider: "custom", baseUrl: "https://llm.example/v1/", apiKey: "k", model: "m" }));
  ok(c.style === "openai" && c.url === "https://llm.example/v1/chat/completions", "custom defaults to OpenAI style; trailing slash trimmed");
  const full = req(S({ provider: "custom", baseUrl: "https://llm.example/v1/chat/completions", apiKey: "k", model: "m" }));
  ok(full.url === "https://llm.example/v1/chat/completions", "a URL already ending in /chat/completions is used as-is");
  const typed = req(S({ provider: "openai", baseUrl: "https://eu.example/openai/v1", apiKey: "k", model: "m" }));
  ok(typed.url === "https://eu.example/openai/v1/chat/completions", "a Base URL you typed beats the preset");
}

console.log("local servers: no key needed");
{
  const local = S({ provider: "custom", baseUrl: "http://localhost:11434/v1", apiKey: "", model: "llama" });
  ok(M.aiLinkReady(local), "localhost with no key is a ready link");
  const r = req(local);
  ok(r.url === "http://localhost:11434/v1/chat/completions" && !("Authorization" in r.headers), "no Authorization header when the key is empty");
  for (const u of ["http://127.0.0.1:1234/v1", "http://[::1]:8000/v1", "http://lmstudio.localhost/v1"]) ok(M.isLocalUrl(u), `${u} counts as local`);
  for (const u of ["https://api.openai.com/v1", "http://192.168.1.5:11434/v1", "not a url"]) ok(!M.isLocalUrl(u), `${u} is not local`);
  ok(!M.aiLinkReady(S({ provider: "openai", apiKey: "" })), "a hosted provider with no key is not ready");
  ok(!M.aiLinkReady(S({ provider: "custom", baseUrl: "" })), "custom with no Base URL is not ready");
  ok(M.aiLinkReady(S({ provider: "openai", apiKey: "k" })), "a hosted provider with a key is ready");
}

console.log("proxy overrides everything");
{
  const s = S({ provider: "openai", baseUrl: "https://api.openai.com/v1", apiKey: "KEY", model: "gpt-x", proxyUrl: "https://proxy.example/v1/messages" });
  const r = req(s);
  ok(r.url === "https://proxy.example/v1/messages" && r.style === "anthropic", "proxy URL is used exactly");
  ok(eq(r.headers, { "Content-Type": "application/json" }), "no key headers sent to the proxy");
  ok(eq(r, { style: "anthropic", ...v13Request(s, true) }), "proxy request identical to v1.3's");
  ok(M.aiLinkReady(S({ proxyUrl: "https://p.example" })), "a proxy alone is a ready link");
}

console.log("inside Claude: keyless path untouched");
for (const provider of ["anthropic", "openai", "custom"]) {
  const s = S({ provider, baseUrl: "http://localhost:11434/v1", apiKey: "SHOULD-NOT-BE-SENT", model: "llama", proxyUrl: "https://p.example" });
  const r = req(s, false);
  ok(eq(r, { style: "anthropic", ...v13Request(s, false) }) && !JSON.stringify(r).includes("SHOULD-NOT-BE-SENT"), `${provider}: inside Claude sends v1.3's keyless request`);
}

console.log("reply parsing");
{
  ok(eq(M.parseAIReply("openai", { choices: [{ message: { content: "  hi  " }, finish_reason: "stop" }] }), { text: "hi", stop: "end_turn" }), "OpenAI text + stop → end_turn");
  ok(M.parseAIReply("openai", { choices: [{ message: { content: "part" }, finish_reason: "length" }] }).stop === "max_tokens", "OpenAI 'length' → max_tokens (Build it spots a cut-short file)");
  ok(M.parseAIReply("openai", { choices: [{ message: { content: [{ type: "text", text: "a" }, { type: "text", text: "b" }] } }] }).text === "a\nb", "content as a list of parts");
  ok(eq(M.parseAIReply("openai", {}), { text: "", stop: "" }), "empty OpenAI reply → empty text");
  ok(eq(M.parseAIReply("anthropic", { content: [{ type: "text", text: "x" }, { type: "tool_use" }, { type: "text", text: "y" }], stop_reason: "max_tokens" }), { text: "x\ny", stop: "max_tokens" }), "Anthropic parsing unchanged");
}

console.log("callAI with mocked providers");
const realFetch = globalThis.fetch;
function mock(responses) {
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, headers: init.headers, body: JSON.parse(init.body) });
    const r = responses[Math.min(calls.length - 1, responses.length - 1)];
    if (r instanceof Error) throw r;
    return new Response(typeof r.body === "string" ? r.body : JSON.stringify(r.body), { status: r.status || 200, headers: { "Content-Type": "application/json" } });
  };
  return calls;
}
{
  M.__setAI({ provider: "groq", apiKey: "gsk_TEST", model: "m" });
  const calls = mock([{ body: { choices: [{ message: { content: "file body" }, finish_reason: "length" }] } }]);
  const r = await M.callAI(system, messages, { maxTokens: 12000 });
  ok(eq(r, { text: "file body", stop: "max_tokens" }), "returns { text, stop } from an OpenAI-style server");
  ok(calls[0].url === "https://api.groq.com/openai/v1/chat/completions" && calls[0].body.max_tokens === 12000, "asked Groq with Build it's longer reply length");
}
{
  M.__setAI({ provider: "openai", apiKey: "sk-TEST", model: "new-model" });
  const calls = mock([{ status: 400, body: { error: { message: "Unsupported parameter: 'max_tokens' is not supported with this model. Use 'max_completion_tokens' instead." } } },
                      { body: { choices: [{ message: { content: "ok" }, finish_reason: "stop" }] } }]);
  const r = await M.callAI(system, messages, { attempts: 1 });
  ok(r.text === "ok" && calls.length === 2, "OpenAI's 'use max_completion_tokens' 400 → resent once, even with a single attempt");
  ok(!("max_tokens" in calls[1].body) && calls[1].body.max_completion_tokens === 4000, "the resend uses max_completion_tokens with the same value");
}
{
  M.__setAI({ provider: "openai", apiKey: "bad", model: "m" });
  const calls = mock([{ status: 401, body: { error: { message: "bad key" } } }]);
  let code = ""; try { await M.callAI(system, messages); } catch (e) { code = e.message; }
  ok(code === "401" && calls.length === 1, "401 stops at once (no retries), as before");
  M.__setAI({ provider: "openai", apiKey: "k", model: "nope" });
  mock([{ status: 400, body: { error: { message: "model not found" } } }]);
  code = ""; try { await M.callAI(system, messages); } catch (e) { code = e.message; }
  ok(code === "400", "any other 400 stops at once, as before");
}
{
  M.__setAI({ provider: "custom", baseUrl: "http://localhost:11434/v1", model: "llama" });
  const calls = mock([{ status: 429, body: {} }, { body: { choices: [{ message: { content: "after retry" } }] } }]);
  const r = await M.callAI(system, messages, { attempts: 2 });
  ok(r.text === "after retry" && calls.length === 2 && !("Authorization" in calls[1].headers), "429 retried with backoff; local server called with no key");
}
{
  M.__setAI({ provider: "anthropic", apiKey: "sk-ant-TEST" });
  const calls = mock([{ body: { content: [{ type: "text", text: "claude says" }], stop_reason: "end_turn" } }]);
  const r = await M.callAI(system, messages);
  ok(eq(r, { text: "claude says", stop: "end_turn" }) && calls[0].url === "https://api.anthropic.com/v1/messages", "Anthropic default still works end to end");
}
{
  M.__setAI({ provider: "openai", apiKey: "k", model: "m" });
  mock([new TypeError("Failed to fetch")]);
  let code = ""; try { await M.callAI(system, messages, { attempts: 1 }); } catch (e) { code = e.message; }
  ok(code === "network" && /CORS|Proxy URL/.test(M.errorLine("network")), "a blocked call says to check the server, CORS or a Proxy URL");
  M.__setAI({ provider: "openai", apiKey: "" });
  ok(/Base URL and API key/.test(M.errorLine("network")) && !/Anthropic API key/.test(M.errorLine("network")), "'No AI link' message names Base URL + API key, not only Anthropic");
  ok(/Base URL/.test(M.errorLine("404")), "404 points at the Base URL and model name");
}
globalThis.fetch = realFetch;

console.log("rules");
{
  const app = fs.readFileSync("src/App.jsx", "utf8");
  const imports = app.match(/^import .*$/gm);
  ok(imports.length === 2 && imports[0] === 'import { useState, useEffect, useRef } from "react";' && /from "\.\/docText\.js";$/.test(imports[1]), "App.jsx imports only react and ./docText.js (v3.0: document upload)");
  ok(/hasClaudeStorage\(\)/.test(app) && /window\.storage/.test(app), "window.storage path still present");
  ok(M.AI_PROVIDERS.map(p => p.id).join() === "anthropic,openai,openrouter,groq,custom", "providers: anthropic, openai, openrouter, groq, custom");
}

console.log(`\n${pass} passed, ${fail} failed`);
fs.rmSync(tmp);
process.exit(fail ? 1 : 0);
