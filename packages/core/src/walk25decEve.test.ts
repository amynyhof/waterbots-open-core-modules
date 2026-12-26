// The maintainer's evening walk of 25 Dec 2026: the name she answered and the start date she named fill their boxes (F1.126, F1.127), the
// form line asks its next box as a full question (F1.128). Every project here is made up.
import { describe, expect, test } from "vitest";
import { dateNamed, nameAnswered, prefillForm, stageNamed, theirWords } from "./prefill";
import { newProjectRecord } from "./record";
import { TEAM_LEAD_WORDS } from "./teamLeadWords";

describe("F1.127: a start date she names is worked out by core", () => {
  test("a month with a year, in either order, with or without the day", () => {
    expect(dateNamed("We are planning it for next year, May 7, 2028. Their source is a river.")).toBe("2028-05");
    expect(dateNamed("It opened in 2027 March.")).toBe("2027-03");
    expect(dateNamed("from sept 2026")).toBe("2026-09");
  });
  test("never a guess: two dates, no year, or the word 'may' that is not a month", () => {
    expect(dateNamed("March 2025, then June 2026")).toBeNull();
    expect(dateNamed("It starts in May.")).toBeNull();
    expect(dateNamed("The project may start in 2028.")).toBeNull();
  });
});

describe("F1.126: her reply to his question about the name is the name", () => {
  test("the reply itself, or what follows 'it's called'", () => {
    expect(nameAnswered({ box: "name", text: "A made-up rain project" })).toBe("A made-up rain project");
    expect(nameAnswered({ box: "name", text: "It's called Made-up Rain." })).toBe("Made-up Rain");
  });
  test("only when he asked the name, and only a short line", () => {
    expect(nameAnswered({ box: "does", text: "A made-up rain project" })).toBeNull();
    expect(nameAnswered({ box: "name", text: "We are planning a rainwater project in a made-up valley that will serve the villages along the river" })).toBeNull();
  });
  test("prefill writes both, from her own words", () => {
    const said = theirWords([{ role: "user", text: "A made-up rain project" }, { role: "user", text: "We start May 7, 2028." }]);
    const r = prefillForm(newProjectRecord(), [], said, { answer: { box: "name", text: "A made-up rain project" } });
    expect([r.filled.map((f) => f.box).sort(), r.refused]).toEqual([["name", "startDate"], []]);
  });
});

describe("F1.128: the next box is asked as a full question that teaches", () => {
  test("the water source says what is wanted, the choices and why", () => {
    const line = TEAM_LEAD_WORDS.next("waterSource", "The water source");
    expect(line).toMatch(/^Next, where will the project's water come from\?/);
    expect(line).toMatch(/a new source/);
    expect(line).toMatch(/how the project is counted/);
  });
  test("no line asks the person to fill in the record", () => {
    for (const key of ["name", "does", "population", "stage", "startDate", "country", "waterSource", "treatment", "homeUse", "sourceSafe", "accessLevel"] as const) {
      expect(TEAM_LEAD_WORDS.next(key, key)).not.toMatch(/fill in|the record|the box/i);
    }
  });
});

describe("the stage she said is worked out by core (the evening walk of 25 Dec)", () => {
  test("planned is planning; two stages at once is neither", () => {
    expect(stageNamed("We are planning a rainwater catchment project in a made-up valley.")).toBe("paper");
    expect(stageNamed("It is planned, and also under construction.")).toBeNull();
    expect(stageNamed("A rainwater catchment project in a made-up valley.")).toBeNull();
  });
});
