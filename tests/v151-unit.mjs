// v1.5.1 — Build it keeps Expo Router / Next.js file names: ( ) route groups and [ ] dynamic routes.
// Pulls cleanPath straight out of src/App.jsx so the test checks the shipped code.
import fs from "node:fs";
import assert from "node:assert/strict";
const src = fs.readFileSync(new URL("../src/App.jsx", import.meta.url), "utf8");
const body = src.slice(src.indexOf("function cleanPath(p)"), src.indexOf("/* GitHub repo names"));
const cleanPath = new Function(body + "; return cleanPath;")();
const cases = [
  ["src/app/(onboarding)/index.tsx", "src/app/(onboarding)/index.tsx"],
  ["src/app/(portal)/tickets/[id].tsx", "src/app/(portal)/tickets/[id].tsx"],
  ["app/[...slug].tsx", "app/[...slug].tsx"],
  ["src/app/+not-found.tsx", "src/app/+not-found.tsx"],
  ["../../etc/passwd", "etc/passwd"],
  ["C:\\Users\\x\\a.js", "Users/x/a.js"],
  ["/abs/path.js", "abs/path.js"],
  [".git/config", ""],
  [".gitignore", ".gitignore"],
  [".github/workflows/ci.yml", ".github/workflows/ci.yml"],
  ["src/a;rm -rf.js", "src/a_rm -rf.js"],
  ["src/<b>|c?.js", "src/_b__c_.js"],
];
let fails = 0;
for (const [input, want] of cases) {
  const got = cleanPath(input);
  try { assert.equal(got, want); console.log("  ✓", JSON.stringify(input), "→", JSON.stringify(got)); }
  catch { fails++; console.log("  ✗", JSON.stringify(input), "→", JSON.stringify(got), "wanted", JSON.stringify(want)); }
}
console.log(`${cases.length - fails}/${cases.length}`); process.exit(fails ? 1 : 0);
