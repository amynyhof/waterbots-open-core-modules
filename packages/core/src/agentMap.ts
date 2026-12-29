/**
 * THE AGENT MAP (J4). One map, kept in the core. It reads the project record and the place the host names, and says
 * which agents are called, which method applies to each pathway, what to tell the visitor, and the one next step.
 * Wellington leads from it on both sites. It replaces one-off rules, such as Violet's "water always shows".
 *
 * It is worked out from facts: the same record and the same place always give the same answer. It reads no clock,
 * draws no chance and changes nothing it is handed. It does no sums. It gives codes, never words: each agent says
 * things in its own words.
 *
 * When a fact changes, the host runs the map again on the record as it stands. Nothing is kept from before.
 *
 * Design approved by the maintainer on 2026-11-22, with the lobby chat added.
 */
import type { StandardId } from "./standards.js";
import type { Door, TeamLeadPlace } from "./places.js";
// The ".js" lets the built file load in plain Node, such as a host serving an agent's tool through MCP.
import type { Ask } from "./chat";
import { changesSince, type ChangeEntry, type ChangeLog } from "./changes.js";
import { countryClash } from "./country.js";
import { KIND_ASKS, NO_CALCULATOR_YET, TYPE_ASK } from "./projectKinds.js";
import { type AgentId, type KindTicket, type ProjectFacts, type ProjectRecord, type Reading, type WaterSupply, AGENTS, READINGS, DRINKING_WATER_TYPE, NEW_SUPPLY_TYPE, addKindTicket, emptyRecord, kindTicket, projectExists, recordCarbon, recordWaterSupply, waterAsk } from "./record.js";

/** The map's version. A record notes the version it was last mapped with. */
export const AGENT_MAP_VERSION = 4 as const;

/** The four funding pathways, the four standards `core` lists. */
export const PATHWAYS = ["carbon", "vwba", "wqba", "wash-ba"] as const satisfies readonly StandardId[];

// ── The method table ─────────────────────────────────────────────────────────────────────────────────────────────

export type MethodId = "carbon-v2.0" | "carbon-v1.0" | "carbon-transition" | "vwba-d3";

export interface MethodEntry {
  id: MethodId;
  pathway: StandardId;
  /** The calculator agent who runs it. */
  agent: AgentId;
  /** True when only a transitioning project (credited under V1.0) gets it. */
  transitioningOnly: boolean;
  what: string;
  /** Which projects it counts, from their facts. Left out: every project on its pathway. */
  counts?: (facts: ProjectFacts) => WaterSupply | "not set up yet";
}

/** One entry for each carbon method (was V6 and M3), and the water method. */
export const METHODS: readonly MethodEntry[] = [
  {
    id: "carbon-v2.0",
    pathway: "carbon",
    agent: "calvin",
    transitioningOnly: false,
    what: "The carbon method, V2.0: Method 1 for a community water supply or community water treatment, Method 2 for household water treatment.",
    // The one table (`projectKinds.ts`, decided 2026-11-25). A project that already exists is as it was.
    counts: recordCarbon,
  },
  {
    id: "carbon-v1.0",
    pathway: "carbon",
    agent: "calvin",
    transitioningOnly: true,
    what: "The legacy calculator: the carbon method, V1.0, for a project already credited under it.",
    counts: recordCarbon,
  },
  {
    id: "carbon-transition",
    pathway: "carbon",
    agent: "calvin",
    transitioningOnly: true,
    what: "The transition: how a project's credits move from V1.0 to V2.0.",
    counts: recordCarbon,
  },
  {
    id: "vwba-d3",
    pathway: "vwba",
    agent: "violet",
    transitioningOnly: false,
    what: "VWBA 2.0, D-3, the Volume Provided method.",
    // The one table (`projectKinds.ts`, decided 2026-11-25): a new or restored source that gives people water at home.
    // A project that already exists: the supplies the guidebook lists for D-3 by name (ruled 2026-11-24).
    counts: recordWaterSupply,
  },
];

/** The calculator agent for a pathway, or null when no agent covers it yet. */
export function calculatorAgent(pathway: StandardId): AgentId | null {
  return METHODS.find((m) => m.pathway === pathway)?.agent ?? null;
}

/** A transitioning project: already credited under the carbon method's V1.0. */
export function isTransitioning(facts: ProjectFacts): boolean {
  return facts.creditedUnderV1?.value === true;
}

/**
 * The methods that apply to a pathway in play. A transitioning project also gets the legacy calculator. With the
 * project's facts, only the methods that count that kind of project.
 */
function methodsFor(pathway: StandardId, transitioning: boolean, facts?: ProjectFacts): MethodId[] {
  return METHODS.filter(
    (m) => m.pathway === pathway && (transitioning || !m.transitioningOnly) && (facts === undefined || (m.counts?.(facts) ?? "covered") === "covered"),
  ).map((m) => m.id);
}

/** Why a pathway has no method for this project. */
export type NoMethod = "not covered yet" | "not set up yet" | "another kind of project" | "waiting for basic facts";

/** Why no method of a pathway counts this project, or null when one does. A pathway nobody covers gives null too. */
function noMethodFor(pathway: StandardId, facts: ProjectFacts): NoMethod | null {
  const own = METHODS.filter((m) => m.pathway === pathway).map((m) => m.counts?.(facts) ?? "covered");
  const why = own.includes("covered") ? undefined : own[0];
  if (why === undefined || why === "covered") return null;
  return why === "not known" ? "waiting for basic facts" : why;
}

// ── Facts that point to a pathway ────────────────────────────────────────────────────────────────────────────────
// Only the rules this repo can cite. Four more have no source yet (see `docs/proposals/shared-project-record.md`);
// none of them is guessed here. A pathway's reading always wins over these.

interface FactRule {
  pathway: StandardId;
  applies: (facts: ProjectFacts) => boolean;
  source: string;
}

const FACT_RULES: readonly FactRule[] = [
  {
    pathway: "vwba",
    applies: (facts) => recordWaterSupply(facts) === "covered",
    source:
      "VWBA 2.0, Appendix C, Table C-1, pp.37 to 39, and Appendix D, D-3, pp.44 to 46: an activity that gives people " +
      "water to use at home or in a community is counted by the Volume Provided method, D-3.",
  },
  {
    pathway: "carbon",
    applies: (facts) => isTransitioning(facts),
    source: "The fact itself: the project already holds carbon credits under V1.0, as the person reports.",
  },
];

// ── The ruling ───────────────────────────────────────────────────────────────────────────────────────────────────
// THE ELIGIBILITY AGENT ALONE DECIDES THE PATHWAYS AND THE METHOD (the maintainer, 4 Dec). Her check ends in one saved ruling on
// the project record, and everything else only reads it. `ruleOn` is the fixed rule on the facts she collected, never the model,
// and the only caller of it is her check (`addPhoebeResults` in her package). Nothing else here works a pathway or a method out.

/** The version of the rule `ruleOn` applies. A ruling notes the version it was made under. */
export const RULING_VERSION = 1 as const;

/** The project facts the rule reads. A ruling keeps what they said, so a later change to one of them can be seen. */
export const RULED_FACTS = [
  "type", "technology", "technologyClass", "homeUse", "rules", "waterSource", "treatment", "sourceSafe", "outThreeMonths",
  "repairPlanned", "noRepairThreeMonths", "publicPiped", "pipedShownUnsafe", "creditedUnderV1",
] as const;

/** One pathway as she ruled it. */
export interface PathwayRuling {
  inPlay: boolean;
  /**
   * The reading she ruled on, when a reading decided it. A screen shows this one beside the ruling's calculators, never a reading worked
   * out after it (Grok's attack on 117). Left out by rulings saved before core 0.8.5: `rulingReading` gives theirs.
   */
  reading?: Reading;
  /** What put the pathway in play, or kept it out: her reading, a project fact the rule cites, or neither. */
  because: "reading" | "project facts" | "no reading";
  /** The methods that apply, from the method table. Empty when the pathway is out, or when no method counts this project. */
  methods: MethodId[];
  /** Why no method counts this project. Left out when one does. */
  noMethod?: NoMethod;
}

/** HER SAVED RULING: the pathways and the method or methods, the facts she read, and the version of the rule. */
export interface Ruling {
  version: typeof RULING_VERSION;
  /** What each fact the rule reads said when she ruled (`RULED_FACTS`). A fact that was blank is not listed. */
  factsRead: Record<string, string>;
  pathways: Record<StandardId, PathwayRuling>;
  /**
   * The record's revision when she ruled (`ProjectRecord.revision`). It says which changes came after (`rulingAgain`). It belongs to the
   * record the ruling was made on: a ticket does not carry it, and a receiving record stamps its own (`addScreeningTicket`).
   */
  revision?: number;
}

/** What the rule's facts say now, as plain text by name. */
function ruledFacts(facts: ProjectFacts): Record<string, string> {
  const out: Record<string, string> = {};
  for (const key of RULED_FACTS) {
    const fact = (facts as Record<string, unknown>)[key];
    if (fact === undefined) continue;
    const said = typeof fact === "object" && fact !== null ? ("value" in fact ? (fact as { value: unknown }).value : fact) : fact;
    out[key] = typeof said === "object" && said !== null ? JSON.stringify({ label: (said as { label?: unknown }).label, code: (said as { code?: unknown }).code }) : String(said);
  }
  return out;
}

/**
 * THE FIXED RULE, run by her check and by nothing else. For each pathway: in play when she read it as likely or "more to learn", out when
 * she read it as unlikely (the maintainer, 10 Dec; it replaced the rule of 6 Dec, which took "likely" only); with no reading of it, in play when a project fact the rule cites says so (`FACT_RULES`). Then the methods that count this
 * project (`METHODS`), or why none does. The same record always gives the same ruling: no clock, no chance, no model.
 */
export function ruleOn(record: Pick<ProjectRecord, "facts" | "pathways" | "revision">): Ruling {
  const transitioning = isTransitioning(record.facts);
  const pathways = Object.fromEntries(
    PATHWAYS.map((p): [StandardId, PathwayRuling] => {
      const none = noMethodFor(p, record.facts);
      const read = record.pathways[p];
      const pointed = read === undefined && FACT_RULES.some((r) => r.pathway === p && r.applies(record.facts));
      // A CALCULATOR COMES ONLINE ON "LIKELY" OR "MORE TO LEARN" (the maintainer, 10 Dec; replaces the rule of 6 Dec). Only "unlikely" keeps
      // a pathway out of play. A Fixable row reads "more to learn", so the calculator joins while the fix is still to make.
      const inPlay = read !== undefined ? read.reading !== "unlikely" : pointed;
      const because = read !== undefined ? "reading" : pointed ? "project facts" : "no reading";
      return [p, { inPlay, because, ...(read !== undefined ? { reading: read.reading } : {}), methods: inPlay ? methodsFor(p, transitioning, record.facts) : [], ...(none === null ? {} : { noMethod: none }) }];
    }),
  ) as Record<StandardId, PathwayRuling>;
  return { version: RULING_VERSION, factsRead: ruledFacts(record.facts), pathways, revision: record.revision ?? 0 };
}

/**
 * THE READING A SAVED RULING WAS MADE ON, so a screen shows the ruling's calculators beside the reading that put them there, never beside a
 * reading worked out after it. A ruling saved from core 0.8.5 on holds it. One saved before holds none, and keeps its answer (an update never
 * changes a screening): under the rule it was made by, "likely" alone was in play, so in play reads "likely"; kept out on a reading, it reads
 * as her reading reads now, unless that is "likely", which it cannot have been, and then "more to learn". Null when no reading decided it.
 */
export function rulingReading(ruled: PathwayRuling, now: Reading | undefined): Reading | null {
  if (ruled.reading !== undefined) return ruled.reading;
  if (ruled.because !== "reading") return null;
  if (ruled.inPlay) return "likely";
  return now === undefined || now === "likely" ? "more to learn" : now;
}

/** The saved ruling, or null when her check has not ended yet: then there is no pathway and no method. */
export function rulingOf(record: Pick<ProjectRecord, "ruling">): Ruling | null {
  return record.ruling ?? null;
}

/**
 * THE FACTS CHANGED SINCE THIS RULING: true when a fact the rule reads now says something other than what she read. The ruling
 * is kept as it is, never ruled again here (her watching the record is version 2, filed and not built). False with no ruling.
 */
export function rulingFactsChanged(record: RulingRecord): boolean {
  if (record.ruling === undefined || completedRuling(record) !== null) return false;
  const now = ruledFacts(record.facts);
  const then = record.ruling.factsRead;
  return [...new Set([...Object.keys(now), ...Object.keys(then)])].some((k) => now[k] !== then[k]);
}

/** Why she rules once more: which facts her ruling read now say something else, and the changes that did it. */
export interface RulingAgain {
  /** The facts her ruling read that now say something else (`RULED_FACTS`). */
  facts: string[];
  /** The changes made by someone else since she ruled, from the change list. Empty when the site keeps no list: the facts alone say it. */
  changes: ChangeEntry[];
}

/**
 * SHE RULES AGAIN ON HER OWN, ONCE (the maintainer, 5 Dec). At her next turn, after a fact her ruling reads was changed by the person
 * or by another agent, she rules once on the facts as they stand, and says in one line what changed (`changeWords`). Her own write never
 * sets her off: a change made by her check is left out, and a fact changed and changed back is no change. Once she has ruled, the
 * ruling holds the facts as they stand and this is null. It blocks nobody: the map calls her, and the others carry on or wait as they did.
 * Null with no ruling: her first ruling is her job already.
 */
export function rulingAgain(record: RulingRecord, log?: ChangeLog): RulingAgain | null {
  const ruling = record.ruling;
  if (ruling === undefined || completedRuling(record) !== null) return null;
  const now = ruledFacts(record.facts);
  const facts = [...new Set([...Object.keys(now), ...Object.keys(ruling.factsRead)])].filter((k) => now[k] !== ruling.factsRead[k]);
  if (facts.length === 0) return null;
  if (ruling.revision === undefined || log === undefined) return { facts, changes: [] };
  const changes = changesSince(log, ruling.revision, ["her check"]).filter((c) => (RULED_FACTS as readonly string[]).includes(c.fact));
  return changes.length === 0 ? null : { facts, changes };
}

/**
 * HER RULING, WHILE IT HOLDS: the saved ruling, or null while she is due to rule again (`rulingAgain`). The ruling that is waiting for a
 * new one is not the answer any more, so nothing downstream reads it: the pathways are not yet known until she has ruled. Pass the change
 * list when the site keeps one, so a fact her own check wrote does not count as a change.
 */
export function rulingInForce(record: RulingRecord, log?: ChangeLog): Ruling | null {
  return completedRuling(record) ?? (rulingAgain(record, log) === null ? rulingOf(record) : null);
}

/** What the ruling functions read. With the readings, a ruling that was only waiting for a fact can be completed. */
export type RulingRecord = Pick<ProjectRecord, "ruling" | "facts"> & Partial<Pick<ProjectRecord, "pathways" | "revision">>;

/** The facts a ruling can have been waiting for: the water facts, home use, the type that follows from them, and the drinking-water class (the walk of 16 Dec). */
const AWAITED: readonly string[] = ["type", "technologyClass", "homeUse", "rules", "waterSource", "treatment", "sourceSafe", "outThreeMonths", "repairPlanned", "noRepairThreeMonths", "publicPiped", "pipedShownUnsafe"];

/**
 * THE FACT HER RULING WAITED FOR ARRIVES, AND NOBODY HAS TO SEND HER ANOTHER MESSAGE (the free preview's walk of 8 Dec). Her ruling put a pathway in
 * play and said its method was "waiting for basic facts"; then someone, such as the team lead, got that fact. Where every difference is a fact that was
 * BLANK when she ruled, and the fixed rule on her same readings puts the same pathways in play, the ruling is the one completed: only the method is
 * filled in. A fact that CHANGED is not this, and neither is a different answer on any pathway: she rules again, as before. Null otherwise.
 */
function completedRuling(record: RulingRecord): Ruling | null {
  const ruling = record.ruling;
  if (ruling === undefined || record.pathways === undefined) return null;
  if (!PATHWAYS.some((p) => ruling.pathways[p].inPlay && ruling.pathways[p].noMethod === "waiting for basic facts")) return null;
  const now = ruledFacts(record.facts);
  const differs = [...new Set([...Object.keys(now), ...Object.keys(ruling.factsRead)])].filter((k) => now[k] !== ruling.factsRead[k]);
  if (differs.length === 0 || !differs.every((k) => ruling.factsRead[k] === undefined && AWAITED.includes(k))) return null;
  const again = ruleOn({ facts: record.facts, pathways: record.pathways, ...(record.revision === undefined ? {} : { revision: record.revision }) });
  return PATHWAYS.every((p) => again.pathways[p].inPlay === ruling.pathways[p].inPlay) ? again : null;
}

// ── Her ruling crosses with a screening ──────────────────────────────────────────────────────────────────────────────
// A screening carried from the free site to the paid site brings her saved ruling as it is: the pathways, the method or methods, the
// facts she read and the version of the rule (the maintainer, 5 Dec: there is one place the calculation exists). Nothing rules again on
// arrival and nothing is worked out again; the receiving site reads the ruling onto the project record with one call.

const RULING_BECAUSE: readonly PathwayRuling["because"][] = ["reading", "project facts", "no reading"];
const NO_METHODS: readonly NoMethod[] = ["not covered yet", "not set up yet", "another kind of project", "waiting for basic facts"];

function plain(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Reads a ruling out of plain values, as a ticket stores it. Returns a copy that says exactly what was there, or null when
 * it is not a ruling of this rule's version, or any part of it does not hold. It rules nothing.
 */
export function readRuling(value: unknown): Ruling | null {
  if (!plain(value) || value.version !== RULING_VERSION || !plain(value.factsRead) || !plain(value.pathways)) return null;
  const factsRead: Record<string, string> = {};
  for (const [key, said] of Object.entries(value.factsRead)) {
    if (!(RULED_FACTS as readonly string[]).includes(key) || typeof said !== "string") return null;
    factsRead[key] = said;
  }
  const pathways = {} as Record<StandardId, PathwayRuling>;
  for (const p of PATHWAYS) {
    const one = value.pathways[p];
    if (!plain(one) || typeof one.inPlay !== "boolean" || !RULING_BECAUSE.includes(one.because as PathwayRuling["because"]) || !Array.isArray(one.methods)) return null;
    const methods: MethodId[] = [];
    for (const m of one.methods) {
      if (!METHODS.some((entry) => entry.id === m && entry.pathway === p)) return null;
      methods.push(m as MethodId);
    }
    if (one.noMethod !== undefined && !NO_METHODS.includes(one.noMethod as NoMethod)) return null;
    // The reading it was made on: carried as it is when there is one. A ruling saved before core 0.8.5 has none, and still reads.
    if (one.reading !== undefined && !(READINGS as readonly unknown[]).includes(one.reading)) return null;
    pathways[p] = {
      inPlay: one.inPlay,
      because: one.because as PathwayRuling["because"],
      ...(one.reading === undefined ? {} : { reading: one.reading as Reading }),
      methods,
      ...(one.noMethod === undefined ? {} : { noMethod: one.noMethod as NoMethod }),
    };
  }
  if (Object.keys(value.pathways).some((k) => !(PATHWAYS as readonly string[]).includes(k))) return null;
  return { version: RULING_VERSION, factsRead, pathways };
}

/** What a site puts in its screening ticket: the kind facts, and her saved ruling, or `null` when her check had not ended. Plain values. */
export interface ScreeningTicket extends KindTicket {
  ruling: Ruling | null;
}

/**
 * THE SENDING SITE: call this where the screening's ticket is made, on the record after her check (`addPhoebeResults`). It holds the
 * kind facts (`kindTicket`) and the ruling as saved, without its revision. A screening made before her check ended has no ruling, and the ticket
 * says so with `ruling: null`.
 */
export function screeningTicket(record: RulingRecord): ScreeningTicket {
  // A crossing ruling carries no revision: the revision belongs to the record that was ruled on, and the receiving record stamps its own.
  const held = completedRuling(record) ?? record.ruling;
  const { revision: _own, ...crossing } = held ?? ({} as Ruling);
  return { ...kindTicket(record), ruling: held === undefined ? null : structuredClone(crossing as Ruling) };
}

/**
 * What came of the ruling in a ticket. `carried`: it was read onto the record as it was. `none`: the screening carries no ruling (her
 * check had not ended, or the ticket is an older one that never held one); the project has none until her check runs on it.
 * `kept`: the record already had a ruling and it stays. `unreadable`: the ticket holds something that is not a ruling of this rule's
 * version; nothing was written.
 */
export type RulingArrival = "carried" | "none" | "kept" | "unreadable";

/**
 * THE RECEIVING SITE: call this where a screening's ticket is read onto the project record. It adds the kind facts as
 * `addKindTicket` does, and the ruling unchanged. It never rules again; a ruling already on the record stays.
 */
export function addScreeningTicket(record: ProjectRecord, ticket: unknown): { record: ProjectRecord; ruling: RulingArrival } {
  const out = addKindTicket(record, ticket);
  const held = plain(ticket) ? ticket.ruling : undefined;
  if (out.ruling !== undefined) return { record: out, ruling: "kept" };
  if (held === undefined || held === null) return { record: out, ruling: "none" };
  const read = readRuling(held);
  if (read === null) return { record: out, ruling: "unreadable" };
  // The revision belongs to the record that was ruled on. The ruling arrives holding the facts as they are here, so it is stamped here.
  out.ruling = { ...read, revision: out.revision ?? 0 };
  return { record: out, ruling: "carried" };
}

// ── Where the team lead sits, and his hand-off (the console target of 12 Dec; F1.65) ─────────────────────────────────────────────

/**
 * WHERE THE TEAM LEAD SITS. In open chat (the front page's lobby, Home) he is the hero in the center. While a project is being set up, the
 * record form takes the center and he sits in the right rail beside it, on both sites, so a new project starts the same way at both doors:
 * him beside the form, then Phoebe (F1.65). Once it is set up he is in the center again, on the project's Dispatches. On the record page
 * (its Edit) the form comes back with him beside it: `RECORD_FORM_AGENT`. On the free site there are no Dispatches: once the set-up facts are
 * filled he stays in the right rail, and the center shows the saved record with its Edit (the coach's call of 13 Dec, B C3).
 */
export interface TeamLeadSeat {
  seat: "center" | "right rail";
  center: "open chat" | "record form" | "dispatches" | "saved record";
}

/** The agent who sits beside the record form, whenever it shows. */
export const RECORD_FORM_AGENT = "wellington" as const satisfies AgentId;

const OPEN_CHAT_SEAT: TeamLeadSeat = { seat: "center", center: "open chat" };
const NO_STEP: NextStep = { step: "answer questions", doors: [] };

function seatOf(place: TeamLeadPlace, settingUp: boolean): TeamLeadSeat {
  if (place !== "free-site" && place !== "paid-site") return OPEN_CHAT_SEAT;
  if (settingUp) return { seat: "right rail", center: "record form" };
  return place === "free-site" ? { seat: "right rail", center: "saved record" } : { seat: "center", center: "dispatches" };
}

/**
 * THE TEAM LEAD'S HAND-OFF BUTTON (the maintainer, 10 and 12 Dec): it shows with his message whenever the map calls the next agent, his final
 * message included, whatever his words. It is held back only while a fact that agent needs is blank on the record: then `waitingOn` names
 * those facts, and he points to their fields in the form. Core works it out from the record, so a site needs no guard of its own.
 */
export interface HandOn {
  show: boolean;
  /** The agent the button meets, or null. */
  to: AgentId | null;
  /** The blank facts that hold it back, in the form's order. Empty when it shows. */
  waitingOn: GatheredFact[];
}

// ── An agent opened before its task is ready ─────────────────────────────────────────────────────────────────────

/**
 * WHY AN AGENT'S TASK WAITS (the maintainer, 18 Dec 2026: how a free screening works). On the sites the team lead is the host and collects
 * the facts; an agent the person can open says what it does and never starts its task without what it needs, and he guides the person
 * back. This is the one answer to "is this agent's task ready?", from the map: the agent is not called, and the reason is that the record
 * or an earlier agent's part is not there yet. Null when the agent is called, when it works alone (the Agent Commons, where it asks for
 * what it needs itself), and when it is not called for a reason that is an answer about the project and not a wait.
 */
export type TaskWaits =
  /** The project record still needs these facts, in the form's order. */
  | { on: "facts"; facts: GatheredFact[] }
  /** Another agent's part comes first. */
  | { on: "agent"; agent: AgentId };

const WAITING: readonly NotCalled[] = ["waiting for basic facts", "waiting for the agent before", "no pathway in play yet", "pathway not in play yet"];

export function taskWaits(map: AgentMap, agent: AgentId): TaskWaits | null {
  if (map.place !== "free-site" && map.place !== "paid-site") return null;
  const call = map.agents.find((a) => a.agent === agent);
  if (call === undefined || call.called || !WAITING.includes(call.because)) return null;
  if (map.next.step === "gather facts") return { on: "facts", facts: [...map.next.facts] };
  if (map.next.step === "call" && map.next.agent !== agent) return { on: "agent", agent: map.next.agent };
  return null;
}

/** A wait as it came over a request, or null: only core's own shape, with facts and agents it knows. A site reads the body with this. */
export function readTaskWaits(value: unknown): TaskWaits | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as { on?: unknown; facts?: unknown; agent?: unknown };
  if (v.on === "agent") {
    const agent = AGENTS.find((a) => a === v.agent);
    return agent === undefined ? null : { on: "agent", agent };
  }
  if (v.on !== "facts" || !Array.isArray(v.facts)) return null;
  const known: readonly GatheredFact[] = ["type", "waterSource", "treatment", "technology", "homeUse", "sourceSafe"];
  const facts = known.filter((f) => (v.facts as unknown[]).includes(f));
  return facts.length === 0 ? null : { on: "facts", facts };
}

/** The hand-off from the map's one next step. */
export function handOnFrom(next: NextStep): HandOn {
  if (next.step === "call") return { show: true, to: next.agent, waitingOn: [] };
  if (next.step === "gather facts") return { show: false, to: null, waitingOn: [...next.facts] };
  return { show: false, to: null, waitingOn: [] };
}

// ── The basic facts ──────────────────────────────────────────────────────────────────────────────────────────────

/** The facts the team lead gathers before the eligibility agent reads the pathways. */
export const BASIC_FACTS = ["type", "waterSource", "treatment"] as const;
/** "technology" is only for a project that already exists and never had one. */
export type BasicFact = (typeof BASIC_FACTS)[number] | "technology";
/** A fact the team lead may be asked to gather: a basic fact, or the one thing a pathway in play still needs. */
export type GatheredFact = BasicFact | "homeUse" | "sourceSafe" | RecordBasic;

/** The record's own basics he gathers on every project, whichever way in (the maintainer's ruling of 25 Dec, F1.120). */
export type RecordBasic = "name" | "does" | "population";
/**
 * A DECENT DESCRIPTION says what the project does, for whom or where, so a word or two ("boreholes") is not one yet. Core counts the words,
 * never judges them: four or more (F1.120). He asks for a sentence more while it is shorter.
 */
export const DESCRIPTION_MIN_WORDS = 4;
export function decentDescription(text: string | undefined): boolean {
  return (text ?? "").trim().split(/\s+/).filter((w) => /\p{L}|\p{N}/u.test(w)).length >= DESCRIPTION_MIN_WORDS;
}
/** The record's basics still blank or thin, in the form's order: the name, a decent description, people served (F1.120). */
export function recordBasicsNeeded(record: ProjectRecord): RecordBasic[] {
  const { facts } = record;
  const out: RecordBasic[] = [];
  if (facts.name === undefined || facts.name.trim() === "") out.push("name");
  if (!decentDescription(facts.does?.value)) out.push("does");
  // A count with no unit is not the people served yet (the builder's walks of 29 Dec, F1.164): the basics need both.
  if (facts.population?.value.served === undefined || facts.population.value.mode === undefined) out.push("population");
  return out;
}

/**
 * WHAT THE PROJECT RECORD NEEDS BEFORE THE HAND-OVER, in the form's order (the maintainer's ruling of 12 Dec: facts come in through the
 * form). The type is never picked: core works it out from the water source, the treatment and whether people use the water
 * (`workOutType`), so while it is blank these three are what the form still needs. Once they are given the project goes on, with the
 * type core worked out, or with none where these facts give none. A type already on the record (a project from before the form) keeps the
 * old rule: the source and the treatment follow only for a drinking-water type or a new or alternative supply. A project that already
 * exists is asked for its technology only when it has none. Nobody writes these but the person, in the form; the team lead only points to
 * the field.
 */
export function handOverFacts(record: ProjectRecord): GatheredFact[] {
  return [...recordBasicsNeeded(record), ...typeFacts(record)];
}
function typeFacts(record: ProjectRecord): GatheredFact[] {
  const { facts } = record;
  if (projectExists(record)) return facts.technology === undefined ? ["technology"] : [];
  const type = facts.type?.value;
  if (type === undefined) return (["waterSource", "treatment", "homeUse"] as const).filter((f) => facts[f] === undefined);
  const supply = type === DRINKING_WATER_TYPE || type === NEW_SUPPLY_TYPE;
  if (!supply || facts.technology?.code === "other") return [];
  return (["waterSource", "treatment"] as const).filter((f) => facts[f] === undefined);
}

// ── What the map gives back ──────────────────────────────────────────────────────────────────────────────────────

export interface MapInput {
  place: TeamLeadPlace;
  /** The site's record. In the Agent Commons, the agent's temporary record, if it keeps one. Ignored in the lobby chat. */
  record?: ProjectRecord;
  /**
   * The pathways this site reads. The map asks only about these: a site that reads two never waits for a reading of
   * the other two. Left out, all four.
   */
  reads?: readonly StandardId[];
  /** Agent Commons and MCP: the agent the user opened. */
  opened?: AgentId;
  /** The agents the user has already met. */
  met?: readonly AgentId[];
  /**
   * Paid site: the project is saved, so the user is familiar and nobody is introduced again. The walk is over, so no
   * agent waits for another: a saved project's calculators stay open.
   */
  saved?: boolean;
  /** The agents this site has. One it does not have is never called and nobody waits for it. Left out, all five. */
  crew?: readonly AgentId[];
  /** The project's change list, when the site keeps one (`changes.ts`). With it, she rules again only for a change someone else made. */
  changes?: ChangeLog;
}

/** Why an agent is not called. */
export type NotCalled =
  | "not at this place"
  | "waiting for the agent before"
  | "waiting for basic facts"
  | "every pathway has a reading"
  | "no pathway in play yet"
  | "pathway not in play yet"
  | "pathway unlikely"
  | "no pathway forward"
  /** In play, and the agent's method does not count this kind of project yet. */
  | "not covered yet"
  /** In play, and WaterBots has not built this type of project for the agent's method. */
  | "not set up yet"
  /** In play, and the agent's method is not for this kind of project. */
  | "another kind of project";

export type AgentCall = { agent: AgentId; called: true; introduce: boolean } | { agent: AgentId; called: false; because: NotCalled };

/**
 * What a visitor reads for a calculator agent that is in play and has no figure here (2026-11-26): the one sentence the
 * agent's own desk shows (the maintainer's words, 2026-11-25), so the crew list and the desk give the same answer.
 * Null for every other reason: those are steps of the walk, not an answer about the project.
 */
export function noFigureWords(because: NotCalled): string | null {
  return because === "not covered yet" || because === "not set up yet" || because === "another kind of project" ? NO_CALCULATOR_YET : null;
}

/** The steps of a project's walk, in order. Calvin and Violet share the last, and neither waits for the other. */
export const STEPS = [
  { id: "eligibility", name: "Eligibility", agents: ["phoebe"] },
  { id: "partners", name: "Partners", agents: ["bridget"] },
  { id: "quantify", name: "Quantify", agents: ["calvin", "violet"] },
] as const satisfies readonly { id: string; name: string; agents: readonly AgentId[] }[];
export type StepId = (typeof STEPS)[number]["id"];

/** One step of this project's walk: its number, how many steps the project has, and the agents who work it. */
export interface Step {
  id: StepId;
  name: string;
  number: number;
  of: number;
  agents: AgentId[];
}

export interface PathwayPlan {
  pathway: StandardId;
  /** The eligibility reading, or null when there is none yet. */
  reading: Reading | null;
  inPlay: boolean;
  /** In play while some information is missing. */
  moreToLearn: boolean;
  /** What put the pathway in play, or kept it out. */
  because: "reading" | "project facts" | "no reading" | "opened by the user";
  /** The pathway's calculator agent, or null when none covers it yet, or none counts this kind of project. */
  agent: AgentId | null;
  /** The methods that apply. Empty when the pathway is not in play, or when no method counts this project. */
  methods: MethodId[];
  /** Why no method counts this project. Left out when one does, and when nobody covers the pathway. */
  noMethod?: NoMethod;
}

/** An unlikely pathway: what the visitor is told. The words come from the reading. */
export interface TellVisitor {
  pathway: StandardId;
  reason: string;
  wouldChange: string;
  /** The agent the visitor may still open in the Agent Commons. */
  inAgentCommons: AgentId | null;
}

export type NextStep =
  /**
   * Lobby chat: Wellington answers the visitor's questions as helpfully and truthfully as he can, from what he has
   * sources for. He points to one of `doors` only when that helps the visitor; he judges when.
   */
  | { step: "answer questions"; doors: Door[] }
  | { step: "choose an agent" }
  | { step: "work alone"; agent: AgentId }
  | { step: "gather facts"; facts: GatheredFact[] }
  | { step: "call"; agent: AgentId }
  | { step: "point to the WaterBots team" }
  | { step: "report or sign-up" };

export interface AgentMap {
  mapVersion: typeof AGENT_MAP_VERSION;
  place: TeamLeadPlace;
  /** Every agent, in the same order each time, called or not. */
  agents: AgentCall[];
  /** The steps this project has on this site, in order. Empty where one agent works alone, and in the lobby chat. */
  steps: Step[];
  pathways: PathwayPlan[];
  /** True when a fact her ruling rests on has changed since she ruled. The ruling stays as it was (`rulingFactsChanged`). */
  rulingFactsChanged: boolean;
  /** Set when she rules once more on her own at her next turn (`rulingAgain`); she is called, and the others are not stopped. Null otherwise. */
  rulingAgain: RulingAgain | null;
  tellVisitor: TellVisitor[];
  /** The one next step, for Wellington on the sites, or for the one agent working alone. */
  next: NextStep;
  /** Where the team lead sits on this screen, and what the center holds (the console target of 12 Dec, "Agent orchestration"). */
  teamLead: TeamLeadSeat;
  /** Whether his "Meet …" button shows with his message, to whom, and the blank facts that hold it back (`handOnFrom`). */
  handOn: HandOn;
  /**
   * The one small question to ask now, when the next step is to gather a fact that says how the project is counted. The
   * agent words it, and asks about that fact only. Null otherwise.
   */
  ask: Ask | null;
}

/** The question for the first fact to gather that has one. A technology has none of its own here. */
function askOf(next: NextStep): Ask | null {
  const fact = next.step === "gather facts" ? next.facts[0] : undefined;
  if (fact === "type") return TYPE_ASK;
  return fact === "waterSource" || fact === "treatment" || fact === "homeUse" || fact === "sourceSafe" ? KIND_ASKS[fact] : null;
}

/** An agent's step on this project's walk, or null when it has none (Wellington, who leads them all). */
export function stepOf(map: AgentMap, agent: AgentId): Step | null {
  return map.steps.find((x) => x.agents.includes(agent)) ?? null;
}

// ── The map ──────────────────────────────────────────────────────────────────────────────────────────────────────

/** The doors Wellington may point to from the lobby chat. */
const LOBBY_DOORS: Door[] = ["free-site", "paid-site", "agent-commons"];

/**
 * THE ONE ANSWER TO "WHICH CALCULATOR AGENTS JOIN THIS PROJECT" (the walk of 6 Dec, 5c): from her saved ruling only. A calculator agent joins when a
 * pathway her ruling puts in play names it (`PathwayPlan.agent`) and the reading is not unlikely. With no ruling, or while she is due to rule again,
 * nobody joins. A site fills its left rail and its crew from `joiningCalculators(map.pathways)`, or from the Quantify step of `map.steps`, which is the same
 * answer, and never from the project's type, a kind field or a reading on its own.
 */
export function joiningCalculators(pathways: readonly Pick<PathwayPlan, "inPlay" | "agent" | "reading">[]): AgentId[] {
  const out: AgentId[] = [];
  for (const p of pathways) if (p.inPlay && p.agent !== null && p.reading !== "unlikely" && !out.includes(p.agent)) out.push(p.agent);
  return out;
}

/** Reads the record and the place, and says who is called, which method applies and what comes next. */
export function agentMap(input: MapInput): AgentMap {
  if (input.place === "lobby-chat") return lobbyChat(input);
  if (input.place === "home") return signedInHome(input);
  if (input.place === "agent-commons" || input.place === "mcp") return alone(input, input.place);
  return site(input, input.place);
}

function notHere(agent: AgentId): AgentCall {
  return { agent, called: false, because: "not at this place" };
}

/**
 * Lobby chat: only Wellington, no record, nothing calculated. He answers questions, and points to a door only when
 * that helps the visitor.
 */
function lobbyChat(input: MapInput): AgentMap {
  const met = input.met ?? [];
  return {
    mapVersion: AGENT_MAP_VERSION,
    place: "lobby-chat",
    agents: AGENTS.map((a) => (a === "wellington" ? { agent: a, called: true, introduce: !met.includes(a) } : notHere(a))),
    steps: [],
    pathways: [],
    rulingFactsChanged: false,
    rulingAgain: null,
    tellVisitor: [],
    next: { step: "answer questions", doors: [...LOBBY_DOORS] },
    teamLead: OPEN_CHAT_SEAT,
    handOn: handOnFrom(NO_STEP),
    ask: null,
  };
}

/**
 * The signed-in Home: only Wellington, no record, nothing calculated, nothing saved. He directs and answers questions, and sends the
 * person into a project to act. There is no door to point to.
 */
function signedInHome(input: MapInput): AgentMap {
  const met = input.met ?? [];
  return {
    mapVersion: AGENT_MAP_VERSION,
    place: "home",
    agents: AGENTS.map((a) => (a === "wellington" ? { agent: a, called: true, introduce: !met.includes(a) } : notHere(a))),
    steps: [],
    pathways: [],
    rulingFactsChanged: false,
    rulingAgain: null,
    tellVisitor: [],
    next: { step: "answer questions", doors: [] },
    teamLead: OPEN_CHAT_SEAT,
    handOn: handOnFrom(NO_STEP),
    ask: null,
  };
}

/** Agent Commons and MCP: the one agent the user opened works alone. Nothing is hidden by a reading. */
function alone(input: MapInput, place: "agent-commons" | "mcp"): AgentMap {
  // There is no Wellington at MCP: the user's own AI calls one agent's tool.
  const opened = input.opened === "wellington" && place === "mcp" ? undefined : input.opened;
  const record = input.record ?? emptyRecord();
  // The user chose the agent, so its pathway is in play; the methods are only what a saved ruling says, none without one.
  const pathways: PathwayPlan[] = PATHWAYS.filter((p) => opened !== undefined && calculatorAgent(p) === opened).map((p) => {
    const reading = record.pathways[p]?.reading ?? null;
    return {
      pathway: p,
      reading,
      inPlay: true,
      moreToLearn: reading === "more to learn",
      because: "opened by the user",
      agent: opened ?? null,
      methods: rulingInForce(record)?.pathways[p].methods ?? [],
    };
  });
  return {
    mapVersion: AGENT_MAP_VERSION,
    place,
    // In the Agent Commons an agent introduces itself; a tool called through MCP does not.
    agents: AGENTS.map((a) => (a === opened ? { agent: a, called: true, introduce: place === "agent-commons" } : notHere(a))),
    steps: [],
    pathways,
    rulingFactsChanged: rulingFactsChanged(record),
    rulingAgain: null,
    tellVisitor: [],
    next: opened === undefined ? { step: "choose an agent" } : { step: "work alone", agent: opened },
    teamLead: OPEN_CHAT_SEAT,
    handOn: handOnFrom(NO_STEP),
    ask: null,
  };
}

// ── The states of a site's map, by name ──────────────────────────────────────────────────────────────────────────

/** UNRULED: every pathway the site reads has a reading, her ruling is not saved, and she is not due to rule again. Her check has not ended. */
function isUnruled(record: Pick<ProjectRecord, "pathways" | "ruling">, reads: readonly StandardId[], again: RulingAgain | null): boolean {
  return reads.length > 0 && reads.every((p) => record.pathways[p] !== undefined) && record.ruling === undefined && again === null;
}

/** PENDING: the ruling is not the answer yet, because she is due to rule again or has not ruled. No pathway is in play and no calculator joins. */
function isPending(again: RulingAgain | null, unruled: boolean): boolean {
  return again !== null || unruled;
}

/** Free site and Paid site: Wellington leads, and the facts say who else is called. */
function site(input: MapInput, place: "free-site" | "paid-site"): AgentMap {
  const record = input.record ?? emptyRecord();
  const met = input.met ?? [];
  const reads = PATHWAYS.filter((p) => input.reads === undefined || input.reads.includes(p));

  // EVERYTHING HERE IS READ FROM HER SAVED RULING. With none, no pathway is in play and there is no method. While she is due to rule
  // again, the saved ruling is not the answer: the pathways are not yet known, and nothing downstream runs on the old one.
  const again = rulingAgain(record, input.changes);
  // EVERY PATHWAY HAS A READING BUT HER RULING IS NOT SAVED (the walk of 6 Dec, 5c): her check has not ended, because it ends in the ruling.
  // This is not "no pathway forward": nothing is in play yet, and she is called to finish. Without this a record with readings and no ruling
  // read as a project with nowhere to go, and the next step never reached the person.
  const unruled = isUnruled(record, reads, again);
  const pending = isPending(again, unruled);
  const pathways: PathwayPlan[] = reads.map((p) => {
    const ruled = pending ? undefined : rulingInForce(record, input.changes)?.pathways[p];
    const none = ruled?.noMethod ?? null;
    // While the facts do not say yet, the agent is still ahead. Once they say it does not count, there is none.
    const agent = none === null || none === "waiting for basic facts" ? calculatorAgent(p) : null;
    // ONE RULING ON THE SCREEN (Grok's attack on 117): with a ruling in force, the reading shown is the one it was made on, so the
    // calculators and the reading beside them never disagree. Before it, the reading is hers as it stands.
    const reading = ruled !== undefined ? rulingReading(ruled, record.pathways[p]?.reading) : (record.pathways[p]?.reading ?? null);
    const inPlay = ruled?.inPlay ?? false;
    const because = ruled?.because ?? "no reading";
    return {
      pathway: p,
      reading,
      inPlay,
      moreToLearn: because === "project facts" ? inPlay : reading === "more to learn",
      because,
      agent,
      methods: ruled?.methods ?? [],
      ...(none === null ? {} : { noMethod: none }),
    };
  });

  const missing = handOverFacts(record);
  // HER READINGS, OR HER RULING ON THEM (the walk of 15 Dec, finding 34): a ruling that crossed from the free site holds every reading it was
  // made on, so a saved project whose readings did not cross still has every pathway read.
  const held = record.ruling === undefined ? null : rulingInForce(record, input.changes);
  const everyRead = reads.length > 0 && reads.every((p) => record.pathways[p] !== undefined || (held?.pathways[p] !== undefined && held.pathways[p].because !== "no reading"));
  const anyInPlay = pathways.some((p) => p.inPlay);
  // NO PATHWAY FORWARD: her check is done and every pathway reads unlikely. Under the rule of 10 Dec that is the only way nothing is in play
  // once every pathway has a reading. A ruling saved before then can hold a "more to learn" pathway out of play: that is not "no pathway
  // forward", and it goes on to the report and sign-up like any project with nothing left to call.
  const nothingInPlay = everyRead && !pending && !anyInPlay;
  const noPathwayForward = nothingInPlay && pathways.every((p) => p.reading === "unlikely");

  const introduce = (a: AgentId): boolean => !(place === "paid-site" && input.saved === true) && !met.includes(a);

  // A LATER AGENT IS CALLED ONLY WHEN THE AGENT BEFORE IT HAS FINISHED (ruled 2026-11-24). Phoebe has finished when every
  // pathway the site reads has a reading, unless the record says she is still at work. Bridget has finished when the
  // record says so. On a saved project the walk is over, so nobody waits.
  const here = (a: AgentId): boolean => input.crew === undefined || input.crew.includes(a);
  const walking = !(place === "paid-site" && input.saved === true);
  const phoebeDone = everyRead && record.agents.phoebe?.done !== false && !pending;
  const finished = (a: "phoebe" | "bridget"): boolean => !walking || !here(a) || (a === "phoebe" ? phoebeDone : partFinished(record, "bridget"));

  const call = (agent: AgentId): AgentCall => {
    const yes = (): AgentCall => ({ agent, called: true, introduce: introduce(agent) });
    const no = (because: NotCalled): AgentCall => ({ agent, called: false, because });
    if (agent === "wellington") return yes();
    if (!here(agent)) return no("not at this place");
    if (agent === "phoebe") {
      if (missing.length > 0) return no("waiting for basic facts");
      // ONE ANSWER (the walk of 15 Dec, finding 34): her part finished (her saved ruling in force, or her done mark) is not called again, even
      // where her ruling left a pathway the saved project reads without a reading.
      if (!pending && partFinished(record, "phoebe")) return no("every pathway has a reading");
      return everyRead && !pending && (!walking || phoebeDone) ? no("every pathway has a reading") : yes();
    }
    if (noPathwayForward && finished("phoebe")) return no("no pathway forward");
    if (agent === "bridget") return !anyInPlay ? no("no pathway in play yet") : finished("phoebe") ? yes() : no("waiting for the agent before");
    const own = pathways.filter((p) => calculatorAgent(p.pathway) === agent);
    const none = own.find((p) => p.inPlay)?.noMethod;
    // A BLANK FACT DOES NOT KEEP A CALCULATOR OUT (the maintainer's ruling of 10 Dec, restated after the walks of 11 Dec). On "likely" or
    // "more to learn" it joins, is called and opens ready to use; the fact still blank shows blank on its page, and it asks for it. Only a
    // method that does not count this kind of project ("not covered yet", "not set up yet", "another kind of project") keeps it from being called.
    if (none !== undefined && none !== "waiting for basic facts") return no(none);
    if (own.some((p) => p.inPlay)) return finished("phoebe") && finished("bridget") ? yes() : no("waiting for the agent before");
    return own.some((p) => p.reading === "unlikely") ? no("pathway unlikely") : no("pathway not in play yet");
  };
  const agents = AGENTS.map(call);

  // THE STEPS THIS PROJECT HAS. A step with nobody to work it is not one of them: a site without the agent, a project with
  // no pathway forward, or a pathway read as unlikely.
  const works = (a: AgentId): boolean => {
    if (!here(a)) return false;
    if (a === "phoebe") return true;
    if (nothingInPlay && finished("phoebe")) return false;
    // A CALCULATOR JOINS ONLY ON HER SAVED RULING (the walk of 6 Dec, 5c): a pathway the ruling puts in play, with an agent that counts it.
    // Before her ruling, or while she is due to rule again, no calculator is part of the project, whatever a reading or the type says.
    return a === "bridget" || joiningCalculators(pathways).includes(a);
  };
  const open = STEPS.map((x) => ({ ...x, agents: x.agents.filter(works) })).filter((x) => x.agents.length > 0);
  const steps: Step[] = open.map((x, i) => ({ id: x.id, name: x.name, number: i + 1, of: open.length, agents: [...x.agents] }));

  const tellVisitor: TellVisitor[] = reads.flatMap((p) => {
    const read = record.pathways[p];
    return pathways.find((x) => x.pathway === p)?.reading === "unlikely" && read !== undefined
      ? [{ pathway: p, reason: read.reason, wouldChange: read.wouldChange, inAgentCommons: calculatorAgent(p) }]
      : [];
  });

  const isCalled = (a: AgentId): boolean => agents.some((c) => c.agent === a && c.called);
  // A NEW OR ALTERNATIVE SUPPLY IS ASKED FIRST whether people use the water for household needs, wherever they collect it (ruled 2026-11-24; widened 6 Dec to the guidebook's scope, D-3, p.45). Asked once the water
  // pathway is in play, so nobody is asked for nothing.
  // The same for whether the water at the source is safe, when that is what decides whether Violet can count the project (7 Dec 2026): a fact that decides a method is asked when it is blank.
  const deciding = here("violet") && pathways.some((p) => p.pathway === "vwba" && p.inPlay) ? waterAsk(record.facts) : null;
  // WHILE THE COUNTRY AND THE PIN DISAGREE, THE PIN IS THE NEXT STEP (the maintainer's walk of 25 Dec, F1.119): he asks which is right, and his
  // button goes to the map where the pin sits, never on to a calculator. Moving the pin, or changing the country on the record, settles it.
  const clashed = countryClash(record) !== null && isCalled("bridget");
  const nextAgent = clashed ? "bridget" : (["bridget", "calvin", "violet"] as const).find((a) => isCalled(a) && !partFinished(record, a));
  const next: NextStep =
    missing.length > 0
      ? { step: "gather facts", facts: missing }
      : isCalled("phoebe")
        ? { step: "call", agent: "phoebe" }
        : noPathwayForward
          ? { step: "point to the WaterBots team" }
          : deciding !== null
            ? { step: "gather facts", facts: [deciding] }
            : nextAgent !== undefined
              ? { step: "call", agent: nextAgent }
              : { step: "report or sign-up" };

  return { mapVersion: AGENT_MAP_VERSION, place, agents, steps, pathways, rulingFactsChanged: rulingFactsChanged(record), rulingAgain: again, tellVisitor, next, teamLead: seatOf(place, missing.length > 0), handOn: handOnFrom(next), ask: askOf(next) };
}

// ── Is this agent's part finished? One answer, from the record (the walk of 15 Dec, findings 34 and 35) ───────────────────────

/** Where an agent's part stands, read from the record itself. */
export type PartState = "not started" | "partly filled" | "finished";

/**
 * THE JOB A PART IS FOR (the maintainer's ruling of 16 Dec: "They just need to know what job they're on"). An agent finishes a job, not its whole
 * role. The screening is the one job built; the jobs to come (on the paid site: watching the record for new information, raising a dispatch) are
 * filed in the plan (F1.79) and are added here, so no caller changes.
 */
export const AGENT_JOBS = ["screening"] as const;
export type AgentJob = (typeof AGENT_JOBS)[number];

/**
 * WHERE AN AGENT'S PART STANDS, WORKED OUT FROM THE RECORD ITSELF (the walk of 15 Dec, findings 34 and 35): her readings and ruling, each tool's
 * values and the place, so it cannot disagree with the page. A `done` mark counts only where the record supports it (`finishSupported`; the
 * attack on 125, 16 Dec): a mark alone never makes a part finished. The landing, the hand-off, the journey's steps, the worksheet's
 * "finished" line and each agent's first message all read this one call.
 *
 * - Phoebe: finished when her ruling is in force and reads every pathway, and no fact it rests on has changed since. Her mark alone is not enough.
 * - Bridget: finished when the project has its basin, or she marked her part done and the place is set.
 * - Calvin and Violet: finished when their figure can show: their result is on the record, or their own pack from the screening is complete,
 *   or they marked their part done and her ruling in force calls them; and no fact they rest on has changed since.
 * - Wellington: finished when the set-up facts are in.
 *
 * It answers for one job, named by `job`: the screening, the only job built. A `done` mark on the record is the screening job's.
 */
export function partState(record: ProjectRecord, agent: AgentId, job: AgentJob = "screening"): PartState {
  void job; // One job is built: every answer below is the screening's.
  const part = record.agents[agent];
  const changed = part?.factsChanged === true;
  const pack = (record.packs ?? []).find((p) => p.key === agent);
  const touched = part !== undefined && (part.done !== undefined || part.inputs !== undefined || part.estimate !== undefined || (part.questionsAsked ?? 0) > 0);
  switch (agent) {
    case "wellington":
      return handOverFacts(record).length === 0 ? "finished" : Object.keys(record.facts).length > 0 ? "partly filled" : "not started";
    case "phoebe": {
      // A saved ruling in force that read every pathway (one with a pathway it never read is not the end of her check). Her mark alone is not.
      if (!changed && part?.done !== false && finishSupported(record, "phoebe")) return "finished";
      const rows = Object.values(record.eligibility ?? {}).some((s) => Object.keys(s.rows).length > 0);
      return touched || rows || Object.keys(record.pathways).length > 0 || record.ruling !== undefined ? "partly filled" : "not started";
    }
    case "bridget":
      return record.place.basin !== undefined || (part?.done === true && finishSupported(record, "bridget")) ? "finished" : touched ? "partly filled" : "not started";
    case "calvin":
    case "violet":
      if (!changed && ((part?.done === true && finishSupported(record, agent)) || part?.estimate !== undefined || pack?.status === "complete")) return "finished";
      return touched || pack !== undefined ? "partly filled" : "not started";
  }
}

/**
 * WHAT THE RECORD MUST HOLD FOR AN AGENT'S SCREENING JOB TO COUNT AS FINISHED ON A `done` MARK (the attack on 125, 16 Dec, finding 1). The same
 * rule for a mark set on this site and for one a seal carried in, so a hand-made mark with nothing behind it never makes a part finished.
 *
 * - Phoebe: a ruling in force that reads every pathway.
 * - Bridget: the place is set (its basin, its country or the person's words for it).
 * - Calvin and Violet: her ruling in force calls them: a pathway they count reads likely or "more to learn", in play, with a method or one
 *   waiting for basic facts. A seal also needs their own pack to have crossed (`readSeal`).
 * - Wellington: the set-up facts are in.
 */
export function finishSupported(record: ProjectRecord, agent: AgentId): boolean {
  switch (agent) {
    case "wellington":
      return handOverFacts(record).length === 0;
    case "phoebe": {
      const ruled = record.ruling === undefined ? null : rulingInForce(record);
      return ruled !== null && Object.values(ruled.pathways).every((x) => x.because !== "no reading");
    }
    case "bridget":
      return record.place.basin !== undefined || record.place.country !== undefined || record.place.words !== undefined;
    case "calvin":
    case "violet":
      return rulingCalls(record, agent);
  }
}

/** True when her ruling in force calls this calculator: a pathway it counts for is in play and reads likely or "more to learn". */
function rulingCalls(record: ProjectRecord, agent: AgentId): boolean {
  const ruled = record.ruling === undefined ? null : rulingInForce(record);
  if (ruled === null) return false;
  return PATHWAYS.some((p) => {
    const r = ruled.pathways[p];
    if (calculatorAgent(p) !== agent || !r.inPlay || (r.noMethod !== undefined && r.noMethod !== "waiting for basic facts")) return false;
    const reading = rulingReading(r, record.pathways[p]?.reading);
    return reading === "likely" || reading === "more to learn";
  });
}

/** True when the agent's part in the job is finished (`partState`); the screening unless named. */
export function partFinished(record: ProjectRecord, agent: AgentId, job: AgentJob = "screening"): boolean {
  return partState(record, agent, job) === "finished";
}
