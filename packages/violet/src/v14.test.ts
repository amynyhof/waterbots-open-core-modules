// V14, the same-numbers check (the one-console sprint, 12 Dec 2026): a project filled in on core's record form, saved by the screening and
// read back the way the paid site reads it (the seal), gives Violet the same inputs and the same figure. Every project here is made up.
import { describe, expect, it } from "vitest";
import { SAME_NUMBERS_PROJECTS, sameNumbersPair } from "@waterbots/core/sameNumbers";
import { computeD3 } from "./d3/compute.js";
import { d3InputFromRecord } from "./record.js";

describe("V14: the same numbers after the crossing, on made-up projects filled in on the form", () => {
  for (const p of SAME_NUMBERS_PROJECTS) {
    it(p.name, () => {
      const { before, after } = sameNumbersPair(p);
      for (const view of ["ex-ante", "ex-post"] as const) {
        const a = d3InputFromRecord(before, view);
        const b = d3InputFromRecord(after, view);
        expect(b).toEqual(a);
        expect(computeD3(b)).toEqual(computeD3(a));
      }
    });
  }
});
