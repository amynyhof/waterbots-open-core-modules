// The paid preview's walk of 7 Dec 2026 on core 0.8.2, item 1: the safety of the source, said in the opening words. Every project here is made up.
import { describe, expect, test } from "vitest";
import { addWellingtonFacts, learnedFacts, readWellingtonAnswer } from "./answer";
import { newProjectRecord } from "@waterbots/core/record";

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
    expect(answer({ type: "C-19", sourceSafe: false }, [])?.context?.sourceSafe).toBeUndefined();
    expect(answer({ type: "C-19", sourceSafe: false }, [{ fact: "sourceSafe", words: "yes" }], { messages: [OPENING, "yes"] })?.context?.sourceSafe).toBeUndefined();
  });
  test("American spelling, in the reply and the chips", () => {
    const r = readWellingtonAnswer({ reply: "Our organisation can help; 20 litres a day.", answers: ["Our programme"], route: "none", abstained: false }, {});
    expect(r?.reply).toBe("Our organization can help; 20 liters a day.");
  });
});
