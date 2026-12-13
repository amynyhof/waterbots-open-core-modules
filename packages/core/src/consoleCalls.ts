/**
 * THE CONSOLE'S CALLS, one answer each for both sites (round 1, second half: what the two sites asked of core). Each reads only the record and
 * the map the site already has, and never reads or writes anything itself (A's risk 6).
 *
 * - `landingFor`: where a project opens (A 7.13).
 * - `teamLeadMode`: is the team lead setting the project up, or in an open chat (B C3).
 * - `handOffFor`: the hand-off button: the agent, the place and the label, or nothing while a needed fact is blank (A 7.12, B C7).
 * - `crewShown` and `journeySteps`: the crew and the six phases, later agents included, an agent once shown staying shown (A 7.10, 7.11).
 * - `calculatorsShown`: each calculator shown, closed with core's words, or "no calculator yet" (B C7).
 * - `turnButtons`: the buttons under a turn: the next agent, or Save and Export at the end (B C7).
 */
import { noFigureWords, stepOf, type AgentCall, type AgentMap, type NotCalled } from "./agentMap.js";
import { CONSOLE_STEPS, CLOSED_CALCULATOR_WORDS, JOURNEY_WORDS, handoffLabel, notCalledLine, type ConsoleStep } from "./consoleWords.js";
import { CREW, type CrewDoor, type CrewLevel } from "./crew.js";
import type { ToolPageId } from "./ConsoleFrame.js";
import { factText, type AgentId, type FactKey, type ProjectRecord } from "./record.js";

/** Each live agent's place: the page its hand-off opens. The team lead's is the record form. */
export const DESK_PLACES = {
  wellington: "record",
  phoebe: "eligibility-check",
  bridget: "basin-map",
  calvin: "carbon-calculator",
  violet: "water-benefits-calculator",
} as const satisfies Record<AgentId, ToolPageId>;

/** An agent's name, from the crew list. */
export function crewName(id: string): string {
  return CREW.find((s) => s.id === id)?.name ?? id;
}

// ── Where a project opens (A 7.13) ───────────────────────────────────────────────────────────────────────────────

export interface Landing {
  /** What the center holds. */
  center: AgentMap["teamLead"]["center"];
  /** Where the team lead sits. */
  seat: AgentMap["teamLead"]["seat"];
}

/**
 * WHERE A PROJECT OPENS. A new project opens on the record form, with the team lead beside it. On the paid site a project that has just crossed
 * from the free site opens on its Dispatches (picture 8). Otherwise it opens where the map seats the team lead (\`map.teamLead\`). Build the map
 * with \`saved: true\` for a saved project.
 */
export function landingFor(_record: ProjectRecord, map: AgentMap, options: { justSaved?: boolean; isNew?: boolean } = {}): Landing {
  if (options.isNew === true) return { center: "record form", seat: "right rail" };
  if (options.justSaved === true && map.place === "paid-site") return { center: "dispatches", seat: "center" };
  return { center: map.teamLead.center, seat: map.teamLead.seat };
}

/** THE TEAM LEAD'S MODE: "project set-up" while the record form is in the center, "open chat" otherwise (B C3). */
export function teamLeadMode(map: AgentMap): "project set-up" | "open chat" {
  return map.teamLead.center === "record form" ? "project set-up" : "open chat";
}

// ── The hand-off (A 7.12, B C7) ──────────────────────────────────────────────────────────────────────────────────

export interface HandOff {
  agent: AgentId;
  /** The page the button opens. */
  place: ToolPageId;
  /** "Step 2: Partners. Meet Bridget & Ally" during a screening; "Open …" on a saved project. */
  label: string;
}

/** What the agent's turn said, as far as the hand-off reads it: the fact the turn asks about, if any (B C2: a core fact name). */
export interface TurnAsk {
  asks?: FactKey | null;
}

/** True when the turn asks about a fact that is blank on the record: the hand-off waits for the answer. */
export function asksBlankFact(record: ProjectRecord, answer: TurnAsk | null | undefined): boolean {
  const fact = answer?.asks;
  return fact !== undefined && fact !== null && factText(record, fact) === undefined;
}

/**
 * THE HAND-OFF BUTTON: the agent the map calls next, the page it opens and the button's words, or null. It is null while the map holds it back
 * (a fact that agent needs is blank: \`map.handOn.waitingOn\`), and while the turn asks about a fact that is still blank. "Meet" during a screening,
 * "Open" on a saved project (\`saved\`).
 */
export function handOffFor(record: ProjectRecord, map: AgentMap, answer?: TurnAsk | null, options: { saved?: boolean } = {}): HandOff | null {
  const to = map.handOn.show ? map.handOn.to : null;
  if (to === null || asksBlankFact(record, answer)) return null;
  const step = stepOf(map, to);
  const name = crewName(to);
  const stepName = (step === null ? undefined : CONSOLE_STEPS.find((s) => s.toLowerCase() === step.id)) as ConsoleStep | undefined;
  const label = stepName === undefined ? `${options.saved === true ? "Open" : "Meet"} ${name}` : handoffLabel(stepName, name, { savedProject: options.saved === true });
  return { agent: to, place: DESK_PLACES[to], label };
}

// ── The crew and the phases (A 7.10, 7.11) ───────────────────────────────────────────────────────────────────────

const LIVE: readonly AgentId[] = ["wellington", "phoebe", "bridget", "calvin", "violet"];

/**
 * THE CREW SHOWN: the agents the map calls, in the crew list's order, and every agent shown before (\`before\`): an agent once shown stays shown,
 * so a calculator that was called does not vanish when a fact changes. The site keeps the list it was given and passes it back.
 */
export function crewShown(map: AgentMap, before: readonly AgentId[] = []): AgentId[] {
  const called = new Set<AgentId>(["wellington", ...map.agents.filter((a) => a.called).map((a) => a.agent)]);
  for (const a of before) called.add(a);
  return LIVE.filter((a) => called.has(a));
}

export type CrewState = "called" | "shown before" | "not called" | "coming soon";

export interface CrewInStep {
  id: string;
  name: string;
  state: CrewState;
  /** One plain line: why an agent is not called, or "Reggie, coming soon". Null for an agent at work. */
  line: string | null;
}

export interface JourneyStep {
  name: ConsoleStep;
  number: number;
  crew: CrewInStep[];
}

const DOOR_OF: Record<"free-site" | "paid-site", CrewDoor> = { "free-site": "free", "paid-site": "paid" };
const isLater = (level: CrewLevel): boolean => level === "later" || level === "meet" || level === "none";

/**
 * THE SIX PHASES WITH THEIR CREW, from the crew list (\`CREW\`, the roster): every seat of each phase, the later agents included. A live agent the
 * map calls is "called"; one shown before stays, as "shown before"; one the map does not call says why (\`notCalledLine\`). A seat not working at
 * this door reads "coming soon" ("Reggie, coming soon"). The team lead, who leads every phase, is not listed under any.
 */
export function journeySteps(map: AgentMap, before: readonly AgentId[] = []): JourneyStep[] {
  const door = map.place === "free-site" || map.place === "paid-site" ? DOOR_OF[map.place] : "free";
  const shown = crewShown(map, before);
  return CONSOLE_STEPS.map((name, i) => ({
    name,
    number: i + 1,
    crew: CREW.filter((s) => s.phase === name).map((s): CrewInStep => {
      const call = map.agents.find((a) => a.agent === s.id);
      if (call === undefined || isLater(s.doors[door])) return { id: s.id, name: s.name, state: "coming soon", line: JOURNEY_WORDS.coming(s.name) };
      if (call.called) return { id: s.id, name: s.name, state: "called", line: null };
      if (shown.includes(call.agent)) return { id: s.id, name: s.name, state: "shown before", line: notCalledLine(call.because, s.name) };
      return { id: s.id, name: s.name, state: "not called", line: notCalledLine(call.because, s.name) };
    }),
  }));
}

// ── The calculators (B C7) ───────────────────────────────────────────────────────────────────────────────────────

export type CalculatorState =
  | { agent: "calvin" | "violet"; state: "shown" }
  | { agent: "calvin" | "violet"; state: "closed"; why: string; because: NotCalled }
  | { agent: "calvin" | "violet"; state: "no calculator yet"; words: string };

/**
 * WHICH CALCULATORS SHOW: each calculator the map calls is shown. One shown before and no longer called is closed, with core's words for why
 * (\`CLOSED_CALCULATOR_WORDS\`). One whose method does not count this kind of project says "no calculator yet". One never shown and not called
 * is left out.
 */
export function calculatorsShown(map: AgentMap, before: readonly AgentId[] = []): CalculatorState[] {
  const out: CalculatorState[] = [];
  for (const agent of ["calvin", "violet"] as const) {
    const call = map.agents.find((a): a is AgentCall => a.agent === agent);
    if (call === undefined) continue;
    if (call.called) {
      out.push({ agent, state: "shown" });
      continue;
    }
    const none = noFigureWords(call.because);
    if (none !== null) out.push({ agent, state: "no calculator yet", words: none });
    else if (before.includes(agent)) out.push({ agent, state: "closed", why: CLOSED_CALCULATOR_WORDS.because(notCalledLine(call.because, crewName(agent))), because: call.because });
  }
  return out;
}

// ── The buttons under a turn (B C7) ──────────────────────────────────────────────────────────────────────────────

export type TurnButtons = { kind: "next"; handOff: HandOff } | { kind: "save and export" } | null;

/**
 * THE BUTTONS UNDER A TURN: the next agent's hand-off while there is one; at the end of the walk, Save and Export; nothing while a needed fact is
 * blank. Both held back while the turn asks about a fact that is still blank.
 */
export function turnButtons(record: ProjectRecord, map: AgentMap, answer?: TurnAsk | null, options: { saved?: boolean } = {}): TurnButtons {
  const handOff = handOffFor(record, map, answer, options);
  if (handOff !== null) return { kind: "next", handOff };
  if (asksBlankFact(record, answer)) return null;
  return map.next.step === "report or sign-up" ? { kind: "save and export" } : null;
}
