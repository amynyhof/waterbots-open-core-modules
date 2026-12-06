/**
 * THE SEAL: ONE SHAPE, ONE WRITE, ONE READ (one record, the whole journey; the maintainer's rulings 7 and 9 of 5 Dec 2026).
 *
 * A screening crosses from one site to another as a seal. Core holds its parts, its name and what a reader must accept, so no site
 * keeps a copy of the shape that can drift: the free site calls `writeSeal`, the paid site calls `readSeal`, and a third site does the
 * same. It carries everything the carry-over test needs and nothing else:
 * - the facts as the person gave them: what the project does, its type, stage, name, the place in words, the country as its own fact,
 *   the people served with their unit, the household size, credited under V1.0, the pump, the access level, the litres a day, the water
 *   before the project, home use and the class;
 * - the kind facts and her saved ruling, as `screeningTicket` makes them;
 * - the pin, as core's `Basin` (with its location, so the country is worked out again on arrival);
 * - her worksheet, as core's `EligibilitySheet` and core's seven row states;
 * - each calculator's answers as the person typed them: a label for the pack, never a figure;
 * - whether the person asked for a human, and their note.
 *
 * WHAT STAYS OUTSIDE CORE: the key that signs the seal, its time stamp and the refusal of one that does not hold are the engineer's
 * (BUILD_PLAN item F10.2). Core takes the time as an argument and never reads a clock.
 *
 * THE TWO OLDER SHAPES (ruling 7): until the v1 launch, `readSeal` also reads the shape the free site sent before this one,
 * `waterbots-open-harness/handoff/2`, with her ruling in its ticket and without it. A seal of that shape has no country, and its
 * worksheet has three states; they are read as they are, and nothing is guessed. The removal of both is filed for the v1 launch
 * (`OLDER_SEAL_SHAPES`). A carried seal is never read as a different shape than it names.
 */
import { addScreeningTicket, screeningTicket, type RulingArrival, type ScreeningTicket } from "./agentMap.js";
import { addPinCountry } from "./country.js";
import {
  PROJECT_STAGES,
  PROJECT_TYPE_IDS,
  addGivenFacts,
  emptyRecord,
  readEligibilitySheet,
  type Basin,
  type EligibilitySheet,
  type GivenFacts,
  type ProjectRecord,
  type RowState,
} from "./record.js";

/** The seal's name and version. A reader refuses a name it does not know. */
export const SEAL_SHAPE = "waterbots-open-core/seal/1" as const;

/** The shapes a site wrote before core held this one. `readSeal` reads them until the v1 launch; BUILD_PLAN item F10.4 removes them then. */
export const OLDER_SEAL_SHAPES = ["waterbots-open-harness/handoff/2"] as const;

export const SEAL_LIMITS = { packs: 10, answers: 40, answer: 200, humanNote: 280, label: 120 } as const;

/** One calculator's pack as a seal carries it: a label for its standing, and the answers as typed. Never a figure. */
export interface SealPack {
  key: string;
  name: string;
  status: "complete" | "incomplete" | "pending" | "blocked";
  workedExample: boolean;
  answers: Record<string, string>;
}

const PACK_STATUS: readonly SealPack["status"][] = ["complete", "incomplete", "pending", "blocked"];

/** The facts a seal carries, as the person gave them (`GivenFacts`, without the kind facts, which the ticket holds, and without the pin). */
export type SealFacts = Pick<
  GivenFacts,
  | "name" | "does" | "type" | "technologyClass" | "stage" | "homeUse" | "placeWords" | "country" | "population" | "creditedUnderV1"
  | "pumpPower" | "accessLevel" | "lpcd" | "withoutProjectM3PerYear" | "technology"
>;

export interface Seal {
  shape: typeof SEAL_SHAPE;
  sealedAt: string;
  facts: SealFacts;
  ticket: ScreeningTicket;
  pin: Basin | null;
  eligibility: Record<string, EligibilitySheet>;
  packs: SealPack[];
  wantsHuman?: true;
  humanNote?: string;
}

/** What a site hands `writeSeal`. */
export interface SealInput {
  record: ProjectRecord;
  /** The time it is sealed, as an ISO date and time. The site supplies it. */
  sealedAt: string;
  packs?: readonly SealPack[];
  wantsHuman?: boolean;
  humanNote?: string;
}

// ── Write ────────────────────────────────────────────────────────────────────────────────────────────────────────

function clip(text: string, limit: number): string {
  return text.length > limit ? text.slice(0, limit) : text;
}

function cleanPack(raw: unknown): SealPack | null {
  if (typeof raw !== "object" || raw === null) return null;
  const p = raw as Record<string, unknown>;
  const status = PACK_STATUS.find((s) => s === p.status);
  if (typeof p.key !== "string" || p.key === "" || typeof p.name !== "string" || status === undefined) return null;
  const answers: Record<string, string> = {};
  if (typeof p.answers === "object" && p.answers !== null) {
    for (const [k, v] of Object.entries(p.answers as Record<string, unknown>).slice(0, SEAL_LIMITS.answers)) {
      // An answer is a short string the person typed. A number, a flag or an object is not one, and a figure never crosses.
      if (typeof v === "string") answers[clip(k, SEAL_LIMITS.label)] = clip(v, SEAL_LIMITS.answer);
    }
  }
  return { key: clip(p.key, SEAL_LIMITS.label), name: clip(p.name, SEAL_LIMITS.label), status, workedExample: p.workedExample === true, answers };
}

/** The facts a record holds, as the person gave them. */
export function sealFacts(record: ProjectRecord): SealFacts {
  const { facts, place } = record;
  const out: SealFacts = {};
  if (facts.name !== undefined) out.name = facts.name;
  if (facts.does !== undefined) out.does = facts.does.value;
  if (facts.type !== undefined) out.type = facts.type.value;
  if (facts.technologyClass !== undefined) out.technologyClass = facts.technologyClass.value;
  if (facts.stage !== undefined) out.stage = facts.stage.value;
  if (facts.homeUse !== undefined) out.homeUse = facts.homeUse.value;
  if (place.words !== undefined) out.placeWords = place.words.value;
  if (place.country !== undefined) out.country = place.country.value;
  if (facts.population !== undefined) out.population = { ...facts.population.value };
  if (facts.creditedUnderV1 !== undefined) out.creditedUnderV1 = facts.creditedUnderV1.value;
  if (facts.pumpPower !== undefined) out.pumpPower = facts.pumpPower.value;
  if (facts.accessLevel !== undefined) out.accessLevel = facts.accessLevel.value;
  if (facts.lpcd !== undefined) out.lpcd = facts.lpcd.value;
  if (facts.withoutProjectM3PerYear !== undefined) out.withoutProjectM3PerYear = facts.withoutProjectM3PerYear.value;
  if (facts.technology !== undefined) out.technology = { label: facts.technology.label, ...(facts.technology.code === undefined ? {} : { code: facts.technology.code }) };
  return out;
}

/**
 * WRITES THE SEAL. A pure function: the same input gives the same seal. The record's estimates, notes and sources do not cross; a
 * pack carries answers as strings and never a figure. Returns plain values a site stores or sends as they are.
 */
export function writeSeal(input: SealInput): Seal {
  const { record } = input;
  const packs = (input.packs ?? []).slice(0, SEAL_LIMITS.packs).flatMap((p) => {
    const one = cleanPack(p);
    return one === null ? [] : [one];
  });
  return {
    shape: SEAL_SHAPE,
    sealedAt: input.sealedAt,
    facts: sealFacts(record),
    ticket: screeningTicket(record),
    pin: record.place.basin === undefined ? null : structuredClone(record.place.basin.value),
    eligibility: structuredClone(record.eligibility ?? {}),
    packs,
    ...(input.wantsHuman === true ? { wantsHuman: true as const, humanNote: clip((input.humanNote ?? "").trim(), SEAL_LIMITS.humanNote) } : {}),
  };
}

// ── Read ─────────────────────────────────────────────────────────────────────────────────────────────────────────

/** A row of the older worksheet: three states, as that shape carried them. Kept as it came; core does not guess a seven-state row from it. */
export interface OlderRow {
  number: number;
  state: "unchecked" | "met" | "not-yet";
  routeForward?: string;
}

export type SealRead =
  | {
      ok: true;
      /** A new record, with the facts, the kind facts and her ruling as the seal carried them, and the country worked out from the pin. */
      record: ProjectRecord;
      packs: SealPack[];
      wantsHuman: boolean;
      humanNote: string;
      sealedAt: string;
      /** The shape the seal was written in. */
      shape: typeof SEAL_SHAPE | (typeof OLDER_SEAL_SHAPES)[number];
      /** True for an older shape. */
      older: boolean;
      /** What came of the ruling in the ticket (`addScreeningTicket`). */
      ruling: RulingArrival;
      /** An older seal's worksheet rows, as they came. Empty for a current seal. */
      olderRows: OlderRow[];
    }
  | { ok: false; why: "not a seal" | "unknown shape" | "no facts" };

function obj(v: unknown): Record<string, unknown> | null {
  return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
}

function readBasin(raw: unknown, older: boolean): Basin | null {
  const p = obj(raw);
  if (p === null) return null;
  const id = older ? p.hybasId : p.id;
  const area = older ? p.subAreaKm2 : p.areaKm2;
  const level = p.level === 4 || p.level === 6 ? p.level : null;
  if (typeof id !== "number" || typeof area !== "number" || typeof p.stressLabel !== "string" || level === null) return null;
  const pt = obj(p.point);
  const point = pt !== null && typeof pt.lat === "number" && typeof pt.lng === "number" ? { lat: pt.lat, lng: pt.lng } : undefined;
  return { id, level, areaKm2: area, stressLabel: p.stressLabel, ...(point === undefined ? {} : { point }) };
}

/** The facts of the free site's earlier field list: `{ value, source }` for each, and the people served with their unit. */
function olderFacts(raw: unknown): GivenFacts {
  const r = obj(raw) ?? {};
  const val = (k: string): string => {
    const f = obj(r[k]);
    return f !== null && typeof f.value === "string" ? f.value : "";
  };
  const out: GivenFacts = {};
  if (val("does") !== "") out.does = val("does");
  const type = PROJECT_TYPE_IDS.find((x) => x === val("type"));
  if (type !== undefined) out.type = type;
  const stage = PROJECT_STAGES.find((s) => s === val("stage"));
  if (stage !== undefined) out.stage = stage;
  if (val("place") !== "") out.placeWords = val("place");
  if (val("name") !== "") out.name = val("name");
  const served = obj(r.served);
  if (served !== null) {
    const n = typeof served.value === "string" && /^\d+$/.test(served.value) ? Number(served.value) : undefined;
    const mode = served.unit === "people" || served.unit === "households" ? served.unit : undefined;
    if (n !== undefined || mode !== undefined) out.population = { ...(n === undefined ? {} : { served: n }), ...(mode === undefined ? {} : { mode }) };
  }
  return out;
}

function currentFacts(raw: unknown): GivenFacts {
  const r = obj(raw) ?? {};
  // addGivenFacts checks every value (a word on its list, a number in range, a text within its limit); this only keeps the right types.
  const out: Record<string, unknown> = {};
  for (const k of ["name", "does", "type", "technologyClass", "stage", "homeUse", "placeWords", "country", "creditedUnderV1", "pumpPower", "accessLevel", "lpcd", "withoutProjectM3PerYear"]) {
    if (r[k] !== undefined) out[k] = r[k];
  }
  const pop = obj(r.population);
  if (pop !== null) {
    out.population = {
      ...(typeof pop.served === "number" ? { served: pop.served } : {}),
      ...(pop.mode === "people" || pop.mode === "households" ? { mode: pop.mode } : {}),
      ...(typeof pop.householdSize === "number" ? { householdSize: pop.householdSize } : {}),
    };
  }
  const tech = obj(r.technology);
  if (tech !== null && typeof tech.label === "string") out.technology = { label: tech.label, ...(typeof tech.code === "string" ? { code: tech.code } : {}) };
  return out as GivenFacts;
}

function olderRows(raw: unknown): OlderRow[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((x): OlderRow[] => {
    const r = obj(x);
    if (r === null || typeof r.number !== "number") return [];
    const state = r.state === "met" || r.state === "not-yet" || r.state === "unchecked" ? r.state : "unchecked";
    return [{ number: r.number, state, ...(typeof r.routeForward === "string" ? { routeForward: clip(r.routeForward, 600) } : {}) }];
  });
}

/**
 * READS A SEAL, current or older, into a new project record. It never throws and never rules: her ruling arrives as the ticket carried
 * it (`addScreeningTicket`), and a seal made before her check ended has none. Facts go in as the person's, through the same checks as a
 * typed fact. The country is the seal's own, or worked out from the pin when the seal has none; a seal with neither leaves it blank,
 * and the carbon agent asks once. Nothing in a seal is a figure, and a reader never trusts one that says it is.
 */
export function readSeal(value: unknown): SealRead {
  const s = obj(value);
  if (s === null) return { ok: false, why: "not a seal" };
  const older = (OLDER_SEAL_SHAPES as readonly string[]).includes(s.shape as string);
  if (s.shape !== SEAL_SHAPE && !older) return { ok: false, why: "unknown shape" };
  const given = older ? olderFacts(s.record) : currentFacts(s.facts);
  if (Object.keys(given).length === 0 && obj(s.kindTicket ?? s.ticket) === null) return { ok: false, why: "no facts" };

  let record = emptyRecord();
  record = addGivenFacts(record, "wellington", given, { via: "site intake", asked: false }).record;
  const arrived = addScreeningTicket(record, older ? s.kindTicket : s.ticket);
  record = arrived.record;
  // A seal made before the project rules has no rules number: reading its facts must not put the project under them (`stampRules`).
  const ticketRules = obj(older ? s.kindTicket : s.ticket)?.rules;
  if (typeof ticketRules !== "number") delete record.facts.rules;
  const pin = readBasin(s.pin, older);
  if (pin !== null) record = addGivenFacts(record, "bridget", { basin: pin }, { via: "site intake", asked: false }).record;
  const sheets: Record<string, EligibilitySheet> = {};
  if (!older) {
    for (const [pack, sheet] of Object.entries(obj(s.eligibility) ?? {})) sheets[pack] = readEligibilitySheet(sheet);
    if (Object.keys(sheets).length > 0) record.eligibility = sheets;
  }
  record = addPinCountry(record);

  const packs = (Array.isArray(s.packs) ? s.packs : []).slice(0, SEAL_LIMITS.packs).flatMap((p) => {
    const one = cleanPack(p);
    return one === null ? [] : [one];
  });
  const wants = s.wantsHuman === true;
  return {
    ok: true,
    record,
    packs,
    wantsHuman: wants,
    humanNote: wants && typeof s.humanNote === "string" ? clip(s.humanNote.trim(), SEAL_LIMITS.humanNote) : "",
    sealedAt: typeof s.sealedAt === "string" ? s.sealedAt : "",
    shape: older ? OLDER_SEAL_SHAPES[0] : SEAL_SHAPE,
    older,
    ruling: arrived.ruling,
    olderRows: older ? olderRows(s.worksheet) : [],
  };
}

/** Core's seven row states, for a site that shows what a seal's worksheet may hold. */
export type SealRowState = RowState;
