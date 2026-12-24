/**
 * THE JOURNEY: the console's one source for the left rail and the two shelves (shared console page of 2 Dec, "Console
 * bones, second pass", rules B3 to B9; the new look of 3 Dec, rules 4, 9 and 10). Both sites read it, so they cannot drift.
 *
 * What it holds:
 * - the six phases, their order, and which of them a door opens (the free site opens three; B15);
 * - a phase's three states (nothing yet, in progress, has items due; B6a) and an item's open list of states (B14);
 * - the project tabs and the place names (B4, B5, B7);
 * - the SHAPE of what an agent's package brings (`Brings`, `AgentBrings`). Core keeps no list of documents, activities or
 *   tools: each package declares its own, and `loadedFor` says, for one project, which agents load and what each brings;
 * - `railView`: from the record, the current phase and what the open tab lists, what the rail and both shelves show. It
 *   does no sums. It reads what the agent map and the record already say.
 *
 * Only real things are declared: the eligibility check, the two calculators, and the carbon checklist and report.
 * An empty spot says "coming soon" once, never made-up items.
 */
import { METHODS, PATHWAYS, agentMap, isTransitioning, joiningCalculators, partState, rulingInForce, stepOf, type MethodId } from "./agentMap.js";
import type { ChangeLog } from "./changes.js";
import { CONSOLE_STEPS, JOURNEY_WORDS, type ConsoleStep } from "./consoleWords.js";
import { CREW } from "./crew.js";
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

// ── What each agent's package brings (rules 9 and 10 of the new look) ────────────────────────────────────────────

/**
 * ONE THING AN AGENT BRINGS: a tool, an activity or input, or a formal output or export, and the phase it sits under.
 * The agent's own package declares it (`brings` in that package). Core holds no list of its own: the sites draw only
 * what arrives, so an agent that is not loaded for a project shows nothing.
 * - `methods`: it shows only on a project where one of these methods applies (`agentMap`'s `methods`, worked out from the
 *   facts on the record). `pathways`: the same, by pathway in play. Both left out: it shows on every project. When both
 *   are given, either one is enough.
 * - Only real things are declared. A name is never made up for a screen.
 */
export interface Brings {
  id: string;
  name: string;
  kind: ItemKind;
  phase: PhaseId;
  methods?: readonly MethodId[];
  pathways?: readonly StandardId[];
}

/** An agent's whole declaration: what it brings, under which phase. */
export interface AgentBrings {
  agent: AgentId;
  brings: readonly Brings[];
}

/** The shelf a kind of thing goes to: formal outputs and exports to the Library, the rest to the Workspace. */
export function shelfOfKind(kind: ItemKind): Shelf {
  return kind === "output" ? "library" : "workspace";
}

/**
 * What is wrong with a set of declarations, as plain sentences; empty when they are sound. Refused: a thing with no id or
 * no name; a phase or kind that does not exist; a method or pathway core does not know; a method that another agent runs
 * (a declaration may only name the methods its own agent runs); the same id twice anywhere; a seat that is not an agent
 * (an empty `brings` is fine).
 */
export function bringsProblems(declared: readonly AgentBrings[]): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const d of declared) {
    if (!(AGENTS as readonly string[]).includes(d.agent)) problems.push(`"${String(d.agent)}" is not an agent.`);
    for (const b of d.brings) {
      const at = `${d.agent}: "${b.id}"`;
      if (typeof b.id !== "string" || b.id.trim() === "") problems.push(`${d.agent} brings a thing with no id.`);
      if (typeof b.name !== "string" || b.name.trim() === "") problems.push(`${at} has no name.`);
      if (!PHASES.some((p) => p.id === b.phase)) problems.push(`${at} is in a phase that does not exist.`);
      if (!(ITEM_KINDS as readonly string[]).includes(b.kind)) problems.push(`${at} has a kind that does not exist.`);
      for (const m of b.methods ?? []) {
        const entry = METHODS.find((x) => x.id === m);
        if (entry === undefined) problems.push(`${at} names a method core does not know: "${String(m)}".`);
        else if (entry.agent !== d.agent) problems.push(`${at} names the method "${m}", which ${entry.agent} runs, not ${d.agent}.`);
      }
      for (const p of b.pathways ?? []) if (!(PATHWAYS as readonly string[]).includes(p)) problems.push(`${at} names a pathway core does not know: "${String(p)}".`);
      if (seen.has(b.id)) problems.push(`${at} is declared twice.`);
      seen.add(b.id);
    }
  }
  return problems;
}

/** The error `gatherBrings` and `loadedFor` throw for a declaration core refuses. Its message names every problem. */
export class BringsError extends Error {
  readonly problems: readonly string[];
  constructor(problems: readonly string[]) {
    super(`The agents' declarations are refused: ${problems.join(" ")}`);
    this.name = "BringsError";
    this.problems = problems;
  }
}

declare const gatheredBrand: unique symbol;
/** What `gatherBrings` gives back, and the only form `railView` and `loadedFor` take. A hand-made list does not type-check. */
export type GatheredBrings = readonly AgentBrings[] & { readonly [gatheredBrand]: true };
const gathered = new WeakSet<object>();

/**
 * GATHER THE PACKAGES' DECLARATIONS, ONCE (the one helper a site calls; the second attack, finding 2). The site names each
 * installed package's own `brings` under that agent's id:
 *
 *     const BRINGS = gatherBrings({ phoebe: PHOEBE_BRINGS, calvin: CALVIN_BRINGS, violet: VIOLET_BRINGS });
 *
 * and passes `BRINGS` to `railView` as `options.brings`. Core checks every declaration and throws a `BringsError` that says
 * what is wrong, rather than hiding or showing an item quietly: a list under the wrong agent's id (its `agent` says another),
 * a name that is not an agent, an unknown method, pathway, phase or kind, a method that another agent runs, a missing or
 * repeated id. With `expect`, an agent the site meant to pass but did not is refused too, so a forgotten package is an error.
 * Core never imports a package; the site imports them, and this is the one place they meet.
 */
export function gatherBrings(byAgent: Readonly<Partial<Record<AgentId, AgentBrings>>>, options: { expect?: readonly AgentId[] } = {}): GatheredBrings {
  const problems: string[] = [];
  const list: AgentBrings[] = [];
  for (const [key, d] of Object.entries(byAgent)) {
    if (!(AGENTS as readonly string[]).includes(key)) problems.push(`"${key}" is not an agent.`);
    else if (d === undefined || d === null || typeof d !== "object" || !Array.isArray(d.brings)) problems.push(`The declaration under "${key}" is not a declaration.`);
    else if (d.agent !== key) problems.push(`The declaration under "${key}" says it is ${String(d.agent)}'s.`);
    else list.push(d);
  }
  for (const want of options.expect ?? []) if (byAgent[want] === undefined) problems.push(`${want}'s declaration was expected and is missing.`);
  problems.push(...bringsProblems(list));
  if (problems.length > 0) throw new BringsError(problems);
  const out = Object.freeze(list.map((d) => Object.freeze({ agent: d.agent, brings: Object.freeze([...d.brings]) }))) as unknown as GatheredBrings;
  gathered.add(out);
  return out;
}

// ── railView ─────────────────────────────────────────────────────────────────────────────────────────────────────

const NONE = gatherBrings({});

/** What a site passes beside the record and the current phase. Every part is optional. */
export interface RailOptions {
  /** The door. Default the paid site. */
  door?: JourneyDoor;
  /** Paid site: the project is saved. Default true there, false on the free site. */
  saved?: boolean;
  /** The item open in the centre, or `RECORD_ITEM`. It is marked; it changes nothing else. */
  openItem?: string;
  /**
   * The project's change list, when the site keeps one. While she is due to rule again (`rulingAgain`) the saved ruling is not the answer,
   * so the rail shows no calculator: the same as `rulingInForce`. Left out, the facts alone say it.
   */
  changes?: ChangeLog;
  /**
   * The pathways the eligibility agent reads at this site, the same list the site's own agent map is given. Left out, every pathway. A site
   * that reads fewer passes them, or the rail shows her check unfinished for ever (the walk of 18 Dec, F1.87).
   */
  reads?: readonly StandardId[];
  /**
   * What the agents' packages bring, from `gatherBrings` (a hand-made list is refused). Left out, the rail lists no
   * items. An agent that is not live at the door, or whose things do not apply to the project's methods, brings nothing.
   */
  brings?: GatheredBrings;
  /**
   * The year, for a thing that repeats each year. Carried only; no year picker is built.
   */
  year?: number;
  /**
   * The state of a thing that is not a tool, by its id: what family 10 will store for each document. A thing with none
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
  /** The agent that brought it. */
  agent: AgentId;
  /** That agent's name, from the crew list. */
  agentName: string;
  /** The shelf it belongs to, so the site can take the person there: the Library or the Workspace. */
  shelf: Shelf;
  /** It is the item open in the centre. */
  open: boolean;
  /**
   * Shown ahead of its turn (the maintainer's walk of 19 Dec, F4.26): a tool of a live agent, listed under its phase before the eligibility
   * check has said which pathways the project works on. It opens; its agent is not assigned yet. Left out once it is assigned.
   */
  preview?: true;
}

/** Some of a phase's things. `notOpenYet`: nothing to list, which reads "coming soon" when the phase is opened. */
export interface RailGroup {
  items: RailItem[];
  notOpenYet: boolean;
}

export interface RailPhase extends JourneyPhase {
  state: PhaseState;
  stateWords: string;
  /** The phase the person is in (rule 10): the phases after it are pale. None when the screen has no current phase. */
  current: boolean;
  /**
   * The phase of the one next step (the maintainer's ruling of 24 Dec, F1.102 and F4.36): the step of the person's journey, whichever page
   * they are looking at. Its list stays open. None while the next step is filling in the record.
   */
  next: boolean;
  /** Every real thing in it is done, and there is at least one. An empty phase is never finished. */
  finished: boolean;
  /**
   * Pale: after the current phase, or a phase the door does not open yet, or one whose agent is still coming. It still opens; its things stay
   * reachable. The current and earlier phases are not pale.
   */
  later: boolean;
  /**
   * A later phase's one note, or null: "after sign-up" on the free site for a phase it does not open; on the paid site, the agent who is
   * coming for a phase no live agent works yet ("Reggie, coming soon"), by the crew list. Core writes it; no site types a name into the rail.
   */
  note: string | null;
  /** The agent who is coming for this phase at this door, by the crew list, or null when a live agent works it. */
  coming: string | null;
  /** The door does not open it yet (the free site's later three). */
  afterSignUp: boolean;
  /** It is the first phase the door does not open: the rail draws its one "After sign-up" heading above it (the walk of 19 Dec, F4.25). */
  firstAfterSignUp: boolean;
  /** Formal outputs: the Library's side. */
  outputs: RailGroup;
  /** Activities, inputs and tools: the Workspace's side. */
  others: RailGroup;
  /** What the rail lists under it, on every tab: the Workspace's things first, then the Library's documents. */
  listed: RailGroup;
  /**
   * True on Quantify while the project has no saved ruling and the phase holds nothing: no pathway and no method yet, so the
   * phase says the eligibility check comes first (`EligibilityFirst`), never "coming soon".
   */
  eligibilityFirst: boolean;
}

export interface RailViewData {
  door: JourneyDoor;
  /** The current phase, or null when no phase is current. A phase the door does not open cannot be current; the last open one is. */
  current: PhaseId | null;
  /** All six phases, in order. */
  rail: RailPhase[];
  /** The project record's words (B5). */
  recordWords: string;
  /** The pathways in play, from the facts on the record. */
  standards: StandardId[];
  /** The methods that apply to the project, from the same facts. */
  methods: MethodId[];
  /** The agents that load for this project: live at the door, with something that applies. */
  agents: AgentId[];
  /** Her check has ended and saved its ruling. Without one there is no pathway and no method. */
  ruled: boolean;
  /** The plain flag: a fact her ruling rests on has changed since she ruled. The ruling is kept as it was. */
  rulingFactsChanged: boolean;
}

const KIND_ORDER: Record<ItemKind, number> = { output: 0, activity: 1, input: 2, tool: 3 };

/** An agent's name, from the crew list; its id where the list has no seat for it. */
function nameOf(agent: AgentId): string {
  return CREW.find((s) => s.id === agent)?.name ?? agent;
}

/** A tool's state from the record: not started, in progress, or submitted (the agent has finished and reported back). */
function toolState(record: ProjectRecord, agent: AgentId, finishedByReadings: boolean): ItemState {
  // The one answer from the record (`partState`; the walk of 15 Dec, finding 34), so the rail never disagrees with the landing or the page.
  const state = partState(record, agent);
  if (state === "finished" || finishedByReadings) return "submitted";
  return state === "partly filled" ? "in progress" : "not started";
}

/** The one answer for a project: which agents load, and what each brings to each shelf. */
export interface LoadedForProject {
  standards: StandardId[];
  methods: MethodId[];
  /** Each loaded agent and what it brings here, in the crew's order. */
  agents: { agent: AgentId; brings: Brings[] }[];
  /** Everything brought to the Library, and to the Workspace, in phase order. */
  library: (Brings & { agent: AgentId })[];
  workspace: (Brings & { agent: AgentId })[];
}

/**
 * WHICH AGENTS LOAD FOR A PROJECT, AND WHAT EACH BRINGS (rule 9). Core works the methods out from the facts on the record
 * (`agentMap`), never guesses, and keeps no list of its own: it filters what the packages declared. A thing shows when
 * its agent is live at the door and the project's methods or pathways (or none are named) allow it.
 */
export function loadedFor(record: ProjectRecord, declared: GatheredBrings, options: Pick<RailOptions, "door" | "saved" | "changes" | "reads"> = {}): LoadedForProject {
  if (!gathered.has(declared)) throw new BringsError(["The declarations did not come from gatherBrings."]);
  const door = options.door ?? "paid-site";
  const map = agentMap({ place: door, record, saved: options.saved ?? door === "paid-site", ...(options.changes === undefined ? {} : { changes: options.changes }), ...(options.reads === undefined ? {} : { reads: options.reads }) });
  const inPlay = map.pathways.filter((p) => p.inPlay);
  const standards = inPlay.map((p) => p.pathway);
  const methods = [...new Set(inPlay.flatMap((p) => p.methods))] as MethodId[];
  // A CALCULATOR THAT JOINS WHILE A FACT IS BLANK (the walks of 11 Dec, item 2): its pathway is in play and its method waits for a basic fact,
  // so no method applies yet. Its tool still shows under Quantify and opens, with the blank fact shown blank. The methods it may run here are
  // its pathway's own (the transition ones only for a transitioning project); `methods` above still names only those that apply.
  const joining = joiningCalculators(map.pathways);
  const transitioning = isTransitioning(record.facts);
  const awaiting = new Set<MethodId>(
    inPlay
      .filter((p) => p.noMethod === "waiting for basic facts" && p.agent !== null && joining.includes(p.agent))
      .flatMap((p) => METHODS.filter((m) => m.pathway === p.pathway && (transitioning || !m.transitioningOnly)).map((m) => m.id)),
  );
  const applies = (b: Brings): boolean => {
    if (b.methods === undefined && b.pathways === undefined) return true;
    return (b.methods?.some((m) => methods.includes(m) || awaiting.has(m)) ?? false) || (b.pathways?.some((p) => standards.includes(p)) ?? false);
  };
  const agents: LoadedForProject["agents"] = [];
  for (const agent of AGENTS) {
    if (!isLive(agent, door)) continue;
    const mine = declared.filter((d) => d.agent === agent).flatMap((d) => d.brings.filter(applies));
    if (mine.length > 0) agents.push({ agent, brings: mine });
  }
  const all = agents.flatMap((a) => a.brings.map((b) => ({ ...b, agent: a.agent })));
  const order = (x: Brings, y: Brings) => PHASES.findIndex((p) => p.id === x.phase) - PHASES.findIndex((p) => p.id === y.phase) || KIND_ORDER[x.kind] - KIND_ORDER[y.kind];
  return {
    standards, methods, agents,
    library: all.filter((b) => shelfOfKind(b.kind) === "library").sort(order),
    workspace: all.filter((b) => shelfOfKind(b.kind) === "workspace").sort(order),
  };
}

/**
 * THE AGENT WHO IS COMING FOR A PHASE, at a door: the first seat the crew list gives that phase, when no seat of that phase is live there.
 * Null when a live agent works it.
 */
export function comingFor(phase: JourneyPhase, door: JourneyDoor): string | null {
  const seats = CREW.filter((s) => s.phase === phase.name);
  if (seats.length === 0 || seats.some((s) => isLive(s.id, door))) return null;
  return seats[0]!.name;
}

/**
 * WHAT THE RAIL AND BOTH SHELVES SHOW. One source: the Library is every phase's `outputs`, the Workspace is every phase's
 * `others`, and the rail lists both, under every phase, on every tab (the maintainer's walk of 4 Dec).
 *
 * - All six phases are listed, always, with their things under them on every tab. Later phases are pale ("not yet due", never
 *   "locked") and carry one note. A phase with nothing real in it reads "coming soon" when opened. A phase shows `finished` only when it has real things and every one is submitted.
 * - What fills the phases comes from the agents' packages (`options.brings`), filtered by `loadedFor`.
 * - A phase's state is its own: `due` when an agent the map calls has work for the person in it, `in-progress` when
 *   something in it has begun, `nothing-yet` otherwise.
 * - `current` null: no phase is current (Manage, Home), so no phase is pale for being after it.
 * - It does no sums and reads no page. It never changes the agent in the right rail.
 */
export function railView(record: ProjectRecord, current: PhaseId | null, options: RailOptions = {}): RailViewData {
  const door = options.door ?? "paid-site";
  const open = openPhases(door);
  const shown = current === null ? null : open.includes(current) ? current : open[open.length - 1]!;
  const map = agentMap({ place: door, record, saved: options.saved ?? door === "paid-site", ...(options.changes === undefined ? {} : { changes: options.changes }), ...(options.reads === undefined ? {} : { reads: options.reads }) });
  const loaded = loadedFor(record, options.brings ?? NONE, options);

  const items: RailItem[] = [];
  const due = new Set<PhaseId>();
  for (const { agent, brings } of loaded.agents) {
    const call = map.agents.find((c) => c.agent === agent);
    const finishedByReadings = call !== undefined && !call.called && call.because === "every pathway has a reading";
    const toolStated = toolState(record, agent, finishedByReadings);
    for (const b of brings) {
      const state = b.kind === "tool" ? toolStated : (options.states?.[b.id] ?? "not started");
      if (b.kind === "tool" && call?.called === true && state !== "submitted") due.add(b.phase);
      items.push({ id: b.id, name: b.name, kind: b.kind, phase: b.phase, state, stateWords: itemStateWords(state), agent, agentName: nameOf(agent), shelf: shelfOfKind(b.kind), open: options.openItem === b.id });
    }
  }
  // THE PREVIEW (the walk of 19 Dec, F4.26): until her check has ruled, every tool a live agent's package brings is listed under its phase,
  // so the person sees what is ahead. Once she has ruled, the list is what the ruling calls, as before. Never on the paid site (her ruling of
  // 21 Dec, F4.30): it works only on real project data, so an agent shows there only once Wellington or Phoebe calls it.
  if (door !== "paid-site" && rulingInForce(record, options.changes) === null) {
    for (const declared of options.brings ?? NONE) {
      if (!isLive(declared.agent, door)) continue;
      for (const b of declared.brings) {
        if (b.kind !== "tool" || items.some((i) => i.id === b.id)) continue;
        items.push({ id: b.id, name: b.name, kind: b.kind, phase: b.phase, state: "not started", stateWords: itemStateWords("not started"), agent: declared.agent, agentName: nameOf(declared.agent), shelf: shelfOfKind(b.kind), open: options.openItem === b.id, preview: true });
      }
    }
  }
  const group = (phase: PhaseId, wanted: (k: ItemKind) => boolean): RailGroup => {
    // A thing shown ahead of its turn is the rail's alone: no shelf holds it until its agent is assigned.
    const mine = items.filter((i) => i.phase === phase && !i.preview && wanted(i.kind)).sort((a, b) => KIND_ORDER[a.kind] - KIND_ORDER[b.kind]);
    return { items: mine, notOpenYet: mine.length === 0 };
  };
  const stateOf = (phase: PhaseId): PhaseState => {
    if (due.has(phase)) return "due";
    return items.some((i) => i.phase === phase && i.state !== "not started") ? "in-progress" : "nothing-yet";
  };
  const currentNumber = shown === null ? null : phaseOf(shown).number;
  const handTo = map.handOn.show ? map.handOn.to : null;
  const nextPhase = handTo === null ? null : (stepOf(map, handTo)?.id ?? null);
  // "After sign-up" is said once (the walk of 15 Dec, finding 5), as a heading above the first phase that waits for it, so it reads as
  // covering every phase under it (the walk of 19 Dec, F4.25).
  const firstAfter = PHASES.find((p) => !open.includes(p.id))?.id;
  const rail: RailPhase[] = PHASES.map((p) => {
    const state = open.includes(p.id) ? stateOf(p.id) : "nothing-yet";
    const mine = items.filter((i) => i.phase === p.id && !i.preview);
    const afterSignUp = !open.includes(p.id);
    const coming = door === "paid-site" ? comingFor(p, door) : null;
    const later = (currentNumber !== null && p.number > currentNumber) || afterSignUp || coming !== null;
    const outputs = group(p.id, (k) => k === "output");
    const others = group(p.id, (k) => k !== "output");
    const both = items.filter((i) => i.phase === p.id).sort((a, b) => Number(a.shelf === "library") - Number(b.shelf === "library") || KIND_ORDER[a.kind] - KIND_ORDER[b.kind]);
    return {
      ...p, state, stateWords: JOURNEY_WORDS.phaseStates[state], current: p.id === shown, next: p.id === nextPhase,
      finished: mine.length > 0 && mine.every((i) => i.state === "submitted"),
      later, afterSignUp, coming, firstAfterSignUp: p.id === firstAfter,
      note: afterSignUp ? null : coming !== null ? JOURNEY_WORDS.coming(coming) : null,
      outputs, others,
      listed: { items: both, notOpenYet: both.length === 0 },
      eligibilityFirst: p.id === "quantify" && rulingInForce(record, options.changes) === null && both.length === 0,
    };
  });
  return { door, current: shown, rail, recordWords: JOURNEY_WORDS.projectRecord, standards: loaded.standards, methods: loaded.methods, agents: loaded.agents.map((a) => a.agent), ruled: rulingInForce(record, options.changes) !== null, rulingFactsChanged: map.rulingFactsChanged };
}

/**
 * THE ONE WAY TO OPEN A PHASE'S FIRST REAL ITEM IN THE CENTER BY ITSELF (the maintainer, 4 Dec), so no tab opens on a blank
 * center. A site calls it when a tab opens or the phase changes, and opens what it returns (`onOpen`'s `id` and `shelf`).
 * `phase` defaults to the current phase, or, where no phase is current, the first phase that has anything. `shelf` narrows
 * it to one shelf (the Library tab wants the first document, the Workspace tab the first tool). The first is the first listed:
 * tools and activities before documents. Null when the phase holds nothing real: the site then says "coming soon"
 * (`JOURNEY_WORDS.notOpenYet`) in its center, and never draws a blank one.
 */
export function firstItem(view: RailViewData, options: { phase?: PhaseId; shelf?: Shelf } = {}): RailItem | null {
  const phase = options.phase ?? view.current ?? view.rail.find((p) => p.listed.items.length > 0)?.id;
  const found = view.rail.find((p) => p.id === phase);
  return found?.listed.items.find((i) => options.shelf === undefined || i.shelf === options.shelf) ?? null;
}

/**
 * ONE SHELF, FOR THE CURRENT PHASE (B8): the Library is the current phase's formal outputs, the Workspace its activities,
 * inputs and tools. The same things as the rail lists, so the two cannot disagree. Empty when no phase is current.
 */
export function shelfOf(view: RailViewData, shelf: Shelf): RailGroup {
  const phase = view.rail.find((p) => p.current);
  if (phase === undefined) return { items: [], notOpenYet: true };
  return shelf === "library" ? phase.outputs : phase.others;
}
