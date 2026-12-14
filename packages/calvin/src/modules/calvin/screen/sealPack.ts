import { sealPack } from "@waterbots/core/sealPack";
import type { SealPack } from "@waterbots/core/seal";
import { CALCULATOR_NAMES } from "@waterbots/core/consoleWords";
import { seedCalcState, toSavedAnalysis, type CalcState, type CalvinProject } from "./state";
import type { SavedAnalysis } from "./analysis";
import { FUEL_SHARE_KEYS, STOVE_SHARE_KEYS } from "../engine";
import { checkRange } from "@waterbots/core/ranges";
import { stateValues, type StateValue } from "./valueRanges";

/**
 * CALVIN'S SEAL PACK (B C8): his inputs as the person set them, as short texts, for the free site's seal. Complete once the four project facts
 * he needs are given (the method, the country, people or households, and how many). The site gets his inputs from `onInputsChange`.
 */
export function calvinPack(inputs: CalcState): SealPack {
  const complete = inputs.method !== null && inputs.countryIso !== null && inputs.populationMode !== null && inputs.populationCount !== null;
  return sealPack("calvin", CALCULATOR_NAMES.calvin, inputs as unknown as Record<string, unknown>, { complete, leaveOut: ["slidersTyped"] });
}

/** What his pack gives back: the saved analysis his screen opens with, and the names of the inputs carried from the screening. */
export interface CalvinCarried {
  /** Put it on the project (`project.analysis`) the screen opens with. */
  analysis: SavedAnalysis;
  /** The inputs the pack filled in, by name ("operationalDays", "fuelSharesEntered"), so the site can say they came from the screening. */
  carried: string[];
}

/** How each input of his is read back from its short text. A name not here is not an input he takes from a pack. */
const KINDS: Record<string, "number" | "yes or no" | readonly string[]> = {
  version: ["legacy", "paa"],
  mode: ["ex-ante", "ex-post"],
  populationCount: "number",
  litresPerPersonPerDay: "number",
  qpwEntered: "yes or no",
  "ageSharesEntered.under5": "number",
  "ageSharesEntered.age5_18": "number",
  "ageSharesEntered.adult19plus": "number",
  ...Object.fromEntries(STOVE_SHARE_KEYS.map((k) => [`stoveSharesEntered.${k}`, "number"])),
  fossilStoveEta: "number",
  ...Object.fromEntries(FUEL_SHARE_KEYS.map((k) => [`fuelSharesEntered.${k}`, "number"])),
  charcoalConvention: ["combustion-only", "6:1", "4:1"],
  operationalDays: "number",
  meteredVolumeL: "number",
  activityEmissions: "number",
  waterQualityFactor: "number",
  cBaseline: "number",
  xCleanboil: "number",
  usageRate: "number",
  premises: "number",
  deviceCapacityLPerHour: "number",
  usageHoursPerDay: "number",
  devicesPerPremises: "number",
  etaOverride: "number",
  fnrbOverride: "number",
  fnrbFiledV1: "number",
  householdSizeOverride: "number",
  operationalDaysEntered: "yes or no",
  waterQualityEntered: "yes or no",
  usageRateEntered: "yes or no",
  xCleanboilEntered: "yes or no",
};

/**
 * HIS PACK, READ BACK INTO HIS INPUTS (round 3, item 8): the one call that turns his own seal pack into his own inputs, so a site opens his
 * calculator with them filled in: the analysis goes on the project (`project.analysis`) the screen opens with. Only inputs cross, never a figure:
 * the pack holds none. The facts the record owns (the country, the method, people or households, what powers the pump) are the record's, which
 * crosses whole, so they are not read from the pack. A text that is not a value he takes is left out, and so is a number outside the range its
 * own box takes (`stateValues`, core's ranges), or one with no box: the pack comes from a seal a visitor sent. The rest starts as his screen would.
 */
export function calvinPackInputs(pack: SealPack | null | undefined, project: CalvinProject): CalvinCarried {
  const state = seedCalcState(project) as unknown as Record<string, unknown>;
  const carried: string[] = [];
  /* Each number's own box and range, for either method, so a value of the other method is checked too. */
  const boxes = new Map<string, StateValue>();
  for (const v of [...stateValues(state as unknown as CalcState), ...stateValues({ ...(state as unknown as CalcState), method: 2 })]) if (!boxes.has(v.id)) boxes.set(v.id, v);
  if (pack !== null && pack !== undefined && pack.key === "calvin") {
    for (const [name, text] of Object.entries(pack.answers)) {
      const kind = KINDS[name];
      if (kind === undefined) continue;
      let value: unknown;
      if (kind === "number") {
        const n = Number(text);
        const box = boxes.get(name);
        value = text.trim() !== "" && Number.isFinite(n) && box !== undefined && checkRange(box.key, n, box.words ?? {}).ok ? n : undefined;
      } else if (kind === "yes or no") value = text === "yes" ? true : text === "no" ? false : undefined;
      else value = kind.includes(text) ? text : undefined;
      if (value === undefined) continue;
      const [top, part] = name.split(".") as [string, string | undefined];
      if (part === undefined) state[top] = value;
      else state[top] = { ...(state[top] as Record<string, unknown> | undefined), [part]: value };
      if (!carried.includes(top)) carried.push(top);
    }
  }
  return { analysis: toSavedAnalysis(state as unknown as CalcState), carried };
}
