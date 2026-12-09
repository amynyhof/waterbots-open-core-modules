// The paid preview's walk of 7 Dec 2026 on core 0.8.2, item 1: the safety of the source, said in the opening words. Every project here is made up.
import { describe, expect, test } from "vitest";
import { addWellingtonFacts, learnedFacts, readWellingtonAnswer } from "./answer";
import { agentMap, joiningCalculators, ruleOn } from "@waterbots/core/agentMap";
import { addGivenFacts, newProjectRecord } from "@waterbots/core/record";
import { asksHomeUse, asksSourceSafe, mapBlock, mapNote, stepEndNote, stepEndRoute } from "./map";

const OPENING = "It's community hand pumps in Kenya that people already use. The water isn't safe at the source, so we add chlorine at the pumps where people collect it.";

describe("item 1: what he is told in the opening words is kept", () => {
  const answer = (context: Record<string, unknown>, heard: { fact: string; words: string }[], known = {}) =>
    readWellingtonAnswer({ reply: "Thank you. One check: do people use it for drinking?", route: "none", abstained: false, context, heard }, { messages: [OPENING], ...known });
  const heard = [
    { fact: "waterSource", words: "people already use" },
    { fact: "treatment", words: "we add chlorine at the pumps where people collect it" },
    { fact: "sourceSafe", words: "The water isn't safe at the source" },
  ];
  test("the source, the treatment and 'not safe at the source' all reach the record, with the person as the source", () => {
    const got = answer({ type: "C-19", waterSource: "existing", treatment: "central", sourceSafe: false }, heard)?.context;
    expect(got).toMatchObject({ waterSource: "existing", treatment: "central", sourceSafe: false });
    const record = addWellingtonFacts(newProjectRecord(), got!).record;
    expect(record.facts.sourceSafe).toMatchObject({ value: false, source: { by: "person" } });
    expect(learnedFacts(got!)).toMatchObject({ sourceSafe: false });
  });
  test("a safety the words do not say is not kept: a bare yes, the other value, or a guess with no words", () => {
    expect(answer({ type: "C-19", sourceSafe: true }, [{ fact: "sourceSafe", words: "The water isn't safe at the source" }])?.context?.sourceSafe).toBeUndefined();
    expect(answer({ type: "C-19", sourceSafe: false }, [], { messages: ["Hello there."] })?.context?.sourceSafe).toBeUndefined();
    expect(answer({ type: "C-19", sourceSafe: false }, [{ fact: "sourceSafe", words: "yes" }], { messages: [OPENING, "yes"] })?.context?.sourceSafe).toBeUndefined();
  });
  test("American spelling, in the reply and the chips", () => {
    const r = readWellingtonAnswer({ reply: "Our organisation can help; 20 liters a day.", answers: ["Our programme"], route: "none", abstained: false }, {});
    expect(r?.reply).toBe("Our organization can help; 20 liters a day.");
  });
});

describe("the start date (9th paste, 7 Dec): he never asks the stage when the start date says it is running", () => {
  const said = ["They started running in early 2023."];
  test("a start date he is told is kept, with the person as the source, and it makes the stage running", () => {
    const got = readWellingtonAnswer(
      { reply: "Thank you.", route: "none", abstained: false, context: { startDate: "2023" }, heard: [{ fact: "startDate", words: "They started running in early 2023" }] },
      { messages: said },
    )?.context;
    expect(got).toMatchObject({ startDate: "2023" });
    const record = addWellingtonFacts(newProjectRecord(), got!).record;
    expect(record.facts.startDate).toMatchObject({ value: "2023", source: { by: "person" } });
    expect(record.facts.stage).toMatchObject({ value: "running" });
  });
  test("a year that is not in the words is not kept", () => {
    const got = readWellingtonAnswer(
      { reply: "Thank you.", route: "none", abstained: false, context: { startDate: "2019" }, heard: [{ fact: "startDate", words: "They started running in early 2023" }] },
      { messages: said },
    )?.context;
    expect(got?.startDate).toBeUndefined();
  });
});

describe("item 1 (9th paste): the source's safety is asked when it decides, once, in one list", () => {
  const walk = (given: Record<string, unknown>) => {
    const r = addGivenFacts(newProjectRecord(), "wellington", { type: "C-19", waterSource: "existing", treatment: "central", technology: { label: "Community water supply", code: "CWS" }, ...given } as never).record;
    r.place.country = { value: "XKX", source: { by: "person" } } as never;
    const rd = (reading: string) => ({ reading, wouldChange: "" }) as never;
    r.pathways = { carbon: rd("unlikely"), vwba: rd("likely"), wqba: rd("unlikely"), "wash-ba": rd("unlikely") };
    r.agents = { phoebe: { done: true } } as never;
    r.ruling = ruleOn(r);
    return r;
  };
  test("safety unsaid: he asks it at the end of Phoebe's step, sends nobody on, and the answer brings Violet in", () => {
    const r = walk({});
    const note = mapNote(r, agentMap({ place: "paid-site", record: r }))!;
    expect([note.next, note.facts]).toEqual(["gather facts", ["sourceSafe"]]);
    expect([asksSourceSafe(note), asksHomeUse(note), stepEndRoute("eligibility", note)]).toEqual([true, false, "none"]);
    expect(mapBlock(note, "paid-site")).toMatch(/ask whether the water at the source is safe to drink[\s\S]*return it in context\.sourceSafe/);
    expect(stepEndNote("eligibility", note, true)).toMatch(/return it in context\.sourceSafe/);
    const after = addGivenFacts(r, "wellington", { sourceSafe: false }).record;
    after.ruling = ruleOn(after);
    const next = mapNote(after, agentMap({ place: "paid-site", record: after }))!;
    expect([next.next, next.facts]).toEqual(["call", []]);
    expect(joiningCalculators(agentMap({ place: "paid-site", record: after }).pathways)).toEqual(["violet"]);
  });
  test("safety said: nothing is asked", () => {
    const r = walk({ sourceSafe: true });
    expect(asksSourceSafe(mapNote(r, agentMap({ place: "paid-site", record: r }))!)).toBe(false);
  });
});
