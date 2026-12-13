// V14, the same-numbers check (the one-console sprint, 12 Dec 2026): a project filled in on core's record form, saved by the screening and
// read back the way the paid site reads it (the seal), gives Calvin the same project and the same figure. Every project here is made up.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { ruleOn } from "@waterbots/core/agentMap";
import { COUNTRY_NAMES } from "@waterbots/core/countryNames";
import { newProjectRecord, type ProjectRecord } from "@waterbots/core/record";
import { writeRecordRow, type RowChange } from "@waterbots/core/recordRows";
import { readSeal, writeSeal } from "@waterbots/core/seal";
import { computeScenario } from "../engine";
import { seedCalcState, toScenarioInput } from "../screen/state";
import { calvinProjectFromRecord } from "./record";

const PROJECTS: Record<string, RowChange[]> = {
  "a new borehole, treated in the community": [
    { key: "name", value: "Made-up borehole" }, { key: "stage", value: "building" }, { key: "country", value: "ZMB" },
    { key: "population", value: "600", unit: "people" }, { key: "waterSource", value: "new" }, { key: "treatment", value: "central" }, { key: "homeUse", value: "yes" },
  ],
  "a supply people already use, counted in households": [
    { key: "name", value: "Made-up hand pumps" }, { key: "stage", value: "running" }, { key: "startDate", value: "2023-03" }, { key: "country", value: "LSO" },
    { key: "population", value: "250", unit: "households" }, { key: "waterSource", value: "existing" }, { key: "treatment", value: "central" }, { key: "homeUse", value: "yes" },
    { key: "publicPiped", value: "no" }, { key: "sourceSafe", value: "no" },
  ],
  "a source brought back, treated in homes": [
    { key: "stage", value: "paper" }, { key: "country", value: "KEN" }, { key: "population", value: "1200", unit: "people" },
    { key: "waterSource", value: "restored" }, { key: "treatment", value: "homes" }, { key: "homeUse", value: "yes" },
  ],
};

function filled(changes: readonly RowChange[]): ProjectRecord {
  const r = changes.reduce((rec, c) => writeRecordRow(rec, c).record, newProjectRecord());
  r.pathways.carbon = { reading: "likely", reason: "made up", wouldChange: "made up", source: { by: "phoebe", note: "made up" } };
  r.ruling = ruleOn(r);
  return r;
}

const figure = (r: ProjectRecord): string => {
  try {
    return JSON.stringify(computeScenario({ ...toScenarioInput(seedCalcState(calvinProjectFromRecord(r))), version: "paa" }));
  } catch (e) {
    return `refused: ${(e as Error).message}`;
  }
};

describe("V14: the same numbers after the crossing, on made-up projects filled in on the form", () => {
  for (const [name, changes] of Object.entries(PROJECTS)) {
    it(name, () => {
      const before = filled(changes);
      const read = readSeal(JSON.parse(JSON.stringify(writeSeal({ record: before, sealedAt: "2026-12-12T10:00:00.000Z" }))));
      if (!read.ok) throw new Error(read.why);
      expect(calvinProjectFromRecord(read.record)).toEqual(calvinProjectFromRecord(before));
      expect(figure(read.record)).toBe(figure(before));
    });
  }
});

describe("the form's country list is the United Nations list Calvin carries", () => {
  it("has every country, by code and name, and nothing more", () => {
    const m49 = JSON.parse(readFileSync(new URL("../../../calculators/data/regions/un-m49.json", import.meta.url), "utf8")) as { countries: Record<string, { name: string }> };
    const fromCalvin = Object.entries(m49.countries).map(([iso, c]) => `${iso} ${c.name}`).sort();
    expect(COUNTRY_NAMES.map(([iso, n]) => `${iso} ${n}`).sort()).toEqual(fromCalvin);
  });
});
