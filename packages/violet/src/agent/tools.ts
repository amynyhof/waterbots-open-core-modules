// Violet's calculator tools. The model never works out a volumetric water benefit, and never types a value the person
// did not give (one calculator run, the maintainer, 29 Nov 2026). Her chat reads the same run as her screen:
// - on a site with her screen, the site hands her chat the screen's run: `violetRunTools(() => d3.run)`;
// - with a project record and no screen open: `violetRecordTools(record)`, the run her screen would start from;
// - with no record (the Agent Commons, MCP): `violetFactsTool` puts only what the person gave onto the input her
//   screen starts from, with the same fill her chat uses (`fillViolet`), and runs it.
// Each tool hands back every source the engine used, so a host's evidence trail is complete.

import { HOME_USES, newProjectRecord, type ProjectFacts, type ProjectRecord } from "@waterbots/core/record";
import { FACT_LABEL, KIND_FACTS, KIND_FACT_SCHEMA, NO_CALCULATOR_YET } from "@waterbots/core/projectKinds";
import type { AgentTool, AgentToolResult } from "@waterbots/core/agent";
import { checkD3Input, computeD3 } from "../d3/compute.js";
import { D3_ENGINE_VERSION } from "../d3/defaults.js";
import type { D3Input, D3Result, D3View } from "../d3/types.js";
import { violetNoteFacts } from "../exportNotes.js";
import { d3Refusals } from "../ranges.js";
import { d3InputFromRecord } from "../record.js";
import { seedD3Input } from "../screen/recordInput.js";
import { fillViolet, type VioletAnswer } from "./chat.js";
import { d3Stop, kindFacts, readKind, type D3Stop } from "../supply.js";

/** The facts the kind is worked out from, where there is no project record. Her method needs no others. */
const KIND_PROPERTIES: Record<string, unknown> = {
  waterSource: { ...KIND_FACT_SCHEMA.waterSource, description: `A PROJECT FACT. ${String(KIND_FACT_SCHEMA.waterSource.description)}` },
  treatment: { ...KIND_FACT_SCHEMA.treatment, description: `A PROJECT FACT. ${String(KIND_FACT_SCHEMA.treatment.description)}` },
  homeUse: {
    type: "string",
    enum: [...HOME_USES],
    description: "A PROJECT FACT, needed for a new or restored source: whether people use the water for drinking, cooking or other household needs, wherever they collect it (at home, or at a public or community point). The tool works out a figure only when they do.",
  },
};

const D3_PROPERTIES: Record<string, unknown> = {
    view: { type: "string", enum: ["ex-ante", "ex-post"], description: "ex-ante: before the project runs. ex-post: after it runs, with monitoring data." },
    option: {
      type: "string",
      enum: ["metered", "capacity", "beneficiaries"],
      description: "How the volume is worked out, in order of preference: meter readings (ex-post only), the system's capacity, or the people served.",
    },
    withoutProjectM3PerYear: { type: "number", minimum: 0, description: "A PROJECT FACT: water this supply gave each year before the project, in m³. 0 for a brand-new supply." },
    population: {
      type: "object",
      additionalProperties: false,
      properties: {
        mode: { type: "string", enum: ["people", "households"], description: "A PROJECT FACT: whether 'served' counts people or households." },
        served: { type: "integer", minimum: 1, description: "A PROJECT FACT: how many are served." },
        householdSize: { type: "number", exclusiveMinimum: 0, description: "A PROJECT FACT, needed only when mode is households: people per household." },
      },
    },
    accessLevel: { type: "string", enum: ["full", "limited"], description: "A PROJECT FACT: full access (at home or nearby, all year) or limited access (for example a school). It picks the default litres per person." },
    meteredM3PerYear: { type: "number", minimum: 0, description: "Ex-post, option metered: the metered volume for the year, in m³." },
    flowM3PerHour: { type: "number", minimum: 0, description: "A PROJECT FACT: the system's design delivery or pumping capacity, or its expected average flow, in m³ per hour." },
    operatingHoursPerYear: { type: "number", minimum: 0, maximum: 8760, description: "Hours a year the system runs at that flow. Ex-ante: the user's planned figure. Ex-post: from operating logs." },
    litresPerPersonPerDay: {
      type: "object",
      additionalProperties: false,
      required: ["value", "source"],
      properties: {
        value: { type: "number", minimum: 0 },
        source: { type: "string", description: "Where the figure comes from: local data, a national guideline, or monitoring." },
      },
      description: "Only when the user gives their own figure with its source. Leave it out and the engine uses the cited default.",
    },
    daysOfAccessPerYear: { type: "number", minimum: 0, maximum: 365, description: "Days of access in the year. Ex-ante: the user's planned figure. Ex-post: from monitoring." },
};

/** With a project record the kind comes from the record, so the model is not asked for it. */
function d3Schema(withRecord: boolean): Record<string, unknown> {
  return {
    type: "object",
    additionalProperties: false,
    required: [...(withRecord ? [] : ["waterSource", "treatment"]), "view", "option"],
    properties: { ...(withRecord ? {} : KIND_PROPERTIES), ...D3_PROPERTIES },
  };
}

/** What the model is told when no figure can be worked out. */
function refusal(stop: D3Stop): string {
  switch (stop.because) {
    case "fact not given":
      return `${stop.fact} is a project fact (${FACT_LABEL[stop.fact]}), and it is missing.`;
    case "home use not given":
      return `homeUse is a project fact ("yes", "no" or "not sure": ${FACT_LABEL.homeUse}), and it is missing.`;
    case "not covered yet":
      return `Held for now. No figure can be worked out for this project. The visitor reads: "${NO_CALCULATOR_YET}"`;
    case "another kind of project":
      return `Not set up yet. No figure can be worked out for this project. The visitor reads: "${NO_CALCULATOR_YET}"`;
  }
}

/**
 * Turns the model's JSON into a D-3 input, or throws with words that tell the model what to ask for. `record` is the project's
 * facts where a site has them: they decide what is counted, never the model.
 */
export function parseD3Input(raw: unknown, record?: ProjectFacts): D3Input {
  if (typeof raw !== "object" || raw === null) throw new Error("The D-3 input must be an object.");
  // WHETHER IT IS COUNTED COMES FIRST, as in Calvin's tools.
  const stop = d3Stop(record ?? kindFacts(readKind(raw)));
  if (stop !== null) throw new Error(refusal(stop));
  // The facts that decide it stay out of the engine's input: the engine is told only what it counts.
  const rest = { ...raw } as D3Input & Record<string, unknown>;
  for (const k of [...KIND_FACTS, "homeUse", "technology"]) delete rest[k];
  const input: D3Input = rest;
  // Every number in its range (ruled 2026-11-23), with the same check and the same words as her screen. A refused number
  // never reaches the engine.
  const [refused] = d3Refusals(input);
  if (refused !== undefined) throw new Error(refused.message);
  checkD3Input(input);
  return input;
}

/** Every source the result rests on, once each. */
export function d3Sources(result: D3Result): string[] {
  return [...new Set(result.values.map((v) => v.source).concat(result.steps.map((s) => s.source)))];
}

/** The id of the tool that reads the run, and of the one that runs the facts a person gave. */
export const READ_D3_RUN_TOOL = "calc/vwba-d3.readRun";
export const D3_FACTS_RUN_TOOL = "calc/vwba-d3.runFromFacts";

/** One run of her calculator: the input her screen holds, what the engine gave back for it, and what stops her. */
export interface D3Run {
  input: D3Input;
  result: D3Result;
  stop: D3Stop | null;
}

/** The run for an input, as her screen makes it. */
export function d3Run(input: D3Input, stop: D3Stop | null): D3Run {
  return { input, result: computeD3(input), stop };
}

/** The run her screen would start from for a record, in a view. */
export function recordD3Run(record: ProjectRecord, view: D3View = "ex-ante"): D3Run {
  return d3Run(d3InputFromRecord(record, view), d3Stop(record.facts));
}

/** The run, as her chat reads it: the engine's result for her screen's input, or what stops it. */
export function readD3Run(run: D3Run | null): AgentToolResult {
  const meta = { calculatorVersion: D3_ENGINE_VERSION };
  if (run === null) return { output: { vwbM3PerYear: null, stopped: ["The calculator has not opened yet."] }, sources: [], meta };
  if (run.stop !== null) return { output: { vwbM3PerYear: null, stopped: [refusal(run.stop)] }, sources: [], meta };
  // The output is the engine's own result; the input it ran on goes in the trail.
  return { output: { ...run.result, blankOrAssumed: violetNoteFacts(run.result) }, sources: d3Sources(run.result), meta: { ...meta, input: run.input } };
}

/** Her chat's tool on a site with her screen: it reads the screen's run, and nothing else. */
export function violetRunTools(read: () => D3Run | null): AgentTool[] {
  return [
    {
      id: READ_D3_RUN_TOOL,
      version: D3_ENGINE_VERSION,
      description:
        "Read the calculator's one run for this project: the volumetric water benefit her screen shows, by VWBA 2.0's Volume Provided method (D-3), with every value and where it came from, the steps of the sum, the values left blank or assumed, and what stops the run. It takes no input: every value comes from the calculator.",
      inputSchema: { type: "object", additionalProperties: false, properties: {} },
      execute: () => readD3Run(read()),
    },
  ];
}

/** Her chat's tool with a project record and no screen open: the run her screen would start from. */
export function violetRecordTools(record: ProjectRecord, view: D3View = "ex-ante"): AgentTool[] {
  return violetRunTools(() => recordD3Run(record, view));
}

/**
 * @deprecated Since Violet 0.11.0 her chat never runs the engine on values the model typed. Use `violetRunTools` with the
 * screen's run, or `violetRecordTools` with the record. This reads the run for a record holding these facts only.
 */
export function violetToolsFor(facts: ProjectFacts): AgentTool[] {
  return violetRecordTools({ ...newProjectRecord(), facts });
}

const GIVEN = "Only what the person has said or chosen. Leave it out when they have not.";

/**
 * Where there is no record: the input her screen starts from, with only what the person gave put on it the way her chat
 * fills her screen (`fillViolet`). A number outside its range, or a fact that stops her, is refused in the screen's words.
 */
export function inputFromGiven(raw: unknown): D3Input {
  if (typeof raw !== "object" || raw === null) throw new Error("The D-3 input must be an object.");
  const stop = d3Stop(kindFacts(readKind(raw)));
  if (stop !== null) throw new Error(refusal(stop));
  const o = raw as VioletAnswer & { view?: unknown };
  const view: D3View = o.view === "ex-post" ? "ex-post" : "ex-ante";
  const seed = seedD3Input(undefined, view);
  // An option the view cannot take is refused in the engine's own words, as before.
  if (o.option !== undefined) checkD3Input({ ...seed, option: o.option });
  const fill = fillViolet(seed, o);
  const [refused] = fill.refused;
  if (refused !== undefined) throw new Error(refused.message);
  return fill.input;
}

/** Where there is no project record (the Agent Commons, MCP): the run for what the person gave, as her screen would make it. */
export const violetFactsTool: AgentTool = {
  id: D3_FACTS_RUN_TOOL,
  version: D3_ENGINE_VERSION,
  description:
    "Run Violet's calculator, VWBA 2.0's Volume Provided method (D-3), on what the person has given and nothing else, as her screen would: every value with where it came from, the steps of the sum, notes, what is still awaited, and blankOrAssumed: the values this run left blank or assumed. Never pass a value the person did not give.",
  inputSchema: {
    ...d3Schema(false),
    required: ["waterSource", "treatment"],
    properties: Object.fromEntries(
      Object.entries(d3Schema(false).properties as Record<string, Record<string, unknown>>).map(([k, v]) => [k, KIND_PROPERTIES[k] !== undefined ? v : { ...v, description: `${String(v.description ?? "")} ${GIVEN}`.trim() }]),
    ),
  },
  execute: (raw: unknown) => {
    const input = inputFromGiven(raw);
    const run = readD3Run(d3Run(input, null));
    return run;
  },
};

/** @deprecated The tool that runs what the person gave is `violetFactsTool`. */
export const computeD3Tool: AgentTool = violetFactsTool;

/** Violet's tools, where there is no project record. */
export const VIOLET_TOOLS: readonly AgentTool[] = [violetFactsTool];
