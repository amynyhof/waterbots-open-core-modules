/**
 * THE CHANGE LIST, AND WHEN TWO WRITES MEET (one record, the whole journey; the maintainer's rulings of 5 Dec 2026).
 *
 * The record keeps each fact's value and its source, and a REVISION: a whole number that goes up by one with every write that changes
 * a fact (`record.ts`). The change list is a record of its own, kept for the life of the project, beside the project record and not
 * inside it. It is not the evidence log: how that log is locked is the engineer's item in family 10. A site saves it when it saves
 * the project, and hands it back as it came.
 *
 * What it is for: an agent is told what changed since its last turn (`changedSince`, `changeWords`), and the eligibility agent
 * knows when a fact her ruling reads was changed by someone else (`rulingAgain`, `agentMap.ts`).
 *
 * THE RULES WHEN TWO WRITES MEET (design page, section 3):
 * 1. A person's fact is never overwritten by an agent: an agent fills only blanks (`addGivenFacts`), and a fact offered against a
 *    held one is listed as kept (`AddedFacts.kept`), so the agent says the record already holds it.
 * 2. The person may change their own fact, in a chat, in a tool or on the Project Record page: the later write of the two stands,
 *    and both are the person's (`writeByPerson`).
 * 3. A fact core works out is never typed in. Core refuses it and says so (`PersonWrite.workedOut`).
 * 4. Her ruling is written only by her check (`ruleOn`). Nothing here writes it.
 * 5. A screening that exists never changes (`newScreening`); a saved project's kind facts change only on the Project Record page.
 */
import { FACT_NAMES } from "./factNames.js";
import { KIND_FACTS } from "./projectKinds.js";
import {
  FACT_KEYS,
  changeFacts,
  factText,
  nextRevision,
  takeOff,
  typeWasWorkedOut,
  underTodaysRules,
  type AgentId,
  type ChangedFacts,
  type FactKey,
  type GivenFacts,
  type ProjectRecord,
  type Source,
  type Via,
} from "./record.js";

/** One change to one fact: the fact, what it was, what it became, who wrote it and where, and the revision it made. */
export interface ChangeEntry {
  revision: number;
  fact: FactKey;
  /** The value before, as plain text. Left out when the fact was blank. */
  before?: string;
  /** The value after, as plain text. Left out when the fact was taken off. */
  after?: string;
  by: Source["by"];
  via: Via;
  /** The agent whose chat or tool it was, or whose check wrote it. */
  agent?: AgentId;
  /** When, as an ISO date and time, when the site gives one. Core keeps no clock. */
  at?: string;
}

/** A project's change list. Plain values, so a site stores it as it is. */
export interface ChangeLog {
  entries: ChangeEntry[];
}

export function emptyChangeLog(): ChangeLog {
  return { entries: [] };
}

/** Who made a write. */
export interface Writer {
  via: Via;
  agent?: AgentId;
  by?: Source["by"];
  at?: string;
}

/**
 * WRITES THE DIFFERENCE INTO THE LIST. Call it around any write, with the record before and the record after: it finds every fact
 * that differs (`FACT_KEYS`), adds one entry for each, and makes sure the revision went up once. Facts changed together in one write
 * are one revision. The record handed in is not changed.
 */
export function trackChanges(before: ProjectRecord, after: ProjectRecord, writer: Writer, log: ChangeLog = emptyChangeLog()): { record: ProjectRecord; log: ChangeLog; entries: ChangeEntry[] } {
  const start = before.revision ?? 0;
  const diffs = FACT_KEYS.filter((k) => factText(before, k) !== factText(after, k));
  if (diffs.length === 0) return { record: after, log, entries: [] };
  const revision = (after.revision ?? 0) > start ? after.revision! : start + 1;
  const entries = diffs.map((fact): ChangeEntry => {
    const was = factText(before, fact);
    const now = factText(after, fact);
    return {
      revision,
      fact,
      ...(was === undefined ? {} : { before: was }),
      ...(now === undefined ? {} : { after: now }),
      by: writer.by ?? "person",
      via: writer.via,
      ...(writer.agent === undefined ? {} : { agent: writer.agent }),
      ...(writer.at === undefined ? {} : { at: writer.at }),
    };
  });
  return { record: { ...after, revision }, log: { entries: [...log.entries, ...entries] }, entries };
}

/** The changes made after a revision, oldest first. With `except`, leaving out the writes of one kind (such as her own check's). */
export function changesSince(log: ChangeLog, revision: number, except: readonly Via[] = []): ChangeEntry[] {
  return log.entries.filter((c) => c.revision > revision && !except.includes(c.via));
}

/** One change in a plain sentence: "the water source changed from new to restored". */
export function changeSentence(c: ChangeEntry): string {
  const name = FACT_NAMES[c.fact];
  const show = (v: string | undefined) => (v === undefined ? "blank" : v.startsWith("{") || v.startsWith("[") ? "a new reading" : v);
  if (c.before === undefined) return `${name} was given: ${show(c.after)}`;
  if (c.after === undefined) return `${name} was taken off`;
  return `${name} changed from ${show(c.before)} to ${show(c.after)}`;
}

/** Several changes as one line an agent reads, or null when there are none. */
export function changeWords(entries: readonly ChangeEntry[]): string | null {
  if (entries.length === 0) return null;
  return entries.map(changeSentence).join("; ") + ".";
}

/**
 * WHAT AN AGENT IS TOLD AT ITS NEXT TURN: what changed since the revision it last saw, written by anyone but itself. Facts, never a
 * line to say. Empty when nothing did.
 */
export function changedSinceLines(log: ChangeLog, since: number, agent?: AgentId): string[] {
  return changesSince(log, since)
    // What the person told this agent in its own chat is not a change "by someone else": core's own line already said what went in, and
    // listing it here made him say "I see you added a few details on the record yourself" (the builder's third test round, 26 Dec, F1.147).
    .filter((c) => !(agent !== undefined && c.agent === agent && (c.via === "her check" || c.via === "chat")))
    .map((c) => `${changeSentence(c)} (${c.by === "person" ? "the person" : String(c.by)}, in ${viaWords(c)}).`);
}

function viaWords(c: ChangeEntry): string {
  switch (c.via) {
    case "chat":
      return c.agent === undefined ? "a chat" : `${c.agent}'s chat`;
    case "tool":
      return c.agent === undefined ? "a tool" : `${c.agent}'s tool`;
    case "record page":
      return "the Project Record page";
    case "site intake":
      return "the site's intake";
    case "her check":
      return "her check";
    case "core":
      return "core's own working out";
  }
}

// ── The person writes ────────────────────────────────────────────────────────────────────────────────────────────

/** What a person's write came to. */
export interface PersonWrite extends ChangedFacts {
  /** Facts the person already had on the record, now changed to what they just said. */
  overwritten: FactKey[];
  /** Facts core works out: refused, with nothing written. */
  workedOut: FactKey[];
}

const KIND_OR_HOME: readonly FactKey[] = [...KIND_FACTS, "homeUse"];

/** Takes one fact off a record (a copy). */
function clear(out: ProjectRecord, key: FactKey): void {
  const { facts, place } = out;
  switch (key) {
    case "name":
      delete facts.name;
      break;
    case "technology":
      delete facts.technology;
      break;
    case "population.served":
    case "population.mode":
    case "population.householdSize": {
      const part = key.slice("population.".length) as "served" | "mode" | "householdSize";
      if (facts.population !== undefined) {
        delete facts.population.value[part];
        if (facts.population.partSources !== undefined) delete facts.population.partSources[part];
      }
      break;
    }
    case "country":
      delete place.country;
      break;
    case "basin":
      delete place.basin;
      break;
    case "placeWords":
      delete place.words;
      break;
    default:
      delete (facts as Record<string, unknown>)[key];
  }
}

/** Puts one fact back from the record it came from (a copy of the part). */
function restore(out: ProjectRecord, from: ProjectRecord, key: FactKey): void {
  const { facts, place } = out;
  const was = structuredClone(from);
  switch (key) {
    case "name":
      if (was.facts.name !== undefined) facts.name = was.facts.name;
      break;
    case "technology":
      if (was.facts.technology !== undefined) facts.technology = was.facts.technology;
      break;
    case "population.served":
    case "population.mode":
    case "population.householdSize": {
      const part = key.slice("population.".length) as "served" | "mode" | "householdSize";
      const held = was.facts.population?.value[part];
      if (held !== undefined) {
        facts.population = facts.population ?? { value: {}, source: was.facts.population!.source };
        (facts.population.value as Record<string, unknown>)[part] = held;
        const heldSource = was.facts.population!.partSources?.[part];
        if (heldSource !== undefined) facts.population.partSources = { ...facts.population.partSources, [part]: heldSource };
      }
      break;
    }
    case "country":
      if (was.place.country !== undefined) place.country = was.place.country;
      break;
    case "basin":
      if (was.place.basin !== undefined) place.basin = was.place.basin;
      break;
    case "placeWords":
      if (was.place.words !== undefined) place.words = was.place.words;
      break;
    default:
      if ((was.facts as Record<string, unknown>)[key] !== undefined) (facts as Record<string, unknown>)[key] = (was.facts as Record<string, unknown>)[key];
  }
}

/** True when what the person gave differs from what the record holds, for one fact. */
function differs(record: ProjectRecord, given: GivenFacts, key: FactKey): boolean {
  // Offered against a blank, the fact would simply be added, so it is no change: only a held value that says something else is.
  const held = factText(record, key);
  if (held === undefined) return false;
  const offered = factTextOfGiven(given, key);
  return offered !== undefined && offered !== held;
}

function factTextOfGiven(given: GivenFacts, key: FactKey): string | undefined {
  const plain = (v: unknown): string | undefined => (v === undefined ? undefined : typeof v === "object" && v !== null ? JSON.stringify(v) : String(v));
  switch (key) {
    case "technology":
      return given.technology === undefined ? undefined : plain({ label: given.technology.label, code: given.technology.code });
    case "population.served":
      return plain(given.population?.served);
    case "population.mode":
      return plain(given.population?.mode);
    case "population.householdSize":
      return plain(given.population?.householdSize);
    case "basin":
      return given.basin === undefined ? undefined : plain({ id: given.basin.id, level: given.basin.level, stressLabel: given.basin.stressLabel });
    default:
      return plain((given as Record<string, unknown>)[key]);
  }
}

/**
 * THE PERSON WRITES A FACT, in a chat, a tool or on the Project Record page. The later write stands, over the person's own earlier
 * one: the old value is taken off, the new one goes through the same checks as a typed one (a refused number leaves the old value as
 * it was), and the source says where it was written. The kind facts and home use change as `changeFacts` says (a saved project's
 * only on the Project Record page). A fact core works out is refused. A write in a tool is never a question an agent asked.
 *
 * A person's change in a tool is the person's write, and the agent is told (`changedSinceLines`). Returns a new record; the one
 * handed in is not changed. Call `trackChanges` around it to write the change list.
 */
export function writeByPerson(
  record: ProjectRecord,
  agent: AgentId,
  given: GivenFacts,
  options: { via?: Extract<Via, "chat" | "tool" | "record page">; saved?: boolean; by?: "agent" | "owner" } = {},
): PersonWrite {
  const via = options.via ?? "chat";
  const start = structuredClone(record);
  const overwritten: FactKey[] = [];
  const workedOut: FactKey[] = [];
  const rest: GivenFacts = { ...given };
  for (const key of FACT_KEYS) {
    if (KIND_OR_HOME.includes(key) || !differs(record, given, key)) continue;
    if (key === "technology" && underTodaysRules(record.facts)) {
      // A project under today's rules has its technology worked out from its facts: a typed label cannot change it.
      delete rest.technology;
      workedOut.push(key);
      continue;
    }
    clear(start, key);
    overwritten.push(key);
  }
  const done = changeFacts(start, agent, rest, { ...(options.saved === undefined ? {} : { saved: options.saved }), ...(options.by === undefined ? {} : { by: options.by }), via, asked: false });
  // A value that did not go in (refused, or too long) leaves the person's earlier one in place.
  const kept = overwritten.filter((k) => !done.added.includes(k));
  for (const k of kept) restore(done.record, record, k);
  const now = overwritten.filter((k) => done.added.includes(k));
  // THE SOURCE SAYS THE PERSON GAVE IT, PART BY PART (F10.2). The count of people has a source for each part. When the person changes a part, only that
  // part's source is theirs, with where; the other parts keep the sources they had. The fact's own source says the person gave it only once every part is theirs.
  const parts = now.flatMap((k) => (k.startsWith("population.") ? [k.slice("population.".length) as "served" | "mode" | "householdSize"] : []));
  const pop = done.record.facts.population;
  if (parts.length > 0 && pop !== undefined) {
    const where = via === "tool" ? "the tool" : via === "record page" ? "the Project Record page" : `${agent}'s chat`;
    const partSources = { ...pop.partSources };
    for (const part of parts) partSources[part] = { by: "person", note: `changed by the person: population.${part} given in ${where}` };
    for (const part of ["served", "mode", "householdSize"] as const) if (pop.value[part] !== undefined && partSources[part] === undefined) partSources[part] = record.facts.population?.partSources?.[part] ?? record.facts.population?.source ?? pop.source;
    pop.partSources = partSources;
    const held = (["served", "mode", "householdSize"] as const).filter((part) => pop.value[part] !== undefined);
    if (held.every((part) => partSources[part]?.note.startsWith("changed by the person") === true)) pop.source = { by: "person", note: `changed by the person: ${parts.map((p) => `population.${p}`).join(", ")} given in ${where}` };
  }
  // A refusal that took nothing off must not leave the revision moved.
  if (done.added.length === 0 && done.changed.length === 0) {
    if (record.revision === undefined) delete done.record.revision;
    else done.record.revision = record.revision;
  }
  return { ...done, overwritten: now, workedOut };
}

/**
 * THE PERSON CLEARS A FACT on the Project Record page (the coach's call of 13 Dec: an emptied box blanks that fact, as the person's own write).
 * The fact comes off. When it is one the kind or home use is read from, a type core worked out comes off with it, every reading comes off and
 * the eligibility agent is called again, and a figure that no longer fits comes off, as when the fact changes. A type the person gave, and
 * a fact core works out, are not cleared here. Returns a new record with the revision moved once; the one handed in is not changed. Call
 * `trackChanges` around it to write the change list.
 */
export function clearByPerson(record: ProjectRecord, keys: readonly FactKey[]): { record: ProjectRecord; cleared: FactKey[] } {
  const cleared = keys.filter((k) => k !== "type" && factText(record, k) !== undefined);
  if (cleared.length === 0) return { record, cleared };
  const out = structuredClone(record);
  for (const k of cleared) clear(out, k);
  const pop = out.facts.population;
  if (pop !== undefined && Object.keys(pop.value).length === 0) delete out.facts.population;
  if (cleared.some((k) => (KIND_FACTS as readonly FactKey[]).includes(k) || k === "homeUse")) {
    if (typeWasWorkedOut(out.facts)) delete out.facts.type;
    if (Object.keys(out.pathways).length + Object.keys(out.eligibility ?? {}).length > 0) {
      out.pathways = {};
      out.agents.phoebe = { ...out.agents.phoebe, done: false, factsChanged: true };
    }
    takeOff(record, out);
  }
  out.revision = nextRevision(record);
  return { record: out, cleared };
}

// ── Storage ──────────────────────────────────────────────────────────────────────────────────────────────────────

const VIAS: readonly Via[] = ["chat", "tool", "record page", "site intake", "her check", "core"];

/** Reads a change list as a site stored it, keeping only the entries that hold. Never throws. */
export function readChangeLog(value: unknown): ChangeLog {
  const out: ChangeLog = { entries: [] };
  const list = typeof value === "object" && value !== null ? (value as { entries?: unknown }).entries : undefined;
  if (!Array.isArray(list)) return out;
  for (const raw of list) {
    if (typeof raw !== "object" || raw === null) continue;
    const r = raw as Record<string, unknown>;
    const fact = FACT_KEYS.find((k) => k === r.fact);
    const via = VIAS.find((v) => v === r.via);
    if (fact === undefined || via === undefined || typeof r.revision !== "number" || !Number.isInteger(r.revision) || r.revision < 1) continue;
    const by = r.by === "person" || r.by === "site intake" ? r.by : typeof r.by === "string" && ["wellington", "phoebe", "bridget", "calvin", "violet"].includes(r.by) ? (r.by as Source["by"]) : "person";
    out.entries.push({
      revision: r.revision,
      fact,
      ...(typeof r.before === "string" ? { before: r.before } : {}),
      ...(typeof r.after === "string" ? { after: r.after } : {}),
      by,
      via,
      ...(typeof r.agent === "string" && ["wellington", "phoebe", "bridget", "calvin", "violet"].includes(r.agent) ? { agent: r.agent as AgentId } : {}),
      ...(typeof r.at === "string" ? { at: r.at } : {}),
    });
  }
  return out;
}
