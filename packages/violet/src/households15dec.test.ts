import { describe, expect, test } from "vitest";
import { newProjectRecord } from "@waterbots/core/record";
import { writeRecordRow, type RowChange } from "@waterbots/core/recordRows";
import { computeD3 } from "./d3/compute";
import { d3InputFromRecord, violetNeeds } from "./record";
import { violetAsks, violetKnown } from "./agent/chat";

/** A made-up supply counted in households, with no household size typed, and her people-served option (the walk of 15 Dec, finding 24). */
function households(country: string) {
  const rows: RowChange[] = [
    { key: "country", value: country }, { key: "population", value: "800" }, { key: "population", value: "", unit: "households" },
    { key: "waterSource", value: "new" }, { key: "treatment", value: "none" }, { key: "homeUse", value: "yes" }, { key: "accessLevel", value: "full" },
    { key: "withoutProjectM3PerYear", value: "0" },
  ];
  return rows.reduce((rec, c) => writeRecordRow(rec, c).record, newProjectRecord());
}
const people = (country: string) => computeD3(d3InputFromRecord(households(country), "ex-ante")).values.find((v) => v.key === "peopleServed");

describe("her people-served option takes a households count as households (the walk of 15 Dec, finding 24)", () => {
  test("in a country with a default, the people are the households times the UN figure, and the source says it is a default", () => {
    const v = people("KEN");
    expect(v?.used).toBe(3000);
    expect(v?.source).toMatch(/default: UN 2022 national average household size \(Kenya\)/);
  });
  test("she never asks for people per household there, and her record needs do not list it", () => {
    const r = households("KEN");
    expect(violetNeeds(r)).not.toContain("population.householdSize");
    expect(violetAsks(d3InputFromRecord(r, "ex-ante"), true).map((a) => a.key)).not.toContain("population.householdSize");
    expect(violetKnown(d3InputFromRecord(r, "ex-ante"))).toContain("Households served: 800");
  });
  test("in a country with no default, no size is guessed: the people wait, and she needs the project's own figure", () => {
    expect(people("BHR")?.used).toBeNull();
    expect(violetNeeds(households("BHR"))).toContain("population.householdSize");
  });
});
