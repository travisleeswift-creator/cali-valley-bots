/* The studio shell: top bar with the project switcher, seven tabs, and a
   floating tab bar whose pill slides to the active tab. */
import { type ComponentProps, useEffect, useState } from "react";
import { Keyboard, Platform, StyleSheet, Text, View } from "react-native";
import Animated, { FadeInUp, ReduceMotion, useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { Tabs, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useStore } from "../../lib/store";
import { Icon, type IconName, Mark } from "../../ui/brand";
import { Btn, Field, Label, Press, Sheet } from "../../ui/kit";
import { C, F, alpha } from "../../ui/theme";

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];

const TABS: { name: string; label: string; icon: IconName }[] = [
  { name: "line", label: "Line", icon: "line" },
  { name: "team", label: "Team", icon: "chat" },
  { name: "inbox", label: "Inbox", icon: "inbox" },
  { name: "war", label: "War", icon: "war" },
  { name: "ledger", label: "Ledger", icon: "ledger" },
  { name: "records", label: "Records", icon: "records" },
  { name: "settings", label: "Settings", icon: "settings" },
];

function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", () => setOpen(true));
    const hide = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () => setOpen(false));
    return () => { show.remove(); hide.remove(); };
  }, []);
  return open;
}

function TabBar({ state, emitter, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const { unread, pendingHandoffs } = useStore();
  const kb = useKeyboardOpen();
  const [w, setW] = useState(0);
  const tabW = w > 0 ? (w - 10) / TABS.length : 0;
  const x = useSharedValue(0);
  useEffect(() => {
    x.value = withSpring(state.index * tabW, { damping: 17, stiffness: 190, mass: 0.9, reduceMotion: ReduceMotion.System });
  }, [state.index, tabW, x]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  if (kb) return null;
  return (
    <View style={{ paddingHorizontal: 10, paddingTop: 6, paddingBottom: Math.max(insets.bottom, 10) }}>
      <View style={st.bar} onLayout={e => setW(e.nativeEvent.layout.width)}>
        {tabW > 0 && (
          <Animated.View style={[st.pill, { width: tabW }, pill]}>
            <LinearGradient colors={[alpha(C.gold, 0.3), alpha(C.coral, 0.14)]} style={StyleSheet.absoluteFill} />
          </Animated.View>
        )}
        {state.routes.map((route, i) => {
          const tab = TABS.find(t => t.name === route.name) || TABS[0];
          const on = state.index === i;
          const onPress = () => {
            const ev = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
            if (!on && !ev.defaultPrevented) navigateToTab(route.key);
          };
          return (
            <Press key={route.key} onPress={onPress} label={tab.label} style={st.tab}>
              <Icon name={tab.icon} size={19} color={on ? C.gold2 : C.muted} weight={on ? 1.8 : 1.6} />
              <Text style={{ fontFamily: on ? F.bodyB : F.bodyM, fontSize: 8.5, color: on ? C.gold2 : C.muted, marginTop: 2 }}>{tab.label}</Text>
              {tab.name === "inbox" && unread > 0 && <View style={st.badge}><Text style={st.badgeText}>{unread > 99 ? "99+" : unread}</Text></View>}
              {tab.name === "inbox" && unread === 0 && pendingHandoffs > 0 && <View style={st.dot} />}
            </Press>
          );
        })}
      </View>
    </View>
  );
}

/* ── project switcher (header) ── */
function ProjectSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { data, P, pid, locked, switchProject, saveProject } = useStore();
  const [edit, setEdit] = useState<{ id: string | null; name: string; brief: string } | null>(null);
  useEffect(() => { if (!visible) setEdit(null); }, [visible]);

  if (edit) {
    return (
      <Sheet visible={visible} onClose={onClose} title={edit.id ? "Edit project" : "New project"} sub="The brief is given to every worker as the product they're building."
        footer={<>
          <Btn title="Back" onPress={() => setEdit(null)} />
          <Btn kind="green" title={edit.id ? "Save" : "Create project"} disabled={!edit.name.trim()} onPress={() => { if (saveProject(edit)) onClose(); }} />
        </>}>
        <Field label="Project / app name" hint="required" value={edit.name} onChangeText={name => setEdit(e => e && { ...e, name })} placeholder="e.g. McKenzie Friends" autoCapitalize="words" autoFocus />
        <Field label="What is the app? (brief)" value={edit.brief} onChangeText={brief => setEdit(e => e && { ...e, brief })} multiline autoCapitalize="sentences" autoCorrect
          placeholder="What it does, who it's for, platforms, stack, what's decided, what's not, constraints (budget, hosting, legal)…" style={{ minHeight: 150 }} />
      </Sheet>
    );
  }
  return (
    <Sheet visible={visible} onClose={onClose} title="Projects" sub="The whole team works on the project you pick."
      footer={<>
        <Btn title="Edit this brief" onPress={() => setEdit({ id: pid, name: P.name, brief: P.brief })} />
        <Btn kind="gold" title="New project" disabled={locked} onPress={() => setEdit({ id: null, name: "", brief: "" })} />
      </>}>
      {locked && <Text style={{ fontFamily: F.body, fontSize: 12.5, color: C.gold2, marginBottom: 10 }}>The team is mid-reply — switching unlocks when they finish.</Text>}
      {data.projectOrder.map(id => {
        const p = data.projects[id]; const on = id === pid;
        return (
          <Press key={id} disabled={locked && !on} onPress={() => { if (on || switchProject(id)) onClose(); }} label={p.name}
            style={[st.projRow, on && { borderColor: alpha(C.gold, 0.55), backgroundColor: alpha(C.gold, 0.1) }]}>
            <View style={st.projMono}><Text style={{ fontFamily: F.display, fontSize: 12, color: C.gold }}>{p.name.replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase() || "P"}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: F.displayM, fontSize: 15, color: C.text }} numberOfLines={1}>{p.name}</Text>
              <Text style={{ fontFamily: F.mono, fontSize: 10, color: C.muted, marginTop: 2 }}>{p.records.length} records · {p.ledger.length} signed off</Text>
            </View>
            {on && <Icon name="check" color={C.gold} size={18} weight={2.2} />}
          </Press>
        );
      })}
    </Sheet>
  );
}

function TopBar() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { P, note, setNote, syncing } = useStore();
  const [open, setOpen] = useState(false);
  return (
    <View>
      <View style={[st.top, { paddingTop: insets.top + 8 }]}>
        <Press onPress={() => router.replace("/")} label="Back to the landing screen" hitSlop={6}><Mark size={34} /></Press>
        <Press onPress={() => setOpen(true)} label={`Project: ${P.name}. Switch project`} style={st.proj}>
          <View style={{ flex: 1 }}>
            <Label color={C.gold} style={{ fontSize: 8.5 }}>Project</Label>
            <Text style={{ fontFamily: F.displayM, fontSize: 15.5, letterSpacing: -0.2, color: C.text }} numberOfLines={1}>{P.name}</Text>
          </View>
          <Icon name="chevron" color={C.muted} size={18} />
        </Press>
        {syncing && <Label color={C.teal}>syncing…</Label>}
      </View>
      {!!note && (
        <Animated.View entering={FadeInUp.duration(240).reduceMotion(ReduceMotion.System)} style={st.note}>
          <Text style={{ flex: 1, fontFamily: F.body, fontSize: 12.5, lineHeight: 18, color: "#A9EFE6" }}>{note}</Text>
          <Press onPress={() => setNote("")} label="Dismiss" hitSlop={10}><Icon name="close" color="#A9EFE6" size={16} /></Press>
        </Animated.View>
      )}
      <ProjectSheet visible={open} onClose={() => setOpen(false)} />
    </View>
  );
}

export default function StudioLayout() {
  return (
    <View style={{ flex: 1, backgroundColor: C.ink }}>
      <LinearGradient pointerEvents="none" style={StyleSheet.absoluteFill} colors={[alpha(C.gold, 0.12), "rgba(11,16,38,0)", alpha(C.coral, 0.08)]} locations={[0, 0.3, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} />
      <TopBar />
      <Tabs tabBar={props => <TabBar {...props} />} screenOptions={{ headerShown: false, animation: "shift", sceneStyle: { backgroundColor: "transparent" } }}>
        {TABS.map(t => <Tabs.Screen key={t.name} name={t.name} options={{ title: t.label }} />)}
      </Tabs>
    </View>
  );
}

const st = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", gap: 11, paddingHorizontal: 14, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: C.hair, backgroundColor: "rgba(22,30,68,0.55)" },
  proj: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, borderWidth: 1, borderColor: C.hair, borderRadius: 13, backgroundColor: C.panel, paddingVertical: 6, paddingHorizontal: 12 },
  note: { flexDirection: "row", alignItems: "flex-start", gap: 10, paddingHorizontal: 14, paddingVertical: 9, backgroundColor: "rgba(79,209,197,0.11)", borderBottomWidth: 1, borderBottomColor: "rgba(79,209,197,0.28)" },
  bar: { flexDirection: "row", borderRadius: 24, borderWidth: 1, borderColor: C.hair2, backgroundColor: "rgba(20,28,66,0.94)", padding: 5, shadowColor: "#000", shadowOpacity: 0.5, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 12 },
  pill: { position: "absolute", left: 5, top: 5, bottom: 5, borderRadius: 18, borderWidth: 1, borderColor: alpha(C.gold, 0.45), overflow: "hidden" },
  tab: { flex: 1, alignItems: "center", paddingTop: 8, paddingBottom: 7 },
  badge: { position: "absolute", top: 2, left: "56%", minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 4, backgroundColor: C.coral, alignItems: "center", justifyContent: "center" },
  badgeText: { fontFamily: F.monoB, fontSize: 9, color: "#200B05" },
  dot: { position: "absolute", top: 6, left: "58%", width: 8, height: 8, borderRadius: 4, backgroundColor: C.teal },
  projRow: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderColor: C.hair, borderRadius: 14, backgroundColor: C.panel, padding: 11, marginBottom: 8 },
  projMono: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: alpha(C.gold, 0.1), borderWidth: 1, borderColor: alpha(C.gold, 0.34) },
});
