/* Settings — AI link, device sync, backup and restore. Stored on this phone only. */
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, ScrollView, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { MAX_CHAIN, STORE_KEY, day, stamp, type Settings } from "../../lib/core";
import { useStore } from "../../lib/store";
import { Btn, Field, Label, ScreenHead, st as kit } from "../../ui/kit";
import { C, F, alpha } from "../../ui/theme";

function Section({ title, tag, children }: { title: string; tag?: string; children: React.ReactNode }) {
  return (
    <View style={[kit.card, { borderRadius: 18, padding: 16, marginBottom: 14 }]}>
      <View style={{ flexDirection: "row", alignItems: "baseline", gap: 8, marginBottom: 6 }}>
        <Text style={{ fontFamily: F.display, fontSize: 17, letterSpacing: -0.3, color: C.text }}>{title}</Text>
        {tag ? <Label>{tag}</Label> : null}
      </View>
      {children}
    </View>
  );
}
const Para = ({ children }: { children: React.ReactNode }) => <Text style={{ fontFamily: F.body, fontSize: 13, lineHeight: 20, color: C.muted, marginBottom: 12 }}>{children}</Text>;

export default function SettingsScreen() {
  const S = useStore();
  const { settings, data, locked, syncing, canSync, exportDue } = S;
  const [d, setD] = useState<Settings>(settings);
  useEffect(() => { setD(settings); }, [settings]);
  const set = (k: keyof Settings) => (v: string) => setD(x => ({ ...x, [k]: v }));
  const dirty = JSON.stringify(d) !== JSON.stringify(settings);
  const draftCanSync = (d.syncCode || "").trim().length >= 12;

  const pasteRestore = async () => {
    try {
      const text = await Clipboard.getStringAsync();
      if (!text || !text.trim()) { S.setNote("The clipboard is empty — copy the contents of a backup file first."); return; }
      S.restoreFromText("the clipboard", text);
    } catch (_) { S.setNote("Couldn't read the clipboard. Nothing was changed."); }
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <ScreenHead title="Settings" accent={C.teal} sub={`Saved on this phone · key ${STORE_KEY}`} />
      <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 24 }} keyboardShouldPersistTaps="handled">
        <Section title="AI link">
          <Para>The team needs a link to Claude. Use a proxy URL (recommended — your key stays on your server) or paste an Anthropic API key. Both stay on this phone only and are never exported or synced.</Para>
          <Field label="Proxy URL" hint="optional" accent={C.teal} value={d.proxyUrl} onChangeText={set("proxyUrl")} placeholder="https://your-proxy.example.com/v1/messages" keyboardType="url" />
          <Field label="Anthropic API key" hint="optional" accent={C.teal} value={d.apiKey} onChangeText={set("apiKey")} placeholder="sk-ant-…" secureTextEntry />
          <Field label="Model" accent={C.teal} value={d.model} onChangeText={set("model")} />
          <Field label="Max reply length (tokens)" accent={C.teal} value={String(d.maxTokens)} onChangeText={set("maxTokens")} keyboardType="number-pad" />
          <View style={kit.row}>
            <Btn kind="green" title="Save settings" disabled={!dirty} onPress={() => S.saveSettings(d)} />
            <Btn title="Test the link" disabled={locked || dirty} onPress={() => S.testLink(S.activeId)} />
          </View>
        </Section>

        <Section title="Sync between devices" tag="optional">
          <Para>Pick a long private sync code and use the same code on every device, including the web app. Your record is encrypted on this phone with that code before it leaves, then stored in the app's Cloudflare storage. The storage address and the encryption key are worked out separately from the code. Sync merges both ways and never deletes. Anyone with the code can read the record, so keep it long and private.</Para>
          <Field label="Sync code" hint="12+ characters" accent={C.teal} value={d.syncCode} onChangeText={set("syncCode")} placeholder="a long phrase only you know" secureTextEntry />
          <Field label="Sync server" accent={C.teal} value={d.syncUrl} onChangeText={set("syncUrl")} keyboardType="url" />
          <View style={kit.row}>
            <Btn kind="green" title="Save settings" disabled={!dirty} onPress={() => S.saveSettings(d)} />
            <Btn title={syncing ? "Syncing…" : "Sync now"} disabled={locked || syncing || dirty || !canSync || !draftCanSync} onPress={S.syncNow} />
          </View>
          <Label style={{ marginTop: 10 }}>{data.lastSyncAt ? `Last synced ${stamp(data.lastSyncAt)}` : "Never synced"}</Label>
        </Section>

        <Section title="Backup & restore">
          <Para>Export saves every project to one file through the share sheet. Restore loads a Cali Valley Bots backup, a project record JSON, or an old GT console backup and merges it in — nothing on this phone is removed.</Para>
          {exportDue && (
            <View style={{ borderWidth: 1, borderColor: alpha(C.gold, 0.34), backgroundColor: alpha(C.gold, 0.08), borderRadius: 11, padding: 10, marginBottom: 12 }}>
              <Text style={{ fontFamily: F.body, fontSize: 12.5, lineHeight: 18, color: C.gold2 }}>{data.lastExportAt ? `Last backup ${day(data.lastExportAt)}.` : "No backup yet."} Export one so your records survive a lost or reset phone.</Text>
            </View>
          )}
          <View style={kit.row}>
            <Btn kind="green" title="Export full backup" onPress={S.exportBackup} />
            <Btn title="Restore from a file" disabled={locked} onPress={S.restoreFromFile} />
            <Btn title="Restore from clipboard" disabled={locked} onPress={pasteRestore} />
          </View>
          <Label style={{ marginTop: 10 }}>{data.lastExportAt ? `Last backup ${stamp(data.lastExportAt)}` : "No backup yet"}</Label>
        </Section>

        <Section title="How the team behaves">
          <Para>Auto-relay hands work on by itself for up to {MAX_CHAIN} hand-offs in a row, then pauses and waits for you to press Continue — so a chain can never run away. Switching Auto-relay off on the Team tab stops a running chain at its next hand-off. Nothing is ever deleted: threads archive, records and ledger entries are corrected with the original kept.</Para>
        </Section>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
