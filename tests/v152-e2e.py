# v1.5.2 end-to-end in headless Chromium: the War Room round buttons never reuse the question just sent,
# and never throw away something the operator typed. The AI is mocked — no real AI call.
# Needs the built app at http://localhost:4173/.
import json, os, re, time
from playwright.sync_api import sync_playwright

URL = os.environ.get("APP_URL", "http://localhost:4173/")
now = int(time.time() * 1000)
root = {"v": 1, "app": "Cali Valley Bots", "activeProjectId": "demo", "projectOrder": ["demo"], "projects": {"demo": {"id": "demo", "name": "Tip Jar", "brief": "A tiny tip calculator PWA for phones.", "ledger": [], "records": []}}}
calls = []
def ai(route):
    b = json.loads(route.request.post_data); sysm = b["system"]; user = b["messages"][-1]["content"]
    kind = "designchair" if "DESIGN & BRAND CHAIR" in sysm else "design" if "DESIGN & BRAND ROUND" in sysm else "chair" if "WAR-ROOM CHAIR" in sysm else "war"
    calls.append({"kind": kind, "user": user}); time.sleep(0.03)
    route.fulfill(status=200, content_type="application/json", body=json.dumps({"content": [{"type": "text", "text": f"{kind.upper()} REPLY"}], "stop_reason": "end_turn"}))

fails = 0
def check(c, msg):
    global fails
    print(("  ✓ " if c else "  ✗ ") + msg); fails += (0 if c else 1)
box = lambda pg: pg.input_value(".composer textarea")
def round_done(pg):
    pg.wait_for_selector(".synth-body:not(.pending)", timeout=30000); pg.wait_for_timeout(400)

with sync_playwright() as p:
    br = p.chromium.launch(); ctx = br.new_context(viewport={"width": 1360, "height": 900}); pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e))); pg.route("https://mock-ai.test/**", ai)
    pg.add_init_script(f"""if (!sessionStorage.getItem('seeded')) {{ sessionStorage.setItem('seeded','1');
      localStorage.setItem('cali_valley_bots_v1', {json.dumps(json.dumps(root))});
      localStorage.setItem('cali_valley_bots_settings_v1', JSON.stringify({{proxyUrl:'https://mock-ai.test/v1/messages'}})); }}""")
    pg.goto(URL); pg.click(".hero-cta"); pg.click("nav >> text=War Room")
    FUNC = "What should Tip Jar ship first?"
    DESIGN_START = "Design & Brand round for Tip Jar"

    # 1) A functional round leaves its question in the box (unchanged behaviour)
    pg.fill(".composer textarea", FUNC); pg.click(".composer button.send"); round_done(pg)
    check(box(pg).strip() == FUNC, "after a functional round the box still shows the question that was sent")
    # 2) The fix: switching to the design round replaces the leftover question with the design prompt
    pg.click("text=2 · Design & Brand round")
    check(box(pg).startswith(DESIGN_START), "Design & Brand round fills in its own prompt, not the previous question")
    # 3) Back to functional: the untouched design prompt is cleared
    pg.click("text=1 · Functional round")
    check(box(pg) == "", "back to the functional round: the untouched design prompt is cleared")
    # 4) Anything newly typed is kept both ways
    pg.fill(".composer textarea", "My own new draft")
    pg.click("text=2 · Design & Brand round"); check(box(pg) == "My own new draft", "typed text is kept when switching to the design round")
    pg.click("text=1 · Functional round"); check(box(pg) == "My own new draft", "typed text is kept when switching back")
    # 5) An edited leftover counts as new typing
    pg.fill(".composer textarea", FUNC + " And the second thing?")
    pg.click("text=2 · Design & Brand round"); check(box(pg) == FUNC + " And the second thing?", "an edited question is treated as new typing and kept")
    # 6) The memory of the sent question survives a reload
    pg.click("text=1 · Functional round"); pg.fill(".composer textarea", FUNC); pg.wait_for_timeout(300)
    pg.reload(); pg.click(".hero-cta"); pg.click("nav >> text=War Room"); pg.wait_for_timeout(300)
    check(box(pg).strip() == FUNC, "after a reload the box still shows the question")
    pg.click("text=2 · Design & Brand round")
    check(box(pg).startswith(DESIGN_START), "after a reload, the design round still replaces the sent question")
    # 7) After a design round, its question isn't carried into the next functional round either
    extra = box(pg) + "\nFrom Travis: make it special."
    pg.fill(".composer textarea", extra); pg.click(".composer button.send"); round_done(pg)
    sent_design = [c["user"] for c in calls if c["kind"] == "design"]
    check(sent_design and "From Travis: make it special." in sent_design[0] and FUNC not in sent_design[0], "the design round was sent its own prompt plus the operator's line, not the functional question")
    pg.click("text=1 · Functional round")
    check(box(pg) == "", "after a design round, switching to functional clears the question just sent")
    # 8) Records keep every question that was asked
    store = json.loads(pg.evaluate("localStorage.getItem('cali_valley_bots_v1')"))["projects"]["demo"]
    asked = [r["text"] for r in store["records"] if r["source"] == "operator"]
    check(len(asked) == 2 and asked[0] == FUNC and asked[1].startswith(DESIGN_START), "both questions are on record, nothing lost")
    check(not errs, f"no page errors {errs[:2]}")
    br.close()
print(f"{'PASS' if not fails else 'FAIL'}: {fails} failed"); raise SystemExit(1 if fails else 0)
