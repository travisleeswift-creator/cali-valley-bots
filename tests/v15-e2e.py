# v1.5 end-to-end in headless Chromium: Design & Brand round, Build it check, tighter file plan.
# The AI is mocked with page.route — no real AI call. Needs the built app at http://localhost:4173/.
import json, os, sys, time, re
from playwright.sync_api import sync_playwright

URL = os.environ.get("APP_URL", "http://localhost:4173/")
SHOTS = os.environ.get("SHOTS", "/tmp/cvb-v15-shots"); os.makedirs(SHOTS, exist_ok=True)
now = int(time.time() * 1000)
root = {"v": 1, "app": "Cali Valley Bots", "activeProjectId": "demo", "projectOrder": ["demo"], "projects": {"demo": {"id": "demo", "name": "Tip Jar", "brief": "A tiny tip calculator PWA for phones.",
        "ledger": [{"id": "L1", "n": 1, "at": now, "empId": "marcus", "title": "Tip calculator v1", "decision": "Plain HTML/CSS/JS PWA, no build step", "gates": {"levi": False, "jonas": False}, "notes": "", "evidence": "Agreed in war room."}],
        "records": [{"id": "r_fn", "ts": now, "empId": "marcus", "source": "synthesis", "text": "FUNCTIONAL PLAN MARKER: one Worker, KV.", "corrections": []}]}}}
PLAN = {"name": "tip-jar", "summary": "Split a bill and add a tip.", "stack": "plain HTML/CSS/JS PWA", "run": "npx serve .",
        "images": "WebP only, 2 MB after resize on the device, stored under img:<id>", "limits": "1,000 KV writes a day; 5 enquiries per hour; no writes on page views",
        "files": [{"path": "index.html", "owner": "alexander", "purpose": "Shell"}, {"path": "src/auth.js", "owner": "levi", "purpose": "Login", "gate": "security"},
                  {"path": "tests/app.test.mjs", "owner": "jonas", "purpose": "Tests", "gate": "qa"}, {"path": "README.md", "owner": "elena", "purpose": "Docs"}]}
SUMMARY = "DESIGN SYSTEM — ink #101418, brass #D6B066. PERFORMANCE BUDGET — LCP 1.8 s, 90 KB JS. SUMMARY-MARKER-7731"
calls = []
def ai(route):
    b = json.loads(route.request.post_data); sysm = b["system"]; user = b["messages"][-1]["content"]
    who = re.match(r"You are (?:Dr\. )?(\w+)", sysm).group(1)
    kind = "plan" if "FILE PLAN" in sysm else "file" if "WRITE ONE FILE" in sysm else "designchair" if "DESIGN & BRAND CHAIR" in sysm else "design" if "DESIGN & BRAND ROUND" in sysm else "chair" if "WAR-ROOM CHAIR" in sysm else "war"
    calls.append({"who": who, "kind": kind, "system": sysm, "user": user, "max": b["max_tokens"]})
    text = {"plan": json.dumps(PLAN), "designchair": SUMMARY, "chair": "Functional answer."}.get(kind) or (f"/* {user.split('NOW WRITE: ')[1].splitlines()[0]} */\n" if kind == "file" else f"TAKE-FROM-{who.upper()}")
    time.sleep(0.05)
    route.fulfill(status=200, content_type="application/json", body=json.dumps({"content": [{"type": "text", "text": text}], "stop_reason": "end_turn"}))

fails = 0
def check(c, msg):
    global fails
    print(("  ✓ " if c else "  ✗ ") + msg); fails += (0 if c else 1)
def open_app(br):
    ctx = br.new_context(viewport={"width": 1360, "height": 900}); pg = ctx.new_page()
    pg.route("https://mock-ai.test/**", ai)
    pg.add_init_script(f"""if (!sessionStorage.getItem('seeded')) {{ sessionStorage.setItem('seeded','1');
      localStorage.setItem('cali_valley_bots_v1', {json.dumps(json.dumps(root))});
      localStorage.setItem('cali_valley_bots_settings_v1', JSON.stringify({{proxyUrl:'https://mock-ai.test/v1/messages'}})); }}""")
    pg.goto(URL); pg.click(".hero-cta"); return ctx, pg
def wait_build(pg):
    pg.wait_for_function("() => { const m = document.querySelector('.code-modal'); return m && /All \\d+ files written\\.|files written\\. Resume/.test(m.innerText); }", timeout=30000)
    pg.wait_for_timeout(300); return pg.inner_text(".code-modal")
recs = lambda pg: json.loads(pg.evaluate("localStorage.getItem('cali_valley_bots_v1')"))["projects"]["demo"]["records"]

with sync_playwright() as p:
    br = p.chromium.launch(); errs = []
    ctx, pg = open_app(br); pg.on("pageerror", lambda e: errs.append(str(e)))

    # 1) Build it asks for the Design & Brand round first
    pg.click("nav >> text=Ledger"); pg.click("text=Build it")
    t = pg.inner_text(".note-bar")
    check("needs the Design & Brand round first" in t and not calls, "Build it stops and asks for the Design & Brand round (no AI call made)")
    pg.click(".note-bar >> text=Open Design & Brand round")
    check("Design & Brand round" in pg.inner_text("header") and "locked" not in "" and "Design & Brand round for Tip Jar" in pg.input_value(".composer textarea"), "opens the War Room on the Design & Brand round with its prompt filled in")
    chips = pg.locator(".wp-chip").all_inner_texts()
    check(chips == ["Amara · lead", "Alexander", "Sophia", "Diego", "Isabella", "Marcus · chair"], f"seats: {chips}")
    check("no design summary yet" in pg.inner_text(".war-modes").lower(), "shows there is no design summary yet")

    # 2) The round: Amara first, the others see her direction, Marcus chairs with the performance gate
    pg.click(".composer button.send"); pg.wait_for_selector(".synth-body:not(.pending)", timeout=30000); pg.wait_for_timeout(400)
    order = [(c["who"], c["kind"]) for c in calls]
    check(order[0] == ("Amara", "design") and sorted(w for w, k in order[1:5]) == ["Alexander", "Diego", "Isabella", "Sophia"] and order[5] == ("Marcus", "designchair") and len(order) == 6, f"order: {[w for w, _ in order]}")
    check("You speak first" in calls[0]["user"] and "FUNCTIONAL PLAN MARKER" in calls[0]["user"], "Amara speaks first, with the functional plan in front of her")
    check(all("TAKE-FROM-AMARA" in c["user"] and "FUNCTIONAL PLAN MARKER" in c["user"] for c in calls[1:5]), "the other four answer with Amara's direction and the functional plan")
    check(all(f"TAKE-FROM-{w.upper()}" in calls[5]["user"] for w in ["Amara", "Alexander", "Sophia", "Diego", "Isabella"]) and "PERFORMANCE BUDGET" in calls[5]["system"] and calls[5]["max"] >= 3000, "Marcus gets every take, the performance-gate headings and room for a full summary")
    check("design & brand summary" in pg.inner_text(".synth").lower() and "SUMMARY-MARKER-7731" in pg.inner_text(".synth-body"), "summary shown as 'Design & Brand summary'")
    r = recs(pg); srcs = [x["source"] for x in r]
    check(srcs.count("design") == 5 and srcs.count("design-synthesis") == 1 and srcs.count("synthesis") == 1, "filed in Records: 5 design takes + 1 design summary; the functional summary is untouched")
    check("design summary on record" in pg.inner_text(".war-modes").lower(), "War Room shows the design summary is on record")
    pg.screenshot(path=f"{SHOTS}/design-round.png")
    pg.click("nav >> text=Records"); check("Design & Brand summary" in pg.inner_text(".scroll") and "Design & Brand take" in pg.inner_text(".scroll"), "Records list the round under its own names")
    pg.reload(); pg.click(".hero-cta"); pg.click("nav >> text=War Room")
    check("Design & Brand round" in pg.inner_text("header") and "design summary on record" in pg.inner_text(".war-modes").lower(), "round and summary survive a reload")

    # 3) Build it now runs, and every call carries the summary; the plan is tightened
    n0 = len(calls); pg.click("nav >> text=Ledger"); pg.click("text=Build it"); out = wait_build(pg)
    build = calls[n0:]
    check("All 5 files written." in out, "Build it runs once the summary exists: 4 planned files + .gitignore")
    check(all("DESIGN & BRAND SUMMARY (binding" in c["user"] and "SUMMARY-MARKER-7731" in c["user"] for c in build) and len(build) == 6, "the plan call and every file call carry the full design summary")
    gi = next(c for c in build if c["kind"] == "file" and "NOW WRITE: .gitignore" in c["user"])
    check(gi["who"] == "Nicole" and ".data/" in gi["user"] and ".dev.vars" in gi["user"], ".gitignore is written by Nicole, naming .data/ and .dev.vars")
    check("[security gate still open — review after Build it]" in build[1]["user"] and "IMAGE RULES: WebP only" in build[1]["user"] and "FREE-TIER LIMITS: 1,000 KV writes" in build[1]["user"], "file writers see the open gates, image rules and free-tier limits")
    check("Gates still open — review after Build it:" in out and "src/auth.js (security)" in out and "tests/app.test.mjs (qa)" in out and "Images:" in out and "Free-tier limits:" in out, "code view shows open gates, image rules and limits")
    pg.screenshot(path=f"{SHOTS}/build-with-design.png"); pg.click(".modal-x")

    # 4) Functional round unchanged, with the higher bar for the three visual seats
    n0 = len(calls); pg.click("nav >> text=War Room"); pg.click("text=1 · Functional round")
    check(pg.locator(".wp-chip").count() == 11, "functional round: all 11 seats")
    pg.fill(".composer textarea", "What ships first?"); pg.click(".composer button.send"); pg.wait_for_selector(".synth-body:not(.pending)", timeout=30000); pg.wait_for_timeout(400)
    fn = calls[n0:]
    check(len(fn) == 12 and sum(1 for c in fn if c["kind"] == "war") == 11 and fn[-1]["kind"] == "chair" and all(c["user"] == "What ships first?" for c in fn[:-1]), "11 takes on the plain question, then the functional chair")
    bar = sorted(c["who"] for c in fn if "MUST also state" in c["system"])
    check(bar == ["Alexander", "Amara", "Sophia"], f"type scale / layout rules / component states demanded of: {bar}")
    check("SUMMARY-MARKER-7731" in json.dumps(recs(pg)) and [x["source"] for x in recs(pg)].count("design-synthesis") == 1, "a later functional round doesn't replace the design summary")
    ctx.close()

    # 5) Building without the round is a deliberate, recorded choice
    n0 = len(calls); ctx, pg = open_app(br); pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.click("nav >> text=Ledger"); pg.click("text=Build it"); pg.click(".note-bar >> text=Build without it"); out = wait_build(pg)
    check("All 5 files written." in out and not any("DESIGN & BRAND SUMMARY (binding" in c["user"] for c in calls[n0:]), "'Build without it' builds, with no design summary sent")
    check(any("without a Design & Brand round" in x["text"] for x in recs(pg)), "the choice is written into Records")
    ctx.close()
    check(not errs, f"no page errors {errs[:3]}")
    br.close()
print("FAILS", fails); sys.exit(1 if fails else 0)
