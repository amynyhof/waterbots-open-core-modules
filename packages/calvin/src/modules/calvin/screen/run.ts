/**
 * ONE CALCULATOR RUN (the maintainer, 29 Nov 2026). Calvin never works out a number; he only reads the calculator. This
 * is the one place a run is made from the screen's state: what stops it (a missing fact, a number outside its range, a
 * pump with no emissions entered, a monitored value not entered, a country with no fNRB, a transition with no filed
 * value), the inputs the engine is given, and what it gives back for each version. His screen (`useCalculatorState`),
 * his chat (`calvinRunTools`) and his report all read this same run, so the same inputs give the same figure in all
 * three. The model types no value of its own.
 *
 * It is pure: no React, no model. The engine does every sum.
 */
import {
  computeScenario,
  computeTransitionWaterfall,
  fnrbAvailability,
  transitionAvailability,
  type FiledFnrbRefusal,
  type FnrbRefusal,
  type ScenarioInput,
  type ScenarioResult,
  type SiteTables,
} from "../engine";
import { missingMonitoring, type MonitoringValue } from "./monitoring";
import { exAnteOnlySeed, showSliders, withSliderStarts } from "./exAnte";
import { activityEmissionsAsk, missingProjectFacts, seedCalcState, showsTransition, toScenarioInput, type CalcState, type CalvinProject, type ProjectFact } from "./state";
import { outOfRange, type OutOfRange } from "./valueRanges";

type TransitionWaterfall = ReturnType<typeof computeTransitionWaterfall>;

/** One run of the calculator, from one state. */
export interface CalculatorRun {
  state: CalcState;
  /** Whether the project shows both versions: it is credited under V1.0. */
  transition: boolean;
  /** Whether the screen shows the sliders before the project runs, which decides what is called assumed. */
  sliders: boolean;
  missingFacts: ProjectFact[];
  activityAsk: ReturnType<typeof activityEmissionsAsk>;
  missingMonitoring: MonitoringValue[];
  outOfRange: OutOfRange[];
  fnrbRefusal: FnrbRefusal | null;
  filedFnrbRefusal: FiledFnrbRefusal | null;
  /** The inputs the engine was given, the same for every version. Null when something stops the run. */
  input: ScenarioInput | null;
  paaResult: ScenarioResult | null;
  legacyResult: ScenarioResult | null;
  waterfall: TransitionWaterfall | null;
  /** The version the screen shows. */
  result: ScenarioResult | null;
}

/** The run for a state, exactly as the screen makes it. */
export function calculatorRun(state: CalcState, options: { transition: boolean; tables?: SiteTables; sliders?: boolean }): CalculatorRun {
  const { transition, tables } = options;
  const missingFacts = missingProjectFacts(state, tables);
  const activityAsk = activityEmissionsAsk(state);
  const monitoring = missingMonitoring(state);
  const refused = outOfRange(state);
  const input = missingFacts.length > 0 || refused.length > 0 || activityAsk || monitoring.length > 0 ? null : toScenarioInput(state, tables);
  // ASK BEFORE COMPUTING. `computeScenario` refuses (it throws) for a country with no official fNRB and no filed value.
  const availability = input ? fnrbAvailability(input.countryIso, input.fnrbVintage, input.fnrbOverride, tables) : null;
  const fnrbRefusal = availability && !availability.ok ? availability.refusal : null;
  // The transition asks for the filed value before it computes; a new project is never asked, and runs V2.0 alone.
  const transitionOk = transition && input ? transitionAvailability(input.fnrbFiledV1) : null;
  const filedFnrbRefusal = transitionOk && !transitionOk.ok ? transitionOk.refusal : null;
  const canRun = Boolean(input && availability?.ok);
  const canRunLegacy = canRun && transition && Boolean(transitionOk?.ok);
  const paaResult = canRun && input ? computeScenario({ ...input, version: "paa" }, tables) : null;
  const legacyResult = canRunLegacy && input ? computeScenario({ ...input, version: "legacy" }, tables) : null;
  const waterfall = canRunLegacy && input ? computeTransitionWaterfall(input, tables) : null;
  return {
    state,
    transition,
    sliders: options.sliders === true,
    missingFacts,
    activityAsk,
    missingMonitoring: monitoring,
    outOfRange: refused,
    fnrbRefusal,
    filedFnrbRefusal,
    input,
    paaResult,
    legacyResult,
    waterfall,
    result: transition && state.version === "legacy" ? legacyResult : paaResult,
  };
}

/** How a site opens his screen: the two settings that change the state it starts from. */
export interface ScreenSeedOptions {
  /** The site shows only the view before the project runs (the Free site). */
  exAnteOnly?: boolean;
  /** The site shows the sliders before the project runs. */
  exAnteSliders?: boolean;
}

/** The state his screen starts from for a project, on a site with these settings. The screen and the chat share it. */
export function screenSeed(project: CalvinProject, options: ScreenSeedOptions = {}): CalcState {
  const exAnteOnly = options.exAnteOnly === true;
  return withSliderStarts(exAnteOnlySeed(seedCalcState(project), exAnteOnly), project.analysis, options.exAnteSliders === true || exAnteOnly);
}

/**
 * The run for a project where no screen is open (the Agent Commons, MCP, or a chat before the screen mounts): the
 * state the screen would start from on that site, run the same way. The same project gives the same figure as the
 * screen.
 */
export function projectRun(project: CalvinProject, options: ScreenSeedOptions & { tables?: SiteTables } = {}): CalculatorRun {
  const { tables, ...seed } = options;
  const state = screenSeed(project, seed);
  const sliders = showSliders(seed.exAnteSliders === true || seed.exAnteOnly === true, state);
  return calculatorRun(state, { transition: showsTransition(project), sliders, ...(tables !== undefined ? { tables } : {}) });
}
