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
import { KIND_FACTS, TREATMENTS, TREATMENT_LABEL, WATER_SOURCES, YES_NO_FACTS, type Treatment, type WaterSource } from "./projectKinds.js";
import { CLASS_WORDS, PROJECT_TYPE_WORDS, STAGE_WORDS, typeWords } from "./projectWords.js";
import { clearByPerson, trackChanges, writeByPerson, type ChangeEntry, type ChangeLog } from "./changes.js";
import { CREW } from "./crew.js";
import type { AgentMap } from "./agentMap.js";
import { householdSizeDefault } from "./householdSize.js";
import { asksFor } from "./facts.js";
import {
  DRINKING_WATER_TYPE,
  HOME_USES,
  PROJECT_STAGES,
  START_DATE,
  TEXT_LIMITS,
  WORKED_TYPE_NOTE,
  emptyRecord,
  factText,
  projectExists,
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
/**
 * THE EIGHT ROWS THE PAID SITE'S OLD EDITOR HAD (round 3, item 7). Each is shown only when core asks for it or the record holds it, as the
 * yes-or-no rows are. None changes what its fact means.
 */
export type MoreRowKey = "householdSize" | "pumpPower" | "accessLevel" | "withoutProjectM3PerYear" | "technologyClass" | "type" | "placeWords" | "basin";
export type RecordRowKey = "name" | "does" | "stage" | "startDate" | "country" | "population" | "waterSource" | "treatment" | "homeUse" | YesNoFact | MoreRowKey;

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
  | { kind: "count"; units: readonly Choice[] }
  /** A number box, with its unit beside it ("m³ a year"). `fallback` is a method default shown in the empty box, labelled, never written. */
  | { kind: "number"; unit: string; fallback?: { value: string; words: string } }
  /** No box: the value comes from another tool (the basin, from the map). */
  | { kind: "shown only"; where: string };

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
  /**
   * True for a row the set-up does not wait for: one of the eight rows shown because the record holds it or because it goes with another
   * answer (the household size beside a count in households), and not because core asks for it now. `filledLine` and `setupFinished` leave it out.
   */
  optional?: boolean;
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

/**
 * The row words: the form's label, the saved page's where it differs, and `said`, the row's name inside a sentence where the label is a
 * question (core's own lines say it: "Thanks, whether the water is for household use is in").
 */
export const RECORD_ROW_WORDS: Record<RecordRowKey, { label: string; pageLabel?: string; placeholder?: string; said?: string }> = {
  name: { label: "Name" },
  does: { label: "Description" },
  stage: { label: "Stage" },
  startDate: { label: "When it starts running", pageLabel: "Starts running" },
  country: { label: "Country" },
  population: { label: "People served" },
  waterSource: { label: "The water source", placeholder: "Pick one: new, restored, or already in use" },
  // The maintainer's words of 29 Dec (F1.157): the project's treatment, new or already running.
  treatment: { label: "Where the project treats the water" },
  // The maintainer's wording of 16 Dec.
  homeUse: { label: "Is the water for household use (drinking, cooking and other needs at home)?", pageLabel: "Whether the water is for household use", said: "Whether the water is for household use" },
  sourceSafe: { label: cap(FACT_NAMES.sourceSafe) },
  outThreeMonths: { label: cap(FACT_NAMES.outThreeMonths) },
  repairPlanned: { label: cap(FACT_NAMES.repairPlanned) },
  noRepairThreeMonths: { label: cap(FACT_NAMES.noRepairThreeMonths) },
  publicPiped: { label: cap(FACT_NAMES.publicPiped) },
  pipedShownUnsafe: { label: cap(FACT_NAMES.pipedShownUnsafe) },
  householdSize: { label: "People in each household" },
  pumpPower: { label: "What powers the pump" },
  accessLevel: { label: "Access to the water" },
  withoutProjectM3PerYear: { label: "Water before the project", pageLabel: "Water before the project" },
  technologyClass: { label: "Drinking-water class" },
  type: { label: "Type" },
  placeWords: { label: "Where it is, in your words", pageLabel: "Where it is", said: "Where it is" },
  basin: { label: "Basin" },
};

/** The words of the eight rows' choices and units. Core's, so both sites say them the same way. */
export const PUMP_POWER_WORDS: Record<NonNullable<GivenFacts["pumpPower"]>, string> = {
  hand: "By hand",
  gravity: "Gravity",
  solar: "Solar",
  diesel: "Diesel",
  grid: "Grid electricity",
};
export const ACCESS_LEVEL_WORDS: Record<NonNullable<GivenFacts["accessLevel"]>, string> = {
  full: "Full: at home or nearby, all year",
  limited: "Limited: for example at a school",
};
export const MORE_ROW_WORDS = {
  /** Beside the water before the project. */
  m3AYear: "m³ a year",
  /** Beside the household size. */
  perHousehold: "people",
  /** Beside a household size the person has not typed: the country default, and its source. */
  defaultTag: "default",
  defaultWords: (source: string): string => `Default: ${source}. Type your own to replace it.`,
  /** Where the basin comes from: it has no box here. */
  basinFromMap: "Pinned on the map",
  /** The basin, as the page shows it. */
  basin: (b: { id: number; level: number; stressLabel: string }) => `Basin ${b.id} (level ${b.level}): ${b.stressLabel}`,
} as const;

/** Every row key, in one list, for a field an agent may point to. */
export const RECORD_ROW_KEYS = Object.keys(RECORD_ROW_WORDS) as RecordRowKey[];

/** The words above the type, and the type's own label. */
export const RECORD_FORM_WORDS = {
  workedOut: "Worked out from your answers",
  /** "Project type", with no tag beside it (the walk of 15 Dec, finding 12). */
  type: "Project type",
  filled: (filled: number, rows: number) => `${filled} of ${rows} filled`,
  edit: "Edit",
  /** Under the form while a row the set-up needs is blank. The form has no Done button (the maintainer's ruling of 25 Dec, F1.129). */
  stillBlank: (blank: number) => (blank === 1 ? "1 box is still blank." : `${blank} boxes are still blank.`),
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
    case "householdSize": {
      // A METHOD VALUE WITH A COUNTRY DEFAULT (the maintainer, 15 Dec): the box shows the default, labelled, until the person types their own.
      // The default is never written to the record.
      const n = f.population?.value.householdSize;
      const d = householdSizeDefault(record.place.country?.value);
      const fallback = n === undefined && d !== null ? { value: String(d.value), words: MORE_ROW_WORDS.defaultWords(d.source) } : undefined;
      const shown = n !== undefined ? `${n.toLocaleString("en-US")} ${MORE_ROW_WORDS.perHousehold}` : d === null ? null : `${d.value.toLocaleString("en-US")} ${MORE_ROW_WORDS.perHousehold} (${MORE_ROW_WORDS.defaultTag})`;
      return { ...base, input: { kind: "number", unit: MORE_ROW_WORDS.perHousehold, ...(fallback === undefined ? {} : { fallback }) }, value: n === undefined ? "" : String(n), shown };
    }
    case "pumpPower":
      return choice(Object.entries(PUMP_POWER_WORDS).map(([value, label]) => ({ value, label })), f.pumpPower?.value);
    case "accessLevel":
      return choice(Object.entries(ACCESS_LEVEL_WORDS).map(([value, label]) => ({ value, label })), f.accessLevel?.value);
    case "withoutProjectM3PerYear": {
      const n = f.withoutProjectM3PerYear?.value;
      return { ...base, input: { kind: "number", unit: MORE_ROW_WORDS.m3AYear }, value: n === undefined ? "" : String(n), shown: n === undefined ? null : `${n.toLocaleString("en-US")} ${MORE_ROW_WORDS.m3AYear}` };
    }
    case "technologyClass":
      return choice(CLASS_WORDS.map((c) => ({ value: c.id, label: c.name })), f.technologyClass?.value);
    case "type":
      return choice(PROJECT_TYPE_WORDS.map((t) => ({ value: t.id, label: t.name })), f.type?.value);
    case "placeWords":
      return { ...base, input: { kind: "text", limit: TEXT_LIMITS.placeWords }, value: record.place.words?.value ?? "", shown: record.place.words?.value ?? null };
    case "basin": {
      const b = record.place.basin?.value;
      return { ...base, input: { kind: "shown only", where: MORE_ROW_WORDS.basinFromMap }, value: "", shown: b === undefined ? null : MORE_ROW_WORDS.basin(b) };
    }
    default: {
      const held = f[key]?.value;
      return choice(YES_NO, held === undefined ? undefined : held ? "yes" : "no");
    }
  }
}

/**
 * WHAT CORE ASKS FOR NOW (the attack on 123): pass the site's map, and core reads `asksFor(record, map).now` itself, so the form, the record's
 * face, the landing and the set-up always read the same list. `asks` overrides it, only for a caller with a list of its own (a package's own
 * needs); left out, the map's list is used. With neither, nothing is asked.
 */
export interface RowOptions {
  map?: AgentMap;
  asks?: readonly FactKey[];
}

/** The facts core asks for now, for these options: `asks` when given, else the map's `asksFor(record, map).now`, else none. */
export function askedNow(record: ProjectRecord, options: RowOptions = {}): readonly FactKey[] {
  if (options.asks !== undefined) return options.asks;
  return options.map === undefined ? [] : asksFor(record, options.map).now.map((a) => a.fact);
}

/**
 * THE EIGHT ROWS THIS RECORD SHOWS, in the form's order, each with whether the set-up waits for it. A row shows when core asks for its fact now
 * (`asks`) or the record holds it. Three show beside the answer they go with: the household size beside a count in households, the class beside
 * a drinking-water type, and the type itself on a project made under the older rules, whose type is picked and not worked out. Only a row core
 * asks for counts for the set-up. The basin has no box here (it is pinned on the map), so it never counts.
 */
function moreRows(record: ProjectRecord, asks: readonly FactKey[], place?: string): { key: MoreRowKey; optional: boolean }[] {
  const f = record.facts;
  const asked = (k: FactKey) => asks.includes(k);
  const out: { key: MoreRowKey; optional: boolean }[] = [];
  const add = (key: MoreRowKey, fact: FactKey, beside = false) => {
    if (asked(fact) || beside || factText(record, fact) !== undefined) out.push({ key, optional: !asked(fact) || key === "basin" });
  };
  // PEOPLE IN EACH HOUSEHOLD IS NEVER ASKED (the maintainer, 15 Dec, finding 10): the free site never shows the row and uses the country
  // default; the paid site shows it beside a count in households, with the default in it. It is always optional, so it never counts as a blank.
  if (place !== "free-site" && f.population?.value.mode === "households") out.push({ key: "householdSize", optional: true });
  add("placeWords", "placeWords");
  add("basin", "basin");
  add("pumpPower", "pumpPower");
  add("accessLevel", "accessLevel");
  add("withoutProjectM3PerYear", "withoutProjectM3PerYear");
  // The type is picked only on a project made under the older rules; under today's rules it is worked out, below the rows.
  if (projectExists(record)) add("type", "type", true);
  add("technologyClass", "technologyClass", f.type?.value === DRINKING_WATER_TYPE);
  return out;
}

/** Where each of the eight rows sits among core's rows: after the row named. */
const MORE_AFTER: Record<MoreRowKey, RecordRowKey> = {
  householdSize: "population",
  placeWords: "country",
  basin: "country",
  pumpPower: "homeUse",
  accessLevel: "homeUse",
  withoutProjectM3PerYear: "homeUse",
  type: "homeUse",
  technologyClass: "homeUse",
};

/**
 * The record's rows, in the form's order: the nine, the yes-or-no facts a method asks of this project, and those of the eight that show
 * (`moreRows`). Pass `asks` (the facts core asks for now) so a row core asks for shows while it is blank.
 */
export function recordRows(record: ProjectRecord, options: RowOptions = {}): RecordRow[] {
  const more = moreRows(record, askedNow(record, options), options.map?.place);
  const keys: { key: RecordRowKey; optional: boolean }[] = [];
  const after = (k: RecordRowKey) => more.filter((m) => MORE_AFTER[m.key] === k);
  for (const k of MAIN_ROWS) {
    keys.push({ key: k, optional: false });
    if (k !== "homeUse") keys.push(...after(k));
  }
  for (const k of yesNoRows(record)) keys.push({ key: k, optional: false });
  keys.push(...after("homeUse"));
  return keys.map(({ key, optional }) => ({ ...row(record, key), ...(optional ? { optional: true } : {}) }));
}

/**
 * THE ONE CALL THAT SAYS WHETHER THE SET-UP IS FINISHED (round 3, item 2), so no site decides it. True when every row the set-up waits for
 * is filled: the nine, every yes-or-no fact a method asks of this project now (the two that appear when the ninth box is filled among them),
 * and each of the eight that core asks for (read from the map). A project made under the older rules does not wait for the kind facts, which it cannot
 * take. The site shows the saved page when the person presses Done, or when this is true for a record opened on a later visit.
 */
export function setupFinished(record: ProjectRecord, options: RowOptions = {}): boolean {
  return setupBlank(record, options).length === 0;
}

/** The rows the set-up still waits for, in the form's order. */
export function setupBlank(record: ProjectRecord, options: RowOptions = {}): RecordRowKey[] {
  const old = projectExists(record);
  return recordRows(record, options)
    .filter((r) => r.optional !== true && r.shown === null && !(old && (KIND_FACTS as readonly string[]).includes(r.key)))
    .map((r) => r.key);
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

/** "6 of 9 filled": the rows the set-up waits for, not the ones shown only because they hold a value. */
export function filledLine(rows: readonly RecordRow[]): string {
  const counted = rows.filter((r) => r.optional !== true);
  return RECORD_FORM_WORDS.filled(counted.filter((r) => r.shown !== null).length, counted.length);
}

/** The record's title: the project's name, or core's one name for a project with none. */
export function recordTitle(record: ProjectRecord): string {
  return projectName(record.facts.name);
}

/** The facts each row holds: one each, but the count of people, which is the count and its unit. */
const ROW_FACTS: Record<RecordRowKey, readonly FactKey[]> = {
  ...(Object.fromEntries([...MAIN_ROWS, ...YES_NO_FACTS, "pumpPower", "accessLevel", "withoutProjectM3PerYear", "technologyClass", "type", "placeWords", "basin"].map((k) => [k, [k]])) as Record<RecordRowKey, FactKey[]>),
  population: ["population.served", "population.mode"],
  householdSize: ["population.householdSize"],
};

/**
 * The row a fact sits in, for the field the team lead is asking about. Null for a fact the form does not hold (the old projects' technology
 * label, the liters a day, the carbon method's V1.0 credit).
 */
export function rowOf(fact: FactKey): RecordRowKey | null {
  return RECORD_ROW_KEYS.find((k) => ROW_FACTS[k].includes(fact)) ?? null;
}

/** THE FACTS A ROW HOLDS (round 3, item 9: the reverse of `rowOf`), so no site keeps its own mapping. The count row holds two. */
export function factsOfRow(key: RecordRowKey): FactKey[] {
  return [...ROW_FACTS[key]];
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
    case "householdSize": {
      const n = Number(v);
      return v !== "" && Number.isFinite(n) && n > 0 ? { population: { householdSize: n } } : null;
    }
    case "pumpPower":
      return v in PUMP_POWER_WORDS ? { pumpPower: v as NonNullable<GivenFacts["pumpPower"]> } : null;
    case "accessLevel":
      return v in ACCESS_LEVEL_WORDS ? { accessLevel: v as NonNullable<GivenFacts["accessLevel"]> } : null;
    case "withoutProjectM3PerYear": {
      const n = Number(v);
      return v !== "" && Number.isFinite(n) && n >= 0 ? { withoutProjectM3PerYear: n } : null;
    }
    case "technologyClass":
      return CLASS_WORDS.some((c) => c.id === v) ? { technologyClass: v as NonNullable<GivenFacts["technologyClass"]> } : null;
    case "type":
      return PROJECT_TYPE_WORDS.some((t) => t.id === v) ? { type: v as NonNullable<GivenFacts["type"]> } : null;
    case "placeWords":
      return v === "" ? null : { placeWords: v };
    // The basin is pinned on the map: the form takes none.
    case "basin":
      return null;
    default:
      return v === "yes" || v === "no" ? { [change.key]: v === "yes" } : null;
  }
}

/** The facts one row holds, for clearing it. */
function rowFacts(key: RecordRowKey): FactKey[] {
  return key === "population" ? ["population.served"] : factsOfRow(key);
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
  options: { log?: ChangeLog; saved?: boolean; at?: string; heard?: true } = {},
): RowWrite {
  const log = options.log ?? { entries: [] };
  // WHAT HE HEARD IN THE CHAT (core's prefill) is written as given to him in the chat, never as typed on the record page: the person's still,
  // but the record says where they gave it, so nobody says they filled in the record themselves (the builder's tests of 26 Dec, F1.136).
  const via = options.heard === true ? ("chat" as const) : ("record page" as const);
  const writer = { via, by: "person" as const, ...(options.heard === true ? { agent: RECORD_FORM_WRITER } : {}), ...(options.at === undefined ? {} : { at: options.at }) };
  const v = change.value.trim();
  // AN EMPTIED BOX BLANKS THAT FACT (the coach's call of 13 Dec), as the person's own write. The count row's unit alone is not an emptied box.
  if (v === "" && !(change.key === "population" && change.unit !== undefined)) {
    const done = clearByPerson(record, rowFacts(change.key));
    return { ...trackChanges(record, done.record, writer, log), dropped: null, cleared: done.cleared.length > 0 };
  }
  const given = givenOf(change);
  if (given === null) return { record, log, entries: [], dropped: { key: change.key, value: change.value }, cleared: false };
  const done = writeByPerson(record, RECORD_FORM_WRITER, given, { via, ...(options.heard === true ? {} : { by: "owner" as const }), ...(options.saved === undefined ? {} : { saved: options.saved }) });
  const out = trackChanges(record, done.record, writer, log);
  // Nothing changed, and the box does not say what the record already holds: the value was refused (too long, out of range).
  const held = row(record, change.key);
  const same = held.value === v && (change.unit === undefined || held.unit === change.unit);
  return { ...out, dropped: out.entries.length === 0 && !same ? { key: change.key, value: change.value } : null, cleared: false };
}

/** A row's name inside one of core's sentences: its label, or `said` where the label is a question. */
export function rowSaid(key: RecordRowKey): string {
  const w = RECORD_ROW_WORDS[key];
  return w.said ?? w.label;
}

/** The line a form shows for a value it could not keep. Never "Saved". */
export function droppedLine(dropped: { key: RecordRowKey; value: string }): string {
  return RECORD_FORM_WORDS.notKept(rowSaid(dropped.key), dropped.value.trim());
}

// ── A chip that sets a fact (round 3, item 3; the form ruling's point 7) ─────────────────────────────────────────────

/** A chip that answers a field with a fixed list: the field, the value it writes, and the choice's own words. */
export interface FieldChip {
  field: RecordRowKey;
  value: string;
  label: string;
}

/** The longest list a row may offer as chips. A longer list (the countries) is picked on the form, and no chip stands for it. */
export const MOST_FIELD_CHIPS = 6;

/**
 * THE ROWS THE TEAM LEAD MAY POINT TO: every row of the form but three. He never names a type or a class (core works the type out, and the
 * eligibility agent asks the class), and the basin has no box (it is pinned on the map). Wellington's `HIS_ROWS` is this list.
 */
export const TEAM_LEAD_ROWS: readonly RecordRowKey[] = RECORD_ROW_KEYS.filter((k) => k !== "type" && k !== "technologyClass" && k !== "basin");

/**
 * THE CHIPS FOR A FIELD: when the team lead asks about a field with a fixed list, its chips are that field's own options, in core's words, each
 * carrying the field and the value. A field with no fixed list (a name, a number, a date) or a list too long to tap through (the countries) has
 * none: an empty list, and no chip that looks like an answer is shown in its place. A row the team lead does not point to (outside
 * `TEAM_LEAD_ROWS`: the type, the class, the basin) gives none, whatever its list.
 */
export function fieldChips(field: RecordRowKey): FieldChip[] {
  if (!TEAM_LEAD_ROWS.includes(field)) return [];
  const input = row(emptyRecord(), field).input;
  if (input.kind !== "choice" || input.choices.length > MOST_FIELD_CHIPS) return [];
  return input.choices.map((c) => ({ field, value: c.value, label: c.label }));
}

/** True for a field whose chips are its own options (`fieldChips` is not empty). */
export function hasFieldChips(field: RecordRowKey): boolean {
  return fieldChips(field).length > 0;
}

/**
 * THE WRITE A PICKED CHIP MAKES: the same write the form makes when the person picks that value in the field (`writeRecordRow`), as the person's
 * own, from the Project Record page. The site saves `change.record`, as for any write on the form. A chip is never sent as chat.
 */
export function chipWrite(record: ProjectRecord, chip: Pick<FieldChip, "field" | "value">, options: { log?: ChangeLog; saved?: boolean; at?: string } = {}): RowWrite & RowChange {
  const change: RowChange = { key: chip.field, value: chip.value };
  return { ...change, ...writeRecordRow(record, change, options) };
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

/** A fact the person gave an agent in the chat (`addGivenFacts`, or core's prefill of what he heard): "given to wellington" (F1.136). */
const TOLD_IN_CHAT = /^given to (\w+)$/;

/** Who gave a source, as a mark. */
function markOf(source: Source): RowMark {
  if (source.note === WORKED_TYPE_NOTE) return "worked out";
  if (source.by === "person") return /screening/.test(source.note) ? "screening" : TOLD_IN_CHAT.test(source.note) ? "agent" : "you";
  return source.by === "site intake" ? "site" : "agent";
}

/** The source of the fact a row holds, or null when the row is blank. */
function sourceOf(record: ProjectRecord, key: RecordRowKey | "type"): Source | null {
  if (key === "country") return record.place.country?.source ?? null;
  if (key === "placeWords") return record.place.words?.source ?? null;
  if (key === "basin") return record.place.basin?.source ?? null;
  if (key === "householdSize") return record.facts.population?.partSources?.householdSize ?? record.facts.population?.source ?? null;
  if (key === "name") return record.facts.name === undefined ? null : { by: "person", note: "given on the Project Record page" };
  if (key === "population") return record.facts.population?.partSources?.served ?? record.facts.population?.source ?? null;
  const f = (record.facts as Record<string, { source?: Source } | undefined>)[key];
  return f?.source ?? null;
}

/** WHO GAVE A ROW'S VALUE: its mark and help line, in core's words. Null when the row is blank. */
export function whoGave(record: ProjectRecord, key: RecordRowKey | "type"): { mark: RowMark; words: string; help: string } | null {
  if (key !== "country" && key !== "name" && key !== "population" && factsOfRow(key).every((k) => factText(record, k) === undefined)) return null;
  const source = sourceOf(record, key);
  if (source === null) return null;
  const mark = markOf(source);
  const w = WHO_GAVE_WORDS[mark];
  const by = source.by === "person" ? (TOLD_IN_CHAT.exec(source.note)?.[1] ?? source.by) : source.by;
  const agent = CREW.find((c) => c.id === by)?.name ?? "An agent";
  return { mark, words: w.mark, help: typeof w.help === "function" ? w.help(agent) : w.help };
}

/** The agent whose page the form is on, for the change list: the team lead, who sits beside it. He writes nothing himself. */
const RECORD_FORM_WRITER = "wellington" as const;

/** The country's name, for the saved page and a sentence. */
export { countryName };
