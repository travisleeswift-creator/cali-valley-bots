# v2.1 end-to-end in headless Chromium, GitHub mocked with page.route (stateful: repo ids,
# blobs, trees, commits, branch heads) — no real GitHub call, no real token.
# Covers: attach a data file and an image, first push makes the project repo, the second build
# lands as a new commit on it, the whole-project zip, an external repo is never written to,
# a replaced repo is refused, "New repo instead", and nothing secret or binary in the record.
# Needs the built app at http://localhost:4173/  (npm run build && npx vite preview --port 4173)
import base64, json, os, re, subprocess, sys, tempfile, time, zipfile
from playwright.sync_api import sync_playwright
URL = os.environ.get("APP_URL", "http://localhost:4173/")
FAKE = "github_pat_FAKE_V21_E2E_ONLY_5678"
now = int(time.time() * 1000)
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==")
TREE = json.dumps({"version": "v0.2", "questions": [{"id": "s01.name", "prompt": "What's your name?"}]}, indent=2) + "\n"
tmpd = tempfile.mkdtemp(prefix="cvb21e2e-")
png_path = os.path.join(tmpd, "icon (1).png"); open(png_path, "wb").write(PNG)
json_path = os.path.join(tmpd, "questionnaire-tree-v0.2.json"); open(json_path, "w").write(TREE)

def done(path, content, owner="alexander"): return {"path": path, "owner": owner, "purpose": "x", "status": "done", "content": content}
root = {"v": 1, "app": "Cali Valley Bots", "activeProjectId": "demo", "projectOrder": ["demo"], "projects": {"demo": {
    "id": "demo", "name": "Tip Jar", "brief": "A tiny tip calculator.", "records": [],
    "ledger": [
        {"id": "L1", "n": 1, "at": now - 9000, "empId": "marcus", "title": "Shell", "decision": "Plain PWA", "gates": {"levi": True, "jonas": True}, "notes": "", "evidence": ""},
        {"id": "L2", "n": 2, "at": now - 8000, "empId": "marcus", "title": "Features", "decision": "Add extras", "gates": {"levi": True, "jonas": True}, "notes": "", "evidence": ""}],
    "codeBuilds": [
        {"id": "cbA", "ledgerId": "L1", "ledgerN": 1, "title": "Shell", "at": now - 7000, "updatedAt": now - 7000, "status": "done", "planner": "marcus",
         "plan": {"name": "tip-jar", "summary": "s", "stack": "PWA", "run": "npx serve ."}, "files": [done("README.md", "# Tip Jar v1\n"), done("index.html", "<h1>v1</h1>\n"), done("src/app.js", "export const v = 1;\n")], "repos": [], "error": ""},
        {"id": "cbB", "ledgerId": "L2", "ledgerN": 2, "title": "Features", "at": now - 6000, "updatedAt": now - 6000, "status": "done", "planner": "marcus",
         "plan": {"name": "tip-jar", "summary": "s", "stack": "PWA", "run": "npx serve ."}, "files": [done("src/app.js", "export const v = 2;\n"), done("src/extra.js", "export const extra = true;\n")], "repos": [], "error": ""}]}}}

# ---- stateful fake GitHub ----
gh = {"repos": {"tip-jar": {"id": 999, "head": "ext-head"}}, "blobs": {}, "trees": {"ext-tree": {"README.md": "external"}}, "commits": {"ext-head": {"tree": "ext-tree", "parents": []}}, "n": 0, "calls": []}
def fresh(prefix): gh["n"] += 1; return f"{prefix}{gh['n']}"
def github(route):
    r = route.request; u = r.url.replace("https://api.github.com", ""); m = r.method
    gh["calls"].append((m, u, r.headers.get("authorization")))
    J = lambda s, d: route.fulfill(status=s, content_type="application/json", body=json.dumps(d))
    body = json.loads(r.post_data) if r.post_data else {}
    if u == "/user": return J(200, {"login": "tony"})
    mm = re.match(r"^/repos/tony/([^/]+)$", u)
    if m == "GET" and mm:
        x = gh["repos"].get(mm.group(1))
        return J(200, {"id": x["id"], "full_name": "tony/" + mm.group(1), "html_url": "https://github.com/tony/" + mm.group(1), "default_branch": "main", "private": True}) if x else J(404, {"message": "Not Found"})
    if u == "/user/repos":
        n = body["name"]
        if n in gh["repos"]: return J(422, {"message": "exists"})
        rid = 1000 + len(gh["repos"]); t = fresh("t"); c = fresh("c")
        gh["trees"][t] = {"README.md": "starter"}; gh["commits"][c] = {"tree": t, "parents": []}
        gh["repos"][n] = {"id": rid, "head": c}
        return J(201, {"id": rid, "full_name": "tony/" + n, "html_url": "https://github.com/tony/" + n, "default_branch": "main", "private": body["private"]})
    mm = re.match(r"^/repos/tony/([^/]+)/(.+)$", u); repo = gh["repos"][mm.group(1)]; rest = mm.group(2)
    if m == "GET" and rest == "git/ref/heads/main": return J(200, {"object": {"sha": repo["head"]}})
    if m == "GET" and rest.startswith("git/commits/"): return J(200, {"tree": {"sha": gh["commits"][rest[12:]]["tree"]}})
    if rest == "git/blobs":
        s = fresh("b"); gh["blobs"][s] = base64.b64decode(body["content"]) if body["encoding"] == "base64" else body["content"].encode(); return J(201, {"sha": s})
    if rest == "git/trees":
        t = dict(gh["trees"][body["base_tree"]]) if body.get("base_tree") else {}
        for e in body["tree"]: t[e["path"]] = e["sha"]
        s = fresh("t"); gh["trees"][s] = t; return J(201, {"sha": s})
    if rest == "git/commits": s = fresh("c"); gh["commits"][s] = {"tree": body["tree"], "parents": body["parents"]}; return J(201, {"sha": s})
    if m == "PATCH":
        if body.get("force") is not False: return J(400, {"message": "test: force must be false"})
        if repo["head"] not in gh["commits"][body["sha"]]["parents"]: return J(422, {"message": "not a fast forward"})
        repo["head"] = body["sha"]; return J(200, {})
    J(500, {"message": "unexpected"})
def files_at(name):
    t = gh["trees"][gh["commits"][gh["repos"][name]["head"]]["tree"]]
    return {p: (gh["blobs"][s] if s in gh["blobs"] else s.encode()) for p, s in t.items()}

fails = 0
def check(c, msg):
    global fails
    print(("  ✓ " if c else "  ✗ ") + msg); fails += (0 if c else 1)
def store(pg): return json.loads(pg.evaluate("localStorage.getItem('cali_valley_bots_v1')"))
def note(pg): return pg.inner_text(".cb-note") if pg.locator(".cb-note").count() else ""
def open_build(pg, title):
    pg.click("nav >> text=Ledger"); pg.wait_for_timeout(300)
    pg.locator(f".led-card:has-text('{title}')").first.locator("button:has-text('Code ·')").click(); pg.wait_for_selector(".code-modal")
def close(pg): pg.click(".code-modal .modal-x"); pg.wait_for_timeout(200)

with sync_playwright() as p:
    br = p.chromium.launch()
    ctx = br.new_context(viewport={"width": 1360, "height": 900}, accept_downloads=True); pg = ctx.new_page()
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.route("https://api.github.com/**", github)
    pg.add_init_script(f"""if (!sessionStorage.getItem('seeded')) {{ sessionStorage.setItem('seeded','1');
      localStorage.setItem('cali_valley_bots_v1', {json.dumps(json.dumps(root))}); }}""")
    pg.goto(URL); pg.click(".hero-cta")
    pg.click("nav >> text=Settings"); pg.fill("input[placeholder='github_pat_…']", FAKE); pg.click("button:has-text('Save token')")

    print("attach a data file and an image to build #1")
    open_build(pg, "Shell")
    pg.fill(".cb-att-dir", "src/data"); pg.set_input_files(".cb-att input[type=file]", json_path); pg.wait_for_timeout(400)
    pg.fill(".cb-att-dir", "/assets/"); pg.set_input_files(".cb-att input[type=file]", png_path); pg.wait_for_timeout(400)
    rows = pg.locator(".cb-att-row .cb-path").all_inner_texts()
    check(rows == ["src/data/questionnaire-tree-v0.2.json", "assets/icon (1).png"], f"attached with names kept exactly: {rows}")
    check(re.search(r"go(es)? into Push to GitHub, Download zip and the whole-project zip", note(pg)) is not None, "the note says where attached files go")
    check(pg.locator(".cb-foot >> text=Push to GitHub").count() == 1 and pg.locator("text=New repo instead").count() == 0, "no project repo yet → plain Push to GitHub")

    print("first push makes the project's repo")
    pg.click(".cb-foot >> text=Push to GitHub"); pg.wait_for_function("() => /new private repo|failed/.test((document.querySelector('.cb-note')||{}).innerText||'')", timeout=15000)
    check("new private repo tony/tip-jar-2 with 5 files in one commit" in note(pg) and "Later builds of this project push here as new commits" in note(pg), "build #1 → new private repo tony/tip-jar-2 (tony/tip-jar exists and is skipped); 3 written + 2 attached")
    first_head = gh["repos"]["tip-jar-2"]["head"]
    f1 = files_at("tip-jar-2")
    check(f1.get("assets/icon (1).png") == PNG and f1.get("src/data/questionnaire-tree-v0.2.json") == TREE.encode(), "the attached PNG and JSON are in the commit byte for byte, names unchanged")
    check("Project repo:" in pg.inner_text(".code-modal") and "pushed" in pg.inner_text(".cb-att"), "the code view shows the project repo, and the attached files as pushed")
    check(pg.locator(".cb-att-row button:has-text('Remove')").count() == 0, "a pushed attached file can't be removed")
    pg.screenshot(path=os.path.join(tmpd, "first-push.png"))
    close(pg)

    print("second build lands as a new commit on the same repo")
    open_build(pg, "Features")
    label = pg.inner_text(".cb-foot .mf.go")
    check(label == "Push to tip-jar-2 (new commit)" and pg.locator("text=New repo instead").count() == 1, f"build #2's push button: '{label}'")
    pg.click(".cb-foot .mf.go"); pg.wait_for_function("() => /a new commit on|failed/.test((document.querySelector('.cb-note')||{}).innerText||'')", timeout=15000)
    check("a new commit on tony/tip-jar-2 with 2 files, on top of what was already there" in note(pg), "note: a new commit on tony/tip-jar-2")
    head2 = gh["repos"]["tip-jar-2"]["head"]
    check(gh["commits"][head2]["parents"] == [first_head], "the new commit's parent is build #1's commit")
    f2 = files_at("tip-jar-2")
    check(f2["index.html"] == b"<h1>v1</h1>\n" and f2["src/app.js"] == b"export const v = 2;\n" and f2["src/extra.js"].startswith(b"export const extra") and f2["assets/icon (1).png"] == PNG, "the repo holds both builds and the attached files")
    check(sum(1 for m, u, _ in gh["calls"] if u == "/user/repos") == 1, "only one repo was ever created")
    check(not any(m != "GET" and u.startswith("/repos/tony/tip-jar/") for m, u, _ in gh["calls"]), "the external repo tony/tip-jar is never written to")
    check(all(a == "Bearer " + FAKE for _, _, a in gh["calls"]), "the fake token only travels in the Authorization header")
    pg.screenshot(path=os.path.join(tmpd, "second-push.png"))

    print("whole-project zip")
    with pg.expect_download() as dl: pg.click(".code-modal button:has-text('Whole project zip')")
    zp = os.path.join(tmpd, dl.value.suggested_filename); dl.value.save_as(zp)
    check(dl.value.suggested_filename == "tip-jar-whole-project.zip" and "Download started — tip-jar-whole-project.zip" in note(pg) and "Copy instead" in pg.inner_text(".cb-note"), "Download started + Copy instead")
    check(subprocess.run(["unzip", "-t", zp], capture_output=True).returncode == 0, "the zip tests clean (unzip -t)")
    z = zipfile.ZipFile(zp); names = set(z.namelist())
    want = {"tip-jar/README.md", "tip-jar/index.html", "tip-jar/src/app.js", "tip-jar/src/extra.js", "tip-jar/src/data/questionnaire-tree-v0.2.json", "tip-jar/assets/icon (1).png", "tip-jar/CALI-VALLEY-MANIFEST.md"}
    check(names == want, f"files from both builds, attached files and the manifest: {sorted(names)}")
    check(z.read("tip-jar/src/app.js") == b"export const v = 2;\n" and z.read("tip-jar/index.html") == b"<h1>v1</h1>\n", "latest copy of each file")
    check(z.read("tip-jar/assets/icon (1).png") == PNG and z.read("tip-jar/src/data/questionnaire-tree-v0.2.json") == TREE.encode(), "attached files byte for byte in the zip")
    check("Build #2 · Features" in z.read("tip-jar/CALI-VALLEY-MANIFEST.md").decode(), "the manifest names the build each file came from")
    close(pg)
    pg.click("nav >> text=Ledger"); pg.wait_for_timeout(200)
    check(pg.locator("button:has-text('Whole project zip')").count() == 1, "the Ledger has a Whole project zip button too")

    print("records, backup and storage")
    st = store(pg); cb = {b["id"]: b for b in st["projects"]["demo"]["codeBuilds"]}
    stj = json.dumps(st)
    check(FAKE not in stj and base64.b64encode(PNG).decode() not in stj, "the saved record holds no token and no attached file's bytes")
    att = cb["cbA"].get("attachments", [])
    check([a["path"] for a in att] == ["src/data/questionnaire-tree-v0.2.json", "assets/icon (1).png"] and all(a.get("pushedAt") and a.get("size") for a in att), "the record keeps each attached file's name, size and pushed time")
    check(pg.evaluate("localStorage.getItem('cali_valley_bots_files_v1:cbA:assets/icon (1).png')") == base64.b64encode(PNG).decode(), "the bytes live under their own browser key")
    check([r["mode"] for r in cb["cbA"]["repos"]] == ["new"] and [r["mode"] for r in cb["cbB"]["repos"]] == ["commit"] and cb["cbA"]["repos"][0]["repoId"] == cb["cbB"]["repos"][0]["repoId"], "repo links: build #1 'new', build #2 'commit' on the same repo id")
    recs = " | ".join(r["text"] for r in st["projects"]["demo"]["records"])
    check("Attached 1 file to build #1" in recs and "as a new commit on tony/tip-jar-2" in recs, "records log the attachments and both pushes")
    with pg.expect_download() as dlb:
        pg.click("nav >> text=Settings"); pg.click("text=Export full backup")
    bp = os.path.join(tmpd, "backup.json"); dlb.value.save_as(bp); bk = open(bp).read()
    check(FAKE not in bk and base64.b64encode(PNG).decode() not in bk and "assets/icon (1).png" in bk, "the backup carries the names, not the token or the bytes")

    print("a repo Cali Valley didn't make is never written to")
    gh["repos"]["tip-jar-2"]["id"] = 4242          # someone deleted it and made another with the same name
    writes_before = sum(1 for m, _, _ in gh["calls"] if m != "GET")
    open_build(pg, "Features")
    pg.click(".cb-foot .mf.go"); pg.wait_for_function("() => /failed/.test((document.querySelector('.cb-note')||{}).innerText||'')", timeout=15000)
    check("isn't the repo Cali Valley made for this project" in note(pg) and "Nothing was written" in note(pg), "refused with a plain reason")
    check(sum(1 for m, _, _ in gh["calls"] if m != "GET") == writes_before, "…and no write of any kind was made")
    pg.click(".cb-note button:has-text('New repo instead')"); pg.wait_for_function("() => /new private repo/.test((document.querySelector('.cb-note')||{}).innerText||'')", timeout=15000)
    check("new private repo tony/tip-jar-3" in note(pg), "New repo instead → tony/tip-jar-3")
    pg.wait_for_timeout(300)
    check(pg.inner_text(".cb-foot .mf.go") == "Push to tip-jar-3 (new commit)", "later pushes now go to tip-jar-3")
    close(pg)

    print("after a reload")
    pg.reload(); pg.click(".hero-cta"); pg.wait_for_timeout(600)
    open_build(pg, "Shell"); pg.wait_for_timeout(500)
    check("not on this device" not in pg.inner_text(".cb-att"), "attached files are still on this device after a reload")
    close(pg)
    check(not errs, f"no page errors {errs[:2]}")
    br.close()
print(f"\nFAILS {fails}")
sys.exit(1 if fails else 0)
