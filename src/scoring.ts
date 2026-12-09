import type { CansInstrument } from "./cansData";

export type Scores = Record<string, number | undefined>;
export type Context = {
  caregiver?: "yes" | "none";
  placement?: "none" | "residential" | "foster";
  transitionConfirmed?: boolean;
};
export type Source = {
  id: string;
  scores: Scores;
  itemNotes: Record<string, string | undefined>;
};

export const instrumentItems = (instrument: CansInstrument) =>
  instrument.domains.flatMap((domain) => domain.items.map((item) => ({ domain, item })));

export function ageAt(birth: string, date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birth) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || birth > date) return undefined;
  return Number(date.slice(0, 4)) - Number(birth.slice(0, 4)) - Number(date.slice(5) < birth.slice(5));
}

export function applicability(instrument: CansInstrument, scores: Scores, age: number | undefined, context: Context) {
  const pending: string[] = [];
  const older = instrument.id === "cans-5-17";
  const ageRestricted = (id: string) => id === "517-life-independent" || id === "517-med-medication";
  const transition = older && age !== undefined && age >= 16 && age <= 21;
  if (older && age === undefined) pending.push("Età alla valutazione");
  if (!context.caregiver) pending.push("Caregiver identificato");
  if (!context.placement) pending.push("Collocamento");
  const eligible = instrumentItems(instrument).filter(({ domain, item }) =>
    (domain.type !== "transition" || transition) &&
    (!ageRestricted(item.id) || transition),
  );
  const triggered = new Set(eligible.flatMap(({ item }) =>
    item.opensModule && (scores[item.id] ?? 0) > 0 ? [item.opensModule] : [],
  ));
  const applicable = eligible.filter(({ domain, item }) => {
    if (domain.id.endsWith("-caregiver")) return context.caregiver === "yes";
    if (domain.type === "placement") {
      return context.placement === "residential" && item.id.includes("-place-") ||
        context.placement === "foster" && item.id.includes("-current-");
    }
    if (domain.type === "module" && !triggered.has(domain.id)) return false;
    if (item.id.includes("-abuse-")) return scores[item.id.replace(/-abuse-.+$/, "-ace-sexual")] === 1;
    return true;
  });
  if (transition) {
    if (!context.transitionConfirmed) pending.push("Confermare le condizioni del dominio Transizione");
    const independent = scores["517-life-independent"];
    const medication = scores["517-med-medication"];
    if (independent !== undefined && scores["517-tr-independent"] !== undefined && independent !== scores["517-tr-independent"]) {
      pending.push("Allineare Vita indipendente nelle due sezioni");
    }
    if (medication !== undefined && scores["517-tr-medication"] !== undefined && medication !== scores["517-tr-medication"]) {
      pending.push("Allineare Aderenza al farmaco nelle due sezioni");
    }
    if (!triggered.has("517-medical") && !context.transitionConfirmed) pending.push("Confermare Aderenza al farmaco senza modulo Cure mediche");
  }
  const ids = new Set(applicable.map(({ item }) => item.id));
  const undetermined = new Set<string>();
  for (const { domain, item } of instrumentItems(instrument)) {
    if ((!context.caregiver && domain.id.endsWith("-caregiver")) ||
      (!context.placement && domain.type === "placement") ||
      (age === undefined && (domain.type === "transition" || ageRestricted(item.id)))) {
      undetermined.add(item.id);
    } else if (domain.type === "module" && !triggered.has(domain.id) &&
      eligible.some(({ item: gate }) => gate.opensModule === domain.id && scores[gate.id] === undefined)) {
      undetermined.add(item.id);
    } else if (triggered.has(domain.id) && item.id.includes("-abuse-") &&
      scores[item.id.replace(/-abuse-.+$/, "-ace-sexual")] === undefined) {
      undetermined.add(item.id);
    }
  }
  const domains = instrument.domains.flatMap((domain) => {
    const items = domain.items.filter((item) => ids.has(item.id));
    return items.length ? [{ ...domain, items }] : [];
  });
  const completed = applicable.filter(({ item }) => scores[item.id] !== undefined).length;
  const total = applicable.length;
  return { domains, ids, undetermined, pending, completed, total, percentage: total ? Math.floor(completed / total * 100) : 0 };
}

export function sourceEvidence(sources: Source[], itemId: string) {
  const values = sources.flatMap(({ scores }) => scores[itemId] === undefined ? [] : [scores[itemId]]);
  const unique = new Set(values);
  return {
    count: values.length,
    discordant: unique.size > 1,
    proposal: unique.size === 1 ? values[0] : undefined,
    fingerprint: JSON.stringify(sources.map((source) => [source.id, source.scores[itemId] ?? null, source.itemNotes[itemId] ?? ""]).sort(([a], [b]) => String(a).localeCompare(String(b)))),
  };
}

export function completeCoverage(coverage: ReturnType<typeof applicability>) {
  return coverage.total > 0 && coverage.completed === coverage.total && coverage.pending.length === 0;
}

export function compareScore(before: number | undefined, after: number | undefined) {
  return before === undefined || after === undefined ? "Non confrontabile" : after === before ? "Invariato" : after > before ? "Aumentato" : "Diminuito";
}

export function resultCounts(items: ReturnType<typeof instrumentItems>, scores: Scores) {
  const rated = items.flatMap(({ item }) => {
    const value = scores[item.id];
    return value === undefined ? [] : [{ kind: item.kind, value }];
  });
  return {
    answered: rated.length,
    actionable: rated.filter(({ kind, value }) => kind === "need" && value >= 2).length,
    useful: rated.filter(({ kind, value }) => kind === "strength" && value <= 1).length,
    binaryNo: rated.filter(({ kind, value }) => kind === "binary" && value === 0).length,
  };
}
