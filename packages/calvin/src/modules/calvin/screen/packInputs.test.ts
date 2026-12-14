// One console, round 3 (item 8): his own pack, read back into his own inputs, as the saved analysis his screen opens with.
import { describe, expect, test } from "vitest";
import { calvinPack, calvinPackInputs } from "./sealPack";
import { seedCalcState, type CalvinProject } from "./state";

const project = (): CalvinProject => ({ name: "A made-up supply", standards: ["gs-wash"], technology: "CWS", country: "KEN", population: { mode: "people", served: 1200 } }) as unknown as CalvinProject;

describe("his pack, read back", () => {
  test("the inputs the person set come back as they were, and are named as carried", () => {
    const set = { ...seedCalcState(project()), operationalDays: 300, operationalDaysEntered: true, cBaseline: 0.1, fuelSharesEntered: { wood: 0.7, charcoal: 0.3 }, charcoalConvention: "6:1" as const };
    const back = calvinPackInputs(calvinPack(set), project());
    expect(back.analysis.operationalDays).toBe(300);
    expect(back.analysis.operationalDaysEntered).toBe(true);
    expect(back.analysis.cBaseline).toBe(0.1);
    expect(back.analysis.fuelSharesEntered).toEqual({ wood: 0.7, charcoal: 0.3 });
    expect(back.analysis.charcoalConvention).toBe("6:1");
    expect(back.carried).toEqual(expect.arrayContaining(["operationalDays", "operationalDaysEntered", "cBaseline", "fuelSharesEntered", "charcoalConvention"]));
  });
  test("the opened screen reads the same inputs as the screen that wrote the pack", () => {
    const set = { ...seedCalcState(project()), operationalDays: 300, usageRate: 0.8, xCleanboil: 0.05 };
    const opened = seedCalcState({ ...project(), analysis: calvinPackInputs(calvinPack(set), project()).analysis });
    const { slidersTyped: _a, ...was } = set;
    const { slidersTyped: _b, ...now } = opened;
    expect(now).toEqual(was);
  });
  test("the facts the record owns are not read from the pack", () => {
    const back = calvinPackInputs({ key: "calvin", name: "x", status: "complete", workedExample: false, answers: { countryIso: "ZMB", method: "2", pumpPower: "diesel", populationMode: "households" } }, project());
    expect(back.carried).toEqual([]);
  });
  test("another calculator's pack, no pack, or a text he does not take gives the screen's own start", () => {
    const start = calvinPackInputs(null, project());
    expect(start.carried).toEqual([]);
    expect(calvinPackInputs({ key: "violet", name: "x", status: "complete", workedExample: false, answers: { operationalDays: "200" } }, project()).analysis).toEqual(start.analysis);
    expect(calvinPackInputs({ key: "calvin", name: "x", status: "complete", workedExample: false, answers: { operationalDays: "many", mode: "sometime" } }, project()).analysis).toEqual(start.analysis);
  });
  test("a number outside the range its own box takes is left out (the attack on 123: the pack comes from a seal a visitor sent)", () => {
    const start = calvinPackInputs(null, project());
    const answers = { operationalDays: "99999", cBaseline: "-0.5", "fuelSharesEntered.wood": "7", usageHoursPerDay: "30", etaOverride: "0", populationCount: "-3", xCleanboil: "0.2" };
    const back = calvinPackInputs({ key: "calvin", name: "x", status: "complete", workedExample: false, answers }, project());
    expect(back.carried).toEqual(["xCleanboil"]);
    expect(back.analysis.operationalDays).toBe(start.analysis.operationalDays);
    expect(back.analysis.cBaseline).toBe(start.analysis.cBaseline);
    expect(back.analysis.xCleanboil).toBe(0.2);
    const edges = calvinPackInputs({ key: "calvin", name: "x", status: "complete", workedExample: false, answers: { operationalDays: "365", usageHoursPerDay: "24" } }, project());
    expect(edges.carried).toEqual(["operationalDays", "usageHoursPerDay"]);
  });
});
