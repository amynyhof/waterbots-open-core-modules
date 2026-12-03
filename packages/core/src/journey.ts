/**
 * THE JOURNEY: the console's one source for the phase bar, the left rail and the two shelves (shared console page of
 * 2 Dec, "Console bones, second pass", rules B3, B6 to B9, B13 to B15). Both sites read it, so they cannot drift.
 *
 * What it holds:
 * - the phases, their order, and which of them a door opens (the free site opens three; B15);
 * - a phase's three states (nothing yet, in progress, has items due; B6a) and an item's open list of states (B14);
 * - the project tabs and the place names (B4, B5, B7);
 * - the SHAPE of a standard's list (B13) and the test that refuses any item with no source document and page. In slice 1
 *   every standard's list is empty: nothing in a list is written from memory, and a phase with no list shows
 *   "not open yet", never made-up items;
 * - `railView`: from the record, the picked phase and the open item, what the rail and both shelves show. It does no
 *   sums. It reads what the agent map and the record already say.
 *
 * In slice 1 the only items are the TOOLS, and they come from the crew list: an agent that is live at the door, with a
 * phase in the roster, has its tool in that phase (B9). Formal outputs have no list yet and read "not open yet".
 */
import { agentMap } from "./agentMap.js";
import { CONSOLE_STEPS, JOURNEY_WORDS, type ConsoleStep } from "./consoleWords.js";
import { crewSeat } from "./crew.js";
import { isLive } from "./live.js";
import type { Place } from "./places.js";
import { AGENTS, type AgentId, type ProjectRecord } from "./record.js";
import type { StandardId } from "./standards.js";

// ── The phases ───────────────────────────────────────────────────────────────────────────────────────────────────

/** A phase's id: its name in lower case. The six are the crew list's six phases (`CONSOLE_STEPS`). */
export type PhaseId = "eligibility" | "partners" | "quantify" | "plan" | "monitor" | "communicate";

export interface JourneyPhase {
  id: PhaseId;
  /** The name on the bar and in the rail. */
  name: ConsoleStep;
  /** Its place on the bar, from 1. */
  number: number;
}

/** The six phases, in the journey's order. */
export const PHASES: readonly JourneyPhase[] = CONSOLE_STEPS.map((name, i) => ({ id: name.toLowerCase() as PhaseId, name, number: i + 1 }));

/** A phase, by its id. */
export function phaseOf(id: PhaseId): JourneyPhase {
  return PHASES.find((p) => p.id === id)!;
}

/** The two doors that have a journey: the free site and the paid site. */
export type JourneyDoor = Extract<Place, "free-site" | "paid-site">;

/**
 * The phases a door opens (B15). The free site opens the first three, the screening's; the later three read "after
 * sign-up". The paid site opens all six.
 */
export function openPhases(door: JourneyDoor): readonly PhaseId[] {
  return door === "free-site" ? PHASES.slice(0, 3).map((p) => p.id) : PHASES.map((p) => p.id);
}

/**
 * A phase's state on the bar (B6a). More than one phase can be in progress at once, so this is each phase's own, never
 * "the project is here".
 * - `nothing-yet`: nothing in it has been started.
 * - `in-progress`: something in it has been started.
 * - `due`: something in it waits for the person: an agent the map calls, whose work is not done.
 */
export const PHASE_STATES = ["nothing-yet", "in-progress", "due"] as const;
export type PhaseState = (typeof PHASE_STATES)[number];

// ── Items and their states ───────────────────────────────────────────────────────────────────────────────────────

/**
 * ONE OPEN LIST OF ITEM STATES (the maintainer, 2 Dec; B14). Family 10 adds the rest (draft, under review, locked) by
 * adding words here and in `JOURNEY_WORDS.itemStates`; no screen is rebuilt. A state a screen does not know shows as it
 * is written. Nothing here locks anything.
 */
export const ITEM_STATES = ["not started", "in progress", "submitted", "archived"] as const;
export type ItemState = (typeof ITEM_STATES)[number];

/** A state in words. A state the list does not know shows as it is written. */
export function itemStateWords(state: string): string {
  return (JOURNEY_WORDS.itemStates as Readonly<Record<string, string>>)[state] ?? state;
}

/**
 * What an item is. Formal outputs go to the Library and the left rail's first group; activities, inputs and tools go to
 * the Workspace and the rail's second (B3, B8).
 */
export const ITEM_KINDS = ["output", "activity", "input", "tool"] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];

/** The shelves: the Library holds the formal outputs, the Workspace holds the rest (B8). */
export type Shelf = "library" | "workspace";

// ── The tabs and the places (B4, B5, B7) ─────────────────────────────────────────────────────────────────────────

/** The project's tabs, in order, the same in every phase (B7). The Library comes before the Workspace. */
export const PROJECT_TABS = [
  { id: "dispatches", name: "Dispatches" },
  { id: "library", name: "Library" },
  { id: "workspace", name: "Workspace" },
  { id: "map", name: "Map" },
  { id: "revenue", name: "Revenue" },
  { id: "reports", name: "Reports" },
] as const;
export type ProjectTab = (typeof PROJECT_TABS)[number]["id"];

/** What `onOpen` is given for the project record, which is not a journey item (B5). */
export const RECORD_ITEM = "record" as const;

// ── A standard's list: the shape, and the rule that guards it (B13) ──────────────────────────────────────────────

/** Where a name comes from: the source document and the page. No item without both. */
export interface ItemSource {
  document: string;
  page: string;
}

/**
 * ONE ITEM OF A STANDARD'S LIST. THE LISTS ARE DATA, NOT SCREEN: the screen is the same for every standard.
 * - `id`: the same id in two standards' lists is one item, written once; the rail shows it once and notes both standards.
 * - `phase`: the item's own phase (the coach's table of today's six against the earlier six puts items from more than
 *   one earlier phase into Plan).
 * - `standardStage`: the standard's own name for that stage, shown as a small label, never a second navigation (O5).
 * - `repeats`: "yearly" for Monitor's items, which come back each year (O5).
 * - `source`: the document and the page the NAME comes from. The maintainer checks every name against it.
 */
export interface ListItem {
  id: string;
  name: string;
  kind: Exclude<ItemKind, "tool">;
  phase: PhaseId;
  standardStage?: string;
  repeats?: "yearly";
  source: ItemSource;
}

/**
 * EVERY STANDARD'S LIST, EMPTY IN SLICE 1. Filling each standard's lists is a separate job after this sprint (B13, "not
 * in this sprint"): the names come from the source documents with page numbers, and the maintainer checks them first.
 */
export const PHASE_LISTS: Readonly<Record<StandardId, readonly ListItem[]>> = {
  carbon: [],
  vwba: [],
  wqba: [],
  "wash-ba": [],
};

/**
 * What is wrong with a set of lists, as plain sentences; empty when they are sound. Refused: an item with no source
 * document or no page; an unknown phase or kind; the same id twice in one standard; the same id in two standards with
 * a different name, kind or phase (a shared item is written once, so it must agree with itself).
 */
export function listProblems(lists: Readonly<Partial<Record<StandardId, readonly ListItem[]>>>): string[] {
  const problems: string[] = [];
  const seen = new Map<string, { standard: string; item: ListItem }>();
  for (const [standard, items] of Object.entries(lists)) {
    const ids = new Set<string>();
    for (const item of items ?? []) {
      const at = `${standard}: "${item.id}"`;
      if (typeof item.source?.document !== "string" || item.source.document.trim() === "") problems.push(`${at} has no source document.`);
      if (typeof item.source?.page !== "string" || item.source.page.trim() === "") problems.push(`${at} has no page.`);
      if (!PHASES.some((p) => p.id === item.phase)) problems.push(`${at} is in a phase that does not exist.`);
      if (!(ITEM_KINDS as readonly string[]).includes(item.kind) || (item.kind as string) === "tool") problems.push(`${at} has a kind a list may not hold.`);
      if (ids.has(item.id)) problems.push(`${at} is listed twice.`);
      ids.add(item.id);
      const first = seen.get(item.id);
      if (first !== undefined && (first.item.name !== item.name || first.item.kind !== item.kind || first.item.phase !== item.phase)) {
        problems.push(`${at} is the same item as ${first.standard}'s, but its name, kind or phase differs.`);
      }
      if (first === undefined) seen.set(item.id, { standard, item });
    }
  }
  return problems;
}

// ── The tools: the only items in slice 1 (B9) ────────────────────────────────────────────────────────────────────

/** The one name of each agent's tool. The phase and whether it is live at a door come from the crew list. */
export const TOOL_NAMES: Readonly<Partial<Record<AgentId, { id: string; name: string }>>> = {
  phoebe: { id: "eligibility-check", name: "Eligibility check" },
  bridget: { id: "partners-map", name: "Map and partners" },
  calvin: { id: "carbon-calculator", name: "Carbon credits calculator" },
  violet: { id: "water-benefits-calculator", name: "Volumetric water benefits calculator" },
};

/** The phase the crew list gives an agent, or null for the team lead, who works every phase and has no tool. */
function phaseOfAgent(agent: AgentId): PhaseId | null {
  const phase = crewSeat(agent)?.phase.toLowerCase();
  return PHASES.find((p) => p.id === phase)?.id ?? null;
}

/** An agent's tool item at a door: its phase from the crew list, present only when the agent is live there. */
export function toolFor(agent: AgentId, door: JourneyDoor): { id: string; name: string; agent: AgentId; phase: PhaseId } | null {
  const tool = TOOL_NAMES[agent];
  const phase = phaseOfAgent(agent);
  return tool !== undefined && phase !== null && isLive(agent, door) ? { ...tool, agent, phase } : null;
}

// ── railView ─────────────────────────────────────────────────────────────────────────────────────────────────────

/** What a site passes beside the record and the picked phase. Every part is optional. */
export interface RailOptions {
  /** The door. Default the paid site. */
  door?: JourneyDoor;
  /** Paid site: the project is saved. Default true there, false on the free site. */
  saved?: boolean;
  /** The item open in the centre, or `RECORD_ITEM`. It is marked; it changes nothing else. */
  openItem?: string;
  /**
   * One state line for an item, by its id, from the agent that owns it. Phoebe's is "N of M criteria met"
   * (`eligibilityLine` in her package, drawn from her progress). Core cannot read her worksheet, so the site passes it.
   */
  lines?: Readonly<Record<string, string>>;
  /**
   * The year, for the items that repeat each year (O5). Slice 1 builds no year picker; the year is only carried onto
   * those items.
   */
  year?: number;
  /**
   * The state of an item that is not a tool, by its id: what family 10 will store for each document. An item with none
   * reads "not started".
   */
  states?: Readonly<Record<string, string>>;
}

export interface RailItem {
  id: string;
  name: string;
  kind: ItemKind;
  phase: PhaseId;
  /** Its state, from the open list. */
  state: string;
  stateWords: string;
  /** One state line from its agent (such as "2 of 4 criteria met"), or null. */
  line: string | null;
  /** The agent whose tool it is, for a tool. */
  agent?: AgentId;
  /** The standards whose lists hold it, for a listed item. */
  standards: StandardId[];
  standardStage?: string;
  repeats?: "yearly";
  year?: number;
  /** It is the item open in the centre. */
  open: boolean;
}

/** One of a phase's two groups. `notOpenYet`: nothing to list, which reads "not open yet" (B13). */
export interface RailGroup {
  items: RailItem[];
  notOpenYet: boolean;
}

export interface RailPhase extends JourneyPhase {
  state: PhaseState;
  stateWords: string;
  /** The phase the person is looking at (B6b). */
  picked: boolean;
  /** A phase before the picked one: greyed, with its items still listed (B3). */
  before: boolean;
  /** Formal outputs: the Library's side. */
  outputs: RailGroup;
  /** Activities, inputs and tools: the Workspace's side. */
  others: RailGroup;
}

/** One phase on the bar: its state and the one "you are looking at this" mark, apart (B6). */
export interface BarPhase extends JourneyPhase {
  state: PhaseState;
  stateWords: string;
  picked: boolean;
  /** The door does not open it yet (the free site's later three): it reads "after sign-up" and cannot be picked. */
  afterSignUp: boolean;
}

export interface RailViewData {
  door: JourneyDoor;
  /** The phase shown. A phase the door does not open cannot be picked; the last open one is shown instead. */
  picked: PhaseId;
  /** All six phases, for the bar. */
  bar: BarPhase[];
  /** The rail's phases: every phase up to and including the picked one, in order. Later phases are not listed (B3). */
  rail: RailPhase[];
  /** The project record's words at this door (B5). */
  recordWords: string;
  /** The standards whose lists were used: the ones the agent map has in play. */
  standards: StandardId[];
}

const KIND_ORDER: Record<ItemKind, number> = { output: 0, activity: 1, input: 2, tool: 3 };

/** A tool's state from the record: not started, in progress, or submitted (the agent has finished and reported back). */
function toolState(record: ProjectRecord, agent: AgentId, finishedByReadings: boolean): ItemState {
  const part = record.agents[agent];
  if (part?.done === true || finishedByReadings) return "submitted";
  const started =
    part !== undefined &&
    (part.done === false || part.inputs !== undefined || part.estimate !== undefined || (part.questionsAsked ?? 0) > 0);
  const rows = agent === "phoebe" && Object.values(record.eligibility ?? {}).some((s) => Object.keys(s.rows).length > 0);
  const read = agent === "phoebe" && Object.keys(record.pathways).length > 0;
  return started || rows || read ? "in progress" : "not started";
}

/**
 * WHAT THE RAIL, THE PHASE BAR AND BOTH SHELVES SHOW (B3, B6, B8, B13). One source: the Library is every phase's
 * `outputs`, the Workspace is every phase's `others`, and the rail is the same lists for the phases up to the picked one.
 *
 * - The picked phase is open, with its items in two groups: formal outputs first, then activities, inputs and tools.
 * - The phases BEFORE it stay above it, greyed, with their items still listed and each item's state. Phases after it are
 *   not listed. A phase is never swapped out for another.
 * - A project's standards (the pathways the agent map has in play) choose which lists fill the shelves. An item two
 *   standards share is one item. A standard with an empty list adds nothing: that group reads "not open yet".
 * - A phase's state is its own (B6a): `due` when an agent the map calls has work for the person in it, `in-progress` when
 *   something in it has begun, `nothing-yet` otherwise. Documents are not counted as due until family 10 gives them
 *   states.
 * - It does no sums and reads no page. It never changes the agent in the right rail.
 */
export function railView(record: ProjectRecord, picked: PhaseId, options: RailOptions = {}): RailViewData {
  const door = options.door ?? "paid-site";
  const open = openPhases(door);
  const shown = open.includes(picked) ? picked : open[open.length - 1]!;
  const map = agentMap({ place: door, record, saved: options.saved ?? door === "paid-site" });
  const standards = map.pathways.filter((p) => p.inPlay).map((p) => p.pathway);

  // Every item, by phase.
  const items: RailItem[] = [];
  const due = new Set<PhaseId>();
  for (const agent of AGENTS) {
    const tool = toolFor(agent, door);
    if (tool === null) continue;
    const call = map.agents.find((c) => c.agent === agent);
    const finishedByReadings = call !== undefined && !call.called && call.because === "every pathway has a reading";
    const state = toolState(record, agent, finishedByReadings);
    if (call?.called === true && state !== "submitted") due.add(tool.phase);
    items.push({
      id: tool.id, name: tool.name, kind: "tool", phase: tool.phase, state, stateWords: itemStateWords(state),
      line: options.lines?.[tool.id] ?? null, agent, standards: [], open: options.openItem === tool.id,
    });
  }
  const listed = new Map<string, RailItem>();
  for (const standard of standards) {
    for (const item of PHASE_LISTS[standard]) {
      const have = listed.get(item.id);
      if (have !== undefined) {
        if (!have.standards.includes(standard)) have.standards.push(standard);
        continue;
      }
      const state = options.states?.[item.id] ?? "not started";
      const made: RailItem = {
        id: item.id, name: item.name, kind: item.kind, phase: item.phase, state, stateWords: itemStateWords(state),
        line: options.lines?.[item.id] ?? null, standards: [standard], open: options.openItem === item.id,
      };
      if (item.standardStage !== undefined) made.standardStage = item.standardStage;
      if (item.repeats !== undefined) {
        made.repeats = item.repeats;
        if (options.year !== undefined) made.year = options.year;
      }
      listed.set(item.id, made);
      items.push(made);
    }
  }

  const group = (phase: PhaseId, wanted: (k: ItemKind) => boolean): RailGroup => {
    const mine = items.filter((i) => i.phase === phase && wanted(i.kind)).sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind]);
    return { items: mine, notOpenYet: mine.length === 0 };
  };
  const stateOf = (phase: PhaseId): PhaseState => {
    if (due.has(phase)) return "due";
    return items.some((i) => i.phase === phase && i.state !== "not started") ? "in-progress" : "nothing-yet";
  };
  const pickedNumber = phaseOf(shown).number;
  const bar: BarPhase[] = PHASES.map((p) => {
    const state = open.includes(p.id) ? stateOf(p.id) : "nothing-yet";
    return { ...p, state, stateWords: JOURNEY_WORDS.phaseStates[state], picked: p.id === shown, afterSignUp: !open.includes(p.id) };
  });
  const rail: RailPhase[] = PHASES.filter((p) => p.number <= pickedNumber).map((p) => {
    const state = stateOf(p.id);
    return {
      ...p, state, stateWords: JOURNEY_WORDS.phaseStates[state], picked: p.id === shown, before: p.number < pickedNumber,
      outputs: group(p.id, (k) => k === "output"), others: group(p.id, (k) => k !== "output"),
    };
  });
  return {
    door, picked: shown, bar, rail, standards,
    recordWords: door === "paid-site" ? JOURNEY_WORDS.projectRecordPaid : JOURNEY_WORDS.projectRecordFree,
  };
}

/**
 * ONE SHELF, FOR THE PICKED PHASE (B8): the Library is the picked phase's formal outputs, the Workspace its activities,
 * inputs and tools. The same list as the rail's, so the two cannot disagree.
 */
export function shelfOf(view: RailViewData, shelf: Shelf): RailGroup {
  const phase = view.rail.find((p) => p.picked)!;
  return shelf === "library" ? phase.outputs : phase.others;
}
