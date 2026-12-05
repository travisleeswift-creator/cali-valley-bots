/* The development line: 11 stations, Start the line, full CVs. */
import { useState } from "react";
import { ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { EMPLOYEES, PHASES, MAX_CHAIN, first } from "../../lib/core";
import { cvOf } from "../../lib/cvs";
import { useStore } from "../../lib/store";
import { Avatar } from "../../ui/brand";
import { Btn, Card, Label, P, Press, Sheet } from "../../ui/kit";
import { C, F, alpha } from "../../ui/theme";

function gateTag(g: string) {
  return g.replace(/\s*\(.*\)/, "").replace(/ (Fun Gate|Vertical Slice|Perf & Content Lock|Release)$/, "");
}

function NeonStrip({ busy, onOpen }: { busy: Set<string>; onOpen: (id: string) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 12, gap: 0, alignItems: "flex-start" }}>
      {EMPLOYEES.map((e, i) => (
        <View key={e.id} style={{ alignItems: "center", width: 76 }}>
          {i > 0 && <View style={[st.wire, { backgroundColor: alpha(e.accent, 0.45) }]} />}
          <Press onPress={() => onOpen(e.id)} label={`Station ${e.station}, ${e.stage}, ${e.name}`} style={{ alignItems: "center" }}>
            <View style={[st.node, busy.has(e.id) && { shadowColor: e.accent, shadowOpacity: 1, shadowRadius: 12 }]}>
              <Avatar emp={e} size={42} ring={busy.has(e.id)} />
            </View>
            <Text style={st.num}>{String(e.station).padStart(2, "0")}</Text>
            <Text style={st.stopName} numberOfLines={1}>{first(e.name)}</Text>
            <Text style={[st.stopRole, { color: e.accent }]} numberOfLines={2}>{e.stage}</Text>
            {!!e.gate && <Text style={st.gate}>{gateTag(e.gate)}</Text>}
          </Press>
        </View>
      ))}
    </ScrollView>
  );
}

export default function LineScreen() {
  const S = useStore();
  const router = useRouter();
  const [brief, setBrief] = useState("");
  const [cvId, setCvId] = useState<string | null>(null);
  const locked = S.locked;
  const openChat = (id: string) => { S.setActiveId(id); if (S.multiMode) S.toggleMulti(false); router.navigate("/team"); };
  const onStart = async () => {
    const t = brief.trim();
    if (!t || locked) return;
    setBrief("");
    await S.startLine(t);
    router.navigate("/team");
  };
  const cvEmp = cvId ? EMPLOYEES.find(e => e.id === cvId) : null;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 28 }}>
        <View style={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 4 }}>
          <Text style={st.h}>The Development Line</Text>
          <Text style={st.sub}>A brief enters at station 1. Each specialist does their station, then hands to the next. The Crypto and QA gates stop weak work moving on.</Text>
        </View>
        <NeonStrip busy={S.busy} onOpen={openChat} />

        <Card style={{ marginHorizontal: 14, marginTop: 4, padding: 14 }}>
          <Label color={C.teal} style={{ marginBottom: 6 }}>Start the line</Label>
          <P>Give the team a brief. {first(EMPLOYEES[0].name)} takes it first, then it moves down the line station by station (auto-relay chains up to {MAX_CHAIN} hand-offs, then waits for you to press Continue).</P>
          <TextInput
            value={brief}
            onChangeText={setBrief}
            multiline
            placeholder="e.g. A booking app for a barbershop: web + phone, free hosting, works offline, first release in two weeks…"
            placeholderTextColor={C.dim}
            selectionColor={C.gold}
            style={st.input}
          />
          <Btn kind="gold" title="Start at station 1" onPress={onStart} disabled={locked || !brief.trim()} />
        </Card>

        {PHASES.map(ph => (
          <View key={ph.id} style={{ marginTop: 22, paddingHorizontal: 14 }}>
            <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginBottom: 8 }}>
              <Text style={st.phase}>{ph.name}</Text>
              <Text style={[st.phaseGate, { color: ph.color }]}>{ph.gate}</Text>
            </View>
            {EMPLOYEES.filter(e => e.phase === ph.id).map(e => (
              <Card key={e.id} style={{ marginBottom: 10, padding: 12, borderColor: alpha(e.accent, 0.35) }}>
                <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
                  <Text style={[st.stNum, { color: e.accent }]}>{String(e.station).padStart(2, "0")}</Text>
                  <Avatar emp={e} size={40} ring />
                  <View style={{ flex: 1 }}>
                    <Text style={st.cardName}>{e.name}</Text>
                    <Text style={{ fontFamily: F.body, fontSize: 12, color: C.muted }}>{e.title}</Text>
                  </View>
                </View>
                <Text style={st.stageTitle}>{e.stage}</Text>
                <Text style={st.io}><Text style={st.ioK}>IN  </Text>{e.takes}</Text>
                <Text style={st.io}><Text style={st.ioK}>OUT </Text>{e.output}</Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
                  {!!e.gate && <View style={[st.pill, { borderColor: alpha(e.accent, 0.5) }]}><Text style={{ fontFamily: F.mono, fontSize: 10, color: e.accent }}>{e.gate}</Text></View>}
                  <Btn small title="Full CV" onPress={() => setCvId(e.id)} />
                  <Btn small title="Open chat" onPress={() => openChat(e.id)} />
                </View>
              </Card>
            ))}
          </View>
        ))}
      </ScrollView>

      <Sheet visible={!!cvEmp} onClose={() => setCvId(null)} title={cvEmp ? `${cvEmp.name} — full CV` : "CV"}>
        {cvEmp && (
          <ScrollView style={{ maxHeight: 480 }}>
            <Text selectable style={{ fontFamily: F.body, fontSize: 13.5, lineHeight: 21, color: C.text }}>{cvOf(cvEmp.id)}</Text>
          </ScrollView>
        )}
      </Sheet>
    </View>
  );
}

const st = StyleSheet.create({
  h: { fontFamily: F.display, fontSize: 22, letterSpacing: -0.4, color: C.text },
  sub: { fontFamily: F.body, fontSize: 13, lineHeight: 19, color: C.muted, marginTop: 6 },
  wire: { position: "absolute", left: -38, top: 22, width: 38, height: 2, borderRadius: 1 },
  node: { marginBottom: 4 },
  num: { fontFamily: F.mono, fontSize: 9, letterSpacing: 1, color: C.dim, marginTop: 4 },
  stopName: { fontFamily: F.bodyB, fontSize: 11, color: C.text, marginTop: 1 },
  stopRole: { fontFamily: F.body, fontSize: 9.5, textAlign: "center", marginTop: 1, paddingHorizontal: 2 },
  gate: { fontFamily: F.mono, fontSize: 8, letterSpacing: 0.4, color: C.gold, textAlign: "center", marginTop: 3 },
  input: { minHeight: 72, borderWidth: 1, borderColor: C.hair, borderRadius: 12, backgroundColor: C.well, color: C.text, fontFamily: F.body, fontSize: 14.5, lineHeight: 21, padding: 10, marginBottom: 10, textAlignVertical: "top" },
  phase: { fontFamily: F.display, fontSize: 16, color: C.text, letterSpacing: -0.2 },
  phaseGate: { fontFamily: F.mono, fontSize: 9.5, letterSpacing: 0.6, textTransform: "uppercase", flexShrink: 1, textAlign: "right", marginLeft: 8 },
  stNum: { fontFamily: F.monoB, fontSize: 16 },
  cardName: { fontFamily: F.display, fontSize: 15, color: C.text, letterSpacing: -0.2 },
  stageTitle: { fontFamily: F.bodyB, fontSize: 13.5, color: C.text, marginTop: 10, marginBottom: 6 },
  io: { fontFamily: F.body, fontSize: 12.5, lineHeight: 18.5, color: C.muted, marginBottom: 3 },
  ioK: { fontFamily: F.mono, fontSize: 10, letterSpacing: 0.8, color: C.teal },
  pill: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4 },
});
