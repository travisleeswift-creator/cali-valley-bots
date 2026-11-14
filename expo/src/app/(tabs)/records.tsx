/* Records — every input from every worker, per project. Corrected, never deleted. */
import { useMemo, useState } from "react";
import { FlatList, ScrollView, Switch, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { EMPLOYEES, SOURCE_LABEL, byId, currentText, first, stamp, whoFirst, whoName, type Rec } from "../../lib/core";
import { recordsCSVDoc, recordsJSONDoc, recordsMarkdownDoc } from "../../lib/exports";
import { useStore } from "../../lib/store";
import { Avatar } from "../../ui/brand";
import { Btn, Card, Chip, Empty, LIST_PAD, Label, P, Pill, ScreenHead, st as kit } from "../../ui/kit";
import { CorrectSheet, type CorrectTarget } from "../../ui/sheets";
import { C, F, SRC_COLOR } from "../../ui/theme";

export default function Records() {
  const router = useRouter();
  const S = useStore();
  const { P: proj, pid, data } = S;
  const [worker, setWorker] = useState("all");
  const [source, setSource] = useState("all");
  const [query, setQuery] = useState("");
  const [all, setAll] = useState(false);
  const [limit, setLimit] = useState(100);
  const [correcting, setCorrecting] = useState<CorrectTarget>(null);

  const pool: Rec[] = useMemo(() => all
    ? data.projectOrder.flatMap(id => data.projects[id].records.map(r => ({ ...r, _pid: id })))
    : proj.records.map(r => ({ ...r, _pid: pid })), [all, data, proj, pid]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pool
      .filter(r => worker === "all" || r.empId === worker)
      .filter(r => source === "all" || r.source === source)
      .filter(r => !q || [currentText(r), r.text, r.brief, whoName(r.empId), r.title, r.question].some(t => !!t && t.toLowerCase().includes(q)))
      .sort((a, b) => b.ts - a.ts);
  }, [pool, worker, source, query]);
  const workerInputs = proj.records.filter(r => r.empId !== "you").length;

  return (
    <View style={{ flex: 1 }}>
      <ScreenHead title="Records" accent={C.violet} sub={`${all ? "All projects" : proj.name} · ${workerInputs} worker inputs · ${proj.records.length - workerInputs} operator · ${proj.relayLog.length} hand-offs`} />
      <FlatList
        data={filtered.slice(0, limit)} keyExtractor={r => `${r._pid}:${r.id}`} contentContainerStyle={LIST_PAD} initialNumToRender={8} windowSize={9} keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={{ marginBottom: 12, gap: 10 }}>
            <View style={kit.row}>
              <Btn small kind="build" title="Markdown" disabled={!proj.records.length} onPress={() => S.share(recordsMarkdownDoc(proj), `Full worker record shared — ${proj.records.length} entries as Markdown.`)} />
              <Btn small kind="build" title="JSON" onPress={() => S.share(recordsJSONDoc(proj), `Project record shared as JSON — ${proj.records.length} entries. Restore can load it on any device.`)} />
              <Btn small kind="build" title="CSV" onPress={() => S.share(recordsCSVDoc(proj), "CSV shared — columns ready for the Notion “Worker Records” database.", "No worker inputs on this project yet.")} />
            </View>
            <TextInput value={query} onChangeText={t => { setQuery(t); setLimit(100); }} placeholder="Search every record…" placeholderTextColor={C.dim} selectionColor={C.violet} autoCapitalize="none" autoCorrect={false}
              style={[kit.input, { borderRadius: 999, paddingHorizontal: 16 }]} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
              <Chip label="All workers" color={C.violet} on={worker === "all"} onPress={() => setWorker("all")} />
              <Chip label="You" color={C.violet} on={worker === "you"} onPress={() => setWorker("you")} />
              {EMPLOYEES.map(e => <Chip key={e.id} soft label={first(e.name)} dot={e.accent} color={e.accent} on={worker === e.id} onPress={() => setWorker(e.id)} />)}
            </ScrollView>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7 }}>
              <Chip label="All sources" color={C.violet} on={source === "all"} onPress={() => setSource("all")} />
              {Object.entries(SOURCE_LABEL).map(([k, l]) => <Chip key={k} label={l} color={C.violet} on={source === k} onPress={() => setSource(k)} />)}
            </ScrollView>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
              <Switch value={all} onValueChange={setAll} trackColor={{ true: C.violet, false: C.navy2 }} thumbColor={C.text} />
              <Text style={{ fontFamily: F.body, fontSize: 13, color: C.muted }}>All projects</Text>
              <Label style={{ marginLeft: "auto" }}>{filtered.length} record{filtered.length === 1 ? "" : "s"}{filtered.length > limit ? ` · newest ${limit}` : ""}</Label>
            </View>
          </View>
        }
        ListEmptyComponent={<Empty title={pool.length ? "No records match." : "No records yet."}><P>Every chat reply, multi-send answer, relay hand-off, war-room take, chair synthesis and sign-off on this project is filed here on its own — with who, when and where it came from. Nothing is ever deleted; mistakes are corrected with the original kept.</P></Empty>}
        ListFooterComponent={filtered.length > limit ? <Btn title="Show more" onPress={() => setLimit(l => l + 100)} style={{ alignSelf: "center", marginTop: 4 }} /> : undefined}
        renderItem={({ item: r, index }) => {
          const e = byId[r.empId];
          const corrected = (r.corrections || []).length > 0;
          return (
            <Card accent={e ? e.accent : C.muted} index={index}>
              <View style={[kit.row, { marginBottom: 8 }]}>
                {e && <Avatar emp={e} size={24} />}
                <Text style={{ fontFamily: F.displayM, fontSize: 14, color: C.text }}>{whoName(r.empId)}</Text>
                <Pill text={(SOURCE_LABEL[r.source] || r.source) + (r.via && r.empId === "you" ? ` · ${r.via}` : "")} color={SRC_COLOR[r.source] || C.muted} />
                {all && <Pill text={(data.projects[r._pid || ""] || { name: "" }).name} />}
                {r.from && byId[r.from] && <Pill text={`from ${first(byId[r.from].name)}`} />}
                {r.to && r.empId !== "you" && byId[r.to] && <Pill text={`→ ${first(byId[r.to].name)}`} color={C.coral} />}
                {r.to && r.empId === "you" && <Pill text={`to ${r.to.split(",").map(whoFirst).join(", ")}`} />}
                {corrected && <Pill text="corrected" color={C.violet} />}
              </View>
              <Text selectable style={kit.body}>{currentText(r)}</Text>
              {!!r.brief && <Text style={{ fontFamily: F.body, fontSize: 12.5, lineHeight: 19, color: C.muted, marginTop: 7 }}><Text style={{ fontFamily: F.bodyB, color: C.text }}>Hand-off brief: </Text>{r.brief}</Text>}
              {corrected && (
                <View style={{ marginTop: 10, gap: 5 }}>
                  <Label>Correction history · original kept</Label>
                  <Text style={{ fontFamily: F.body, fontSize: 12, lineHeight: 18, color: C.muted }}><Text style={{ fontFamily: F.bodyB, color: C.text }}>Original · {stamp(r.ts)}  </Text>{r.text}</Text>
                  {r.corrections.map((c, i) => <Text key={i} style={{ fontFamily: F.body, fontSize: 12, lineHeight: 18, color: C.muted }}><Text style={{ fontFamily: F.bodyB, color: C.text }}>Corrected · {stamp(c.at)}  </Text>{c.text}{c.note ? ` — ${c.note}` : ""}</Text>)}
                </View>
              )}
              <View style={[kit.row, { marginTop: 11 }]}>
                <Text style={{ fontFamily: F.mono, fontSize: 10, color: C.muted, marginRight: "auto" }}>{stamp(r.ts)}</Text>
                {e && r._pid === pid && <Btn small title="Open thread" onPress={() => { if (S.multiMode) S.toggleMulti(false); S.setActiveId(r.empId); router.navigate("/team"); }} />}
                <Btn small title="Correct" onPress={() => setCorrecting({ kind: "record", pid: r._pid || pid, id: r.id, text: currentText(r), note: "", original: r.text })} />
              </View>
            </Card>
          );
        }}
      />
      <CorrectSheet target={correcting} onClose={() => setCorrecting(null)} />
    </View>
  );
}
