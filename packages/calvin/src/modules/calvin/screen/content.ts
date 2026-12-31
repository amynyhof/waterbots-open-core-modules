import type { CalcFact, CalcFormulaStep } from "@waterbots/core/calcFrame";
import type { ScenarioResult, SiteTables } from "../engine";
import { hasWaterSides, sliderLabel, sliderSpecs } from "./exAnte";
import { fmt, fmtExp } from "./format";
import { calvinRecordRows } from "./ReportView";
import type { CalcState, CalvinProject } from "./state";

/**
 * WHAT HIS SCREEN SAYS ABOVE THE WORKING (the maintainer's CalcCalvin board, 31 Dec 2026). Three questions, the same as Violet's: what
 * are we calculating, where does my project information live, and how is it worked out. Every amount is the engine's; this file only
 * words and formats them. The steps follow the method's own sums as the engine's result names them: V2.0's ER = (BE_CB − PE) − LE (Eq. 22),
 * V1.0's ER = BE − PE − LE. The baseline line is an arrow, not an equals sign, because the method adjusts it on the way.
 */
export const CALVIN_SCREEN_WORDS = {
  about: "Carbon kept out of the air",
  unit: "tonnes of CO₂ a year",
  line: (version: string) => `A first estimate under the Gold Standard's PAA ${version}, from the details given so far. It moves as you change the values below.`,
  summary: "Emissions from boiling water before the project − emissions with the project = carbon credits",
} as const;

/** The facts his screen reads from the record: the record's own rows, less the project's name (the page's title says it). */
export function calvinFacts(project: CalvinProject, state: CalcState, tables?: SiteTables): CalcFact[] {
  return calvinRecordRows(project, state, tables)
    .filter((r) => r.title !== "Name")
    .map((r) => ({ label: r.title, value: r.value }));
}

const litres = (l: number) => `${fmt(l / 1e6, 2)} million L a year`;
const tonnes = (t: number) => `${fmt(t, t !== 0 && Math.abs(t) < 10 ? 1 : 0)} t a year`;

/** The steps under the formula, from the run the screen shows. */
export function calvinSteps(result: ScenarioResult): CalcFormulaStep[] {
  const r = result.result;
  const v2 = "BE_CB" in r;
  return [
    v2
      ? { op: "", label: "Water counted, after the method's adjustments for water quality and use", amount: litres(r.Q_adj), yours: true }
      : { op: "", label: "Water counted", amount: litres(r.Q_y), yours: true },
    { op: "×", label: "Emissions from boiling each litre the old way", amount: `${fmtExp(r.EF_b, 3)} t per L` },
    v2
      ? { op: "→", label: "Emissions before the project, less the share already on safe water and the method's downward adjustment", amount: tonnes(r.BE_CB) }
      : { op: "→", label: "Emissions before the project", amount: tonnes(r.BE) },
    { op: "−", label: "Emissions with the project", amount: tonnes(r.PE) },
    { op: "−", label: "Leakage: the devices' embodied emissions and market leakage", amount: tonnes(r.LE) },
    { op: "=", label: "Carbon kept out of the air", amount: tonnes(r.ER) },
  ];
}

/**
 * HOW MANY OF HIS PERFORMANCE VALUES THE PERSON HAS GIVEN, for the module frame's count in the header ("2 of 3 answered"). A value
 * still at its assumed start is not answered; on a community system the water the system makes counts once it is given. Nothing
 * to count where the sliders are off.
 */
export function calvinProgress(state: CalcState, sliders: boolean): { done: number; total: number } {
  if (!sliders) return { done: 0, total: 0 };
  const specs = sliderSpecs(state);
  const production = hasWaterSides(state) ? [state.meteredVolumeL != null] : [];
  const answered = [...specs.map((s) => sliderLabel(state, s.key) === "entered"), ...production];
  return { done: answered.filter(Boolean).length, total: answered.length };
}
