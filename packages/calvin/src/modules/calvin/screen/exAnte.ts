import type { ScenarioResult } from "../engine";
import { sdwsRef, type Basis } from "./citations";
import { anticipatedInput, type CalcState } from "./state";
import { MONITORING_FIELD, SENSOR_DAYS, SENSOR_SOURCE } from "./monitoring";
import { rangeRefusal, type RangeKey, type RangeWords } from "@waterbots/core/ranges";
import { DEVICE_DAYS } from "./valueRanges";

export { SENSOR_DAYS } from "./monitoring";

/**
 * THE EX-ANTE SLIDERS (Road to v1, step V3; rulings 2026-10-30).
 *
 * A site can turn on sliders for an ex-ante run: the values a project can only ANTICIPATE before it
 * runs. Ex-post runs, and any site that does not turn them on, keep the typed boxes.
 *
 * This file holds what each slider is: its starting value and where it comes from, its two ends, how a
 * moved or typed value is held inside those ends, the notes a value can trigger, and which number the
 * engine credits. It does no methodology arithmetic. Holding a value at an end is a bound, not a sum,
 * and the credited number is always read from what the engine was given or what it returned.
 *
 * AN END IS ONE OF THREE KINDS (ruling 2026-10-30):
 *   cited    — the methodology states it; shown with its source.
 *   natural  — it comes from what the value is: a share runs 0% to 100%, a year has 365 days.
 *   open     — nothing is cited, so the slider just allows 0, with no note.
 * A STARTING VALUE WITH NO SOURCE says so ("assumed: no source yet"), and `startsWithoutSource`
 * lists it, so finding a source stays on the plan.
 */
export type SliderKey = "litres" | "days" | "testsPass" | "usage";

export interface End {
  value: number;
  kind: "cited" | "natural" | "open";
  /** The citation for a cited end, or what makes a natural end natural. Absent for an open end. */
  source?: string;
}

export interface SliderSpec {
  key: SliderKey;
  /** The value's range (value ranges, ruled 2026-11-23), and what the message calls it. */
  range: RangeKey;
  rangeWords?: RangeWords;
  label: string;
  /** Unit shown after the number. Shares are shown and typed as percentages. */
  unit: string;
  /** Display value = stored value × scale (100 for shares, 1 otherwise). */
  scale: number;
  /** Step, in display units. */
  step: number;
  /** Decimal places when the value is shown. Display only. */
  dp: number;
  /** The starting value, labelled "assumed" until moved. `source: null` = no source yet. */
  start: { value: number; source: string | null };
  floor: End;
  ceiling: End;
  /** One plain line: which way the credits move. No number. */
  direction: string;
  /** The line shown while the value is still assumed, where the general one does not fit (`assumedLine`). */
  assumedText?: string;
  /** One plain line on what a project must do to claim more, with its citation. */
  claimMore?: string;
  /** What must prove an entered value later: the monitoring instrument and its parameter (item 10). */
  provenBy?: { sdws: string; instrument: string };
}

const YEAR = "natural limit: the days in a year";
/** Where a household device's starting days come from: a starting point, not a cited value (ruling 2026-11-16). */
const HOUSEHOLD_DAYS_SOURCE = "starting point (ruling 2026-11-16)";
const SHARE = "natural limit: a share";

/** The sliders for this run, in screen order. Usage is household treatment only. */
export function sliderSpecs(state: Pick<CalcState, "version" | "method">): SliderSpec[] {
  const basis: Basis = state.version;
  const hwt = state.method === 2;
  const specs: SliderSpec[] = [
    {
      key: "litres",
      range: "lpcd",
      label: "Drinking water per person per day",
      unit: "L",
      scale: 1,
      step: 0.1,
      dp: 2,
      start: {
        value: 4,
        source: basis === "paa" ? "V2.0 Table 9, adults (p.31); V2.0 SDWS 29" : "V1.0 SDWS 24 (p.34)",
      },
      floor: { value: 0, kind: "open" },
      ceiling: {
        value: 5.5,
        kind: "cited",
        source: basis === "paa" ? "V2.0 Table 9, adult cap (§7.3.11, p.31)" : "V1.0 §3.6.6 (p.12)",
      },
      direction: "More water per person means more credits.",
      // The default and the cap stay two separate things: 4.00 L is the default, 5.50 L the cap.
      assumedText: "4.00 liters per person per day is a conservative estimate.",
      claimMore: basis === "paa"
        ? "To claim more than 4.00 liters, a project measures what people really drink with a Water Consumption Field Test, up to the 5.50-liter cap (V2.0 SDWS 29, p.65; Annex 2, p.89)."
        : undefined,
    },
    {
      key: "days",
      range: "daysOfOperation",
      rangeWords: hwt ? DEVICE_DAYS : {},
      label: hwt ? "Days a year the device is in the home" : "Days of operation a year",
      unit: "d",
      scale: 1,
      step: 1,
      dp: 0,
      // Both start at 347. Community systems: the most days without an operation sensor (ruling 2026-10-31).
      // Household devices: a cautious starting point; more needs monitoring to prove it (ruling 2026-11-16).
      start: hwt ? { value: SENSOR_DAYS, source: HOUSEHOLD_DAYS_SOURCE } : { value: SENSOR_DAYS, source: SENSOR_SOURCE },
      floor: { value: 0, kind: "open" },
      ceiling: { value: 365, kind: "natural", source: YEAR },
      direction: hwt
        ? "Fewer days with the device in the home means fewer credits."
        : "Fewer days of operation means fewer credits.",
      assumedText: `Assumed: ${SENSOR_DAYS} days, a cautious estimate.`,
      claimMore: hwt ? `Claiming more than ${SENSOR_DAYS} days needs monitoring to prove it.` : undefined,
    },
    {
      key: "testsPass",
      range: "testsPass",
      rangeWords: { shownAs: "percent" },
      label: "Share of water tests that pass",
      unit: "%",
      scale: 100,
      step: 1,
      dp: 0,
      start: { value: 1, source: `${sdwsRef(basis, "Mq")}: ex-ante default` },
      floor: { value: 0, kind: "natural", source: SHARE },
      ceiling: { value: 1, kind: "natural", source: SHARE },
      direction: "A lower share of passing tests means fewer credits, in step with it.",
      provenBy: { sdws: sdwsRef(basis, "Mq"), instrument: "water-quality tests" },
    },
  ];
  // V2.0 fixes usage at 100% for community systems, so they get no usage slider.
  if (hwt) {
    specs.push({
      key: "usage",
      range: "homesThatUse",
      label: "Share of homes that really use the device",
      unit: "%",
      scale: 100,
      step: 1,
      dp: 0,
      start: { value: 1, source: null },
      // A share, but never 0 (ruling 2026-10-30): the track stops one step above none.
      floor: { value: 0.01, kind: "natural", source: `${SHARE}, never 0` },
      ceiling: { value: 1, kind: "natural", source: SHARE },
      direction: "Fewer homes using the device means fewer credits, in step with it.",
      provenBy: { sdws: sdwsRef(basis, "Up"), instrument: "usage survey" },
    });
  }
  return specs;
}

/**
 * EVERY STARTING VALUE WITH NO SOURCE YET, for the plan's "find a cited source" item. A test pins this
 * list, so a source added or removed shows up as a change someone has to look at.
 */
export function startsWithoutSource(): { key: SliderKey; version: Basis; method: 1 | 2 }[] {
  const out: ReturnType<typeof startsWithoutSource> = [];
  for (const version of ["paa", "legacy"] as const) {
    for (const method of [1, 2] as const) {
      for (const s of sliderSpecs({ version, method })) {
        if (s.start.source === null) out.push({ key: s.key, version, method });
      }
    }
  }
  return out;
}

/** Where each slider keeps its value in `CalcState`. */
const FIELD = {
  litres: "litresPerPersonPerDay",
  days: "operationalDays",
  testsPass: "waterQualityFactor",
  usage: "usageRate",
} as const satisfies Record<SliderKey, keyof CalcState>;

export function storedValue(state: CalcState, key: SliderKey): number {
  return state[FIELD[key]];
}

/**
 * "assumed" until somebody moves or types the slider to a value of their own, then "entered". A slider moved back to
 * where it started keeps the word it had: the starting value is nobody's own figure, so it never says "entered" unless
 * it said so already (the walk of 29 Nov: a 4.00 the person never gave read "ENTERED"). Days, tests passing and usage
 * keep their flag with the monitoring values ("monitoring.ts"), so the slider and the report read the same one.
 */
export function sliderLabel(state: CalcState, key: SliderKey): "assumed" | "entered" {
  if (key === "litres") return state.qpwEntered ? "entered" : "assumed";
  return state[MONITORING_FIELD[key].entered] ? "entered" : "assumed";
}

export type SliderChange =
  | { ok: true; patch: Partial<CalcState> }
  | { ok: false; reason: string };

/**
 * A slider moved or a value typed with the pencil, in DISPLAY units. A number outside the value's range is refused,
 * with the range in the message (ruled 2026-11-23). A METHOD CAP IS NOT A RANGE: liters typed above the cited cap are
 * kept beside the held value, so the row can say the credit is capped; a value back inside the ends clears that note.
 */
export function applySlider(state: CalcState, spec: SliderSpec, display: number): SliderChange {
  if (!Number.isFinite(display)) return { ok: false, reason: "Type a number." };
  const typed = display / spec.scale;
  const refused = rangeRefusal(spec.range, typed, spec.rangeWords);
  if (refused !== null) return { ok: false, reason: refused };
  const held = Math.min(spec.ceiling.value, typed);
  const slidersTyped = { ...state.slidersTyped };
  if (held !== typed) slidersTyped[spec.key] = typed;
  else delete slidersTyped[spec.key];
  const patch: Partial<CalcState> = { [FIELD[spec.key]]: held, slidersTyped };
  const own = typed !== spec.start.value;
  if (spec.key === "litres") patch.qpwEntered = own || state.qpwEntered;
  else patch[MONITORING_FIELD[spec.key].entered] = own || state[MONITORING_FIELD[spec.key].entered] === true;
  return { ok: true, patch };
}

/**
 * THE NUMBER THE ENGINE CREDITS, in stored units — never a second copy worked out here. Liters is
 * what the engine returned (`qpwEffective`: capped, or the Table 9 age-weighted volume). The others
 * are used by the engine exactly as it was given them, so they are read from that input.
 */
export function creditedValue(state: CalcState, result: ScenarioResult, key: SliderKey): number | null {
  if (key === "litres") return result.qpwEffective;
  const input = anticipatedInput(state);
  if (key === "days") return input.operationalDays;
  if (key === "testsPass") return input.M_qy ?? null;
  return input.usageRate ?? null;
}

/** A stored value as the row shows it, with its unit. Display only. A missing value shows blank, with no label (0.5.1). */
export function shownValue(spec: SliderSpec, v: number | null): string {
  if (v === null || !Number.isFinite(v)) return "";
  const n = (v * spec.scale).toLocaleString(undefined, { minimumFractionDigits: spec.dp, maximumFractionDigits: spec.dp });
  return spec.unit === "%" ? `${n}%` : `${n} ${spec.unit}`;
}

/** The credited value, shown only when it differs from the value set (for example, age-weighted litres). */
export function creditedIfDifferent(state: CalcState, result: ScenarioResult, spec: SliderSpec): string | null {
  const credited = shownValue(spec, creditedValue(state, result, spec.key));
  return credited === shownValue(spec, storedValue(state, spec.key)) ? null : credited;
}

/** How an end is labelled under the track. */
export function endLabel(spec: SliderSpec, end: End): string {
  const v = shownValue(spec, end.value);
  return end.kind === "open" ? v : `${v} · ${end.source}`;
}

/**
 * THE LINE WHILE A VALUE IS STILL ASSUMED (the maintainer's walk of the open site, 2026-11-16). It reads
 * "Assumed: [value], a cautious estimate." A starting value at the top of its range is not cautious, so it
 * says so instead and asks for the project's own figure.
 */
export function assumedLine(spec: SliderSpec): string {
  if (spec.assumedText) return spec.assumedText;
  const v = shownValue(spec, spec.start.value);
  return spec.start.value >= spec.ceiling.value
    ? `Assumed: ${v}, the highest value. Change it to match your project.`
    : `Assumed: ${v}, a cautious estimate.`;
}

/** Where the starting value and the two ends come from, for the row's info icon. */
export function sliderSources(spec: SliderSpec): string {
  const start = `Starts at ${shownValue(spec, spec.start.value)}: ${spec.start.source ?? "no source yet"}.`;
  const end = (word: string, e: End) => `${word} ${shownValue(spec, e.value)}${e.source ? `: ${e.source}` : ""}.`;
  return [start, end("Lowest", spec.floor), end("Highest", spec.ceiling)].join(" ");
}

/** The note shown when a typed value went past the ceiling. Null when nothing was capped. */
export function capNote(state: CalcState, spec: SliderSpec): string | null {
  const typed = state.slidersTyped?.[spec.key];
  if (typed === undefined || typed <= spec.ceiling.value) return null;
  return `You typed ${shownValue(spec, typed)}. The credit is capped at ${shownValue(spec, spec.ceiling.value)} (${spec.ceiling.source}).`;
}

/**
 * THE NOTES A VALUE CAN TRIGGER (rulings 2026-10-30). Each one names its source. They say what the
 * rules require; they never change the number credited.
 */
export function sliderNotes(state: CalcState, spec: SliderSpec): string[] {
  const notes: string[] = [];
  const v = storedValue(state, spec.key);
  if (spec.key === "days" && state.method === 1 && v > SENSOR_DAYS) {
    notes.push(`Over ${SENSOR_DAYS} days requires an operation sensor (${SENSOR_SOURCE}).`);
  }
  // V2.0 §7.4.3: the corrective-action line is 80% in year 1, 85% in year 2, 90% from year 3. The run
  // does not know the project's year, so the note says which years this share falls short in.
  if (spec.key === "testsPass" && state.version === "paa" && v < 0.9) {
    const when = v < 0.8 ? "in every year" : v < 0.85 ? "from year 2" : "from year 3";
    notes.push(
      `Below the corrective-action line ${when} (V2.0 §7.4.3: 80% in year 1, 85% in year 2, 90% in year 3 and after). ` +
        "A corrective action plan is required. If the next tests don't improve, crediting is suspended.",
    );
  }
  return notes;
}

// ── What people use and what the system produces: two linked sides (the open site's walk; the maintainer, 1 Dec) ──

/**
 * A COMMUNITY SYSTEM'S TWO SIDES. Credits follow the smaller of what people use (the liters and days sliders, Eq.5) and
 * what the system produces (its own slider), by Eq.4: V2.0 §7.3.10(a), p.30; V1.0 §3.6.5, p.12. Once the system
 * produces less than people use, the liters and days sliders stop changing the figure. So the two sides sit side by
 * side, the one that sets the figure is marked, and the other says plainly why it does not change it.
 * Household treatment has no production side: Eq.4's limit is for community systems only (SDWS 28).
 */
export type WaterSide = "use" | "production";

export const WATER_SIDE_WORDS = {
  use: "What people use",
  production: "What the system produces",
  /** The slider's label: the same question his chat asks. */
  productionQuestion: "How much water will the system produce in a year?",
  /** Its name where a row points to it. */
  productionLabel: "Water the system produces in a year",
  /** The mark on the side that sets the figure. */
  sets: "Sets the figure",
  setsTip: "Credits follow the smaller of what people use and what the system produces (Eq.4).",
  /** Beside the use side, while the system produces less. */
  useWaits: "These will not change the figure until what people use drops below what the system produces.",
  /** Beside the production side, while it produces at least what people use. */
  productionWaits: "This will not change the figure until it drops below what people use.",
  /**
   * While nobody has given the figure, in its place: the record's words for an empty fact (the maintainer, 1 Dec). The
   * slider shows no thumb. Blank is no value: nothing is assumed in its place.
   */
  notGiven: "Not given yet",
  /** Under the empty slider. */
  blank: "Leave it blank if you do not know it yet: credits follow what people use.",
  enteredTip: "Planned production, entered for this project.",
} as const;

/** Whether this run has the two sides: a community system, before it runs. */
export function hasWaterSides(state: Pick<CalcState, "method" | "mode">): boolean {
  return state.method === 1 && state.mode === "ex-ante";
}

/**
 * The side that sets the figure, read from what the engine took: production only when it was given and is smaller than
 * what people use. A comparison, not a sum. Null for a run with no production side.
 */
export function limitingSide(state: Pick<CalcState, "method" | "mode">, result: Pick<ScenarioResult, "Q_pop" | "Q_m">): WaterSide | null {
  if (!hasWaterSides(state)) return null;
  return result.Q_m !== null && result.Q_m < result.Q_pop ? "production" : "use";
}

/**
 * The production slider's track: from none to what people use now, as the engine worked it out, or to the figure given
 * when that is more. At the right end the system produces what people use. A bound, not a sum: a larger figure is typed
 * with the pencil and kept as typed.
 */
export function productionTrack(state: Pick<CalcState, "meteredVolumeL">, result: Pick<ScenarioResult, "Q_pop">): { min: number; max: number } {
  return { min: 0, max: Math.max(result.Q_pop, state.meteredVolumeL ?? 0) };
}

/**
 * THE SEAT'S STARTING STATE WHEN SLIDERS ARE ON. The seed starts days at 365 for every project, and the
 * typed boxes keep that. With sliders on, an unsaved days value starts at its slider's starting value
 * instead (347 for every project, ruling 2026-11-16), so the slider, its label and the engine all begin at the same
 * number. A saved value always wins.
 */
export function withSliderStarts(seed: CalcState, saved: { operationalDays?: number } | undefined, setting: boolean | undefined): CalcState {
  if (!showSliders(setting, seed) || seed.method == null || saved?.operationalDays !== undefined) return seed;
  const days = sliderSpecs(seed).find((s) => s.key === "days")!;
  return { ...seed, operationalDays: days.start.value };
}

/**
 * EX-ANTE ONLY (ruling 2026-11-05). A site that shows only the ex-ante view opens every seat as ex-ante,
 * a saved ex-post analysis included, and drops any change to the mode.
 */
export function exAnteOnlySeed(seed: CalcState, exAnteOnly: boolean): CalcState {
  return exAnteOnly ? { ...seed, mode: "ex-ante" } : seed;
}

/** The change a seat applies: on an ex-ante-only seat, everything but the mode. */
export function exAnteOnlyPatch(p: Partial<CalcState>, exAnteOnly: boolean): Partial<CalcState> {
  if (!exAnteOnly || !("mode" in p)) return p;
  const { mode: _dropped, ...rest } = p;
  return rest;
}

/** Whether this seat shows sliders: the site turned them on, and the run is ex-ante. */
export function showSliders(setting: boolean | undefined, state: Pick<CalcState, "mode">): boolean {
  return Boolean(setting) && state.mode === "ex-ante";
}
