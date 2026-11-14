// v1.5 unit checks: Design & Brand round prompts, the higher bar for the visual seats,
// file-plan tightening (.gitignore, image rules, limits, open gates). No network.
// Run: node tests/v15-unit.mjs
import fs from "node:fs";
import path from "node:path";
import { transformSync } from "esbuild";

const src = fs.readFileSync("src/App.jsx", "utf8") +
  "\nexport { systemPromptFor, codePlanPrompt, codeFilePrompt, normalizePlan, cleanPath, designSummaryOf, latestSynthesisOf, designPromptFor, DESIGN_SEATS, DESIGN_CHAIR, QUALITY_BAR, SOURCE_LABEL, EMPLOYEES, byId };\n";
const tmp = path.resolve("tests/.app-under-test-v15.mjs");
fs.writeFileSync(tmp, transformSync(src, { loader: "jsx", format: "esm", jsx: "automatic" }).code);
const M = await import(tmp + "?" + Date.now());
let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log("  ✓", m); } else { fail++; console.log("  ✗", m); } };
const proj = { name: "Demo", brief: "A demo app.", records: [] };

console.log("design round");
ok(M.DESIGN_SEATS.join() === "amara,alexander,sophia,diego,isabella" && M.DESIGN_CHAIR === "marcus", "seats: Amara (lead), Alexander, Sophia, Diego, Isabella; Marcus chairs");
{
  const q = M.designPromptFor("Demo");
  for (const [needle, label] of [["colour roles, type scale, spacing, motion rules, and reduced-motion", "locked design system"], ["3 to 5 key layouts", "3–5 key layouts"], ["phone and at desktop", "phone and desktop"], ["Graphics and 3D", "graphics / 3D decision"], ["fallback", "fallback or 'not used, and why'"], ["empty, loading, error, success", "component states"], ["signature visual or interaction moment", "signature moment"], ["free tier", "free-tier and offline rules"]])
    ok(q.includes(needle), `operator prompt forces: ${label}`);
  const lead = M.systemPromptFor(M.byId.amara, "design", proj), other = M.systemPromptFor(M.byId.diego, "design", proj);
  ok(lead.includes("You LEAD this round") && other.includes("Amara leads"), "Amara is told she leads; the others build on her direction");
  ok(lead.includes("YOUR FULL CV") && /hex colours, px\/rem sizes, ms durations, KB budgets/.test(lead), "design takes keep the full CV and demand real values");
  const chair = M.systemPromptFor(M.byId.marcus, "designchair", proj);
  for (const h of ["DESIGN SYSTEM", "KEY LAYOUTS", "GRAPHICS / 3D", "COMPONENT STATES", "SIGNATURE MOMENT", "PERFORMANCE BUDGET", "REJECTED", "FREE TIER AND OFFLINE"]) ok(chair.includes(h + " —"), `chair summary must include: ${h}`);
  ok(/LCP target, total JavaScript \(KB\)/.test(chair) && /3D or animation limit/.test(chair), "performance budget names LCP, total JS and the 3D limit");
  ok(/storage write budget per day, enquiry or form throttle, no writes on page views/.test(chair), "chair restates the concrete free-tier limits");
}

console.log("higher bar in the first War Room");
for (const id of ["amara", "alexander", "sophia"]) {
  const w = M.systemPromptFor(M.byId[id], "war", proj);
  ok(w.includes("MUST also state") && w.includes(M.QUALITY_BAR[id]), `${id}: first-round take must state their quality bar`);
}
ok(/type scale/.test(M.QUALITY_BAR.amara) && /spacing system/.test(M.QUALITY_BAR.amara) && /deliberate draft label/.test(M.QUALITY_BAR.amara), "Amara: type scale, spacing system, deliberate placeholders");
ok(/phone and for desktop/.test(M.QUALITY_BAR.alexander) && /empty, loading, error and success/.test(M.QUALITY_BAR.alexander), "Alexander: phone + desktop layout rules, component states");
ok(/phone-first layout rules/.test(M.QUALITY_BAR.sophia) && /empty, loading, error and success/.test(M.QUALITY_BAR.sophia), "Sophia: phone-first layout rules, component states");
{
  const kai = M.systemPromptFor(M.byId.kai, "war", proj);
  ok(kai.includes("2 to 4 sentences") && !kai.includes("MUST also state"), "other seats keep the short v1.4 take");
  ok(M.systemPromptFor(M.byId.marcus, "chair", proj).includes("WAR-ROOM CHAIR: You are chairing this war room."), "functional chair prompt unchanged");
}

console.log("design summary on record");
{
  ok(M.designSummaryOf(proj) === "" && M.designSummaryOf(null) === "", "no summary → empty");
  const p2 = { records: [{ source: "synthesis", text: "functional v1" }, { source: "design-synthesis", text: "old design" }, { source: "war", text: "x" },
    { source: "design-synthesis", text: "new design", corrections: [{ text: "new design, corrected" }] }, { source: "synthesis", text: "functional v2" }] };
  ok(M.designSummaryOf(p2) === "new design, corrected", "latest design summary wins, corrections respected (originals kept)");
  ok(M.latestSynthesisOf(p2) === "functional v2", "the design round is given the latest functional summary");
  ok(M.SOURCE_LABEL.design === "Design & Brand take" && M.SOURCE_LABEL["design-synthesis"] === "Design & Brand summary", "Records name the two new sources");
}

console.log("file plan");
{
  const pp = M.codePlanPrompt(proj);
  ok(/Always include \.gitignore, owner nicole/.test(pp) && pp.includes(".data/, .dev.vars"), "plan prompt: .gitignore named, Nicole, .data/ and .dev.vars");
  ok(pp.includes('"images"') && pp.includes('"limits"') && /"images" and "limits" are required/.test(pp), "plan prompt: image rules and free-tier limits required");
  ok(/STILL OPEN — they are reviewed after Build it/.test(pp) && pp.includes('"gate"'), "plan prompt: security / QA gates marked still open per file");
  ok(/DESIGN & BRAND SUMMARY is given, it is binding/.test(pp) && /DESIGN & BRAND SUMMARY is given, it is binding/.test(M.codeFilePrompt(M.byId.alexander, proj)), "plan and file prompts bind to the design summary");
  const plan = M.normalizePlan({ name: "X", images: "WebP, 2 MB after resize, key img:<id>", limits: "1,000 KV writes a day; 5 enquiries an hour; no writes on page views",
    files: [{ path: "README.md", owner: "elena" }, { path: "src/auth.js", owner: "levi", gate: "Security, QA" }, { path: "tests/t.mjs", owner: "jonas", gate: "qa" }, { path: "a.css", owner: "amara", gate: "nonsense" }] });
  const gi = plan.files.find(f => f.path === ".gitignore");
  ok(gi && gi.owner === "nicole" && /\.data\/, \.dev\.vars/.test(gi.purpose), ".gitignore added (Nicole) when the plan forgets it");
  ok(plan.files.find(f => f.path === "src/auth.js").gate === "security,qa" && plan.files.find(f => f.path === "tests/t.mjs").gate === "qa" && !("gate" in plan.files.find(f => f.path === "a.css")), "gates kept as security / qa only");
  ok(plan.images.startsWith("WebP") && plan.limits.includes("no writes on page views"), "image rules and limits kept on the plan");
  const own = M.normalizePlan({ files: [{ path: ".gitignore", owner: "nicole", purpose: "mine" }, { path: "README.md" }] });
  ok(own.files.filter(f => f.path === ".gitignore").length === 1 && own.files.find(f => f.path === ".gitignore").purpose === "mine", "a planned .gitignore is kept, not duplicated");
  ok(M.cleanPath(".gitignore") === ".gitignore" && M.cleanPath(".git/config") === "" && M.cleanPath(".git") === "", ".gitignore allowed; .git still blocked");
}

console.log("rules");
{
  const app = fs.readFileSync("src/App.jsx", "utf8");
  const imports = app.match(/^import .*$/gm);
  ok(imports.length === 1 && imports[0] === 'import { useState, useEffect, useRef } from "react";', "App.jsx still imports only react");
  ok(!/"dependencies"/.test(fs.readFileSync("package.json", "utf8").replace(/"devDependencies"/, "")) || JSON.stringify(Object.keys(JSON.parse(fs.readFileSync("package.json", "utf8")).dependencies || {})) === JSON.stringify(Object.keys(JSON.parse(fs.readFileSync("package.json", "utf8")).dependencies || {}).filter(d => ["react", "react-dom"].includes(d))), "no new dependencies");
}
console.log(`\n${pass} passed, ${fail} failed`);
fs.rmSync(tmp);
process.exit(fail ? 1 : 0);
