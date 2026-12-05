/* Attach a text document on the phone (War Room and station-1 chat).
   PDF and Word are read on the website; the phone reads plain text formats. */
import * as DocumentPicker from "expo-document-picker";
import { readAsStringAsync } from "expo-file-system/legacy";

export const DOC_TEXT_LIMIT = 200000;
const TEXT_EXT = new Set([
  "txt", "md", "markdown", "mdx", "json", "jsonc", "csv", "tsv", "html", "htm",
  "css", "scss", "js", "jsx", "ts", "tsx", "mjs", "cjs", "py", "rb", "go", "rs",
  "java", "c", "h", "cpp", "yml", "yaml", "toml", "xml", "svg", "sql", "sh",
  "log", "env", "gitignore",
]);

export type AttachedDoc = { name: string; text?: string; error?: string };

export function isTextDoc(name: string) {
  const ext = (name.split(".").pop() || "").toLowerCase();
  return TEXT_EXT.has(ext);
}

export function formatAttachedDocs(docs: AttachedDoc[]) {
  const ok = docs.filter(d => d.text && !d.error);
  if (!ok.length) return "";
  return "\n\n----- Attached documents -----\n" + ok.map(d => `### ${d.name}\n${d.text}`).join("\n\n") + "\n----- End of attached documents -----";
}

export function attachmentNames(docs: AttachedDoc[]) {
  return docs.map(d => d.name);
}

export async function pickTextDocs(): Promise<AttachedDoc[]> {
  const res = await DocumentPicker.getDocumentAsync({
    multiple: true,
    copyToCacheDirectory: true,
    type: ["text/*", "application/json", "application/xml", "*/*"],
  });
  if (res.canceled || !res.assets?.length) return [];
  const out: AttachedDoc[] = [];
  for (const a of res.assets) {
    const name = a.name || "document";
    const low = name.toLowerCase();
    if (low.endsWith(".pdf") || low.endsWith(".docx") || low.endsWith(".doc")) {
      out.push({ name, error: "PDF and Word are attached on the website. On the phone, attach a text, Markdown or JSON file." });
      continue;
    }
    if (!isTextDoc(name) && !(a.mimeType || "").startsWith("text/") && a.mimeType !== "application/json") {
      out.push({ name, error: "This phone can read text files (Markdown, JSON, code, CSV). Other types stay on the website." });
      continue;
    }
    try {
      const raw = await readAsStringAsync(a.uri, { encoding: "utf8" as any });
      const text = raw.length > DOC_TEXT_LIMIT ? raw.slice(0, DOC_TEXT_LIMIT) + `\n[… ${raw.length - DOC_TEXT_LIMIT} more characters cut on this phone.]` : raw;
      out.push({ name, text });
    } catch (e: any) {
      out.push({ name, error: e?.message ? String(e.message) : "Couldn't read this file." });
    }
  }
  return out;
}
