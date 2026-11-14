# v1.5 record-keeping check in headless Chromium: every record is kept and the saved store works.
# Rounds are run, the page reloaded, a backup exported and restored elsewhere, a second device merged,
# and a damaged store set aside. AI mocked. Needs the built app at http://localhost:4173/.
import json, os, sys, time, re
from playwright.sync_api import sync_playwright

URL = os.environ.get("APP_URL", "http://localhost:4173/")
KEY = "cali_valley_bots_v1"
now = int(time.time() * 1000)
def root(extra_records=()):
    return {"v": 1, "app": "Cali Valley Bots", "activeProjectId": "demo", "projectOrder": ["demo"], "projects": {"demo": {"id": "demo", "name": "Tip Jar", "brief": "A tiny tip calculator.",
        "ledger": [{"id": "L1", "n": 1, "at": now, "empId": "marcus", "title": "Tip calculator v1", "decision": "Plain PWA", "gates": {"levi": False, "jonas": False}, "notes": "", "evidence": "Agreed."}],
        "records": list(extra_records)}}}
n = {"i": 0}
def ai(route):
    b = json.loads(route.request.post_data); sysm = b["system"]; n["i"] += 1
    who = re.match(r"You are (?:Dr\. )?(\w+)", sysm).group(1)
    if "FILE PLAN" in sysm: text = json.dumps({"name": "tip-jar", "files": [{"path": "index.html", "owner": "alexander", "purpose": "Shell"}, {"path": "README.md", "owner": "elena", "purpose": "Docs"}]})
    elif "WRITE ONE FILE" in sysm: text = "<!-- file -->\n"
    else: text = f"REPLY-{n['i']}-{who}"
    route.fulfill(status=200, content_type="application/json", body=json.dumps({"content": [{"type": "text", "text": text}], "stop_reason": "end_turn"}))
fails = 0
def check(c, msg):
    global fails
    print(("  ✓ " if c else "  ✗ ") + msg); fails += (0 if c else 1)
def open_app(br, seed=None, raw=None):
    ctx = br.new_context(viewport={"width": 1360, "height": 900}, accept_downloads=True); pg = ctx.new_page(); pg.route("https://mock-ai.test/**", ai)
    val = raw if raw is not None else (json.dumps(seed) if seed is not None else None)
    pg.add_init_script(f"""if (!sessionStorage.getItem('seeded')) {{ sessionStorage.setItem('seeded','1');
      {f"localStorage.setItem('{KEY}', {json.dumps(val)});" if val is not None else ""}
      localStorage.setItem('cali_valley_bots_settings_v1', JSON.stringify({{proxyUrl:'https://mock-ai.test/v1/messages'}})); }}""")
    pg.goto(URL); pg.click(".hero-cta"); return ctx, pg
store = lambda pg: json.loads(pg.evaluate(f"localStorage.getItem('{KEY}')"))
recs = lambda pg: store(pg)["projects"]["demo"]["records"]
def convene(pg, q=None):
    if q: pg.fill(".composer textarea", q)
    pg.click(".composer button.send"); pg.wait_for_selector(".composer button.send:has-text('Convene'):not([disabled])", timeout=30000); pg.wait_for_timeout(700)

with sync_playwright() as p:
    br = p.chromium.launch(); errs = []
    ctx, pg = open_app(br, root()); pg.on("pageerror", lambda e: errs.append(str(e)))

    # 1) every reply is filed, and stays after a reload
    pg.click("nav >> text=War Room"); convene(pg, "What ships first?")
    r1 = recs(pg)
    check(len(r1) == 13 and [x["source"] for x in r1].count("war") == 11, f"functional round: operator question + 11 takes + synthesis = {len(r1)} records saved")
    pg.click("text=2 · Design & Brand round"); convene(pg); convene(pg)
    r2 = recs(pg)
    ds = [x for x in r2 if x["source"] == "design-synthesis"]
    check(len(r2) == 13 + 2 * 7 and len(ds) == 2, f"two design rounds add 14 records; both summaries are kept ({len(ds)}), the older one is not replaced")
    check([x["id"] for x in r1] == [x["id"] for x in r2][:13] and all(a["text"] == b["text"] for a, b in zip(r1, r2)), "earlier records are unchanged, in order")
    check(len({x["id"] for x in r2}) == len(r2) and all(x.get("ts") for x in r2), "every record has its own id and time")
    pg.click("nav >> text=Ledger"); pg.click("button.ic-btn.code")
    pg.wait_for_function("() => { const m = document.querySelector('.code-modal'); return m && /All \\d+ files written\\./.test(m.innerText); }", timeout=30000); pg.wait_for_timeout(700); pg.click(".modal-x")
    r3 = recs(pg); builds = store(pg)["projects"]["demo"].get("codeBuilds", [])
    check(len(r3) > len(r2) and any(x["source"] == "codebuild" for x in r3) and len(builds) == 1 and all(f["content"] for f in builds[0]["files"]), "Build it is recorded and its files are saved in the store")
    before = json.dumps(store(pg)["projects"], sort_keys=True)
    pg.reload(); pg.click(".hero-cta"); pg.wait_for_timeout(800)
    check(json.dumps(store(pg)["projects"], sort_keys=True) == before, "after a reload the saved store is identical — nothing lost or rewritten")
    pg.click("nav >> text=Records"); pg.wait_for_timeout(300)
    check(pg.locator(".ic-src").count() >= len(r3) - 0 or str(len(r3)) in pg.inner_text(".scroll"), f"Records screen lists the records ({pg.locator('.ic-src').count()} shown of {len(r3)})")

    # 2) the backup holds everything, and restores on another device
    with pg.expect_download() as dl:
        pg.click("nav >> text=Settings"); pg.click("text=Export full backup")
    bk = os.path.join(os.environ.get("TMPDIR", "/tmp"), f"cvb-backup-{now}.json"); dl.value.save_as(bk); doc = json.load(open(bk))
    bp = doc["projects"]["demo"] if "projects" in doc else doc
    check({x["id"] for x in bp["records"]} == {x["id"] for x in r3} and len(bp.get("codeBuilds", [])) == 1, "backup file holds every record and the code build")
    ctx.close()

    ctx, pg = open_app(br); pg.on("pageerror", lambda e: errs.append(str(e)))   # a fresh device, empty store
    pg.set_input_files("input[type=file][accept*='json']", bk); pg.wait_for_timeout(1200)
    got = store(pg)["projects"].get("demo", {})
    check({x["id"] for x in got.get("records", [])} == {x["id"] for x in r3} and len(got.get("codeBuilds", [])) == 1, "restore on a fresh device brings back every record and the build")
    ctx.close()

    # 3) restoring into a device that has its own records keeps both (merge, never replace)
    own = {"id": "r_local_only", "ts": now - 5000, "empId": "kai", "source": "chat", "text": "LOCAL-ONLY RECORD", "corrections": []}
    ctx, pg = open_app(br, root([own])); pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.set_input_files("input[type=file][accept*='json']", bk); pg.wait_for_timeout(1200)
    ids = {x["id"] for x in recs(pg)}
    check("r_local_only" in ids and {x["id"] for x in r3} <= ids, f"restore into a device with its own record keeps both: {len(ids)} records")
    ctx.close()

    # 4) a damaged store is set aside byte for byte, never written over
    bad = '{"v":1,"projects":{"demo":{"records":[{"id":"r1","text":"half a rec'
    ctx, pg = open_app(br, raw=bad); pg.on("pageerror", lambda e: errs.append(str(e))); pg.wait_for_timeout(800)
    keys = pg.evaluate("Object.keys(localStorage)")
    aside = [k for k in keys if k.startswith(KEY + "__unreadable_")]
    check(len(aside) == 1 and pg.evaluate(f"localStorage.getItem({json.dumps(aside[0]) if aside else 'null'})") == bad, "an unreadable store is copied aside exactly before a fresh workspace opens")
    ctx.close()

    check(not errs, f"no page errors {errs[:3]}")
    br.close()
print("FAILS", fails); sys.exit(1 if fails else 0)
