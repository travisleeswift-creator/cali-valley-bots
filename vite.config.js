import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// The 14 full CVs are bundled on purpose (they are the agents' system prompts), so the main chunk is large.
export default defineConfig({ plugins: [react()], build: { chunkSizeWarningLimit: 900 } });
