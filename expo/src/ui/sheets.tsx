/* Shared forms: sign off a reply, correct a record or a ledger entry. */
import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import { byId } from "../lib/core";
import { useStore, type CorrectionDraft, type SignOffDraft } from "../lib/store";
import { Btn, Field, Label, Press, Sheet } from "./kit";
import { Icon } from "./brand";
import { C, F, alpha } from "./theme";

export type SignOffTarget = { empId: string; text: string; mid: string | null } | null;

function GateCheck({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  return (
    <Press onPress={onPress} label={label}
      style={{ flexDirection: "row", alignItems: "center", gap: 9, borderWidth: 1, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12, marginBottom: 8, borderColor: on ? alpha(C.green, 0.5) : C.hair, backgroundColor: on ? alpha(C.green, 0.09) : C.well }}>
      <View style={{ width: 18, height: 18, borderRadius: 5, borderWidth: 1.5, borderColor: on ? C.green : C.muted, backgroundColor: on ? C.green : "transparent", alignItems: "center", justifyContent: "center" }}>
        {on && <Icon name="check" size={13} color="#082016" weight={3} />}
      </View>
      <Text style={{ fontFamily: F.bodyM, fontSize: 13.5, color: on ? C.green : C.muted }}>{label}</Text>
    </Press>
  );
}

export function EvidenceBox({ title, text }: { title: string; text: string }) {
  return (
    <View style={{ borderWidth: 1, borderStyle: "dashed", borderColor: C.hair, borderRadius: 12, padding: 11, marginBottom: 6, backgroundColor: "rgba(190,205,255,0.03)" }}>
      <Label style={{ fontSize: 9, marginBottom: 5 }}>{title}</Label>
      <Text style={{ fontFamily: F.body, fontSize: 12, lineHeight: 18, color: C.muted }} numberOfLines={5}>{text || "—"}</Text>
    </View>
  );
}

export function SignOffSheet({ target, onClose }: { target: SignOffTarget; onClose: () => void }) {
  const { P, commitSignOff } = useStore();
  const blank = (): SignOffDraft => ({ empId: target ? target.empId : "", evidence: target ? target.text : "", mid: target ? target.mid : null, title: "", decision: "", gates: { levi: false, jonas: false }, notes: "" });
  const [d, setD] = useState<SignOffDraft>(blank);
  useEffect(() => { setD(blank()); /* a new target starts a clean form */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);
  const emp = target ? byId[target.empId] : null;
  return (
    <Sheet visible={!!target && !!emp} onClose={onClose} title="Sign off work" sub={emp ? `${emp.name} · ${P.name}` : undefined} accent={emp ? emp.accent : C.green}
      footer={<>
        <Btn title="Cancel" onPress={onClose} />
        <Btn kind="green" title="File to ledger" disabled={!d.title.trim()} onPress={() => { commitSignOff(d); onClose(); }} />
      </>}>
      <Field label="What was the work?" hint="required" accent={emp ? emp.accent : C.green} value={d.title} onChangeText={title => setD(x => ({ ...x, title }))} placeholder="e.g. Real-time session model agreed" autoCapitalize="sentences" autoCorrect />
      <Field label="The decision, in one line" accent={emp ? emp.accent : C.green} value={d.decision} onChangeText={decision => setD(x => ({ ...x, decision }))} placeholder="e.g. Postgres + SSE for v1, no WebSocket mesh" autoCapitalize="sentences" autoCorrect />
      <Label style={{ marginBottom: 7 }}>Gates passed</Label>
      <GateCheck on={!!d.gates.levi} label="Crypto / security review — Levi" onPress={() => setD(x => ({ ...x, gates: { ...x.gates, levi: !x.gates.levi } }))} />
      <GateCheck on={!!d.gates.jonas} label="QA — Jonas" onPress={() => setD(x => ({ ...x, gates: { ...x.gates, jonas: !x.gates.jonas } }))} />
      <Text style={{ fontFamily: F.body, fontSize: 11.5, lineHeight: 17, color: C.muted, marginBottom: 14 }}>Leave unticked if the gate genuinely doesn't apply or hasn't run — the ledger records the truth, not the intention.</Text>
      <Field label="Notes (optional)" accent={emp ? emp.accent : C.green} value={d.notes} onChangeText={notes => setD(x => ({ ...x, notes }))} multiline placeholder="Anything future-you needs to know" autoCapitalize="sentences" autoCorrect />
      <EvidenceBox title="Filed as evidence" text={(d.evidence || "").slice(0, 320) + ((d.evidence || "").length > 320 ? "…" : "")} />
    </Sheet>
  );
}

export type CorrectTarget = (CorrectionDraft & { original: string }) | null;

export function CorrectSheet({ target, onClose }: { target: CorrectTarget; onClose: () => void }) {
  const { commitCorrection } = useStore();
  const [c, setC] = useState<CorrectTarget>(target);
  useEffect(() => { setC(target); }, [target]);
  const isRecord = !!c && c.kind === "record";
  return (
    <Sheet visible={!!target && !!c} onClose={onClose} accent={C.violet}
      title={isRecord ? "Correct this record" : "Correct this ledger entry"} sub="The original is kept — corrections are added on top, never overwritten."
      footer={<>
        <Btn title="Cancel" onPress={onClose} />
        <Btn kind="green" title="File correction" disabled={!c || (isRecord && !c.text.trim())} onPress={() => { if (c) { commitCorrection(c); onClose(); } }} />
      </>}>
      {c && <>
        <Field label={isRecord ? "Corrected text" : "Corrected decision"} accent={C.violet} value={c.text} onChangeText={text => setC(x => x && { ...x, text })} multiline autoCapitalize="sentences" autoCorrect style={{ minHeight: isRecord ? 150 : 70 }} />
        {!isRecord && <Field label="Corrected notes" accent={C.violet} value={c.notes || ""} onChangeText={notes => setC(x => x && { ...x, notes })} multiline autoCapitalize="sentences" autoCorrect />}
        <Field label="Why (optional)" accent={C.violet} value={c.note} onChangeText={note => setC(x => x && { ...x, note })} placeholder="e.g. figure was wrong, agreed fix in standup" autoCapitalize="sentences" autoCorrect />
        <EvidenceBox title="Original (kept)" text={(c.original || "—").slice(0, 400)} />
      </>}
    </Sheet>
  );
}
