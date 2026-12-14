// One console, round 3 (the walk of 14 Dec 2026, item 3): his chips for a field are the field's own options, and never chat.
import { describe, expect, test } from "vitest";
import { chipWrite, fieldChips } from "@waterbots/core/recordRows";
import { newProjectRecord } from "@waterbots/core/record";
import { PROMPT_MD } from "./ownText.generated";
import { TEAM_LEAD_ROWS } from "@waterbots/core/recordRows";
import { HIS_ROWS, WELLINGTON_RESPONSE_SCHEMA, readWellingtonAnswer } from "./answer";

describe("his chips for a field", () => {
  test("asking where the water comes from: the field's three options, in core's words, and none of his own", () => {
    const a = readWellingtonAnswer({ reply: "Where does the water come from?", asking: "waterSource", answers: ["A new one", "A repaired one"], route: "none", abstained: false }, { place: "free-site" });
    expect(a?.answers).toEqual([]);
    expect(a?.fieldChips).toEqual(fieldChips("waterSource"));
    expect(a?.fieldChips?.map((c) => c.label)).toEqual(["A new source", "A source brought back after it had stopped", "A source people already use"]);
  });
  test("a picked chip writes the field as the person, and fills the box", () => {
    const pick = readWellingtonAnswer({ reply: "Where does the water come from?", asking: "waterSource", answers: [], route: "none", abstained: false }, { place: "free-site" })!.fieldChips![0]!;
    expect(chipWrite(newProjectRecord(), pick).record.facts.waterSource?.value).toBe("new");
  });
  test("asking a name or a number: no chips that look like answers", () => {
    for (const asking of ["name", "population", "startDate"]) {
      const a = readWellingtonAnswer({ reply: "How many people does it serve?", asking, answers: ["About 500", "Not sure"], route: "none", abstained: false }, { place: "free-site" });
      expect([a?.answers, a?.fieldChips], asking).toEqual([[], undefined]);
    }
  });
  test("a turn that asks about no field keeps the chips he gave", () => {
    const a = readWellingtonAnswer({ reply: "Shall we look at the eligibility check next?", answers: ["Yes", "Not yet"], route: "none", abstained: false }, { place: "free-site" });
    expect([a?.answers, a?.fieldChips]).toEqual([["Yes", "Not yet"], undefined]);
  });
  test("he never points to the type, the class or the basin", () => {
    expect(HIS_ROWS).not.toContain("type");
    expect(HIS_ROWS).not.toContain("technologyClass");
    expect(HIS_ROWS).not.toContain("basin");
    expect(HIS_ROWS).toContain("pumpPower");
    expect(readWellingtonAnswer({ reply: "Which class is it?", asking: "technologyClass", answers: [], route: "none", abstained: false }, { place: "free-site" })?.asking).toBeUndefined();
    expect(JSON.stringify(WELLINGTON_RESPONSE_SCHEMA)).toContain("the field's own choices are shown as chips");
  });
});

describe("the walk of 14 Dec", () => {
  test("he is told the steps are numbered and never given a total", () => {
    expect(PROMPT_MD).toMatch(/steps are numbered, and you never state a total/);
  });
  test("the rows he points to are core's team-lead rows, the rows that give field chips", () => {
    expect(HIS_ROWS).toEqual(TEAM_LEAD_ROWS);
  });
});
