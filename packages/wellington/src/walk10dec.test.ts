// The walks of 10 Dec 2026 on core 0.8.4: the hand-off button waits until Wellington has nothing left to ask. Every project here is made up.
// The possessive's tests are in core, beside the helper.
import { describe, expect, test } from "vitest";
import { emptyRecord, type ProjectRecord } from "@waterbots/core/record";
import { asksOpenFact, checkWellingtonTurn, endsOnQuestion } from "./turn";

const asking = {
  reply: "Before Phoebe looks at it, I just need a couple of basics. Where does the water come from today?",
  route: "eligibility",
  abstained: false,
  asking: "waterSource",
};

describe("item 2: the hand-off button waits until he is done", () => {
  test("a reply that asks the visitor a fact draws no hand-off, whatever route the model set", () => {
    const out = checkWellingtonTurn(asking, { place: "free-site", messages: ["We are drilling a borehole in a made-up valley."] });
    expect(out.ok && out.answer.route).toBe("none");
    expect(out.ok && out.answer.asking).toBe("waterSource");
  });
  test("once he asks nothing, the route stands", () => {
    const { asking: _a, ...done } = asking;
    const out = checkWellingtonTurn({ ...done, reply: "That is everything I need. Phoebe will look at eligibility with you now." }, { place: "free-site", messages: ["It is a new borehole, people drink it."] });
    expect(out.ok && out.answer.route).toBe("eligibility");
  });
});

describe("the guard checks both ways (Grok's attack on 117)", () => {
  const filledRecord = (): ProjectRecord => {
    const r = emptyRecord();
    return { ...r, facts: { ...r.facts, waterSource: { value: "new" } } } as unknown as ProjectRecord;
  };
  test("Grok's first input: asking names a fact the record already holds, so the hand-off stands", () => {
    const reply = { reply: "Thanks, that is clear. Phoebe will look at eligibility with you now.", route: "eligibility", abstained: false, asking: "waterSource" };
    const out = checkWellingtonTurn(reply, { place: "free-site", record: filledRecord(), messages: ["It is a new borehole we are drilling."] });
    expect(out.ok && out.answer.route).toBe("eligibility");
  });
  test("asking names a fact this same reply fills: nothing is left to ask", () => {
    expect(asksOpenFact("waterSource", {}, { waterSource: "new" })).toBe(false);
    expect(asksOpenFact("waterSource", { waterSource: { value: "new" } }, undefined)).toBe(false);
    expect(asksOpenFact("waterSource", {}, {})).toBe(true);
    expect(asksOpenFact(undefined, {}, {})).toBe(false);
  });
  test("Grok's second input: the reply ends on a question with no asking set, so no hand-off button", () => {
    const reply = { reply: "Before Phoebe looks at it, I just need a couple of basics. How many households will it serve?", route: "eligibility", abstained: false };
    const out = checkWellingtonTurn(reply, { place: "free-site", messages: ["We are drilling a borehole in a made-up valley."] });
    expect(out.ok && out.answer.route).toBe("none");
  });
  test("a question mark counts after a closing quote or bracket, and only at the end", () => {
    expect(endsOnQuestion("Is it new? ")).toBe(true);
    expect(endsOnQuestion("Is it the \u201cnew\u201d one?\u201d")).toBe(true);
    expect(endsOnQuestion("(Is it new?)")).toBe(true);
    expect(endsOnQuestion("You asked whether it counts? Phoebe will tell you.")).toBe(false);
  });
});
