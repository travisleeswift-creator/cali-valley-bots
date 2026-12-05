/* Extract text from operator-attached documents (War Room + station-1 chat).
   PDF and Word libraries are loaded only when a matching file is attached. */

export const DOC_TEXT_LIMIT = 200000;
export const DOC_MAX_BYTES = 8 * 1024 * 1024;

const TEXT_EXT = new Set([
  "txt", "md", "markdown", "mdx", "json", "jsonc", "csv", "tsv", "html", "htm",
  "css", "scss", "less", "js", "jsx", "ts", "tsx", "mjs", "cjs", "vue", "svelte",
  "py", "rb", "go", "rs", "java", "c", "h", "cpp", "hpp", "cc", "cs", "kt", "kts",
  "swift", "php", "sh", "bash", "zsh", "yml", "yaml", "toml", "xml", "svg", "sql",
  "graphql", "gql", "ini", "cfg", "conf", "log", "gitignore", "env", "editorconfig",
  "map", "astro", "r", "lua", "pl", "pm", "scala", "dart", "makefile",
]);

export const DOC_ACCEPT = [
  ".txt,.md,.markdown,.mdx,.json,.jsonc,.csv,.tsv,.html,.htm,.css,.scss,.less",
  ".js,.jsx,.ts,.tsx,.mjs,.cjs,.vue,.svelte,.py,.rb,.go,.rs,.java,.c,.h,.cpp,.hpp",
  ".cc,.cs,.kt,.swift,.php,.sh,.bash,.zsh,.yml,.yaml,.toml,.xml,.svg,.sql,.graphql",
  ".ini,.cfg,.conf,.log,.gitignore,.pdf,.docx,text/*,application/pdf,",
  "application/json,application/vnd.openxmlformats-officedocument.wordprocessingml.document",
].join(",");

function extOf(name) {
  const n = String(name || "").toLowerCase();
  const i = n.lastIndexOf(".");
  return i >= 0 ? n.slice(i + 1) : (n === "makefile" ? "makefile" : "");
}

export function isDocFile(file) {
  const ext = extOf(file && file.name);
  const type = String((file && file.type) || "").toLowerCase();
  if (ext === "pdf" || type === "application/pdf") return true;
  if (ext === "docx" || type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") return true;
  if (TEXT_EXT.has(ext) || type.startsWith("text/") || type === "application/json" || type === "application/xml") return true;
  return false;
}

export function attachmentNames(docs) {
  return (docs || []).filter(d => d && d.name && d.text && !d.error).map(d => d.name);
}

export function formatAttachedDocs(docs) {
  const ok = (docs || []).filter(d => d && d.text && !d.error);
  if (!ok.length) return "";
  return "\n\n" + ok.map(d => {
    const note = d.truncated ? ` (truncated to ${DOC_TEXT_LIMIT.toLocaleString()} characters)` : "";
    return `----- Attached document: ${d.name}${note} -----\n${d.text}\n----- End of ${d.name} -----`;
  }).join("\n\n");
}

function truncateText(text) {
  const s = String(text || "");
  if (s.length <= DOC_TEXT_LIMIT) return { text: s, truncated: false };
  return {
    text: s.slice(0, DOC_TEXT_LIMIT) + `\n\n[Truncated: this document was longer than ${DOC_TEXT_LIMIT.toLocaleString()} characters. The rest was not sent.]`,
    truncated: true,
  };
}

async function readPdf(buf) {
  const pdfjs = await import("pdfjs-dist");
  /* Worker script is loaded from the CDN so the Cali Valley Art worker stays under the 3 MB limit. Version is pinned to the bundled library. */
  const ver = pdfjs.version || "4.10.38";
  pdfjs.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${ver}/build/pdf.worker.min.mjs`;
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
  const parts = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const tc = await page.getTextContent();
    const line = (tc.items || []).map(it => (it && it.str) || "").join(" ");
    parts.push(line);
  }
  return parts.join("\n\n").replace(/[ \t]+\n/g, "\n").replace(/[ \t]{2,}/g, " ").trim();
}

async function readDocx(buf) {
  const mammoth = await import("mammoth");
  const fn = mammoth.extractRawText || (mammoth.default && mammoth.default.extractRawText);
  const res = await fn({ arrayBuffer: buf });
  return String((res && res.value) || "").trim();
}

export async function readDocFile(file) {
  if (!file) return { error: "no file" };
  if (file.size > DOC_MAX_BYTES) return { error: `over ${DOC_MAX_BYTES / 1024 / 1024} MB` };
  const ext = extOf(file.name);
  const type = String(file.type || "").toLowerCase();
  try {
    if (ext === "doc" && ext !== "docx") return { error: "old .doc not supported — save as .docx" };
    if (ext === "pdf" || type === "application/pdf") {
      const t = truncateText(await readPdf(await file.arrayBuffer()));
      if (!t.text) return { error: "no text in this PDF" };
      return t;
    }
    if (ext === "docx" || type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
      const t = truncateText(await readDocx(await file.arrayBuffer()));
      if (!t.text) return { error: "no text in this Word file" };
      return t;
    }
    if (!isDocFile(file)) return { error: "not a text, PDF or Word document" };
    const t = truncateText(await file.text());
    return t;
  } catch (_) {
    return { error: "couldn't read this file" };
  }
}
