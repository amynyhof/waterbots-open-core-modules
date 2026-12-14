// V14, the same-numbers check (the one-console sprint, 12 Dec 2026): a project filled in on core's record form, saved by the screening and
// read back the way the paid site reads it (the seal), gives Calvin the same project and the same figure. Every project here is made up.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { COUNTRY_NAMES } from "@waterbots/core/countryNames";
import type { ProjectRecord } from "@waterbots/core/record";
import { SAME_NUMBERS_PROJECTS, sameNumbersPair } from "@waterbots/core/sameNumbers";
import { computeScenario } from "../engine";
import { seedCalcState, toScenarioInput } from "../screen/state";
import { calvinProjectFromRecord } from "./record";

const figure = (r: ProjectRecord): string => {
  try {
    return JSON.stringify(computeScenario({ ...toScenarioInput(seedCalcState(calvinProjectFromRecord(r))), version: "paa" }));
  } catch (e) {
    return `refused: ${(e as Error).message}`;
  }
};

describe("V14: the same numbers after the crossing, on core's made-up projects filled in on the form", () => {
  for (const p of SAME_NUMBERS_PROJECTS) {
    it(p.name, () => {
      const { before, after } = sameNumbersPair(p);
      expect(calvinProjectFromRecord(after)).toEqual(calvinProjectFromRecord(before));
      expect(figure(after)).toBe(figure(before));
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
