// The builder's walk of the live free site on 16 Dec: core's part. Every project and place here is made up.
import { describe, expect, test } from "vitest";
import { agentMap, ruleOn, rulingAgain, rulingInForce } from "./agentMap";
import { HANDOFF_READY_WORDS } from "./consoleWords";
import { writeRecordRow } from "./recordRows";
import { DRINKING_WATER_TYPE, addGivenFacts, newProjectRecord, type PathwayReading, type ProjectRecord } from "./record";

const read = (reading: PathwayReading["reading"]): PathwayReading => ({ reading, reason: "made up", wouldChange: "made up", source: { by: "phoebe", note: "made up" } });
const reads = ["carbon", "vwba"] as const;

describe("the ready line follows who it names", () => {
  test("one name takes 'needs', and two names sharing a step take 'need'", () => {
    expect(HANDOFF_READY_WORDS.line("Phoebe")).toBe("The record now has what Phoebe needs to start.");
    expect(HANDOFF_READY_WORDS.line("Bridget & Ally")).toBe("The record now has what Bridget & Ally need to start.");
  });
});

describe("the drinking-water class, filled in after her check, does not send the person back to her", () => {
  /** Her check ended with the water facts still blank, so the water method waited for them. */
  function ruled(): ProjectRecord {
    const facts = addGivenFacts(newProjectRecord(), "wellington", { type: DRINKING_WATER_TYPE, country: "XKX" }).record;
    const record: ProjectRecord = { ...facts, pathways: { carbon: read("more to learn"), vwba: read("more to learn") }, agents: { phoebe: { done: true } } };
    return { ...record, ruling: ruleOn(record) };
  }

  test("a class that was blank when she ruled completes the ruling: nobody rules again, and she is not called", () => {
    const before = ruled();
    expect(before.ruling!.pathways.vwba.noMethod).toBe("waiting for basic facts");
    const after = writeRecordRow(before, { key: "technologyClass", value: "CWT" }).record;
    expect(after.facts.technologyClass?.value).toBe("CWT");
    expect(rulingAgain(after)).toBeNull();
    expect(rulingInForce(after)).not.toBeNull();
    const map = agentMap({ place: "free-site", record: after, reads });
    expect(map.rulingAgain).toBeNull();
    expect(map.agents.find((a) => a.agent === "phoebe")?.called).toBe(false);
  });

  test("a class that changes after she ruled still has her rule again", () => {
    const first = writeRecordRow(ruled(), { key: "technologyClass", value: "CWT" }).record;
    const held: ProjectRecord = { ...first, ruling: ruleOn(first) };
    const changed = writeRecordRow(held, { key: "technologyClass", value: "HWT" }).record;
    expect(changed.facts.technologyClass?.value).toBe("HWT");
    expect(rulingAgain(changed)).not.toBeNull();
  });
});
