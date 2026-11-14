/* Inbox — every reply on the project, newest first. */
import { useState } from "react";
import { FlatList, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { byId, first, hhmm, type FeedItem } from "../../lib/core";
import { useStore } from "../../lib/store";
import { Avatar } from "../../ui/brand";
import { Btn, Card, Chip, Empty, LIST_PAD, P, Pill, ScreenHead, st as kit } from "../../ui/kit";
import { SignOffSheet, type SignOffTarget } from "../../ui/sheets";
import { C, F, SRC_COLOR } from "../../ui/theme";

type Filter = "all" | "unread" | "handoff" | "war";

export default function Inbox() {
  const router = useRouter();
  const S = useStore();
  const { P: proj, unread, pendingHandoffs, locked } = S;
  const [filter, setFilter] = useState<Filter>("all");
  const [signOff, setSignOff] = useState<SignOffTarget>(null);
  const items = [...proj.feed].reverse().filter(f =>
    filter === "unread" ? !f.read :
    filter === "handoff" ? !!(f.relay && !f.relay.done) :
    filter === "war" ? (f.source === "war" || f.source === "synthesis") : true);
  const openThread = (f: FeedItem) => { S.markRead(f.id); if (S.multiMode) S.toggleMulti(false); S.setActiveId(f.empId); router.navigate("/team"); };

  return (
    <View style={{ flex: 1 }}>
      <ScreenHead title="Inbox" accent={C.teal} sub={`${proj.feed.length} replies · ${unread} unread · ${pendingHandoffs} hand-off${pendingHandoffs === 1 ? "" : "s"} waiting`}
        right={<Btn small title="Mark all read" onPress={S.markAllRead} disabled={unread === 0} />} />
      <FlatList
        data={items} keyExtractor={f => f.id} contentContainerStyle={LIST_PAD} initialNumToRender={8} windowSize={9}
        ListHeaderComponent={
          <View style={[kit.row, { marginBottom: 14 }]}>
            <Chip label="All" on={filter === "all"} onPress={() => setFilter("all")} />
            <Chip label={`Unread${unread ? ` (${unread})` : ""}`} on={filter === "unread"} onPress={() => setFilter("unread")} />
            <Chip label={`Hand-offs${pendingHandoffs ? ` (${pendingHandoffs})` : ""}`} on={filter === "handoff"} onPress={() => setFilter("handoff")} />
            <Chip label="War Room" on={filter === "war"} onPress={() => setFilter("war")} />
          </View>
        }
        ListEmptyComponent={<Empty title="Nothing here yet."><P>Replies from individual chats, multi-sends and the War Room all collect here so you can read the whole team in one place.</P></Empty>}
        renderItem={({ item: f, index }) => {
          const e = byId[f.empId]; if (!e) return null;
          const to = f.relay ? byId[f.relay.to] : null;
          return (
            <Card accent={e.accent} tinted={!f.read} index={index}>
              <View style={[kit.row, { marginBottom: 8 }]}>
                <Avatar emp={e} size={26} />
                <Text style={{ fontFamily: F.displayM, fontSize: 14.5, color: C.text }}>{e.name}</Text>
                <Pill text={f.source} color={SRC_COLOR[f.source] || C.muted} />
                <Text style={{ marginLeft: "auto", fontFamily: F.mono, fontSize: 10, color: C.muted }}>{hhmm(f.ts)}</Text>
              </View>
              <Text selectable style={kit.body}>{f.text}</Text>
              <View style={[kit.row, { marginTop: 11 }]}>
                {!f.read && <Btn small title="Mark read" onPress={() => S.markRead(f.id)} />}
                <Btn small title="Open thread" onPress={() => openThread(f)} />
                <Btn small title="Sign off" onPress={() => setSignOff({ empId: f.empId, text: f.text, mid: f.mid })} />
                {f.relay && !f.relay.done && to && <Btn small kind="accent" accent={e.accent} title={`Continue → ${first(to.name)}`} disabled={locked} onPress={() => { router.navigate("/team"); S.continueRelayFromFeed(f); }} />}
                {f.relay && f.relay.done && to && <Text style={{ fontFamily: F.mono, fontSize: 11, color: C.muted }}>↳ relayed to {first(to.name)}</Text>}
              </View>
            </Card>
          );
        }}
      />
      <SignOffSheet target={signOff} onClose={() => setSignOff(null)} />
    </View>
  );
}
