// V14, the same-numbers check (the one-console sprint, 12 Dec 2026): a project filled in on core's record form, saved by the screening and
// read back the way the paid site reads it (the seal), gives Violet the same inputs and the same figure. Every project here is made up.
import { describe, expect, it } from "vitest";
import { newProjectRecord, type ProjectRecord } from "@waterbots/core/record";
import { writeRecordRow, type RowChange } from "@waterbots/core/recordRows";
import { readSeal, writeSeal } from "@waterbots/core/seal";
import { addGivenFacts } from "@waterbots/core/record";
import { computeD3 } from "./d3/compute.js";
import { d3InputFromRecord } from "./record.js";

const PROJECTS: Record<string, RowChange[]> = {
  "a new borehole, untreated, safe at the source": [
    { key: "name", value: "Made-up borehole" }, { key: "country", value: "ZMB" }, { key: "population", value: "600", unit: "people" },
    { key: "waterSource", value: "new" }, { key: "treatment", value: "none" }, { key: "homeUse", value: "yes" }, { key: "sourceSafe", value: "yes" },
  ],
  "a supply people already use, counted in households": [
    { key: "country", value: "LSO" }, { key: "population", value: "250", unit: "households" },
    { key: "waterSource", value: "existing" }, { key: "treatment", value: "central" }, { key: "homeUse", value: "yes" }, { key: "publicPiped", value: "no" }, { key: "sourceSafe", value: "no" },
  ],
  "a new supply treated in the community": [
    { key: "stage", value: "building" }, { key: "country", value: "KEN" }, { key: "population", value: "1200", unit: "people" },
    { key: "waterSource", value: "new" }, { key: "treatment", value: "central" }, { key: "homeUse", value: "yes" },
  ],
};

/** The form's facts, and the two Violet's own boxes take. */
function filled(changes: readonly RowChange[]): ProjectRecord {
  const r = changes.reduce((rec, c) => writeRecordRow(rec, c).record, newProjectRecord());
  return addGivenFacts(r, "violet", { accessLevel: "full", withoutProjectM3PerYear: 0 }).record;
}

describe("V14: the same numbers after the crossing, on made-up projects filled in on the form", () => {
  for (const [name, changes] of Object.entries(PROJECTS)) {
    it(name, () => {
      const before = filled(changes);
      const read = readSeal(JSON.parse(JSON.stringify(writeSeal({ record: before, sealedAt: "2026-12-12T10:00:00.000Z" }))));
      if (!read.ok) throw new Error(read.why);
      for (const view of ["ex-ante", "ex-post"] as const) {
        const a = d3InputFromRecord(before, view);
        const b = d3InputFromRecord(read.record, view);
        expect(b).toEqual(a);
        expect(computeD3(b)).toEqual(computeD3(a));
      }
    });
  }
});
