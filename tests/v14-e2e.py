# v1.4 end-to-end in headless Chromium: any AI link outside Claude.
# (Updated for v1.5: the seeded project carries a Design & Brand summary, and every plan gains .gitignore.)
# Every AI server is mocked with page.route — no real AI call, no real key.
# Needs the built app served at http://localhost:4173/ (npm run build && npx vite preview --port 4173).
import json, os, re, sys, time
from playwright.sync_api import sync_playwright

URL = os.environ.get("APP_URL", "http://localhost:4173/")
SHOTS = os.environ.get("SHOTS", "/tmp/cvb-v14-shots"); os.makedirs(SHOTS, exist_ok=True)
now = int(time.time() * 1000)
root = {"v": 1, "app": "Cali Valley Bots", "activeProjectId": "demo", "projectOrder": ["demo"], "projects": {"demo": {"id": "demo", "name": "Tip Jar", "brief": "A tiny tip calculator PWA for phones.",
        "ledger": [{"id": "L1", "n": 1, "at": now, "empId": "marcus", "title": "Tip calculator v1", "decision": "Plain HTML/CSS/JS PWA, no build step", "gates": {"levi": True, "jonas": True}, "notes": "", "evidence": "Agreed in war room."}], "records": [{"id": "r_design", "ts": now, "empId": "marcus", "source": "design-synthesis", "text": "DESIGN SYSTEM — seeded for the v1.4 tests.", "corrections": []}]}}}
PLAN = {"name": "tip-jar", "summary": "Split a bill and add a tip.", "stack": "plain HTML/CSS/JS PWA", "run": "npx serve .",
        "files": [{"path": "index.html", "owner": "alexander", "purpose": "Shell"}, {"path": "src/app.js", "owner": "alexander", "purpose": "Logic"},
                  {"path": "src/long.js", "owner": "kai", "purpose": "A file the server cuts short"}, {"path": "README.md", "owner": "elena", "purpose": "Docs"}]}
SECRET = "sk-FAKE-E2E-ONLY-9876"

fails = 0
def check(c, msg):
    global fails
    print(("  ✓ " if c else "  ✗ ") + msg); fails += (0 if c else 1)

def openai_server(calls, cut="src/long.js", first_400=False):
    state = {"n": 0}
    def handler(route):
        r = route.request; body = json.loads(r.post_data); state["n"] += 1
        calls.append({"url": r.url, "auth": r.headers.get("authorization"), "xkey": r.headers.get("x-api-key"), "body": body})
        if first_400 and state["n"] == 1:
            return route.fulfill(status=400, content_type="application/json", body=json.dumps({"error": {"message": "Unsupported parameter: 'max_tokens' is not supported with this model. Use 'max_completion_tokens' instead."}}))
        sysm = body["messages"][0]["content"]; user = body["messages"][-1]["content"]
        finish = "stop"
        if "FILE PLAN" in sysm: text = json.dumps(PLAN)
        elif "WRITE ONE FILE" in sysm:
            path = user.split("NOW WRITE: ")[1].split("\n")[0]
            text = f"/* {path} */\nconsole.log('{path}');\n"
            if path == cut: finish = "length"
        elif user.startswith("QUESTION:"): text = "SYNTHESIS from the chair."
        else: text = "A take from my lane."
        route.fulfill(status=200, content_type="application/json", body=json.dumps({"choices": [{"index": 0, "message": {"role": "assistant", "content": text}, "finish_reason": finish}]}))
    return handler

def seed(pg, settings=None, claude_storage=False):
    s = json.dumps(json.dumps(root)); st = json.dumps(json.dumps(settings)) if settings is not None else "null"
    if claude_storage:
        pg.add_init_script(f"""(() => {{ const m = new Map([['cali_valley_bots_v1', {s}]]); if ({st}) m.set('cali_valley_bots_settings_v1', {st});
          window.storage = {{ get: async k => m.has(k) ? {{ key: k, value: m.get(k) }} : null, set: async (k, v) => {{ m.set(k, v); return {{ key: k, value: v }}; }},
                              delete: async k => {{ m.delete(k); return {{ key: k, deleted: true }}; }}, list: async () => ({{ keys: [...m.keys()] }}) }}; }})();""")
    else:
        pg.add_init_script(f"""if (!sessionStorage.getItem('seeded')) {{ sessionStorage.setItem('seeded','1');
          localStorage.setItem('cali_valley_bots_v1', {s}); if ({st}) localStorage.setItem('cali_valley_bots_settings_v1', {st}); }}""")

def build(pg, total):
    pg.click("nav >> text=Ledger"); pg.click("text=Build it"); pg.wait_for_selector(".code-modal")
    pg.wait_for_function("() => { const m = document.querySelector('.code-modal'); return m && /All \\d+ files written\\.|\\d+ of \\d+ files written\\. Resume|Stopped —|Build it stopped/.test(m.innerText); }", timeout=30000)
    pg.wait_for_timeout(300)
    return pg.inner_text(".code-modal")

with sync_playwright() as p:
    br = p.chromium.launch()
    errs = []

    # 1) Settings: provider presets, base URL rules, local-server note, saved on this device
    ctx = br.new_context(viewport={"width": 1360, "height": 900}); pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    seed(pg); pg.goto(URL); pg.click(".hero-cta"); pg.click("nav >> text=Settings")
    card = pg.locator(".set-card").first
    prov = card.locator("select").first; base = card.locator("label:has-text('Base URL') input"); model = card.locator("label:has-text('Model') input")
    check(prov.input_value() == "anthropic" and base.input_value() == "" and model.input_value() == "claude-sonnet-4-6", "defaults: Anthropic, empty Base URL, Claude model (unchanged behaviour)")
    check("Calls go to https://api.anthropic.com/v1/messages" in card.inner_text(), "shows where calls go: …/v1/messages")
    ver = re.search(r'const APP_VERSION = "([^"]+)"', open("src/App.jsx").read()).group(1)
    check(f"v{ver}" in pg.inner_text("header"), f"Settings header shows the current version (v{ver}, read from App.jsx)")
    prov.select_option("openai")
    check(base.input_value() == "https://api.openai.com/v1" and model.input_value() == "", "OpenAI: Base URL preset filled, Claude model cleared")
    check("https://api.openai.com/v1/chat/completions" in card.inner_text(), "OpenAI: calls go to …/chat/completions")
    prov.select_option("groq")
    check(base.input_value() == "https://api.groq.com/openai/v1", "Groq replaces an untouched OpenAI preset")
    base.fill("https://my-gateway.example/v1"); prov.select_option("openrouter")
    check(base.input_value() == "https://my-gateway.example/v1", "a Base URL you typed is kept when the provider changes")
    prov.select_option("custom")
    check(card.locator("label:has-text('API style') select").count() == 1, "Custom shows the API style choice")
    base.fill("http://localhost:11434/v1"); model.fill("llama3")
    t = card.inner_text()
    check("needs no key" in t and "OLLAMA_ORIGINS" in t and "optional for a local server" in t.lower(), "local server: no key needed, CORS note shown")
    pg.screenshot(path=f"{SHOTS}/settings-custom-local.png")
    pg.click("button:has-text('Save settings')")
    pg.reload(); pg.click(".hero-cta"); pg.click("nav >> text=Settings")
    saved = json.loads(pg.evaluate("localStorage.getItem('cali_valley_bots_settings_v1')"))
    check(saved["provider"] == "custom" and saved["baseUrl"] == "http://localhost:11434/v1" and saved["apiStyle"] == "openai" and pg.locator(".set-card").first.locator("select").first.input_value() == "custom", "saved on this device and restored after reload")
    ctx.close()

    # 2) No AI link: hosted provider with no key → clear message naming Base URL + API key
    ctx = br.new_context(); pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    seed(pg, {"provider": "openai", "baseUrl": "https://api.openai.com/v1", "apiKey": "", "model": "m"}); pg.goto(URL); pg.click(".hero-cta")
    pg.click("nav >> text=Ledger"); pg.click("text=Build it")
    t = pg.inner_text(".note-bar")
    check("needs an AI link" in t and "API key" in t and "Base URL" in t and "Anthropic API key" not in t, "no key for a hosted provider → note names provider key / Base URL / Proxy")
    ctx.close()

    # 3) Local OpenAI-style server, no key: War Room + Build it end to end
    ctx = br.new_context(accept_downloads=True); pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    calls = []; pg.route("http://localhost:11434/v1/chat/completions", openai_server(calls))
    seed(pg, {"provider": "custom", "apiStyle": "openai", "baseUrl": "http://localhost:11434/v1", "apiKey": "", "model": "llama3", "maxTokens": 4000})
    pg.goto(URL); pg.click(".hero-cta")
    pg.click("nav >> text=War Room"); pg.fill(".composer textarea", "Quick check from v1.4?"); pg.click(".composer button.send")
    pg.wait_for_selector(".synth-body:not(.pending)", timeout=30000); pg.wait_for_timeout(500)
    takes = pg.locator(".take-body:not(.typing):not(.err)").count()
    check(takes == 11 and "SYNTHESIS from the chair." in pg.inner_text(".synth-body"), f"War Room through a local OpenAI-style server: {takes} takes + synthesis")
    out = build(pg, 4)
    files = json.loads(pg.evaluate("localStorage.getItem('cali_valley_bots_v1')"))["projects"]["demo"]["codeBuilds"][0]["files"]
    long_status = next(f["status"] for f in files if f["path"] == "src/long.js")
    check(long_status == "truncated" and "4 of 5 files written" in out, f"a reply stopped for length is marked cut short (OpenAI 'length' → max_tokens): src/long.js = {long_status}")
    check(len(calls) >= 17 and all(c["auth"] is None and c["xkey"] is None for c in calls), f"{len(calls)} calls, none carried a key")
    check(all(c["body"]["messages"][0]["role"] == "system" and "system" not in c["body"] and "max_tokens" in c["body"] for c in calls), "OpenAI body: system message first, max_tokens, no top-level system")
    check(any(c["body"]["max_tokens"] >= 8000 for c in calls if "WRITE ONE FILE" in c["body"]["messages"][0]["content"]), "Build it still asks for its longer reply length")
    pg.screenshot(path=f"{SHOTS}/build-local-openai.png")
    with pg.expect_download() as dl: pg.click("text=Download zip")
    check(dl.value.suggested_filename == "tip-jar.zip", "zip downloads as before")
    pg.click(".modal-x")
    with pg.expect_download() as dl2:
        pg.click("nav >> text=Settings"); pg.click("text=Export full backup")
    bk = open(dl2.value.path()).read(); rec = pg.evaluate("localStorage.getItem('cali_valley_bots_v1')")
    check(all(x not in bk and x not in rec for x in ['"baseUrl"', '"apiStyle"', '"provider"', "11434"]), "backup and saved record carry no AI settings")
    ctx.close()

    # 4) OpenAI with a key: Bearer header, and the max_completion_tokens resend
    ctx = br.new_context(); pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    calls = []; pg.route("https://api.openai.com/v1/chat/completions", openai_server(calls, cut="", first_400=True))
    seed(pg, {"provider": "openai", "baseUrl": "https://api.openai.com/v1", "apiKey": SECRET, "model": "new-model"})
    pg.goto(URL); pg.click(".hero-cta")
    out = build(pg, 4)
    check("All 5 files written." in out, "Build it completes against an OpenAI-style hosted provider")
    check(all(c["auth"] == "Bearer " + SECRET and c["xkey"] is None for c in calls), "key sent only as 'Authorization: Bearer'")
    check("max_tokens" in calls[0]["body"] and "max_completion_tokens" in calls[1]["body"] and "max_tokens" not in calls[1]["body"], "OpenAI's 400 for max_tokens → resent with max_completion_tokens")
    check(SECRET not in pg.evaluate("localStorage.getItem('cali_valley_bots_v1')"), "the key never reaches the saved record")
    ctx.close()

    # 5) Proxy overrides everything
    ctx = br.new_context(); pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    seen = []
    def proxy(route):
        r = route.request; seen.append((r.url, r.headers.get("authorization"), r.headers.get("x-api-key"), json.loads(r.post_data)))
        b = seen[-1][3]; sysm = b["system"]; user = b["messages"][-1]["content"]
        text = json.dumps(PLAN) if "FILE PLAN" in sysm else f"/* {user.split('NOW WRITE: ')[1].split(chr(10))[0]} */\n"
        route.fulfill(status=200, content_type="application/json", body=json.dumps({"content": [{"type": "text", "text": text}], "stop_reason": "end_turn"}))
    pg.route("https://mock-proxy.test/**", proxy)
    pg.route("https://api.openai.com/**", lambda r: (seen.append(("LEAK", None, None, {})), r.abort()))
    seed(pg, {"provider": "openai", "baseUrl": "https://api.openai.com/v1", "apiKey": SECRET, "model": "gpt-x", "proxyUrl": "https://mock-proxy.test/v1/messages"})
    pg.goto(URL); pg.click(".hero-cta")
    out = build(pg, 4)
    check("All 5 files written." in out and all(u == "https://mock-proxy.test/v1/messages" for u, *_ in seen), "every call went to the proxy, none to the provider")
    check(all(a is None and k is None and "system" in b for _, a, k, b in seen), "proxy gets the v1.3 Anthropic-style body and no key")
    ctx.close()

    # 6) Inside Claude: keyless call untouched, whatever Settings say
    ctx = br.new_context(); pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    seen = []
    def claude(route):
        r = route.request; b = json.loads(r.post_data); seen.append((r.headers.get("authorization"), r.headers.get("x-api-key"), b))
        text = json.dumps(PLAN) if "FILE PLAN" in b["system"] else "/* file */\n"
        route.fulfill(status=200, content_type="application/json", body=json.dumps({"content": [{"type": "text", "text": text}], "stop_reason": "end_turn"}))
    pg.route("https://api.anthropic.com/v1/messages", claude)
    pg.route("http://localhost:11434/**", lambda r: (seen.append(("LEAK", None, {})), r.abort()))
    seed(pg, {"provider": "custom", "baseUrl": "http://localhost:11434/v1", "apiKey": SECRET, "model": "llama3"}, claude_storage=True)
    pg.goto(URL); pg.click(".hero-cta")
    check("Running inside Claude" in (pg.click("nav >> text=Settings") or pg.inner_text("header")), "app sees Claude storage (inside-Claude mode)")
    out = build(pg, 4)
    check("All 5 files written." in out and seen and all(a is None and k is None and b["model"] == "claude-sonnet-4-6" for a, k, b in seen), "inside Claude: keyless Anthropic call, default model, Settings ignored")
    ctx.close()

    check(not errs, f"no page errors {errs[:3]}")
    br.close()
print("FAILS", fails); sys.exit(1 if fails else 0)
