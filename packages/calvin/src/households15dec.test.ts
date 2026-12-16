import { describe, expect, test } from "vitest";
import { newProjectRecord } from "@waterbots/core/record";
import { writeRecordRow, type RowChange } from "@waterbots/core/recordRows";
import { ruleOn } from "@waterbots/core/agentMap";
import { readSeal, writeSeal } from "@waterbots/core/seal";
import { calvinProjectFromRecord } from "./modules/calvin/agent/record";
import { calvinKnown } from "./modules/calvin/agent/chat";
import { projectRun } from "./modules/calvin/screen/run";
import { calvinPack, calvinPackInputs } from "./modules/calvin/screen/sealPack";

/** A made-up community supply counted in households, with no household size typed (the walk of 15 Dec, finding 24). */
function households(country: string) {
  const rows: RowChange[] = [
    { key: "name", value: "Made-up supply" }, { key: "stage", value: "building" }, { key: "country", value: country },
    { key: "population", value: "800" }, { key: "population", value: "", unit: "households" },
    { key: "waterSource", value: "new" }, { key: "treatment", value: "central" }, { key: "homeUse", value: "yes" },
  ];
  const r = rows.reduce((rec, c) => writeRecordRow(rec, c).record, newProjectRecord());
  r.pathways.carbon = { reading: "likely", reason: "made up", wouldChange: "made up", source: { by: "phoebe", note: "made up" } };
  r.ruling = ruleOn(r);
  return r;
}

describe("a households count reaches Calvin as households (the walk of 15 Dec, finding 24)", () => {
  test("in a country with a default, 800 households are 800 times the UN figure, never 800 people", () => {
    const run = projectRun(calvinProjectFromRecord(households("KEN")));
    expect(run.state.populationMode).toBe("households");
    expect(run.result?.people).toBe(3000);
    expect(run.result?.people).not.toBe(800);
  });
  test("the same after the crossing and his own pack read back", () => {
    const before = households("KEN");
    const read = readSeal(JSON.parse(JSON.stringify(writeSeal({ record: before, sealedAt: "t", packs: [calvinPack(projectRun(calvinProjectFromRecord(before)).state)] }))));
    if (!read.ok) throw new Error(read.why);
    const project = calvinProjectFromRecord(read.record);
    const back = calvinPackInputs(read.packs[0], project);
    expect(projectRun({ ...project, analysis: back.analysis }).result?.people).toBe(3000);
  });
  test("in a country with no default, no size is guessed: no figure, and the project's own size is what is missing", () => {
    const run = projectRun(calvinProjectFromRecord(households("BHR")));
    expect(run.result).toBeNull();
    expect(run.missingFacts.map((f) => f.key)).toEqual(["householdSize"]);
  });
  test("he is told the count is households, and the default is a fact he never asks for", () => {
    const lines = calvinKnown(projectRun(calvinProjectFromRecord(households("KEN"))).state);
    expect(lines).toContain("Households served: 800");
    expect(lines.join("\n")).toMatch(/People per household: 3\.75, the default for the country .*never ask for it/);
    expect(calvinKnown(projectRun(calvinProjectFromRecord(households("BHR"))).state).join("\n")).not.toMatch(/People per household/);
  });
});
