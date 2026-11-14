# v1.5 Sync check: two browsers share records through the real sync Worker and a KV store.
# Run the generated Worker locally first (wrangler dev on .deploy/worker.js with a SYNC KV binding)
# and pass its address:  APP_URL=http://127.0.0.1:8789/ python3 tests/v15-sync-e2e.py
import json, os, sys, time, urllib.request
from playwright.sync_api import sync_playwright
URL = os.environ.get("APP_URL", "http://127.0.0.1:8789/"); KEY = "cali_valley_bots_v1"; CODE = "test sync phrase " + str(int(time.time()))
now = int(time.time() * 1000)
rec = lambda i, t: {"id": i, "ts": now, "empId": "kai", "source": "chat", "text": t, "corrections": []}
def root(records):
    return {"v": 1, "app": "Cali Valley Bots", "activeProjectId": "demo", "projectOrder": ["demo"], "projects": {"demo": {"id": "demo", "name": "Tip Jar", "brief": "x", "ledger": [], "records": records}}}
fails = 0
def check(c, msg):
    global fails
    print(("  ✓ " if c else "  ✗ ") + msg); fails += (0 if c else 1)
def device(br, records):
    ctx = br.new_context(); pg = ctx.new_page(); puts = []
    pg.on("request", lambda r: "/api/sync/" in r.url and r.method == "PUT" and puts.append(r.post_data or ""))
    pg.add_init_script(f"""if (!sessionStorage.getItem('seeded')) {{ sessionStorage.setItem('seeded','1');
      {f"localStorage.setItem('{KEY}', {json.dumps(json.dumps(root(records)))});" if records is not None else ""}
      localStorage.setItem('cali_valley_bots_settings_v1', JSON.stringify({{syncUrl:'{URL}api/sync', syncCode:{json.dumps(CODE)}}})); }}""")
    pg.goto(URL); pg.click(".hero-cta"); pg.click("nav >> text=Settings"); return pg, puts
def sync(pg):
    pg.click("button:has-text('Sync now')"); pg.wait_for_selector("button:has-text('Sync now'):not([disabled])", timeout=20000); pg.wait_for_timeout(600)
ids = lambda pg: {x["id"] for x in json.loads(pg.evaluate(f"localStorage.getItem('{KEY}')"))["projects"].get("demo", {}).get("records", [])}
with sync_playwright() as p:
    br = p.chromium.launch()
    a, a_puts = device(br, [rec("rA1", "SECRET-PLAINTEXT-A1"), rec("rA2", "A2"), {"id": "rD", "ts": now, "empId": "marcus", "source": "design-synthesis", "text": "DESIGN SUMMARY A", "corrections": []}])
    sync(a)
    check(len(a_puts) >= 1 and "SECRET-PLAINTEXT-A1" not in a_puts[-1] and "DESIGN SUMMARY A" not in a_puts[-1], "device A saved to the store, encrypted (no readable text leaves the browser)")
    b, _ = device(br, None)
    sync(b)
    check(ids(b) == {"rA1", "rA2", "rD"}, f"a fresh device B pulls every record from the store: {sorted(ids(b))}")
    c, _ = device(br, [rec("rC1", "C-only")])
    sync(c)
    check(ids(c) == {"rA1", "rA2", "rD", "rC1"}, "device C with its own record merges: keeps its own and gains the others")
    sync(a)
    check(ids(a) == {"rA1", "rA2", "rD", "rC1"}, "device A syncs again and gains C's record — nothing dropped anywhere")
    sync(b)
    check(ids(b) == {"rA1", "rA2", "rD", "rC1"}, "device B ends with the same full set")
    br.close()
print("FAILS", fails); sys.exit(1 if fails else 0)
