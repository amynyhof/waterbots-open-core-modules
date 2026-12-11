/**
 * THE ELIGIBILITY WORKSHEET'S STATE: five row states, two pathways. Carried from the open site
 * (`src/lib/worksheetState.ts` and the "when Phoebe's part is done" part of `src/lib/visit.ts`, commit 0f16957) with its
 * moves unchanged. The words and the colours come from the tool files, through `generated/worksheet.generated.ts`.
 *
 * Rows are keyed by pack and by the row's own id, never by position. A row that is not in `rows` has not been looked at:
 * an absence is never a verdict.
 *
 * On the shared project record the worksheet lives in `eligibility`, one sheet per pack (core's `EligibilitySheet`).
 * `sheetFromRecord` and `withSheet` cross between the two shapes.
 */
import { setEligibilitySheet, type EligibilitySheet, type ProjectRecord } from "@waterbots/core/record";
import {
  HER_PACKS,
  PATHWAY_STATE_LABEL,
  READINESS_LABEL,
  ROW_STATE_COLOUR,
  ROW_STATE_LABEL,
  pathwayStateOf,
  readinessOf,
  section,
  verdictRows,
  type PathwayStateId,
  type ReadinessId,
  type RowContext,
  type RowStateId,
} from "./generated/worksheet.generated.js";

export type { PathwayStateId, ReadinessId, RowContext, RowStateId };

/** One row of the worksheet. `because` is her one sentence; `routes` are route-card ids on a Fixable row. */
export interface RowStatus {
  state: RowStateId;
  because?: string;
  routes?: string[];
}

/** Every row's state, by pack and then by the row's own id. */
export type SheetRows = Record<string, Record<string, RowStatus>>;

/** The worksheet for one screening. `sorts` holds what a pack's own tests settled: the class, the version, or both. */
export interface Sheet {
  rows: SheetRows;
  sorts: Record<string, string[]>;
}

export const EMPTY_SHEET: Sheet = { rows: {}, sorts: {} };

/** How each state is named on screen. Complete words, never a symbol alone. */
export const STATE_LABEL = ROW_STATE_LABEL;
export const PATHWAY_LABEL = PATHWAY_STATE_LABEL;
export const READ_LABEL = READINESS_LABEL;

/** The colour each state carries, as a CSS value: the tool file's token, or a muted ink where it names none. */
export function stateColour(state: RowStateId): string {
  const token = ROW_STATE_COLOUR[state];
  return token ? `var(${token}, var(--fg-3))` : "var(--fg-3)";
}

/** One row's state. A row nobody has looked at is Not yet checked. */
export function stateOf(sheet: Sheet, pack: string, id: string): RowStatus {
  return sheet.rows[pack]?.[id] ?? { state: "unchecked" };
}

/** A pack's rows as plain state ids, which is what the generated reads take. */
export function statesOf(sheet: Sheet, pack: string): Record<string, string> {
  const rows = sheet.rows[pack] ?? {};
  return Object.fromEntries(Object.entries(rows).map(([id, status]) => [id, status.state]));
}

/** What the project is known to be, for sorting which rows it has: her own tests first, then the class the record gives. */
export function contextFor(sheet: Sheet, pack: string, gsClass: string): RowContext {
  const found = section(pack);
  const sorts = sheet.sorts[pack] ?? [];
  const sorted = sorts.find((word) => found?.appliesTo.some((value) => value.id === word));
  const version = sorts.find((word) => found?.versionFlags.some((value) => value.id === word));
  const held = sorted ?? (gsClass ? gsClass.toLowerCase() : "");
  return { ...(held ? { gsClass: held } : {}), ...(version ? { versionFlag: version } : {}) };
}

/** Whether the pathway is in play, from its own test rows. */
export function pathwayState(sheet: Sheet, pack: string, context: RowContext = {}): PathwayStateId {
  return pathwayStateOf(pack, statesOf(sheet, pack), context);
}

/** The readiness read for one pathway, from the rows and never from prose. */
export function readiness(sheet: Sheet, pack: string, context: RowContext = {}): ReadinessId {
  return readinessOf(pack, statesOf(sheet, pack), context);
}

/** Every Eligibility row that carries a verdict has one, for this pathway. */
export function packDone(sheet: Sheet, pack: string, context: RowContext = {}): boolean {
  const rows = verdictRows(pack, context);
  if (rows.length === 0) return false;
  return rows.every((row) => stateOf(sheet, pack, row.id).state !== "unchecked");
}

/** How many rows on this pack have been looked at at all. */
export function touched(sheet: Sheet, pack: string, context: RowContext = {}): number {
  return verdictRows(pack, context).filter((row) => stateOf(sheet, pack, row.id).state !== "unchecked").length;
}

/** The count of each state on one pack's verdict rows. */
export function counts(sheet: Sheet, pack: string, context: RowContext = {}): Record<RowStateId, number> {
  const tally: Record<RowStateId, number> = { unchecked: 0, met: 0, fixable: 0, unknown: 0, blocked: 0 };
  for (const row of verdictRows(pack, context)) tally[stateOf(sheet, pack, row.id).state] += 1;
  return tally;
}

/** Whether any row on the sheet stands in one of these states. */
export function anyRowIn(sheet: Sheet, states: readonly RowStateId[]): boolean {
  return Object.values(sheet.rows).some((rows) => Object.values(rows).some((row) => states.includes(row.state)));
}

/** One verdict of hers. */
export interface RowUpdate {
  pack: string;
  id: string;
  state: RowStateId;
  because?: string;
  routes?: string[];
}

/** One answer to a pathway test. */
export interface PathwayUpdate {
  pack: string;
  id: string;
  state: PathwayStateId;
  because?: string;
}

export interface Verdicts {
  rows?: RowUpdate[];
  pathways?: PathwayUpdate[];
  sorts?: { pack: string; value: string }[];
}

/**
 * A "DOES THIS APPLY" ROW TAKES ONLY "APPLIES" OR "DOES NOT APPLY" (the walks of 11 Dec, from the free site's session). The water rows W1 and W2 and
 * the carbon rows T1 to T3 are a pathway's own test, not criteria. A "Met" written on one is "Applies", and a "Not met" (Blocked, or the words
 * "not met") is "Does not apply"; "Not yet checked" stays as it is; anything else is no answer for such a row. The criteria count does not read these rows, so it does not move.
 */
export function applyStateOf(state: string): PathwayStateId | null {
  if (state === "unchecked") return "unchecked";
  if (state === "applies" || state === "met") return "applies";
  if (state === "does-not-apply" || state === "blocked" || state === "not-met" || state === "not met") return "does-not-apply";
  return null;
}

/** True when this row of the pack is a "does this apply" row. */
export function isApplyRow(pack: string, id: string): boolean {
  return section(pack)?.rows.find((row) => row.id === id)?.takes.of === "pathway-state";
}

/** Her verdicts applied to the sheet. Pure: a new sheet, the old one untouched. A pack or row that does not exist is dropped. */
export function applyUpdates(sheet: Sheet, updates: Verdicts): Sheet {
  const rows: SheetRows = { ...sheet.rows };
  const put = (pack: string, id: string, status: RowStatus): void => {
    const found = section(pack);
    if (!found || !found.rows.some((row) => row.id === id)) return;
    rows[pack] = { ...(rows[pack] ?? {}), [id]: status };
  };
  for (const update of updates.rows ?? []) {
    if (isApplyRow(update.pack, update.id)) {
      // A row verdict on a "does this apply" row: "Met" is "Applies", "Not met" is "Does not apply", and nothing else is kept.
      const state = applyStateOf(update.state);
      if (state !== null) put(update.pack, update.id, { state: state as unknown as RowStateId, ...(update.because ? { because: update.because } : {}) });
      continue;
    }
    put(update.pack, update.id, { state: update.state, ...(update.because ? { because: update.because } : {}), ...(update.routes && update.routes.length ? { routes: update.routes } : {}) });
  }
  for (const update of updates.pathways ?? []) {
    const state = applyStateOf(update.state);
    if (state !== null) put(update.pack, update.id, { state: state as unknown as RowStateId, ...(update.because ? { because: update.because } : {}) });
  }
  const sorts = { ...sheet.sorts };
  for (const { pack, value } of updates.sorts ?? []) {
    const found = section(pack);
    if (!found) continue;
    const known = found.appliesTo.some((word) => word.id === value && word.id !== "all") || found.versionFlags.some((word) => word.id === value);
    if (!known) continue;
    // One word per list: a later answer replaces an earlier one.
    const list = found.appliesTo.some((word) => word.id === value) ? found.appliesTo : found.versionFlags;
    sorts[pack] = [...(sorts[pack] ?? []).filter((word) => !list.some((entry) => entry.id === word)), value];
  }
  return { rows, sorts };
}

/**
 * THE PATHWAY'S NAME ON EVERY LABEL (shared console page, family 4, rule 53): "Volumetric water benefits", never "the
 * water pathway" or "water benefits" alone. Her tool file's section name ("The water pathway") is the sealed pack's own
 * word; what she writes on a screen or in the record is this one.
 */
export const PATHWAY_NAME: Readonly<Record<string, string>> = {
  "vwba-2.0": "Volumetric water benefits",
  "gs-paa-v2.0": "Carbon credits",
};

/** One pack's pathway name, as every label says it. */
export function pathwayName(pack: string): string {
  return PATHWAY_NAME[pack] ?? section(pack)?.sectionName ?? pack;
}

/** One pathway's line of the tally: its name, and each state it holds with its count, its word and its colour. */
export interface TallyLine {
  pack: string;
  /** The pathway's name, as every label says it (`pathwayName`). */
  name: string;
  /** The states with at least one row, in the worksheet's order. */
  states: { state: RowStateId; count: number; label: string; colour: string }[];
  /** How many of the pathway's rows she has looked at, and how many there are. */
  looked: number;
  rows: number;
}

/**
 * HER TALLY, AS DATA (F4.1): each pathway with the states it holds, their counts, words and colours, and how many rows
 * she has looked at. It is never a line under her turn. It is drawn from her verdicts, never her prose. A pathway with no
 * row looked at yet is left out.
 */
export function worksheetTally(sheet: Sheet, packs: { pack: string; context?: RowContext }[]): TallyLine[] {
  const lines: TallyLine[] = [];
  for (const { pack, context } of packs) {
    const tally = counts(sheet, pack, context ?? {});
    const states = (["met", "fixable", "unknown", "blocked"] as RowStateId[])
      .filter((state) => tally[state] > 0)
      .map((state) => ({ state, count: tally[state], label: STATE_LABEL[state] ?? state, colour: stateColour(state) }));
    if (states.length === 0) continue;
    const rows = verdictRows(pack, context ?? {}).length;
    lines.push({ pack, name: pathwayName(pack), states, looked: rows - tally.unchecked, rows });
  }
  return lines;
}

// ── Eligibility progress (rules 54 and 59) ──────────────────────────────────────────────────────────

/** The words of her progress. A site draws these, never its own. */
export const PROGRESS_WORDS = {
  marks: { met: "met", open: "open", "not-met": "not met" },
} as const;

/** How a criterion stands, in three words: met, open, or not met. */
export type CriterionMark = keyof typeof PROGRESS_WORDS.marks;

/**
 * Each row state's mark. Met is met. Blocked and Fixable are not met as things stand (a Fixable row's route can still
 * change that, and `state` keeps it). Unknown and Not yet checked are open.
 */
export const CRITERION_MARK: Readonly<Record<RowStateId, CriterionMark>> = {
  met: "met",
  blocked: "not-met",
  fixable: "not-met",
  unknown: "open",
  unchecked: "open",
};

/** One criterion she will ask about, by name, with its mark. */
export interface ProgressCriterion {
  id: string;
  /** The criterion's name, as her tool file writes the row. */
  name: string;
  mark: CriterionMark;
  /** The mark in words: "met", "open" or "not met". */
  markWords: string;
  /** Her own state on the row, for a site that shows more (such as a Fixable row's route). */
  state: RowStateId;
}

/** One pathway's progress: "2 of 4 criteria met", and the criteria she will ask about. */
export interface PathwayProgress {
  pack: string;
  /** The pathway's name, as every label says it (`pathwayName`). */
  name: string;
  met: number;
  of: number;
  /** "N of M criteria met", in full words (rule 59). */
  line: string;
  criteria: ProgressCriterion[];
}

/** "N of M criteria met". */
export function criteriaMetLine(met: number, of: number): string {
  return `${met} of ${of} criteria met`;
}

/**
 * HER ELIGIBILITY PROGRESS, AS DATA (shared console page, family 4, rules 54 and 59). For each pathway: its name,
 * "N of M criteria met", and each criterion she will ask about, by name, marked met, open or not met. The criteria by
 * name show in her worksheet in the centre, never in the rail: the rail's Eligibility item shows one state line,
 * `eligibilityLine`. Every pathway is listed from the start, before any row is looked at. Drawn from her verdicts, never
 * her prose. The criteria are the rows she asks on a pathway; the tests that say whether a pathway is in play at all are not
 * criteria. **The total is fixed** (the maintainer, 5 Dec): it is every row she can ask on the pathway, the same from the start of
 * her check to its end, whatever the project turns out to be. A row that does not apply to the facts so far (the class the record
 * gives, or a version) is counted as not yet checked, never dropped, so only the number met moves.
 */
export function eligibilityProgress(sheet: Sheet, packs: { pack: string; context?: RowContext }[]): PathwayProgress[] {
  return packs.map(({ pack, context }) => {
    const applying = new Set(verdictRows(pack, context ?? {}).map((row) => row.id));
    const criteria = verdictRows(pack, {}).map((row): ProgressCriterion => {
      const state: RowStateId = applying.has(row.id) ? stateOf(sheet, pack, row.id).state : "unchecked";
      const mark = CRITERION_MARK[state];
      return { id: row.id, name: row.title, mark, markWords: PROGRESS_WORDS.marks[mark], state };
    });
    const met = criteria.filter((c) => c.mark === "met").length;
    return { pack, name: pathwayName(pack), met, of: criteria.length, line: criteriaMetLine(met, criteria.length), criteria };
  });
}

/**
 * THE ONE STATE LINE of the left rail's Eligibility item (the second pass of the console, B3; the maintainer, 3 Dec):
 * "N of M criteria met", counted over every pathway she reads on the project. Null when she has no criterion to ask yet.
 * The criteria by name are in her worksheet in the centre.
 */
export function eligibilityLine(progress: readonly PathwayProgress[]): string | null {
  const of = progress.reduce((n, p) => n + p.of, 0);
  return of === 0 ? null : criteriaMetLine(progress.reduce((n, p) => n + p.met, 0), of);
}

// ── When her part is done ───────────────────────────────────────────────────────────────────────────────────────────

const packsHere = (): string[] => HER_PACKS.filter((pack) => section(pack) !== undefined);

/** One path she reads is done or closed. A pathway whose own test says it does not apply is done too. */
export function onePathDone(sheet: Sheet, gsClass: string): boolean {
  const packs = packsHere();
  if (packs.length === 0) return false;
  return packs.some((pack) => {
    const context = contextFor(sheet, pack, gsClass);
    return pathwayState(sheet, pack, context) === "does-not-apply" || packDone(sheet, pack, context);
  });
}

/** Her part is done, as the agent map reads it: one path done or closed, and every pathway she reads looked at. */
export function phoebeDone(sheet: Sheet, gsClass: string): boolean {
  return onePathDone(sheet, gsClass) && packsHere().every((pack) => Object.keys(sheet.rows[pack] ?? {}).length > 0);
}

/** Nothing is left for her to ask, on every pathway still open. Then Wellington comes whether or not her answer handed back. */
export function nothingLeftToAsk(sheet: Sheet, gsClass: string): boolean {
  const packs = packsHere();
  return (
    packs.length > 0 &&
    packs.every((pack) => {
      const context = contextFor(sheet, pack, gsClass);
      return pathwayState(sheet, pack, context) === "does-not-apply" || readiness(sheet, pack, context) === "likely-not" || packDone(sheet, pack, context);
    })
  );
}

// ── The sheet on the shared record ──────────────────────────────────────────────────────────────────────────────────

/** The worksheet the record holds. A row whose state is not one of hers is left out. */
export function sheetFromRecord(record: Pick<ProjectRecord, "eligibility">): Sheet {
  const rows: SheetRows = {};
  const sorts: Record<string, string[]> = {};
  for (const [pack, sheet] of Object.entries(record.eligibility ?? {})) {
    if (!section(pack)) continue;
    const held: Record<string, RowStatus> = {};
    for (const [id, row] of Object.entries(sheet.rows)) {
      held[id] = { state: row.state as RowStateId, ...(row.because ? { because: row.because } : {}), ...(row.routes?.length ? { routes: [...row.routes] } : {}) };
    }
    rows[pack] = held;
    if (sheet.sorts?.length) sorts[pack] = [...sheet.sorts];
  }
  return { rows, sorts };
}

/** The record with the worksheet written in, one sheet per pack she reads. Returns a new record. */
export function withSheet(record: ProjectRecord, sheet: Sheet): ProjectRecord {
  let out = record;
  for (const pack of packsHere()) {
    const value: EligibilitySheet = { rows: sheet.rows[pack] ?? {}, sorts: sheet.sorts[pack] ?? [] };
    out = setEligibilitySheet(out, pack, value);
  }
  return out;
}
