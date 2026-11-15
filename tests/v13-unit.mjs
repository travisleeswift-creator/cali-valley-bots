// v1.3 unit checks: zip writer, GitHub push flow (mocked fetch — no network, no real token),
// plan normalising, path safety, merge. Run: node tests/v13-unit.mjs
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { transformSync } from "esbuild";

const src = fs.readFileSync("src/App.jsx", "utf8") +
  "\nexport { makeZip, pushFilesToGitHub, normalizePlan, cleanPath, repoSlug, stripFence, fileTree, mergeCodeBuilds, normalizeProject, sourceBundle, parseJSONReply, mergeProject, rootFromAny, maskToken };\n";
const out = transformSync(src, { loader: "jsx", format: "esm", jsx: "automatic" }).code;
const tmp = path.resolve("tests/.app-under-test.mjs");
fs.writeFileSync(tmp, out);
const M = await import(tmp + "?" + Date.now());
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log("  ✓", m); } else { fail++; console.log("  ✗", m); } };

console.log("zip");
const sample = [
  { path: "README.md", content: "# Sample\n\nHello — café ✓\n".repeat(20) },
  { path: "package.json", content: JSON.stringify({ name: "sample", version: "1.0.0", scripts: { start: "npx serve ." } }, null, 2) + "\n" },
  { path: "index.html", content: "<!doctype html><title>x</title><script src=\"src/app.js\"></script>\n" },
  { path: "src/app.js", content: "console.log('hi');\n".repeat(50) },
  { path: "src/styles/main.css", content: "body{margin:0}\n" },
  { path: "manifest.webmanifest", content: "{\"name\":\"Sample\"}\n" },
];
for (const compress of [true, false]) {
  const z = await M.makeZip(sample, { root: "sample-app", compress });
  const zp = path.resolve(`tests/.sample-${compress ? "deflate" : "store"}.zip`);
  fs.writeFileSync(zp, z);
  const listing = execSync(`unzip -l ${zp}`).toString();
  console.log(listing.split("\n").map(l => "    " + l).join("\n"));
  const test = execSync(`unzip -t ${zp}`).toString();
  ok(/No errors detected/.test(test), `unzip -t passes (${compress ? "deflate" : "store"})`);
  ok(sample.every(f => listing.includes("sample-app/" + f.path)), "every file listed under the root folder");
  const dir = fs.mkdtempSync("/tmp/cvbzip-");
  execSync(`unzip -q ${zp} -d ${dir}`);
  ok(sample.every(f => fs.readFileSync(path.join(dir, "sample-app", f.path), "utf8") === f.content), "extracted bytes match exactly (UTF-8 intact)");
}
ok(M.makeZip.length >= 1, "makeZip exported");

console.log("paths, names, plan");
ok(M.cleanPath("../../etc/passwd") === "etc/passwd", "'..' stripped");
ok(M.cleanPath("/abs/x.js") === "abs/x.js", "leading slash stripped");
ok(M.cleanPath("C:\\win\\a.js") === "win/a.js", "drive + backslashes cleaned");
ok(M.cleanPath(".git/config") === "", ".git refused");
ok(M.repoSlug("Passline · War Room!!") === "passline-war-room", "repo slug");
ok(M.stripFence("```js\nconst a=1;\n```") === "const a=1;\n", "fence stripped");
ok(M.stripFence("plain\n") === "plain\n", "plain kept");
const plan = M.normalizePlan(M.parseJSONReply('Sure:\n```json\n{"name":"My App","summary":"s","stack":"html","run":"npx serve","files":[{"path":"index.html","owner":"alexander","purpose":"p"},{"path":"index.html","owner":"kai"},{"path":"../x.js","owner":"nobody"}]}\n```'));
ok(plan.name === "my-app", "plan name slugged");
ok(plan.files[0].path === "README.md", "README added when missing");
// 4 since v1.5 adds .gitignore (this check said 3 when it was written)
ok(plan.files.length === 4 && plan.files.filter(f => f.path === "index.html").length === 1 && plan.files.some(f => f.path === ".gitignore"), "duplicates removed (.gitignore added since v1.5)");
ok(plan.files.find(f => f.path === "x.js").owner === "alexander", "unknown owner falls back");
const rows = M.fileTree([{ path: "src/a.js" }, { path: "README.md" }, { path: "src/lib/b.js" }]);
ok(rows.map(r => r.key).join(",") === "src/,src/lib/,src/lib/b.js,src/a.js,README.md", "file tree: folders first");

console.log("merge + record");
const A = { id: "cbA", at: 1, updatedAt: 5, files: [{ path: "a" }], repos: [{ url: "u1" }] };
const A2 = { id: "cbA", at: 1, updatedAt: 9, files: [{ path: "a" }, { path: "b" }], repos: [{ url: "u2" }] };
const m = M.mergeCodeBuilds([A], [A2, { id: "cbB", at: 2, files: [] }]);
ok(m.length === 2 && m[0].files.length === 2 && m[0].repos.length === 2, "builds merge by id, newer wins, repo links kept from both");
const p = M.normalizeProject({ id: "x", name: "X", codeBuilds: [{ id: "c1", status: "writing", files: [{ path: "a", status: "writing" }] }] });
ok(p.codeBuilds[0].status === "stopped" && p.codeBuilds[0].files[0].status === "pending", "mid-run build loads as stopped");
ok(Array.isArray(M.normalizeProject({ id: "y", name: "Y" }).codeBuilds), "old projects get an empty codeBuilds list");

console.log("GitHub push (mocked fetch — no network)");
const TOKEN = "github_pat_TESTONLY_not_real_0000";
function fakeGitHub({ existing = [], raceTaken = [], userStatus = 200, createStatus = 201, refDelay = 1 } = {}) {
  const calls = []; let blobN = 0, refTries = 0; const repos = new Set(existing);
  const fetchImpl = async (url, init = {}) => {
    const u = new URL(url), method = init.method || "GET", body = init.body ? JSON.parse(init.body) : null;
    calls.push({ method, path: u.pathname, body, auth: init.headers && init.headers.Authorization });
    const r = (status, data) => ({ status, ok: status >= 200 && status < 300, json: async () => data });
    if (u.host !== "api.github.com") return r(500, {});
    if (method === "GET" && u.pathname === "/user") return userStatus === 200 ? r(200, { login: "tony" }) : r(userStatus, { message: "Bad credentials" });
    let mm;
    if (method === "GET" && (mm = u.pathname.match(/^\/repos\/tony\/([^/]+)$/))) return repos.has(mm[1]) ? r(200, { full_name: "tony/" + mm[1] }) : r(404, { message: "Not Found" });
    if (method === "POST" && u.pathname === "/user/repos") {
      if (createStatus !== 201) return r(createStatus, { message: "Resource not accessible by personal access token" });
      if (raceTaken.includes(body.name) || repos.has(body.name)) return r(422, { message: "name already exists on this account" });
      repos.add(body.name);
      return r(201, { full_name: "tony/" + body.name, html_url: "https://github.com/tony/" + body.name, default_branch: "main", private: body.private });
    }
    if (method === "GET" && /\/git\/ref\/heads\/main$/.test(u.pathname)) { refTries++; return refTries > refDelay ? r(200, { object: { sha: "init000" } }) : r(409, { message: "Git Repository is empty." }); }
    if (method === "POST" && /\/git\/blobs$/.test(u.pathname)) return r(201, { sha: "blob" + (++blobN) });
    if (method === "POST" && /\/git\/trees$/.test(u.pathname)) return r(201, { sha: "tree1" });
    if (method === "POST" && /\/git\/commits$/.test(u.pathname)) return r(201, { sha: "commit1" });
    if (method === "PATCH" && /\/git\/refs\/heads\/main$/.test(u.pathname)) return r(200, { object: { sha: body.sha } });
    return r(500, { message: "unexpected " + method + " " + u.pathname });
  };
  return { fetchImpl, calls };
}
const files = sample.map(f => ({ path: f.path, content: f.content }));
{
  const g = fakeGitHub({ existing: ["passline", "passline-2"], raceTaken: ["passline-3"] });
  const steps = [];
  const res = await M.pushFilesToGitHub({ token: TOKEN, baseName: "Passline", files, message: "Build #1", fetchImpl: g.fetchImpl, onStep: s => steps.push(s), waitMs: 1 });
  ok(res.fullName === "tony/passline-4" && res.url === "https://github.com/tony/passline-4", "existing names (and one taken mid-race) skipped → tony/passline-4");
  const writes = g.calls.filter(c => c.method !== "GET");
  ok(!writes.some(c => /\/repos\/tony\/passline(-2|-3)?\//.test(c.path)), "no write ever touches an existing repo");
  const create = writes.filter(c => c.path === "/user/repos");
  ok(create.length === 2 && create[1].body.private === true && create[1].body.auto_init === true, "repo created private by default");
  const blobs = writes.filter(c => c.path.endsWith("/git/blobs"));
  ok(blobs.length === files.length && blobs.every((c, i) => c.body.content === files[i].content && c.body.encoding === "utf-8"), "one blob per file, exact content");
  const tree = writes.find(c => c.path.endsWith("/git/trees"));
  ok(tree && !("base_tree" in tree.body) && tree.body.tree.length === files.length && tree.body.tree.every((t, i) => t.path === files[i].path && t.mode === "100644" && t.type === "blob" && t.sha === "blob" + (i + 1)), "tree = exactly the generated files (no base_tree)");
  const commit = writes.find(c => c.path.endsWith("/git/commits"));
  ok(commit && commit.body.tree === "tree1" && JSON.stringify(commit.body.parents) === '["init000"]' && commit.body.message === "Build #1", "ONE commit on top of GitHub's starter commit");
  const ref = writes.find(c => c.method === "PATCH");
  ok(ref && ref.body.sha === "commit1" && ref.body.force === false, "branch moved with force:false");
  ok(writes.filter(c => c.path.endsWith("/git/commits")).length === 1, "exactly one commit written");
  ok(g.calls.every(c => c.auth === "Bearer " + TOKEN), "token only sent in the Authorization header");
  ok(!JSON.stringify(g.calls.map(c => [c.path, c.body])).includes(TOKEN) && !JSON.stringify(res).includes(TOKEN), "token never in a URL, body or the result");
  ok(steps.some(s => /Uploading 6 of 6/.test(s)), "progress steps reported");
}
{
  const g = fakeGitHub();
  const res = await M.pushFilesToGitHub({ token: TOKEN, baseName: "x", isPrivate: false, files, fetchImpl: g.fetchImpl, waitMs: 1 });
  ok(res.private === false && g.calls.find(c => c.path === "/user/repos").body.private === false, "public toggle respected");
}
const expectErr = async (opts, re, label) => {
  try { await M.pushFilesToGitHub({ files, baseName: "x", waitMs: 1, ...opts }); ok(false, label); }
  catch (e) { ok(re.test(e.code + " " + e.message) && !String(e.message).includes(TOKEN), label + ` → "${e.message.slice(0, 90)}…"`); }
};
await expectErr({ token: "", fetchImpl: fakeGitHub().fetchImpl }, /no-token/, "no token → clear error, no calls");
await expectErr({ token: TOKEN, fetchImpl: fakeGitHub({ userStatus: 401 }).fetchImpl }, /^401 .*rejected the token/, "401 → token rejected");
{
  const g = fakeGitHub({ createStatus: 403 });
  await expectErr({ token: TOKEN, fetchImpl: g.fetchImpl }, /^403 .*Administration/, "403 on create → permissions explained");
  ok(!g.calls.some(c => c.path.includes("/git/")), "after a refused create, nothing else is written");
}
await expectErr({ token: TOKEN, fetchImpl: async () => { throw new TypeError("Failed to fetch"); } }, /^network /, "network blocked → clear error");
await expectErr({ token: TOKEN, files: [], fetchImpl: fakeGitHub().fetchImpl }, /no-files/, "no files → clear error");
{
  const g = fakeGitHub({ refDelay: 99 });
  try { await M.pushFilesToGitHub({ token: TOKEN, baseName: "slow", files, fetchImpl: g.fetchImpl, waitMs: 1 }); ok(false, "slow init"); }
  catch (e) { ok(e.code === "init" && e.url === "https://github.com/tony/slow" && !g.calls.some(c => c.path.endsWith("/git/blobs")), "repo never ready → stops before writing, reports the repo link"); }
}
console.log(`\n${pass} passed, ${fail} failed`);
fs.rmSync(tmp);
process.exit(fail ? 1 : 0);
