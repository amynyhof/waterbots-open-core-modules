/**
 * HIS CHAT READS THE ONE RUN (the maintainer, 29 Nov 2026). Calvin never works out a number; he only reads the
 * calculator. His chat reads the same run as his screen (`screen/run.ts`): the same inputs and the same result, so the
 * same project gives the same figure in his chat, on his screen and in his report. The model types no value of its own:
 * no days, no version, no litres.
 *
 * - On a site with his screen, the site hands his chat the screen's run: `calvinRunTools(() => calc.run)`.
 * - With a project record and no screen open: `calvinRecordTools(record)`, the run his screen would start from.
 * - With no record (the Agent Commons, MCP): `calvinFactsTool` takes only the facts the person gave, puts them on a new
 *   record, and runs it the same way. A value the person did not give is left to the screen's own start, called
 *   assumed or default as the screen calls it.
 *
 * Each tool's output is the run's own figures and inputs; the scenario's provenance trail becomes its `sources`.
 */
import type { AgentTool, AgentToolResult } from "@waterbots/core/agent";
import { KIND_FACT_SCHEMA, readKindFacts } from "@waterbots/core/projectKinds";
import { HOME_USES, addGivenFacts, newProjectRecord, type GivenFacts, type ProjectRecord } from "@waterbots/core/record";
import { GS4GG_CALCULATOR_VERSION, type ScenarioResult, type SiteTables } from "../engine";
import { fnrbTableLabel, FNRB_ORIGIN } from "../screen/citations";
import { projectRun, type CalculatorRun, type ScreenSeedOptions } from "../screen/run";
import type { CalvinProject } from "../screen/state";
import { calvinNoteFacts, calvinToolFacts } from "./exportNotes";
import { calvinProjectFromRecord } from "./record";

/** The calculator's version, owned by the engine and recorded on every tool call. */
export { GS4GG_CALCULATOR_VERSION };

/** The id of the tool that reads the run. */
export const READ_RUN_TOOL = "calc/gs4gg-carbon.readRun";
/** The id of the tool that runs the facts a person gave, where there is no record. */
export const FACTS_RUN_TOOL = "calc/gs4gg-carbon.runFromFacts";

/** What stops the run, in the screen's own words. Empty when it ran. */
function stopped(run: CalculatorRun): string[] {
  return [
    ...run.missingFacts.map((f) => `Missing project fact: ${f.label}.`),
    ...run.outOfRange.map((r) => r.message),
    ...(run.activityAsk ? [`The pump runs on ${run.activityAsk.power}: its emissions a year are needed.`] : []),
    ...run.missingMonitoring.map((m) => `Missing monitored value: ${m.label} (${m.sdws}).`),
    ...(run.fnrbRefusal ? [run.fnrbRefusal.message] : []),
    ...(run.filedFnrbRefusal ? [`${run.filedFnrbRefusal.message} (${run.filedFnrbRefusal.cite})`] : []),
  ];
}

function sourcesOf(result: ScenarioResult | null): string[] {
  if (result === null) return [];
  return [...result.provenance.map((p) => p.label), `fNRB set of values: ${fnrbTableLabel(result.fnrbVintage)}. ${FNRB_ORIGIN}`];
}

/**
 * The values this run left blank or assumed, as his screen notes them (`calvinNoteFacts`, with the site's sliders), and
 * the stove and fuel mix where no source stands behind it.
 */
function blankOrAssumed(run: CalculatorRun) {
  const screen = calvinNoteFacts(run.state, { sliders: run.sliders });
  const mix = run.input && run.paaResult ? calvinToolFacts({ ...run.input, version: "paa" }, run.paaResult.baselineMix) : [];
  return [...mix.filter((f) => f.key === "stoveMix" || f.key === "fuelMix"), ...screen];
}

/** The run, as his chat reads it: the figures the screen shows, the inputs they came from, and what stops it. */
export function readRun(run: CalculatorRun | null): AgentToolResult {
  if (run === null) {
    return { output: { figure: null, stopped: ["The calculator has not opened yet."] }, sources: [], meta: { calculatorVersion: GS4GG_CALCULATOR_VERSION } };
  }
  const why = stopped(run);
  const w = run.waterfall;
  return {
    output: {
      figure: run.result?.result.ER ?? null,
      unit: "tCO2e a year",
      shownVersion: run.transition && run.state.version === "legacy" ? "V1.0" : "V2.0",
      figures: {
        ...(run.paaResult ? { "V2.0": run.paaResult.result.ER } : {}),
        ...(run.legacyResult ? { "V1.0": run.legacyResult.result.ER } : {}),
      },
      ...(w
        ? {
            transition: {
              delta: w.delta,
              ruleUpdate: { label: w.fnrbRuleUpdate.label, impact: w.fnrbRuleUpdate.impact },
              methodTransition: w.transitionDelta,
              steps: w.steps.map((s) => ({ label: s.label, impact: s.impact })),
            },
          }
        : {}),
      inputs: run.input,
      blankOrAssumed: blankOrAssumed(run),
      ...(why.length > 0 ? { stopped: why } : {}),
    },
    sources: sourcesOf(run.paaResult),
    meta: { calculatorVersion: GS4GG_CALCULATOR_VERSION },
  };
}

const READ_DESCRIPTION =
  "Read the calculator's one run for this project: the emission reductions (tCO2e a year) the screen shows, each version's figure, the transition when there is one, the inputs they came from, the values left blank or assumed, and what stops the run. It takes no input: every value comes from the calculator.";

/** His chat's tool on a site with his screen: it reads the screen's run, and nothing else. */
export function calvinRunTools(read: () => CalculatorRun | null): AgentTool[] {
  return [
    {
      id: READ_RUN_TOOL,
      version: GS4GG_CALCULATOR_VERSION,
      description: READ_DESCRIPTION,
      inputSchema: { type: "object", additionalProperties: false, properties: {} },
      execute: () => readRun(read()),
    },
  ];
}

/** His chat's tool with a project record and no screen open: the run his screen would start from for this record. */
export function calvinRecordTools(record: ProjectRecord, options: ScreenSeedOptions & { tables?: SiteTables } = {}): AgentTool[] {
  return calvinRunTools(() => projectRun(calvinProjectFromRecord(record), options));
}

/**
 * @deprecated Since Calvin 0.11.0 his chat never runs the engine on values the model typed. Use `calvinRunTools` with
 * the screen's run, or `calvinRecordTools` with the record. This reads the run for a record holding these facts only.
 */
export function calvinToolsFor(facts: ProjectRecord["facts"]): AgentTool[] {
  return calvinRecordTools({ ...newProjectRecord(), facts });
}

// ── Where there is no record: the facts the person gave, and nothing else ─────────────────────────────────────────

const GIVEN = "Only what the person has said, in their own numbers. Leave it out when they have not said it.";

const FACTS_SCHEMA: Record<string, unknown> = {
  type: "object",
  additionalProperties: false,
  required: ["country", "population"],
  properties: {
    country: { type: "string", description: "A PROJECT FACT: the project's country, as an ISO 3166-1 alpha-3 code." },
    population: {
      type: "object",
      additionalProperties: false,
      required: ["served"],
      description: "A PROJECT FACT: how many are served, and whether that counts people or households.",
      properties: { served: { type: "number" }, mode: { type: "string", enum: ["people", "households"] }, householdSize: { type: "number" } },
    },
    creditedUnderV1: { type: "boolean", description: `A PROJECT FACT: already credited under the method's V1.0. ${GIVEN}` },
    pumpPower: { type: "string", enum: ["hand", "gravity", "solar", "diesel", "grid"], description: `A PROJECT FACT: what powers the pump. ${GIVEN}` },
    homeUse: { type: "string", enum: [...HOME_USES], description: `Whether people use the water for drinking, cooking or other household needs, wherever they collect it (at home, or at a public or community point). No means not used for those needs at all. ${GIVEN}` },
    ...Object.fromEntries(Object.entries(KIND_FACT_SCHEMA).map(([k, v]) => [k, { ...v, description: `A PROJECT FACT. ${String(v.description)}` }])),
    litresPerPersonPerDay: { type: "number", description: `The project's own litres of drinking water per person per day. ${GIVEN}` },
    operationalDays: { type: "number", description: `The project's own days of operation in a year. ${GIVEN}` },
    meteredVolumeL: { type: "number", description: `The project's metered volume in a year, in litres. ${GIVEN}` },
    fnrbFiledV1: { type: "number", description: `A project credited under V1.0: the fNRB on its own V1.0 filing, a fraction from 0 to 1. ${GIVEN}` },
  },
};

/** The facts a person gave, on a new record, and the values they gave, as the screen keeps them. */
export function projectFromGiven(raw: unknown): CalvinProject {
  if (typeof raw !== "object" || raw === null) throw new Error("The input must be an object of the facts the person gave.");
  const o = raw as Record<string, unknown>;
  const given: GivenFacts = { ...readKindFacts(o) };
  if (typeof o.country === "string" && /^[A-Za-z]{3}$/.test(o.country)) given.country = o.country.toUpperCase();
  if (typeof o.population === "object" && o.population !== null) given.population = o.population as NonNullable<GivenFacts["population"]>;
  if (typeof o.creditedUnderV1 === "boolean") given.creditedUnderV1 = o.creditedUnderV1;
  const pump = (["hand", "gravity", "solar", "diesel", "grid"] as const).find((p) => p === o.pumpPower);
  if (pump !== undefined) given.pumpPower = pump;
  const homeUse = HOME_USES.find((h) => h === o.homeUse);
  if (homeUse !== undefined) given.homeUse = homeUse;
  if (typeof o.litresPerPersonPerDay === "number") given.lpcd = o.litresPerPersonPerDay;
  const { record } = addGivenFacts(newProjectRecord(), "calvin", given);
  const project = calvinProjectFromRecord(record);
  const analysis: NonNullable<CalvinProject["analysis"]> = {};
  if (typeof o.operationalDays === "number") Object.assign(analysis, { operationalDays: o.operationalDays, operationalDaysEntered: true });
  if (typeof o.meteredVolumeL === "number") analysis.meteredVolumeL = o.meteredVolumeL;
  if (typeof o.fnrbFiledV1 === "number") analysis.fnrbFiledV1 = o.fnrbFiledV1;
  if (Object.keys(analysis).length > 0) project.analysis = analysis;
  return project;
}

/** Where there is no record (the Agent Commons, MCP): the run for the facts the person gave, as his screen would make it. */
export const calvinFactsTool: AgentTool = {
  id: FACTS_RUN_TOOL,
  version: GS4GG_CALCULATOR_VERSION,
  description:
    "Run the calculator on the facts the person has given, and nothing else, as Calvin's screen would: the emission reductions (tCO2e a year), each version's figure, the inputs, the values left blank or assumed, and what stops the run. Never pass a value the person did not give.",
  inputSchema: FACTS_SCHEMA,
  execute: (raw: unknown) => readRun(projectRun(projectFromGiven(raw))),
};

/** All gs4gg-carbon tools where there is no project record. A site registers them with its agent. */
export const GS4GG_CARBON_TOOLS: AgentTool[] = [calvinFactsTool];
