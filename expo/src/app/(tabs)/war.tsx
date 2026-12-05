/* War Room — one question, the room answers as a team, the chair synthesises. */
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, ScrollView, type ScrollViewInstance, StyleSheet, Text, TextInput, View } from "react-native";
import { EMPLOYEES, byId, first } from "../../lib/core";
import { useStore } from "../../lib/store";
import { formatAttachedDocs, pickTextDocs, type AttachedDoc } from "../../lib/docs";
import { Avatar, Icon } from "../../ui/brand";
import { Btn, Card, Chip, Empty, Label, P, Press, ScreenHead, Shimmer, Starter, st as kit } from "../../ui/kit";
import { C, F, alpha } from "../../ui/theme";

export default function War() {
  const S = useStore();
  const { P: proj, warParticipants, warRunning, locked } = S;
  const war = proj.war;
  const takes = war.takes || {};
  const synth = war.synth;
  const chairId = war.chair || "marcus";
  const scroll = useRef<ScrollViewInstance>(null);
  const hasTakes = Object.keys(takes).length > 0;
  /* the question is typed locally and filed with the room when it convenes */
  const [draft, setDraft] = useState(war.prompt || "");
  const [docs, setDocs] = useState<AttachedDoc[]>([]);
  useEffect(() => { setDraft(war.prompt || ""); }, [proj.id, war.prompt]);
  const canConvene = !locked && (!!draft.trim() || docs.some(d => d.text)) && warParticipants.size >= 2;

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      <ScreenHead title="War Room" accent={C.gold} sub={`${proj.name} · one question, the room answers as a team`} />
      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ padding: 14, paddingBottom: 10 }} keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => { if (warRunning) scroll.current?.scrollToEnd({ animated: true }); }}>
        <Label style={{ marginBottom: 8 }}>Chair</Label>
        <View style={[kit.row, { marginBottom: 14 }]}>
          <Chip label="Marcus — Architect" color={C.gold} on={chairId === "marcus"} disabled={warRunning} onPress={() => S.setWarChair("marcus")} />
          <Chip label="Elena — Product" color={C.gold} on={chairId === "elena"} disabled={warRunning} onPress={() => S.setWarChair("elena")} />
        </View>
        <Label style={{ marginBottom: 8 }}>In the room · {warParticipants.size} of {EMPLOYEES.length}</Label>
        <View style={[kit.row, { marginBottom: 16 }]}>
          {EMPLOYEES.map(e => <Chip key={e.id} soft label={first(e.name)} dot={e.accent} color={e.accent} on={warParticipants.has(e.id)} disabled={warRunning} onPress={() => S.toggleParticipant(e.id)} />)}
        </View>

        {EMPLOYEES.filter(e => takes[e.id]).map((e, i) => {
          const t = takes[e.id];
          return (
            <Card key={e.id} accent={e.accent} index={i}>
              <View style={[kit.row, { marginBottom: 8, flexWrap: "nowrap" }]}>
                <Avatar emp={e} size={26} />
                <Text style={{ fontFamily: F.displayM, fontSize: 14.5, color: C.text }}>{first(e.name)}</Text>
                <Text style={{ flex: 1, fontFamily: F.body, fontSize: 10.5, color: C.muted }} numberOfLines={1}>{e.title}</Text>
              </View>
              {t.status === "pending" && <Shimmer color={e.accent} lines={2} />}
              {t.status === "err" && (
                <View>
                  <Text style={{ fontFamily: F.body, fontSize: 12.5, fontStyle: "italic", color: C.coral }}>Link failed ({t.code || "?"}).</Text>
                  <Btn small kind="coral" title={`Retry ${first(e.name)}`} disabled={locked} onPress={() => S.retryTake(e.id)} style={{ alignSelf: "flex-start", marginTop: 8 }} />
                </View>
              )}
              {t.status === "done" && <Text selectable style={[kit.body, { fontSize: 13.5, lineHeight: 21 }]}>{t.text}</Text>}
            </Card>
          );
        })}

        {synth && byId[synth.chair] && (
          <View style={[s.synth, { borderColor: alpha(byId[synth.chair].accent, 0.45), backgroundColor: alpha(byId[synth.chair].accent, 0.1) }]}>
            <Text style={{ fontFamily: F.body, fontSize: 11.5, color: C.muted, marginBottom: 9 }}>
              <Text style={{ fontFamily: F.monoB, fontSize: 10, letterSpacing: 1.4, color: byId[synth.chair].accent }}>THE ROOM'S ANSWER</Text>  · chaired by {first(byId[synth.chair].name)}
            </Text>
            {synth.status === "pending" && <><Text style={{ fontFamily: F.body, fontSize: 12.5, color: C.muted }}>Gathering the takes into one plan…</Text><Shimmer color={byId[synth.chair].accent} /></>}
            {synth.status === "err" && <Text style={{ fontFamily: F.body, fontSize: 13, fontStyle: "italic", color: C.coral }}>Synthesis dropped — reconvene to retry.</Text>}
            {synth.status === "done" && <Text selectable style={kit.body}>{synth.text}</Text>}
          </View>
        )}

        {!hasTakes && (
          <Empty title="Convene the room.">
            <P>One question in. Every selected teammate gives a short take from their lane on {proj.name}, then {first(byId[chairId].name)} turns it into a single sequenced answer. Every take is filed in your Inbox and Records.</P>
            <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8, marginTop: 16 }}>
              {[`What should ${proj.name} ship first, and in what order?`, "How do we make this secure and reliable without over-building?", "What's the biggest risk in v1 and who owns it?"].map(t => <Starter key={t} text={t} onPress={() => setDraft(t)} />)}
            </View>
          </Empty>
        )}
      </ScrollView>
      {docs.length > 0 && (
        <View style={{ paddingHorizontal: 14, paddingTop: 6, gap: 6 }}>
          {docs.map((d, i) => (
            <View key={i} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={{ flex: 1, fontFamily: F.body, fontSize: 12, color: d.error ? C.coral : C.muted }} numberOfLines={1}>{d.name}{d.error ? ` — ${d.error}` : ""}</Text>
              <Press onPress={() => setDocs(ds => ds.filter((_, j) => j !== i))} label={`Remove ${d.name}`}><Icon name="close" size={14} color={C.muted} /></Press>
            </View>
          ))}
        </View>
      )}
      <View style={s.composer}>
        <Press onPress={async () => { try { const more = await pickTextDocs(); if (more.length) setDocs(d => [...d, ...more]); } catch (_) {} }} label="Attach a text document" style={{ width: 42, height: 42, alignItems: "center", justifyContent: "center" }}>
          <Icon name="paperclip" size={18} color={C.gold} />
        </Press>
        <TextInput value={draft} onChangeText={setDraft} onBlur={() => { if (draft !== (war.prompt || "")) S.setWarPrompt(draft); }} editable={!warRunning} multiline placeholder="Ask the whole room one question…  attach a text file" placeholderTextColor={C.dim} selectionColor={C.gold} style={s.input} />
        <Btn kind="gold" title={warRunning ? "Convening…" : "Convene"} onPress={() => { const attach = formatAttachedDocs(docs); const q = (draft.trim() ? draft.trim() + attach : attach.replace(/^\n+/, "")); setDocs([]); S.convene(q); }} disabled={!canConvene} style={{ borderRadius: 14, paddingVertical: 12 }} />
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  synth: { borderWidth: 1, borderRadius: 18, padding: 16, marginBottom: 12 },
  composer: { flexDirection: "row", alignItems: "flex-end", gap: 9, paddingHorizontal: 12, paddingTop: 9, paddingBottom: 8, borderTopWidth: 1, borderTopColor: C.hair, backgroundColor: "rgba(6,9,23,0.45)" },
  input: { flex: 1, maxHeight: 130, backgroundColor: C.well, color: C.text, borderWidth: 1, borderColor: C.hair, borderRadius: 15, paddingHorizontal: 14, paddingTop: 11, paddingBottom: 11, fontFamily: F.body, fontSize: 15 },
});
