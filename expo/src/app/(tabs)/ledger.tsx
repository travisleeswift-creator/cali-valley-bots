/* Sign-off Ledger — agreed work, filed permanently. Copy or share any build. */
import { useState } from "react";
import { FlatList, Text, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { useRouter } from "expo-router";
import { byId, day, first, ledgerDecision, ledgerNotes, stamp, type LedgerEntry } from "../../lib/core";
import { allBuildsDoc, buildDoc, buildMarkdown, ledgerDoc } from "../../lib/exports";
import { useStore } from "../../lib/store";
import { Avatar } from "../../ui/brand";
import { Btn, Card, Chip, Empty, LIST_PAD, Label, P, Pill, ScreenHead, st as kit } from "../../ui/kit";
import { CorrectSheet, type CorrectTarget } from "../../ui/sheets";
import { C, F } from "../../ui/theme";

type Filter = "all" | "gated" | "partial";

export default function Ledger() {
  const router = useRouter();
  const S = useStore();
  const { P: proj, pid } = S;
  const ledger = proj.ledger;
  const [filter, setFilter] = useState<Filter>("all");
  const [correcting, setCorrecting] = useState<CorrectTarget>(null);
  const gated = ledger.filter(e => e.gates.levi && e.gates.jonas).length;
  const items = [...ledger].reverse().filter(e => filter === "gated" ? (e.gates.levi && e.gates.jonas) : filter === "partial" ? (!e.gates.levi || !e.gates.jonas) : true);

  const copyBuild = async (e: LedgerEntry) => {
    try { await Clipboard.setStringAsync(buildMarkdown(proj, e)); S.setNote(`Build #${e.n} "${e.title}" copied — paste it anywhere.`); }
    catch (_) { S.setNote("This phone blocked copying — use Share instead; nothing was lost."); }
  };

  return (
    <View style={{ flex: 1 }}>
      <ScreenHead title="Sign-off Ledger" accent={C.green} sub={`${ledger.length} entr${ledger.length === 1 ? "y" : "ies"} · ${gated} fully gated · ${ledger.length - gated} partial`} />
      <FlatList
        data={items} keyExtractor={e => e.id} contentContainerStyle={LIST_PAD}
        ListHeaderComponent={
          <View style={{ marginBottom: 14, gap: 10 }}>
            <View style={kit.row}>
              <Btn small kind="build" title="All builds" disabled={!ledger.length} onPress={() => S.share(allBuildsDoc(proj), `All ${ledger.length} signed-off builds shared as one Markdown file.`)} />
              <Btn small kind="build" title="Ledger as Markdown" disabled={!ledger.length} onPress={() => S.share(ledgerDoc(proj), `Ledger shared — ${ledger.length} entries as Markdown.`)} />
            </View>
            <View style={kit.row}>
              <Chip label="All" color={C.green} on={filter === "all"} onPress={() => setFilter("all")} />
              <Chip label="Fully gated" color={C.green} on={filter === "gated"} onPress={() => setFilter("gated")} />
              <Chip label="Gates outstanding" color={C.green} on={filter === "partial"} onPress={() => setFilter("partial")} />
            </View>
          </View>
        }
        ListEmptyComponent={<Empty title="Nothing signed off yet."><P>When a piece of work is agreed, press Sign off on the reply that settled it — in a thread or in the Inbox. It gets filed here with owner, gates and decision, and you can copy or share it as clean Markdown.</P></Empty>}
        renderItem={({ item: e, index }) => {
          const o = byId[e.empId];
          const corrected = (e.corrections || []).length > 0;
          return (
            <Card accent={o ? o.accent : C.green} index={index}>
              <View style={{ flexDirection: "row", alignItems: "baseline", gap: 9 }}>
                <Text style={{ fontFamily: F.monoB, fontSize: 11, color: C.green }}>#{e.n}</Text>
                <Text style={{ flex: 1, fontFamily: F.display, fontSize: 16, letterSpacing: -0.3, color: C.text }}>{e.title}</Text>
                <Text style={{ fontFamily: F.mono, fontSize: 10, color: C.muted }}>{day(e.at)}</Text>
              </View>
              <View style={[kit.row, { marginTop: 9 }]}>
                {o && <Avatar emp={o} size={22} />}
                <Text style={{ fontFamily: F.bodyM, fontSize: 12.5, color: C.text }}>{o ? o.name : e.empId}</Text>
                <Pill text={e.gates.levi ? "Crypto ✓" : "Crypto —"} color={e.gates.levi ? C.green : C.muted} filled={!!e.gates.levi} />
                <Pill text={e.gates.jonas ? "QA ✓" : "QA —"} color={e.gates.jonas ? C.green : C.muted} filled={!!e.gates.jonas} />
                {corrected && <Pill text="corrected · original kept" color={C.violet} />}
              </View>
              {!!ledgerDecision(e) && <Text selectable style={[kit.body, { fontSize: 14, marginTop: 10 }]}><Text style={{ fontFamily: F.bodyB, color: o ? o.accent : C.green }}>Decision: </Text>{ledgerDecision(e)}</Text>}
              {!!ledgerNotes(e) && <Text selectable style={{ fontFamily: F.body, fontSize: 12.5, lineHeight: 19, color: C.muted, marginTop: 6 }}>{ledgerNotes(e)}</Text>}
              {corrected && (
                <View style={{ marginTop: 10, gap: 5 }}>
                  <Label>Correction history</Label>
                  <Text style={{ fontFamily: F.body, fontSize: 12, lineHeight: 18, color: C.muted }}><Text style={{ fontFamily: F.bodyB, color: C.text }}>Original · {stamp(e.at)}  </Text>{e.decision || "—"}{e.notes ? ` · ${e.notes}` : ""}</Text>
                  {(e.corrections || []).map((c, i) => <Text key={i} style={{ fontFamily: F.body, fontSize: 12, lineHeight: 18, color: C.muted }}><Text style={{ fontFamily: F.bodyB, color: C.text }}>Corrected · {stamp(c.at)}  </Text>{c.decision || "—"}{c.notes ? ` · ${c.notes}` : ""}{c.note ? ` — ${c.note}` : ""}</Text>)}
                </View>
              )}
              <View style={[kit.row, { marginTop: 12 }]}>
                <Btn small kind="build" title="Copy build" onPress={() => copyBuild(e)} />
                <Btn small kind="build" title="Share / save" onPress={() => S.share(buildDoc(proj, e), `Build #${e.n} shared as Markdown.`)} />
                <Btn small title={`Open ${o ? first(o.name) : "thread"}`} onPress={() => { if (S.multiMode) S.toggleMulti(false); S.setActiveId(e.empId); router.navigate("/team"); }} />
                <Btn small title="Correct" onPress={() => setCorrecting({ kind: "ledger", pid, id: e.id, text: ledgerDecision(e), notes: ledgerNotes(e), note: "", original: e.decision })} />
              </View>
            </Card>
          );
        }}
      />
      <CorrectSheet target={correcting} onClose={() => setCorrecting(null)} />
    </View>
  );
}
