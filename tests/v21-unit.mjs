// v2.1 unit checks: later builds as new commits on the project's own repo, the whole-project
// zip, attached data and image files, and the approved file-name rule. GitHub is mocked with a
// stateful fake (repo ids, blobs, trees, commits, branch heads) — no network, no real token.
// Run: node tests/v21-unit.mjs
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { transformSync } from "esbuild";

const src = fs.readFileSync("src/App.jsx", "utf8") +
  "\nexport { makeZip, pushFilesToGitHub, normalizePlan, cleanPath, projectRepoOf, attachPath, combineProject, projectManifest, mergeCodeBuilds, normalizeProject, MAX_ATTACH_BYTES, APP_VERSION };\n";
const out = transformSync(src, { loader: "jsx", format: "esm", jsx: "automatic" }).code;
const tmp = path.resolve("tests/.app-under-test-v21.mjs");
fs.writeFileSync(tmp, out);
const M = await import(tmp + "?" + Date.now());
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log("  ✓", m); } else { fail++; console.log("  ✗", m); } };
const TOKEN = "github_pat_TESTONLY_v21_not_real_0000";

/* A small PNG (1×1, real bytes) and a JSON data file, as an operator would attach them. */
const PNG = Uint8Array.from(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64"));
const TREE_JSON = JSON.stringify({ version: "v0.2", questions: [{ id: "s01.name", prompt: "What's your name?" }] }, null, 2) + "\n";
const b64 = u8 => Buffer.from(u8).toString("base64");

/* Stateful fake GitHub. Repos have numeric ids; blobs/trees/commits are stored; base_tree
   merges; refs only move forward unless forced (and we assert force is never sent). */
function fakeGitHub({ existing = {} } = {}) {
  const calls = [], blobs = new Map(), trees = new Map(), commits = new Map();
  const repos = new Map(); let nextId = 1000, n = 0;
  for (const [name, id] of Object.entries(existing)) repos.set(name, { id, name, head: null, private: true });
  const r = (status, data) => ({ status, ok: status >= 200 && status < 300, json: async () => data });
  const fetchImpl = async (url, init = {}) => {
    const u = new URL(url), method = init.method || "GET", body = init.body ? JSON.parse(init.body) : null;
    calls.push({ method, path: u.pathname, body, auth: init.headers && init.headers.Authorization });
    if (u.host !== "api.github.com") return r(500, {});
    if (method === "GET" && u.pathname === "/user") return r(200, { login: "tony" });
    let mm;
    if (method === "GET" && (mm = u.pathname.match(/^\/repos\/tony\/([^/]+)$/))) {
      const x = repos.get(mm[1]);
      return x ? r(200, { id: x.id, full_name: "tony/" + x.name, html_url: "https://github.com/tony/" + x.name, default_branch: "main", private: x.private }) : r(404, { message: "Not Found" });
    }
    if (method === "POST" && u.pathname === "/user/repos") {
      if (repos.has(body.name)) return r(422, { message: "name already exists" });
      const id = ++nextId;
      const initTree = "tree-init-" + id; trees.set(initTree, new Map([["README.md", "starter"]]));
      const initCommit = "commit-init-" + id; commits.set(initCommit, { tree: initTree, parents: [] });
      repos.set(body.name, { id, name: body.name, head: initCommit, private: body.private });
      return r(201, { id, full_name: "tony/" + body.name, html_url: "https://github.com/tony/" + body.name, default_branch: "main", private: body.private });
    }
    mm = u.pathname.match(/^\/repos\/tony\/([^/]+)\/(.+)$/);
    if (!mm) return r(500, { message: "unexpected " + u.pathname });
    const repo = repos.get(mm[1]), rest = mm[2];
    if (!repo) return r(404, { message: "Not Found" });
    if (method === "GET" && rest === "git/ref/heads/main") return repo.head ? r(200, { object: { sha: repo.head } }) : r(409, { message: "empty" });
    if (method === "GET" && rest.startsWith("git/commits/")) { const c = commits.get(rest.slice(12)); return c ? r(200, { sha: rest.slice(12), tree: { sha: c.tree } }) : r(404, {}); }
    if (method === "POST" && rest === "git/blobs") {
      const sha = "blob-" + (++n);
      blobs.set(sha, body.encoding === "base64" ? Buffer.from(body.content, "base64") : Buffer.from(body.content, "utf8"));
      return r(201, { sha });
    }
    if (method === "POST" && rest === "git/trees") {
      const base = body.base_tree ? new Map(trees.get(body.base_tree)) : new Map();
      body.tree.forEach(t => base.set(t.path, t.sha));
      const sha = "tree-" + (++n); trees.set(sha, base); return r(201, { sha });
    }
    if (method === "POST" && rest === "git/commits") { const sha = "commit-" + (++n); commits.set(sha, { tree: body.tree, parents: body.parents, message: body.message }); return r(201, { sha }); }
    if (method === "PATCH" && rest === "git/refs/heads/main") {
      const c = commits.get(body.sha);
      if (!body.force && !(c && c.parents.includes(repo.head))) return r(422, { message: "Update is not a fast forward" });
      repo.head = body.sha; return r(200, { object: { sha: body.sha } });
    }
    return r(500, { message: "unexpected " + method + " " + u.pathname });
  };
  /* the repo's files at its head: path → bytes */
  const filesAt = name => {
    const repo = repos.get(name); const t = trees.get(commits.get(repo.head).tree);
    return new Map([...t].map(([p, s]) => [p, s === "starter" ? Buffer.from("starter") : blobs.get(s)]));
  };
  return { fetchImpl, calls, repos, commits, filesAt };
}

console.log("file names (approved v2.0 fix, locked in v2.1)");
for (const p of ["app/(portal)/tickets/[id].tsx", "src/app/(onboarding)/index.tsx", "pages/[...slug].tsx"]) ok(M.cleanPath(p) === p, `${p} kept exactly by the path cleaner`);
const plan = M.normalizePlan({ name: "studio", files: [{ path: "src/app/(portal)/projects/[id].tsx", owner: "alexander" }, { path: "src/app/(auth)/verify.tsx", owner: "kai" }] });
ok(plan.files.some(f => f.path === "src/app/(portal)/projects/[id].tsx") && plan.files.some(f => f.path === "src/app/(auth)/verify.tsx"), "route groups and dynamic routes survive the file plan unchanged");

console.log("attached file names: kept exactly, or refused — never rewritten");
ok(M.attachPath("src/data", "questionnaire-tree-v0.2.json").path === "src/data/questionnaire-tree-v0.2.json", "folder + name joined as given");
ok(M.attachPath("/assets/", "icon (1).png").path === "assets/icon (1).png", "spaces and brackets kept; only the folder box's outer slashes trimmed");
ok(M.attachPath("src/app/(portal)", "[id].png").path === "src/app/(portal)/[id].png", "( ) and [ ] kept");
ok(M.attachPath("", "café ✓.json").path === "café ✓.json", "non-ASCII kept (cleanPath would have turned it into underscores)");
ok(M.cleanPath("café ✓.json") !== "café ✓.json", "…which is why attached files don't go through cleanPath");
for (const [dir, name, label] of [["..", "x.png", "'..' refused"], ["a//b", "x", "empty part refused"], ["", "C:\\x.png", "drive/backslash refused"], [".git", "config", ".git refused"], ["a/./b", "x", "'.' refused"], ["", "", "no name refused"]]) {
  const r = M.attachPath(dir, name);
  ok(!r.ok && r.why, `${label} (${r.why})`);
}

console.log("push: the first build makes the project's repo; later builds are new commits on it");
const g = fakeGitHub({ existing: { "tip-jar": 999 } });   // somebody else's repo with the same name
const build1 = [{ path: "README.md", content: "# Tip Jar\n" }, { path: "index.html", content: "<h1>v1</h1>\n" }, { path: "src/app.js", content: "export const v = 1;\n" },
  { path: "src/data/questionnaire-tree-v0.2.json", base64: b64(Buffer.from(TREE_JSON)) }, { path: "assets/icon.png", base64: b64(PNG) }];
const r1 = await M.pushFilesToGitHub({ token: TOKEN, baseName: "tip-jar", files: build1, message: "Build #1", fetchImpl: g.fetchImpl, waitMs: 1 });
ok(r1.mode === "new" && r1.fullName === "tony/tip-jar-2" && r1.repoId === 1001, `first push: new repo ${r1.fullName} (id ${r1.repoId}); the existing tony/tip-jar was skipped`);
const proj = { codeBuilds: [{ id: "b1", at: 1, ledgerN: 1, title: "One", repos: [{ url: r1.url, repoUrl: r1.url, fullName: r1.fullName, at: 10, mode: "new", madeByApp: true, repoId: r1.repoId, commit: r1.commitSha }] }] };
const target = M.projectRepoOf(proj);
ok(target && target.fullName === "tony/tip-jar-2" && target.repoId === 1001, "projectRepoOf finds the repo Cali Valley made");
const head1 = g.repos.get("tip-jar-2").head;
const build2 = [{ path: "src/app.js", content: "export const v = 2;\n" }, { path: "src/extra.js", content: "export const extra = true;\n" }];
const before2 = g.calls.length;
const r2 = await M.pushFilesToGitHub({ token: TOKEN, baseName: "ignored-in-commit-mode", files: build2, message: "Build #2", target: { fullName: target.fullName, repoId: target.repoId }, fetchImpl: g.fetchImpl, waitMs: 1 });
const calls2 = g.calls.slice(before2);
ok(r2.mode === "commit" && r2.fullName === "tony/tip-jar-2", "second build: mode commit, same repo");
ok(!calls2.some(c => c.path === "/user/repos"), "second build creates no repo");
const c2 = g.commits.get(r2.commitSha);
ok(c2 && JSON.stringify(c2.parents) === JSON.stringify([head1]) && g.repos.get("tip-jar-2").head === r2.commitSha, "second build is a new commit whose parent is the first build's commit");
const treeCall = calls2.find(c => c.path.endsWith("/git/trees"));
ok(treeCall && treeCall.body.base_tree && treeCall.body.tree.length === 2, "its tree is the repo's tree with this build's files on top (base_tree)");
const files = g.filesAt("tip-jar-2");
ok(files.get("index.html").toString() === "<h1>v1</h1>\n" && files.get("src/app.js").toString() === "export const v = 2;\n" && files.get("src/extra.js").toString().includes("extra"), "the repo now holds both builds: build 1's index.html, build 2's app.js and extra.js");
ok(Buffer.compare(files.get("assets/icon.png"), Buffer.from(PNG)) === 0, "attached PNG is in the repo byte for byte");
ok(files.get("src/data/questionnaire-tree-v0.2.json").toString() === TREE_JSON, "attached JSON data file is in the repo unchanged");
const attBlobs = g.calls.filter(c => c.path.endsWith("/git/blobs") && c.body.encoding === "base64");
ok(attBlobs.length === 2, "attached files go up as base64 blobs; written files as utf-8");
ok(g.calls.filter(c => c.method === "PATCH").every(c => c.body.force === false), "every branch move is force:false");
ok(!g.calls.some(c => c.method !== "GET" && /\/repos\/tony\/tip-jar\//.test(c.path)), "the existing external repo tony/tip-jar is never written to");
ok(g.calls.every(c => c.auth === "Bearer " + TOKEN) && !JSON.stringify(g.calls.map(c => [c.path, c.body])).includes(TOKEN) && !JSON.stringify([r1, r2]).includes(TOKEN), "token only in the Authorization header — never in a URL, a body or a result");
// a third build goes to the same repo again
const r3 = await M.pushFilesToGitHub({ token: TOKEN, baseName: "x", files: [{ path: "CHANGELOG.md", content: "v3\n" }], target, fetchImpl: g.fetchImpl, waitMs: 1 });
ok(r3.fullName === "tony/tip-jar-2" && g.commits.get(r3.commitSha).parents[0] === r2.commitSha && g.filesAt("tip-jar-2").size === files.size + 1, "a third build stacks on the second, nothing dropped");

console.log("push: never a repo Cali Valley didn't make");
{
  const g2 = fakeGitHub({ existing: { "tip-jar-2": 4242 } });   // same name, different repo (deleted and re-made by someone)
  const before = g2.calls.length;
  try { await M.pushFilesToGitHub({ token: TOKEN, files: build2, target: { fullName: "tony/tip-jar-2", repoId: 1001 }, fetchImpl: g2.fetchImpl, waitMs: 1 }); ok(false, "id mismatch refused"); }
  catch (e) { ok(e.code === "not-ours" && /Nothing was written/.test(e.message), `a repo with the same name but another id is refused → "${e.message.slice(0, 70)}…"`); }
  ok(!g2.calls.slice(before).some(c => c.method !== "GET"), "…and nothing at all was written to it");
}
{
  const g3 = fakeGitHub();
  try { await M.pushFilesToGitHub({ token: TOKEN, files: build2, target: { fullName: "tony/gone", repoId: 1001 }, fetchImpl: g3.fetchImpl, waitMs: 1 }); ok(false, "gone"); }
  catch (e) { ok(e.code === "gone" && !g3.calls.some(c => c.method !== "GET"), "a deleted project repo → clear error, no writes, no new repo made behind your back"); }
  try { await M.pushFilesToGitHub({ token: TOKEN, files: build2, target: { fullName: "tony/x" }, fetchImpl: g3.fetchImpl, waitMs: 1 }); ok(false, "no id"); }
  catch (e) { ok(e.code === "not-ours", "a target without a recorded repo id is refused"); }
}
{
  const g4 = fakeGitHub();
  const a = await M.pushFilesToGitHub({ token: TOKEN, baseName: "race", files: build1, fetchImpl: g4.fetchImpl, waitMs: 1 });
  // someone pushes to the repo between our read of the branch and our ref update
  const orig = g4.fetchImpl;
  const racing = async (url, init = {}) => {
    if ((init.method || "GET") === "POST" && url.endsWith("/git/commits")) {
      const res = await orig(url, init);
      g4.repos.get("race").head = "commit-someone-else";
      g4.commits.set("commit-someone-else", { tree: [...g4.commits.values()][0].tree, parents: [] });
      return res;
    }
    return orig(url, init);
  };
  try { await M.pushFilesToGitHub({ token: TOKEN, files: build2, target: { fullName: a.fullName, repoId: a.repoId }, fetchImpl: racing, waitMs: 1 }); ok(false, "moved"); }
  catch (e) { ok(e.code === "moved" && g4.repos.get("race").head === "commit-someone-else", "branch moved during the push → refused, their commit kept, nothing forced"); }
}

console.log("which repo is the project's");
ok(M.projectRepoOf({ codeBuilds: [{ repos: [{ url: "u", fullName: "tony/old", at: 5 }] }] }) === null, "v1.3–v2.0 links (no repo id) are never written to again");
ok(M.projectRepoOf({ codeBuilds: [{ repos: [{ url: "u1", fullName: "tony/a", at: 5, mode: "new", madeByApp: true, repoId: 1 }] }, { repos: [{ url: "u2", fullName: "tony/b", at: 9, mode: "new", madeByApp: true, repoId: 2 }, { url: "u2/commit/x", fullName: "tony/b", at: 12, mode: "commit", madeByApp: true, repoId: 2 }] }] }).fullName === "tony/b", "after 'New repo instead', the newest repo Cali Valley made is the project's repo");
const merged = M.mergeCodeBuilds([{ id: "b", at: 1, updatedAt: 1, repos: [{ url: "https://github.com/tony/r", mode: "new" }] }], [{ id: "b", at: 1, updatedAt: 2, repos: [{ url: "https://github.com/tony/r/commit/abc", mode: "commit" }] }]);
ok(merged[0].repos.length === 2, "a repo link and a commit link on the same repo are both kept when records merge");

console.log("whole-project zip");
const project = {
  name: "Tip Jar", codeBuilds: [
    { id: "b1", ledgerId: "L1", ledgerN: 1, title: "Shell", at: 100, files: [{ path: "README.md", content: "# v1\n" }, { path: "index.html", content: "<h1>v1</h1>\n" }, { path: "src/app.js", content: "v1\n" }],
      attachments: [{ path: "assets/icon.png", size: PNG.length }, { path: "src/data/questionnaire-tree-v0.2.json", size: TREE_JSON.length }, { path: "assets/missing.png", size: 10 }] },
    { id: "b2", ledgerId: "L2", ledgerN: 2, title: "Features", at: 200, files: [{ path: "README.md", content: "# v2\n" }, { path: "src/app.js", content: "v2\n" }, { path: "src/extra.js", content: "extra\n" }, { path: "src/never.js", content: "" }] },
  ],
};
const bytes = { "b1:assets/icon.png": PNG, "b1:src/data/questionnaire-tree-v0.2.json": new TextEncoder().encode(TREE_JSON) };
const combined = M.combineProject(project, (id, p) => bytes[`${id}:${p}`] || null);
const by = Object.fromEntries(combined.files.map(f => [f.path, f]));
ok(combined.builds === 2 && by["index.html"] && by["src/extra.js"], "files from more than one build: index.html from build 1, extra.js from build 2");
ok(by["src/app.js"].content === "v2\n" && by["README.md"].content === "# v2\n" && by["src/app.js"].from.startsWith("Build #2"), "the later build's copy of a file wins");
ok(!by["src/never.js"], "unwritten files are left out");
ok(by["assets/icon.png"].kind === "attached" && combined.missing.length === 1 && combined.missing[0].path === "assets/missing.png", "attached files included; one not on this device is reported, not invented");
const manifest = M.projectManifest(project.name, combined, new Date("2026-11-15T12:00:00Z"));
ok(/whole project/.test(manifest) && /\| src\/extra\.js \| Build #2 · Features \| written by the team \|/.test(manifest) && /assets\/icon\.png \| Build #1 · Shell \| attached by the operator/.test(manifest) && /not on this device/.test(manifest), "manifest says which build each file came from, and what's missing");
const zip = await M.makeZip([...combined.files.map(f => ({ path: f.path, content: f.content })), { path: "CALI-VALLEY-MANIFEST.md", content: manifest }], { root: "tip-jar" });
const zp = path.resolve("tests/.v21-project.zip"); fs.writeFileSync(zp, zip);
ok(/No errors detected/.test(execSync(`unzip -t ${zp}`).toString()), "the whole-project zip is valid (unzip -t)");
const dir = fs.mkdtempSync("/tmp/cvb21-");
execSync(`unzip -q ${zp} -d ${dir}`);
const rd = p => fs.readFileSync(path.join(dir, "tip-jar", p));
ok(rd("index.html").toString() === "<h1>v1</h1>\n" && rd("src/extra.js").toString() === "extra\n" && rd("src/app.js").toString() === "v2\n", "extracted: files from both builds, latest copies");
ok(Buffer.compare(rd("assets/icon.png"), Buffer.from(PNG)) === 0 && rd("src/data/questionnaire-tree-v0.2.json").toString() === TREE_JSON, "extracted: the attached PNG and JSON are byte for byte");
ok(fs.existsSync(path.join(dir, "tip-jar", "CALI-VALLEY-MANIFEST.md")), "extracted: CALI-VALLEY-MANIFEST.md");

console.log("limits");
ok(M.MAX_ATTACH_BYTES === 20 * 1024 * 1024, "attached files up to 20 MB each");
ok(M.APP_VERSION === "3.0", "version 3.0 (was 2.1; bumped through v2.2 and v3.0)");

fs.rmSync(tmp); fs.rmSync(zp); fs.rmSync(dir, { recursive: true, force: true });
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
