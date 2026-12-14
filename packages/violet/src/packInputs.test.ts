// One console, round 3 (item 8): her own pack, read back into her own inputs. Only inputs cross; the record's facts stay the record's.
import { describe, expect, test } from "vitest";
import { violetPack, violetPackInputs } from "./sealPack";
import type { D3Input } from "./d3/types";

const SET: D3Input = {
  view: "ex-ante",
  option: "capacity",
  population: { mode: "people", served: 800 },
  accessLevel: "full",
  withoutProjectM3PerYear: 0,
  flowM3PerHour: 2.5,
  operatingHoursPerYear: 3000,
  daysOfAccessPerYear: 340,
  litresPerPersonPerDay: { value: 30, source: "A made-up local survey" },
};

describe("her pack, read back", () => {
  test("the inputs the person set come back as they were, and are named as carried", () => {
    const back = violetPackInputs(violetPack(SET));
    expect(back.input).toEqual({ option: "capacity", flowM3PerHour: 2.5, operatingHoursPerYear: 3000, daysOfAccessPerYear: 340, withoutProjectM3PerYear: 0, litresPerPersonPerDay: { value: 30, source: "A made-up local survey" } });
    expect(back.carried).toEqual(["option", "withoutProjectM3PerYear", "flowM3PerHour", "operatingHoursPerYear", "daysOfAccessPerYear", "litresPerPersonPerDay"]);
  });
  test("people served and the access level are the record's, and never read from the pack", () => {
    const back = violetPackInputs(violetPack(SET));
    expect(back.input.population).toBeUndefined();
    expect(back.input.accessLevel).toBeUndefined();
  });
  test("another calculator's pack, no pack, or a text she does not take gives nothing", () => {
    expect(violetPackInputs(null)).toEqual({ input: {}, carried: [] });
    expect(violetPackInputs({ ...violetPack(SET), key: "calvin" })).toEqual({ input: {}, carried: [] });
    const bad = violetPackInputs({ ...violetPack(SET), answers: { option: "guess", flowM3PerHour: "fast", daysOfAccessPerYear: "-3" } });
    expect(bad).toEqual({ input: {}, carried: [] });
  });
  test("a number outside the range its own box takes is left out (the attack on 123: the pack comes from a seal a visitor sent)", () => {
    const answers = { daysOfAccessPerYear: "99999", operatingHoursPerYear: "9000", flowM3PerHour: "-2", meteredM3PerYear: "-1", "litresPerPersonPerDay.value": "-5", "litresPerPersonPerDay.source": "made up", withoutProjectM3PerYear: "12" };
    expect(violetPackInputs({ ...violetPack(SET), answers })).toEqual({ input: { withoutProjectM3PerYear: 12 }, carried: ["withoutProjectM3PerYear"] });
    const edges = violetPackInputs({ ...violetPack(SET), answers: { daysOfAccessPerYear: "365", operatingHoursPerYear: "8760" } });
    expect(edges.input).toEqual({ daysOfAccessPerYear: 365, operatingHoursPerYear: 8760 });
  });
});

describe("her screen opens with them", () => {
  test("the carried way of counting and its values are on the screen at once", async () => {
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { createElement } = await import("react");
    const { default: D3Screen } = await import("./screen/D3Screen");
    const carried = violetPackInputs(violetPack(SET)).input;
    const plain = renderToStaticMarkup(createElement(D3Screen, { lockView: "ex-ante", project: { name: "A made-up supply", standards: ["vwba"], population: { mode: "people", served: 800 } } }));
    const opened = renderToStaticMarkup(createElement(D3Screen, { lockView: "ex-ante", carried, project: { name: "A made-up supply", standards: ["vwba"], population: { mode: "people", served: 800 } } }));
    expect(opened).not.toEqual(plain);
    expect(opened).toContain("3,000");
  });
});
