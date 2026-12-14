/**
 * THE PROJECT RECORD'S ROWS, one list for both of its faces (the console target of 12 Dec, change 5; pictures 5 and 6): the form the person
 * fills in, with the team lead beside it, and the saved page that reads as a plain page. Core owns every row's words and choices, so no site
 * writes a record row of its own.
 *
 * - The person writes every fact here, and only here (`writeRecordRow`). No agent writes a fact from what the person said
 *   (`docs/who-writes-each-fact.md`).
 * - The type is never picked. It shows as worked out from the answers (`typeRow`), from the water source, the treatment and home use.
 * - A yes-or-no fact shows only when a method asks it of this project, or the record already holds it.
 */
import { EMPTY_WORDS, projectName } from "./consoleWords.js";
import { COUNTRY_NAMES, countryName } from "./countryNames.js";
import { FACT_NAMES } from "./factNames.js";
import { TREATMENTS, TREATMENT_LABEL, WATER_SOURCES, YES_NO_FACTS, type Treatment, type WaterSource } from "./projectKinds.js";
import { STAGE_WORDS, typeWords } from "./projectWords.js";
import { clearByPerson, trackChanges, writeByPerson, type ChangeEntry, type ChangeLog } from "./changes.js";
import { CREW } from "./crew.js";
import {
  HOME_USES,
  PROJECT_STAGES,
  START_DATE,
  TEXT_LIMITS,
  WORKED_TYPE_NOTE,
  factText,
  carbonAnswer,
  waterAnswer,
  type FactKey,
  type GivenFacts,
  type HomeUse,
  type ProjectRecord,
  type ProjectStage,
  type Source,
} from "./record.js";

/** A row of the record. Each is one fact, except "population", which is the count and its unit. */
export type YesNoFact = (typeof YES_NO_FACTS)[number];
export type RecordRowKey = "name" | "does" | "stage" | "startDate" | "country" | "population" | "waterSource" | "treatment" | "homeUse" | YesNoFact;

/** One choice in a list: the value the record holds, and the words the person reads. */
export interface Choice {
  value: string;
  label: string;
}

export type RowInput =
  | { kind: "text"; limit: number }
  | { kind: "long text"; limit: number }
  | { kind: "choice"; choices: readonly Choice[]; placeholder: string }
  | { kind: "month and year" }
  | { kind: "count"; units: readonly Choice[] };

export interface RecordRow {
  key: RecordRowKey;
  /** The label on the form. */
  label: string;
  /** The label on the saved page. */
  pageLabel: string;
  input: RowInput;
  /** The value as the saved page shows it, or null when it is blank. */
  shown: string | null;
  /** The value as the form's box holds it ("" when blank). The count row's is the count, with `unit` beside it. */
  value: string;
  unit?: string;
}

const PICK_ONE = "Pick one";
const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** The words of each choice. Core's, so both sites say them the same way. */
export const SOURCE_WORDS: Record<WaterSource, string> = {
  new: "A new source",
  restored: "A source brought back after it had stopped",
  existing: "A source people already use",
};
export const HOME_USE_WORDS: Record<HomeUse, string> = { yes: "Yes", no: "No", "not sure": "Not sure" };
const YES_NO: readonly Choice[] = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
];
export const UNIT_WORDS = { people: "People", households: "Households" } as const;
export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] as const;

/** The row words: the form's label, and the saved page's where it differs. */
export const RECORD_ROW_WORDS: Record<RecordRowKey, { label: string; pageLabel?: string; placeholder?: string }> = {
  name: { label: "Name" },
  does: { label: "Description" },
  stage: { label: "Stage" },
  startDate: { label: "When it starts running", pageLabel: "Starts running" },
  country: { label: "Country" },
  population: { label: "People served" },
  waterSource: { label: "The water source", placeholder: "Pick one: new, restored, or already in use" },
  treatment: { label: "Where the water is treated" },
  homeUse: { label: "Whether people use the water", pageLabel: "People use the water" },
  sourceSafe: { label: cap(FACT_NAMES.sourceSafe) },
  outThreeMonths: { label: cap(FACT_NAMES.outThreeMonths) },
  repairPlanned: { label: cap(FACT_NAMES.repairPlanned) },
  noRepairThreeMonths: { label: cap(FACT_NAMES.noRepairThreeMonths) },
  publicPiped: { label: cap(FACT_NAMES.publicPiped) },
  pipedShownUnsafe: { label: cap(FACT_NAMES.pipedShownUnsafe) },
};

/** Every row key, in one list, for a field an agent may point to. */
export const RECORD_ROW_KEYS = Object.keys(RECORD_ROW_WORDS) as RecordRowKey[];

/** The words above the type, and the type's own label. */
export const RECORD_FORM_WORDS = {
  workedOut: "Worked out from your answers",
  type: "Type",
  filled: (filled: number, rows: number) => `${filled} of ${rows} filled`,
  edit: "Edit",
  saved: (date: string) => `Saved ${date}`,
  /** A value the form could not keep (A's risk 1). The record keeps what it held. */
  notKept: (row: string, value: string) => `${row}: "${value}" could not be kept, so the record still holds what it had. Pick it from the list or type it again.`,
  /** A box emptied on the form. */
  cleared: (row: string) => `${row} is blank now.`,
} as const;

/** "2027-03" as "March 2027", "2027" as "2027". */
export function startDateWords(value: string): string {
  const [year, month] = value.split("-");
  return month === undefined ? year! : `${MONTHS[Number(month) - 1]} ${year}`;
}

const MAIN_ROWS: readonly RecordRowKey[] = ["name", "does", "stage", "startDate", "country", "population", "waterSource", "treatment", "homeUse"];

/** The yes-or-no facts this project shows: those a method asks of it now, and those the record holds. */
function yesNoRows(record: ProjectRecord): YesNoFact[] {
  const asked = new Set<string>();
  for (const a of [carbonAnswer(record.facts), waterAnswer(record.facts)]) if (a.says === "ask") asked.add(a.fact);
  return YES_NO_FACTS.filter((k) => asked.has(k) || record.facts[k] !== undefined);
}

function row(record: ProjectRecord, key: RecordRowKey): RecordRow {
  const f = record.facts;
  const w = RECORD_ROW_WORDS[key];
  const base = { key, label: w.label, pageLabel: w.pageLabel ?? w.label };
  const choice = (choices: readonly Choice[], held: string | undefined): RecordRow => ({
    ...base,
    input: { kind: "choice", choices, placeholder: w.placeholder ?? PICK_ONE },
    value: held ?? "",
    shown: held === undefined ? null : (choices.find((c) => c.value === held)?.label ?? held),
  });
  switch (key) {
    case "name":
      return { ...base, input: { kind: "text", limit: TEXT_LIMITS.name }, value: f.name ?? "", shown: f.name ?? null };
    case "does":
      return { ...base, input: { kind: "long text", limit: TEXT_LIMITS.does }, value: f.does?.value ?? "", shown: f.does?.value ?? null };
    case "stage":
      return choice(STAGE_WORDS.map((s) => ({ value: s.id, label: cap(s.words) })), f.stage?.value);
    case "startDate":
      return { ...base, input: { kind: "month and year" }, value: f.startDate?.value ?? "", shown: f.startDate === undefined ? null : startDateWords(f.startDate.value) };
    case "country":
      return choice(COUNTRY_NAMES.map(([value, label]) => ({ value, label })), record.place.country?.value);
    case "population": {
      const p = f.population?.value;
      const units: Choice[] = [
        { value: "people", label: UNIT_WORDS.people },
        { value: "households", label: UNIT_WORDS.households },
      ];
      const shown = p?.served === undefined ? null : p.mode === undefined ? String(p.served) : `${p.served.toLocaleString("en-US")} ${p.mode}`;
      return { ...base, input: { kind: "count", units }, value: p?.served === undefined ? "" : String(p.served), ...(p?.mode === undefined ? {} : { unit: p.mode }), shown };
    }
    case "waterSource":
      return choice(WATER_SOURCES.map((s) => ({ value: s, label: SOURCE_WORDS[s] })), f.waterSource?.value);
    case "treatment":
      return choice(TREATMENTS.map((t) => ({ value: t, label: TREATMENT_LABEL[t] })), f.treatment?.value);
    case "homeUse":
      return choice(HOME_USES.map((h) => ({ value: h, label: HOME_USE_WORDS[h] })), f.homeUse?.value);
    default: {
      const held = f[key]?.value;
      return choice(YES_NO, held === undefined ? undefined : held ? "yes" : "no");
    }
  }
}

/** The record's rows, in the form's order. */
export function recordRows(record: ProjectRecord): RecordRow[] {
  return [...MAIN_ROWS, ...yesNoRows(record)].map((k) => row(record, k));
}

/** The worked-out type, as the form and the page show it: the type's name, or the words that say it fills in later. */
export function typeRow(record: ProjectRecord): { label: string; shown: string; workedOut: boolean } {
  const t = record.facts.type?.value;
  const name = t === undefined ? undefined : typeWords(t)?.name;
  if (name !== undefined) return { label: RECORD_FORM_WORDS.type, shown: name, workedOut: true };
  // Every fact the type is worked out from is given, and still no type: today's pathways cover safe water supply, and this project is not
  // one (the coach's call of 13 Dec). The wider types are filed in the methods family.
  const f = record.facts;
  const allGiven = f.waterSource !== undefined && f.treatment !== undefined && f.homeUse !== undefined;
  return { label: RECORD_FORM_WORDS.type, shown: allGiven ? EMPTY_WORDS.typeNotWorkedOut : EMPTY_WORDS.typeWaits, workedOut: false };
}

/** True when the type cannot be worked out because the project is not a safe water supply (`typeRow` says "not worked out yet"). */
export function outsideTodaysTypes(record: ProjectRecord): boolean {
  return typeRow(record).shown === EMPTY_WORDS.typeNotWorkedOut;
}

/** "6 of 9 filled". */
export function filledLine(rows: readonly RecordRow[]): string {
  return RECORD_FORM_WORDS.filled(rows.filter((r) => r.shown !== null).length, rows.length);
}

/** The record's title: the project's name, or core's one name for a project with none. */
export function recordTitle(record: ProjectRecord): string {
  return projectName(record.facts.name);
}

/** The row a fact sits in, for the field the team lead is asking about. Null for a fact the form does not hold (the basin, a calculator's input). */
export function rowOf(fact: FactKey): RecordRowKey | null {
  if (fact === "population.served" || fact === "population.mode") return "population";
  if (fact === "placeWords" || fact === "technology" || fact === "type" || fact === "technologyClass" || fact === "basin") return null;
  return (MAIN_ROWS as readonly string[]).includes(fact) || (YES_NO_FACTS as readonly string[]).includes(fact) ? (fact as RecordRowKey) : null;
}

// ── The person writes a row ───────────────────────────────────────────────────────────────────────────────────────

/** One change on the form: the row, and the value from its box. The count row may change its unit alone. */
export interface RowChange {
  key: RecordRowKey;
  value: string;
  unit?: "people" | "households";
}

/** What a change on the form gives: the given facts, or null when the box's value is not one the row takes (left as it was). */
export function givenOf(change: RowChange): GivenFacts | null {
  const v = change.value.trim();
  switch (change.key) {
    case "name":
      return v === "" ? null : { name: v };
    case "does":
      return v === "" ? null : { does: v };
    case "stage":
      return (PROJECT_STAGES as readonly string[]).includes(v) ? { stage: v as ProjectStage } : null;
    case "startDate":
      return START_DATE.test(v) ? { startDate: v } : null;
    case "country":
      return COUNTRY_NAMES.some(([iso]) => iso === v) ? { country: v } : null;
    case "population": {
      const n = v === "" ? undefined : Number(v);
      if (n !== undefined && !(Number.isFinite(n) && n > 0)) return null;
      const p = { ...(n === undefined ? {} : { served: n }), ...(change.unit === undefined ? {} : { mode: change.unit }) };
      return Object.keys(p).length === 0 ? null : { population: p };
    }
    case "waterSource":
      return (WATER_SOURCES as readonly string[]).includes(v) ? { waterSource: v as WaterSource } : null;
    case "treatment":
      return (TREATMENTS as readonly string[]).includes(v) ? { treatment: v as Treatment } : null;
    case "homeUse":
      return (HOME_USES as readonly string[]).includes(v) ? { homeUse: v as HomeUse } : null;
    default:
      return v === "yes" || v === "no" ? { [change.key]: v === "yes" } : null;
  }
}

/** The facts one row holds, for clearing it. */
function rowFacts(key: RecordRowKey): FactKey[] {
  return key === "population" ? ["population.served"] : [key];
}

/** What one write on the form came to. */
export interface RowWrite {
  record: ProjectRecord;
  log: ChangeLog;
  entries: ChangeEntry[];
  /**
   * The row whose value could not be kept, or null. The record keeps what it held before, so a date typed in words never empties the
   * stored date. A site never says "Saved" for a write that dropped a value: it shows `droppedLine` (A's risk 1).
   */
  dropped: { key: RecordRowKey; value: string } | null;
  /** True when the person emptied the box and the fact came off. */
  cleared: boolean;
}

/**
 * THE PERSON WRITES ONE ROW of the record form. It goes through `writeByPerson` (or `clearByPerson`, for an emptied box) from the Project
 * Record page, so the checks are the same as everywhere, the type is worked out again from the facts, and the change list gets one entry
 * for each fact that changed, written as the person's (never an agent's). A value core cannot take leaves the record as it was and comes
 * back as `dropped`. The site saves what comes back. The record handed in is not changed.
 */
export function writeRecordRow(
  record: ProjectRecord,
  change: RowChange,
  options: { log?: ChangeLog; saved?: boolean; at?: string } = {},
): RowWrite {
  const log = options.log ?? { entries: [] };
  const writer = { via: "record page" as const, by: "person" as const, ...(options.at === undefined ? {} : { at: options.at }) };
  const v = change.value.trim();
  // AN EMPTIED BOX BLANKS THAT FACT (the coach's call of 13 Dec), as the person's own write. The count row's unit alone is not an emptied box.
  if (v === "" && !(change.key === "population" && change.unit !== undefined)) {
    const done = clearByPerson(record, rowFacts(change.key));
    return { ...trackChanges(record, done.record, writer, log), dropped: null, cleared: done.cleared.length > 0 };
  }
  const given = givenOf(change);
  if (given === null) return { record, log, entries: [], dropped: { key: change.key, value: change.value }, cleared: false };
  const done = writeByPerson(record, RECORD_FORM_WRITER, given, { via: "record page", by: "owner", ...(options.saved === undefined ? {} : { saved: options.saved }) });
  const out = trackChanges(record, done.record, writer, log);
  // Nothing changed, and the box does not say what the record already holds: the value was refused (too long, out of range).
  const held = row(record, change.key);
  const same = held.value === v && (change.unit === undefined || held.unit === change.unit);
  return { ...out, dropped: out.entries.length === 0 && !same ? { key: change.key, value: change.value } : null, cleared: false };
}

/** The line a form shows for a value it could not keep. Never "Saved". */
export function droppedLine(dropped: { key: RecordRowKey; value: string }): string {
  return RECORD_FORM_WORDS.notKept(RECORD_ROW_WORDS[dropped.key].label, dropped.value.trim());
}

// ── Who gave each fact (A 7.1: the row marks and the "who gave it" help, as core's words) ─────────────────────────────

/** The mark beside a row: who gave its value. */
export type RowMark = "you" | "screening" | "worked out" | "agent" | "site";

/** The words of each mark, and its help line. */
export const WHO_GAVE_WORDS = {
  you: { mark: "You", help: "You gave this on the project record." },
  screening: { mark: "Screening", help: "Carried over from your free screening." },
  "worked out": { mark: "Worked out", help: "Worked out from your answers." },
  agent: { mark: "From a chat", help: (name: string) => `${name} filled this in from what you said.` },
  site: { mark: "Set up", help: "Filled in when the project was set up." },
} as const;

/** Who gave a source, as a mark. */
function markOf(source: Source): RowMark {
  if (source.note === WORKED_TYPE_NOTE) return "worked out";
  if (source.by === "person") return /screening/.test(source.note) ? "screening" : "you";
  return source.by === "site intake" ? "site" : "agent";
}

/** The source of the fact a row holds, or null when the row is blank. */
function sourceOf(record: ProjectRecord, key: RecordRowKey | "type"): Source | null {
  if (key === "country") return record.place.country?.source ?? null;
  if (key === "name") return record.facts.name === undefined ? null : { by: "person", note: "given on the Project Record page" };
  if (key === "population") return record.facts.population?.partSources?.served ?? record.facts.population?.source ?? null;
  const f = (record.facts as Record<string, { source?: Source } | undefined>)[key];
  return f?.source ?? null;
}

/** WHO GAVE A ROW'S VALUE: its mark and help line, in core's words. Null when the row is blank. */
export function whoGave(record: ProjectRecord, key: RecordRowKey | "type"): { mark: RowMark; words: string; help: string } | null {
  if (key !== "type" && key !== "country" && key !== "name" && key !== "population" && factText(record, key) === undefined) return null;
  const source = sourceOf(record, key);
  if (source === null) return null;
  const mark = markOf(source);
  const w = WHO_GAVE_WORDS[mark];
  const agent = CREW.find((c) => c.id === source.by)?.name ?? "An agent";
  return { mark, words: w.mark, help: typeof w.help === "function" ? w.help(agent) : w.help };
}

/** The agent whose page the form is on, for the change list: the team lead, who sits beside it. He writes nothing himself. */
const RECORD_FORM_WRITER = "wellington" as const;

/** The country's name, for the saved page and a sentence. */
export { countryName };
