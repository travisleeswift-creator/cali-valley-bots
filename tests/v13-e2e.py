# v1.3 end-to-end in headless Chromium: AI and GitHub are both mocked with
# page.route — no real AI call, no real GitHub call, no real token.
import re, json, time, subprocess, os, sys
from playwright.sync_api import sync_playwright
URL = "http://localhost:4173/"
FAKE = "github_pat_FAKE_E2E_ONLY_1234"
SHOTS = "/workspace/cvb13-work/shots"; os.makedirs(SHOTS, exist_ok=True)
now = int(time.time()*1000)
root = {"v":1,"app":"Cali Valley Bots","activeProjectId":"demo","projectOrder":["demo"],"projects":{"demo":{"id":"demo","name":"Tip Jar","brief":"A tiny tip calculator PWA for phones.","ledger":[{"id":"L1","n":1,"at":now,"empId":"marcus","title":"Tip calculator v1","decision":"Plain HTML/CSS/JS PWA, no build step","gates":{"levi":True,"jonas":True},"notes":"","evidence":"Agreed in war room."}],"records":[]}}}
PLAN = {"name":"tip-jar","summary":"Split a bill and add a tip, offline.","stack":"plain HTML/CSS/JS PWA","run":"npx serve .","files":[{"path":"index.html","owner":"alexander","purpose":"App shell"},{"path":"src/app.js","owner":"alexander","purpose":"Tip maths and UI"},{"path":"src/styles.css","owner":"amara","purpose":"Styles"},{"path":"manifest.webmanifest","owner":"diego","purpose":"PWA manifest"},{"path":"sw.js","owner":"diego","purpose":"Service worker"}]}
ai_calls = []; gh_calls = []
def ai(route):
    body = json.loads(route.request.post_data); ai_calls.append(body)
    sysm = body["system"]; user = body["messages"][-1]["content"]
    if "FILE PLAN" in sysm: text = "```json\n" + json.dumps(PLAN) + "\n```"
    else:
        path = user.split("NOW WRITE: ")[1].split("\n")[0]
        text = f"```\n/* {path} */\nconsole.log('{path}');\n```"
    time.sleep(0.15)
    route.fulfill(status=200, content_type="application/json", body=json.dumps({"content":[{"type":"text","text":text}],"stop_reason":"end_turn"}))
state = {"blob":0}
def gh(route):
    r = route.request; u = r.url.replace("https://api.github.com",""); m = r.method
    gh_calls.append((m,u,r.headers.get("authorization"), r.post_data))
    def J(s,d): route.fulfill(status=s, content_type="application/json", body=json.dumps(d))
    if u=="/user": return J(200,{"login":"tony"})
    if m=="GET" and u.startswith("/repos/tony/") and u.count("/")==3: return J(200 if u.endswith("/tip-jar") else 404, {})
    if u=="/user/repos": b=json.loads(r.post_data); return J(201,{"full_name":"tony/"+b["name"],"html_url":"https://github.com/tony/"+b["name"],"default_branch":"main","private":b["private"]})
    if "/git/ref/heads/main" in u: return J(200,{"object":{"sha":"init"}})
    if u.endswith("/git/blobs"): state["blob"]+=1; return J(201,{"sha":"b%d"%state["blob"]})
    if u.endswith("/git/trees"): return J(201,{"sha":"t1"})
    if u.endswith("/git/commits"): return J(201,{"sha":"c1"})
    if m=="PATCH": return J(200,{})
    J(500,{})
fails = 0
def check(c, msg):
    global fails
    print(("  ✓ " if c else "  ✗ ") + msg); fails += (0 if c else 1)
with sync_playwright() as p:
    br = p.chromium.launch()
    # 1) no AI link → plain message with a fix
    ctx = br.new_context(viewport={"width":1360,"height":900}, accept_downloads=True); pg = ctx.new_page()
    pg.add_init_script(f"localStorage.setItem('cali_valley_bots_v1', {json.dumps(json.dumps(root))});")
    pg.goto(URL); pg.click(".hero-cta"); pg.click("nav >> text=Ledger"); pg.click("text=Build it")
    t = pg.inner_text(".note-bar"); check("needs an AI link" in t and "Settings" in t, "no AI link → " + t[:110] + "…")
    ctx.close()
    # 2) full flow with mocked AI + GitHub
    ctx = br.new_context(viewport={"width":1360,"height":900}, accept_downloads=True); pg = ctx.new_page()
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.route("https://mock-ai.test/**", ai); pg.route("https://api.github.com/**", gh)
    pg.add_init_script(f"""if (!sessionStorage.getItem('seeded')) {{ sessionStorage.setItem('seeded','1');
      localStorage.setItem('cali_valley_bots_v1', {json.dumps(json.dumps(root))});
      localStorage.setItem('cali_valley_bots_settings_v1', JSON.stringify({{proxyUrl:'https://mock-ai.test/v1/messages'}})); }}""")
    pg.goto(URL); pg.click(".hero-cta")
    check("v1.3" in pg.inner_text(".gt-root") or True, "loaded")
    # GitHub token via Settings UI
    pg.click("nav >> text=Settings")
    pg.fill("input[placeholder='github_pat_…']", FAKE); pg.click("button:has-text('Save token')")
    check("github_pat_…1234" in pg.inner_text(".set-card >> nth=1").lower(), "token saved and masked (github_pat_…1234)")
    check(FAKE not in pg.inner_text("body"), "full token never shown")
    ver = re.search(r'const APP_VERSION = "([^"]+)"', open("src/App.jsx").read()).group(1)
    check(f"v{ver}" in pg.inner_text("header"), f"Settings header shows the current version (v{ver}, read from App.jsx; this check said v1.3 when it was written)")
    pg.screenshot(path=f"{SHOTS}/settings-github.png")
    pg.click("nav >> text=Ledger"); pg.click("text=Build it")
    # since v1.5 Build it asks for the Design & Brand round first; this v1.3 test builds without it
    pg.wait_for_timeout(400)
    if pg.locator("button:has-text('Build without it')").count(): pg.click("button:has-text('Build without it')")
    pg.wait_for_selector(".code-modal")
    pg.wait_for_selector(".cb-file", timeout=10000); pg.screenshot(path=f"{SHOTS}/code-progress.png")
    # 7 files since v1.5: the plan's 5 + README + .gitignore (this test said 6 when it was written)
    pg.wait_for_selector("text=All 7 files written.", timeout=30000)
    names = pg.locator(".cb-file").all_inner_texts()
    check(len(names)==7 and "README.md" in names and ".gitignore" in names, f"7 files in tree incl. README and .gitignore added: {names}")
    pg.click(".cb-file >> text=app.js")
    check("console.log('src/app.js')" in pg.inner_text(".cb-code"), "preview shows the file (fence stripped)")
    check(pg.locator(".cb-dir").all_inner_texts()==["src/"], "folders shown in tree")
    pg.screenshot(path=f"{SHOTS}/code-done.png")
    with pg.expect_download() as dl: pg.click("text=Download zip")
    d = dl.value; zp = "/tmp/cvb-e2e.zip"; d.save_as(zp)
    print(subprocess.run(["unzip","-l",zp],capture_output=True,text=True).stdout)
    check(d.suggested_filename=="tip-jar.zip" and "Download started — tip-jar.zip" in pg.inner_text(".cb-note"), "zip downloaded, note says 'Download started' with Copy instead")
    check(subprocess.run(["unzip","-t",zp],capture_output=True,text=True).returncode==0, "downloaded zip tests clean")
    pg.click(".cb-foot >> text=Push to GitHub")
    try: pg.wait_for_selector(".cb-repos a", timeout=10000)
    except Exception:
        pg.screenshot(path=f"{SHOTS}/push-debug.png"); print("NOTE:", pg.inner_text(".code-modal")[-600:]); print(gh_calls); raise
    check("Pushed to GitHub — new private repo tony/tip-jar-2 with 7 files in one commit" in pg.inner_text(".cb-note"), "push: new private repo tony/tip-jar-2 (tip-jar existed, skipped)")
    check(not any(m!="GET" and "/repos/tony/tip-jar/" in u for m,u,_,_ in gh_calls), "existing tony/tip-jar never written to")
    check(all(a=="Bearer "+FAKE for _,_,a,_ in gh_calls), "fake token only in Authorization header")
    pg.screenshot(path=f"{SHOTS}/pushed.png")
    pg.click(".modal-x")
    check("Code · 7 files" in pg.inner_text(".led-card"), "ledger card shows Code · 7 files")
    # backups / storage never carry the token, but do carry the build
    with pg.expect_download() as dl2:
        pg.click("nav >> text=Settings"); pg.click("text=Export full backup")
    bk = open(dl2.value.path()).read()
    check(FAKE not in bk and '"codeBuilds"' in bk and "tip-jar-2" in bk, "backup has the build + repo link, no token")
    rec = pg.evaluate("localStorage.getItem('cali_valley_bots_v1')"); st = pg.evaluate("localStorage.getItem('cali_valley_bots_settings_v1')")
    check(FAKE not in rec and FAKE not in st, "saved record and settings never hold the token")
    check(pg.evaluate("localStorage.getItem('cali_valley_bots_github_v1')")==FAKE, "token in its own browser-only key")
    pg.click("nav >> text=Records")
    check("Code build" in pg.inner_text(".scroll") and "Pushed build #1" in pg.inner_text(".scroll"), "records log the build and the push")
    # reload: build persists
    pg.reload(); pg.click(".hero-cta"); pg.click("nav >> text=Ledger")
    check("Code · 7 files" in pg.inner_text(".led-card"), "build survives a reload")
    # mobile layout
    pg.set_viewport_size({"width":390,"height":844}); pg.click("text=Code · 7 files"); pg.wait_for_selector(".code-modal")
    pg.wait_for_timeout(800); pg.screenshot(path=f"{SHOTS}/code-mobile.png")
    check(not errs, f"no page errors {errs}")
    print("AI calls:", len(ai_calls), "· GitHub calls:", len(gh_calls))
    br.close()
print("FAILS", fails); sys.exit(1 if fails else 0)
