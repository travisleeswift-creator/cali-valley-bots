/* Team — one-to-one chat with any worker, auto-relay chaining, multi-send. */
import { useRef, useState } from "react";
import { KeyboardAvoidingView, ScrollView, type ScrollViewInstance, StyleSheet, Text, TextInput, View } from "react-native";
import Animated, { FadeInDown, ReduceMotion } from "react-native-reanimated";
import { useRouter } from "expo-router";
import { EMPLOYEES, MAX_CHAIN, byId, first, starters, type Emp, type Msg } from "../../lib/core";
import { useStore } from "../../lib/store";
import { formatAttachedDocs, pickTextDocs, type AttachedDoc } from "../../lib/docs";
import { Avatar, Icon } from "../../ui/brand";
import { Btn, Chip, Empty, Label, P, Press, Shimmer, Starter, st as kit } from "../../ui/kit";
import { SignOffSheet, type SignOffTarget } from "../../ui/sheets";
import { C, F, alpha } from "../../ui/theme";

function RailAvatar({ emp, on, picked, unread, busy, onPress }: { emp: Emp; on: boolean; picked: boolean; unread: boolean; busy: boolean; onPress: () => void }) {
  return (
    <Press onPress={onPress} label={`${emp.name}, ${emp.title}`} style={{ alignItems: "center", width: 56, opacity: on || picked ? 1 : 0.6 }}>
      <View style={[{ borderRadius: 15, borderWidth: 2, borderColor: "transparent", padding: 1 }, (on || picked) && { borderColor: emp.accent }]}>
        <Avatar emp={emp} size={40} />
        {picked && <View style={[s.tick, { backgroundColor: emp.accent }]}><Text style={{ fontSize: 9, color: C.ink, fontFamily: F.bodyB }}>✓</Text></View>}
        {!picked && unread && <View style={s.unreadDot} />}
      </View>
      <Text style={{ fontFamily: on || picked ? F.bodyB : F.bodyM, fontSize: 10, color: on || picked ? C.text : C.muted, marginTop: 3 }} numberOfLines={1}>{busy ? "writing…" : first(emp.name)}</Text>
    </Press>
  );
}

function Bubble({ m, emp, locked, onRetry, onContinue, onSignOff }: { m: Msg; emp: Emp; locked: boolean; onRetry: () => void; onContinue: () => void; onSignOff: () => void }) {
  if (m.kind === "relay-in" || m.kind === "broadcast-in") {
    const bc = m.kind === "broadcast-in";
    return (
      <View style={[s.relayIn, bc && { borderColor: alpha(C.gold, 0.4), backgroundColor: alpha(C.gold, 0.07) }]}>
        <Text style={{ fontFamily: F.mono, fontSize: 11, lineHeight: 16, color: bc ? C.gold : C.teal, textAlign: "center" }}>{m.displayText || m.text}</Text>
      </View>
    );
  }
  if (m.role === "user") {
    return (
      <Animated.View entering={FadeInDown.duration(240).reduceMotion(ReduceMotion.System)} style={{ alignItems: "flex-end", marginBottom: 12 }}>
        <View style={s.you}><Text style={{ fontFamily: F.bodyM, fontSize: 14.5, lineHeight: 22, color: C.onGold }}>{m.text}</Text></View>
      </Animated.View>
    );
  }
  const to = m.relay ? byId[m.relay.to] : null;
  return (
    <Animated.View entering={FadeInDown.duration(260).reduceMotion(ReduceMotion.System)} style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
      <Avatar emp={emp} size={30} />
      <View style={[s.emp, { borderLeftColor: m.isError ? C.coral : alpha(emp.accent, 0.85) }]}>
        <Label color={m.isError ? C.coral : emp.accent} style={{ marginBottom: 5 }}>{m.isError ? `link failed · ${m.errCode}` : first(emp.name)}</Label>
        <Text selectable style={[kit.body, m.isError && { color: C.muted, fontStyle: "italic" }]}>{m.text}</Text>
        {m.isError && m.retry && <Btn small kind="coral" title="Retry this message" onPress={onRetry} disabled={locked} style={{ alignSelf: "flex-start", marginTop: 10 }} />}
        {!m.isError && <Btn small title="Sign off" onPress={onSignOff} style={{ alignSelf: "flex-start", marginTop: 10 }} />}
        {m.relay && to && (
          <View style={{ marginTop: 11, paddingTop: 10, borderTopWidth: 1, borderTopColor: alpha(emp.accent, 0.3) }}>
            <Text style={{ fontFamily: F.body, fontSize: 12.5, color: m.relay.done ? C.muted : C.text }}>
              <Text style={{ color: emp.accent }}>↳ </Text>{m.relay.done ? "Relayed to " : "Hand off to "}<Text style={{ fontFamily: F.bodyB, color: emp.accent }}>{first(to.name)}</Text>
            </Text>
            {!!m.relay.brief && <Text style={{ fontFamily: F.body, fontSize: 12.5, lineHeight: 18.5, color: C.muted, marginTop: 5 }}>{m.relay.brief}</Text>}
            {!m.relay.done && <Btn small kind="accent" accent={emp.accent} title={`Continue → ${first(to.name)}`} onPress={onContinue} disabled={locked} style={{ alignSelf: "flex-start", marginTop: 9 }} />}
          </View>
        )}
      </View>
    </Animated.View>
  );
}

export default function Team() {
  const router = useRouter();
  const S = useStore();
  const { P: proj, activeId, multiMode, multiTargets, busy, locked, autoRelay } = S;
  const active = byId[activeId];
  const thread = proj.threads[activeId] || [];
  const [input, setInput] = useState("");
  const [docs, setDocs] = useState<AttachedDoc[]>([]);
  const firstStation = !multiMode && activeId === EMPLOYEES[0].id;
  const [signOff, setSignOff] = useState<SignOffTarget>(null);
  const scroll = useRef<ScrollViewInstance>(null);
  const canSend = !locked && (!!input.trim() || (firstStation && docs.some(d => d.text))) && (!multiMode || multiTargets.size >= 2);
  const unreadOf = (id: string) => proj.feed.some(f => f.empId === id && !f.read);
  const archived = (proj.archive[activeId] || []).length > 0;

  const onSend = async () => {
    if (!canSend) return;
    const t = input.trim();
    const attach = firstStation ? formatAttachedDocs(docs) : "";
    if (!t && !attach) return;
    setInput(""); setDocs([]);
    if (multiMode) router.navigate("/inbox");
    await S.send(t ? t + attach : attach.replace(/^\n+/, ""));
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
      {/* who you're talking to */}
      <View style={s.head}>
        {multiMode ? (
          <>
            <View style={{ flex: 1 }}>
              <Text style={s.name}>Multi-send</Text>
              <Text style={s.role} numberOfLines={1}>{multiTargets.size === 0 ? "nobody selected yet" : EMPLOYEES.filter(e => multiTargets.has(e.id)).map(e => first(e.name)).join(" · ")}</Text>
            </View>
            <Btn small title={`All ${EMPLOYEES.length}`} onPress={S.selectAllTargets} />
          </>
        ) : (
          <>
            <Avatar emp={active} size={42} />
            <View style={{ flex: 1 }}>
              <Text style={s.name} numberOfLines={1}>{active.name}</Text>
              <Text style={s.role} numberOfLines={1}>Station {active.station} · {active.stage}</Text>
            </View>
            <Btn small title="Test" onPress={() => S.testLink(activeId)} disabled={locked} />
            {archived && <Btn small title="Restore" onPress={() => S.restoreThread(activeId)} />}
            <Btn small title="Archive" onPress={() => S.archiveThread(activeId)} disabled={thread.length === 0} />
          </>
        )}
        <View style={[s.headRule, { backgroundColor: multiMode ? C.gold : active.accent }]} />
      </View>

      {/* toggles + the team */}
      <View style={{ borderBottomWidth: 1, borderBottomColor: C.hair }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 9, gap: 8, alignItems: "center" }}>
          <Chip label="Auto-relay" on={autoRelay} color={C.gold} onPress={() => S.setAutoRelay(!autoRelay)} />
          <Chip label={multiMode ? `Multi-send · ${multiTargets.size}` : "Multi-send"} on={multiMode} color={C.gold} onPress={() => S.toggleMulti(!multiMode)} />
          <View style={{ width: 1, height: 30, backgroundColor: C.hair, marginHorizontal: 2 }} />
          {EMPLOYEES.map(e => (
            <RailAvatar key={e.id} emp={e} on={!multiMode && e.id === activeId} picked={multiMode && multiTargets.has(e.id)} unread={unreadOf(e.id)} busy={busy.has(e.id)} onPress={() => S.pickWorker(e.id)} />
          ))}
        </ScrollView>
      </View>

      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ padding: 14, paddingBottom: 8 }} keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })}>
        {multiMode ? (
          <Empty title="Multi-send is on.">
            <P>Tap people above to select them, type one message, and it goes to all of them at once. Every reply lands in their own thread, in the Inbox and in Records. Hand-offs are queued for you rather than firing on their own.</P>
            <View style={s.starters}>
              {[`What do you each need from me to start on ${proj.name}?`, "Give me your top risk for v1 in your lane.", "What would you build in week one?"].map(t => <Starter key={t} text={t} onPress={() => setInput(t)} />)}
            </View>
          </Empty>
        ) : thread.length === 0 ? (
          <Empty title={`${first(active.name)} is on the line.`} top={<Avatar emp={active} size={64} />}>
            <P>Ask anything in their lane — {active.owns.charAt(0).toLowerCase() + active.owns.slice(1)} {autoRelay ? `Hand-offs chain on their own, up to ${MAX_CHAIN} in a row.` : "Hand-offs wait for you to press Continue."}</P>
            <View style={s.starters}>{starters(active.id, proj.name).map(t => <Starter key={t} text={t} onPress={() => setInput(t)} />)}</View>
          </Empty>
        ) : thread.map(m => (
          <Bubble key={m.mid} m={m} emp={active} locked={locked}
            onRetry={() => S.retryTurn(activeId, m.mid)}
            onContinue={() => S.continueRelayFromThread(activeId, m.mid)}
            onSignOff={() => setSignOff({ empId: activeId, text: m.text, mid: m.mid })} />
        ))}
        {!multiMode && busy.has(activeId) && (
          <View style={{ flexDirection: "row", gap: 8, marginBottom: 12 }}>
            <Avatar emp={active} size={30} />
            <View style={[s.emp, { borderLeftColor: alpha(active.accent, 0.85), minWidth: 220 }]}>
              <Label color={active.accent}>{first(active.name)} is writing</Label>
              <Shimmer color={active.accent} />
            </View>
          </View>
        )}
        {busy.size > 0 && !busy.has(activeId) && <Text style={s.elsewhere}>{[...busy].map(b => first(byId[b].name)).join(", ")} responding…</Text>}
      </ScrollView>

      {firstStation && (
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
        {firstStation && (
          <Press onPress={async () => { try { const more = await pickTextDocs(); if (more.length) setDocs(d => [...d, ...more]); } catch (_) {} }} label="Attach a text document" style={{ width: 42, height: 42, alignItems: "center", justifyContent: "center" }}>
            <Icon name="paperclip" size={18} color={C.gold} />
          </Press>
        )}
        <TextInput value={input} onChangeText={setInput} multiline placeholderTextColor={C.dim} selectionColor={C.gold}
          placeholder={multiMode ? `Message ${multiTargets.size} teammates at once…` : firstStation ? `Message ${first(active.name)}…  attach a text file` : `Message ${first(active.name)}…`}
          style={s.input} />
        <Btn kind="gold" title={multiMode ? `Send to ${multiTargets.size}` : "Send"} onPress={onSend} disabled={!canSend} style={{ borderRadius: 14, paddingVertical: 12 }} />
      </View>

      <SignOffSheet target={signOff} onClose={() => setSignOff(null)} />
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.hair },
  headRule: { position: "absolute", left: 14, bottom: -1, width: "46%", height: 1, opacity: 0.75 },
  name: { fontFamily: F.display, fontSize: 17.5, letterSpacing: -0.4, color: C.text },
  role: { fontFamily: F.body, fontSize: 11.5, color: C.muted, marginTop: 1 },
  tick: { position: "absolute", right: -4, bottom: -4, width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: C.ink, alignItems: "center", justifyContent: "center" },
  unreadDot: { position: "absolute", right: -3, top: -3, width: 11, height: 11, borderRadius: 6, backgroundColor: C.coral, borderWidth: 2, borderColor: C.ink },
  you: { maxWidth: "86%", backgroundColor: C.gold, borderRadius: 17, borderBottomRightRadius: 6, paddingVertical: 11, paddingHorizontal: 14 },
  emp: { flex: 1, borderWidth: 1, borderColor: C.hair, borderLeftWidth: 3, borderRadius: 16, borderTopLeftRadius: 6, backgroundColor: "rgba(160,178,255,0.05)", paddingVertical: 11, paddingHorizontal: 13 },
  relayIn: { alignSelf: "center", maxWidth: "92%", borderWidth: 1, borderStyle: "dashed", borderColor: alpha(C.teal, 0.4), backgroundColor: alpha(C.teal, 0.07), borderRadius: 16, paddingVertical: 7, paddingHorizontal: 13, marginBottom: 12 },
  starters: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 8, marginTop: 16 },
  elsewhere: { fontFamily: F.body, fontSize: 12, fontStyle: "italic", color: C.muted, textAlign: "center", marginBottom: 10 },
  composer: { flexDirection: "row", alignItems: "flex-end", gap: 9, paddingHorizontal: 12, paddingTop: 9, paddingBottom: 8, borderTopWidth: 1, borderTopColor: C.hair, backgroundColor: "rgba(6,9,23,0.45)" },
  input: { flex: 1, maxHeight: 130, backgroundColor: C.well, color: C.text, borderWidth: 1, borderColor: C.hair, borderRadius: 15, paddingHorizontal: 14, paddingTop: 11, paddingBottom: 11, fontFamily: F.body, fontSize: 15 },
});
