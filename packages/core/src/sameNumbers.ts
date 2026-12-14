/**
 * THE SAME-NUMBERS CHECK'S MADE-UP PROJECTS (A 7.20), shipped so a site's own test runs the same projects the calculators' tests run: each is
 * filled in on core's record form (`writeRecordRow`), saved by the screening and read back the way the paid site reads it (the seal). A test
 * then gives both records to a calculator and checks the figures are the same. Every project here is made up.
 *
 *   for (const p of SAME_NUMBERS_PROJECTS) {
 *     const { before, after } = sameNumbersPair(p);
 *     expect(myFigure(after)).toEqual(myFigure(before));
 *   }
 */
import { ruleOn } from "./agentMap.js";
import { addGivenFacts, newProjectRecord, type AgentId, type GivenFacts, type ProjectRecord } from "./record.js";
import type { StandardId } from "./standards.js";
import { writeRecordRow, type RowChange } from "./recordRows.js";
import { readSeal, writeSeal } from "./seal.js";

export interface SameNumbersProject {
  name: string;
  /** What the person typed on the form, row by row. */
  rows: readonly RowChange[];
  /** Facts a calculator's own boxes take, written as that agent's. */
  extra?: { agent: AgentId; facts: GivenFacts };
  /** Pathways her check read as likely (made up), so the calculator agents are called. */
  likely?: readonly StandardId[];
}

const VIOLET_BOXES = { agent: "violet", facts: { accessLevel: "full", withoutProjectM3PerYear: 0 } } as const satisfies SameNumbersProject["extra"];

export const SAME_NUMBERS_PROJECTS: readonly SameNumbersProject[] = [
  {
    name: "a new borehole, treated in the community",
    rows: [
      { key: "name", value: "Made-up borehole" }, { key: "stage", value: "building" }, { key: "country", value: "ZMB" },
      { key: "population", value: "600", unit: "people" }, { key: "waterSource", value: "new" }, { key: "treatment", value: "central" }, { key: "homeUse", value: "yes" },
    ],
    extra: VIOLET_BOXES,
    likely: ["carbon", "vwba"],
  },
  {
    name: "a supply people already use, counted in households",
    rows: [
      { key: "name", value: "Made-up hand pumps" }, { key: "stage", value: "running" }, { key: "startDate", value: "2023-03" }, { key: "country", value: "LSO" },
      { key: "population", value: "250", unit: "households" }, { key: "waterSource", value: "existing" }, { key: "treatment", value: "central" }, { key: "homeUse", value: "yes" },
      { key: "publicPiped", value: "no" }, { key: "sourceSafe", value: "no" },
    ],
    extra: VIOLET_BOXES,
    likely: ["carbon", "vwba"],
  },
  {
    name: "a source brought back, treated in homes",
    rows: [
      { key: "stage", value: "paper" }, { key: "country", value: "KEN" }, { key: "population", value: "1200", unit: "people" },
      { key: "waterSource", value: "restored" }, { key: "treatment", value: "homes" }, { key: "homeUse", value: "yes" },
    ],
    likely: ["carbon"],
  },
  {
    name: "a new borehole, untreated, safe at the source",
    rows: [
      { key: "name", value: "Made-up spring box" }, { key: "country", value: "ZMB" }, { key: "population", value: "600", unit: "people" },
      { key: "waterSource", value: "new" }, { key: "treatment", value: "none" }, { key: "homeUse", value: "yes" }, { key: "sourceSafe", value: "yes" },
    ],
    extra: VIOLET_BOXES,
    likely: ["vwba"],
  },
];

/** A made-up project, filled in on the form, with its made-up readings and her ruling on them. */
export function sameNumbersRecord(project: SameNumbersProject): ProjectRecord {
  let r = project.rows.reduce((rec, c) => writeRecordRow(rec, c).record, newProjectRecord());
  if (project.extra !== undefined) r = addGivenFacts(r, project.extra.agent, project.extra.facts).record;
  for (const p of project.likely ?? []) r.pathways[p] = { reading: "likely", reason: "made up", wouldChange: "made up", source: { by: "phoebe", note: "made up" } };
  if ((project.likely ?? []).length > 0) r.ruling = ruleOn(r);
  return r;
}

/** THE PAIR A TEST COMPARES: the record before the crossing, and the record the seal gives back. Throws when the seal refuses it. */
export function sameNumbersPair(project: SameNumbersProject, sealedAt = "2026-12-12T10:00:00.000Z"): { before: ProjectRecord; after: ProjectRecord } {
  const before = sameNumbersRecord(project);
  const read = readSeal(JSON.parse(JSON.stringify(writeSeal({ record: before, sealedAt }))));
  if (!read.ok) throw new Error(`The seal refused "${project.name}": ${read.why}${read.detail === undefined ? "" : ` (${read.detail})`}`);
  return { before, after: read.record };
}
