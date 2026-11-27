import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";

/* v2.2: writes dist/sw.js with this build's hashed files in the precache list,
   so the cache name changes on every release and old caches are cleared. */
function serviceWorker() {
  return {
    name: "cvb-service-worker",
    apply: "build",
    generateBundle(_, bundle) {
      const assets = Object.keys(bundle).filter(f => f.startsWith("assets/")).map(f => "/" + f);
      const tpl = fs.readFileSync(new URL("./src/sw.template.js", import.meta.url), "utf8");
      const version = assets.map(a => a.replace(/^.*-|\..*$/g, "")).join("-") || String(Date.now());
      this.emitFile({ type: "asset", fileName: "sw.js", source: tpl.replace("__CACHE_VERSION__", version).replace("__PRECACHE__", JSON.stringify(assets)) });
    },
  };
}

export default defineConfig({ plugins: [react(), serviceWorker()] });
