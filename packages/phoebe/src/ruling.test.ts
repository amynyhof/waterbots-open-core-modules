// Her check ends in one saved ruling, and the site seals an older project's readings into one (the maintainer, 4 Dec). Made-up projects.
import { describe, expect, test } from "vitest";
import { rulingFactsChanged } from "@waterbots/core/agentMap";
import { addGivenFacts, newProjectRecord, type ProjectRecord } from "@waterbots/core/record";
import { addPhoebeResults, sealRuling } from "./reading.js";
import { EMPTY_SHEET, applyUpdates } from "./worksheet.js";

const W = "vwba-2.0";
const C = "gs-paa-v2.0";
const record = (given: Parameters<typeof addGivenFacts>[2] = {}): ProjectRecord => addGivenFacts(newProjectRecord(), "wellington", given).record;
const BOREHOLE = record({ does: "A new borehole with a hand pump for a village", type: "C-19", stage: "paper", population: { mode: "people", served: 1600 }, placeWords: "A made-up district", waterSource: "new", treatment: "none" });
const rows = (pack: string, ids: string[]) => ids.map((id) => ({ pack, id, state: "met" as const }));
/** A check that has read both pathways: water applies and carbon does not. */
const FULL = applyUpdates(EMPTY_SHEET, {
  pathways: [{ pack: W, id: "W1", state: "applies" }, { pack: W, id: "W2", state: "applies" }, { pack: C, id: "T2", state: "does-not-apply", because: "Safe water already." }],
  rows: rows(W, ["1", "2", "4"]),
});
/** A check that has read water only. */
const HALF = applyUpdates(EMPTY_SHEET, { pathways: [{ pack: W, id: "W1", state: "applies" }, { pack: W, id: "W2", state: "applies" }], rows: rows(W, ["1", "2", "4"]) });

describe("her check ends in one saved ruling", () => {
  test("when every pathway she reads has a reading, the rule runs and its answer is saved with the facts she read", () => {
    const out = addPhoebeResults(BOREHOLE, FULL);
    expect(out.ruling).toBeDefined();
    expect(out.ruling!.pathways.vwba).toMatchObject({ inPlay: true, because: "reading", methods: ["vwba-d3"] });
    expect(out.ruling!.pathways.carbon).toMatchObject({ inPlay: false, methods: [] });
    expect(out.ruling!.factsRead).toMatchObject({ waterSource: "new", treatment: "none" });
    expect(rulingFactsChanged(out)).toBe(false);
    expect(BOREHOLE.ruling).toBeUndefined();
  });
  test("before that there is no ruling, and a ruling already saved stays as it was: she does not rule again until her check ends", () => {
    expect(addPhoebeResults(BOREHOLE, HALF).ruling).toBeUndefined();
    const ruled = addPhoebeResults(BOREHOLE, FULL);
    const changed: ProjectRecord = { ...ruled, facts: { ...ruled.facts, treatment: { value: "central", source: { by: "person", note: "made up" } } }, pathways: {}, agents: { phoebe: { done: false, factsChanged: true } } };
    const again = addPhoebeResults(changed, HALF);
    expect(again.ruling).toEqual(ruled.ruling);
    expect(rulingFactsChanged(again)).toBe(true);
  });
});

describe("an older project's readings, sealed as her ruling", () => {
  const oldRecord = (): ProjectRecord => {
    const { ruling: _ruling, ...rest } = addPhoebeResults(BOREHOLE, FULL);
    return rest;
  };
  test("a project with every reading and no ruling gets the one her check would have made", () => {
    const old = oldRecord();
    const sealed = sealRuling(old);
    expect(sealed.ruling).toEqual(addPhoebeResults(BOREHOLE, FULL).ruling);
    expect(old.ruling).toBeUndefined();
  });
  test("a project with a ruling, or with readings missing, comes back as it was", () => {
    const ruled = addPhoebeResults(BOREHOLE, FULL);
    expect(sealRuling(ruled)).toBe(ruled);
    const half = addPhoebeResults(BOREHOLE, HALF);
    expect(sealRuling(half)).toBe(half);
    expect(sealRuling(BOREHOLE)).toBe(BOREHOLE);
  });
});
