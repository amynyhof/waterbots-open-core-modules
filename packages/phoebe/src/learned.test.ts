// The paid preview's walk of 7 Dec 2026 on core 0.8.2, items 1 to 4: what is said to Phoebe goes into the one record; no self-introduction and
// no "welcome"; American spelling. Every project here is made up.
import { describe, expect, test } from "vitest";
import { agentMap, joiningCalculators, ruleOn } from "@waterbots/core/agentMap";
import { newProjectRecord, addGivenFacts, type PathwayReading } from "@waterbots/core/record";
import { PHOEBE_PROMPT_MD } from "./generated/prompt.generated";
import { PHOEBE_ANSWER_SCHEMA } from "./instructions";
import { addPhoebeFacts } from "./learned";
import { openedAnswer, phoebeNotesBlock, readPhoebeAnswer } from "./turn";

const OPENING = "It's community hand pumps in Kenya that people already use. The water isn't safe at the source, so we add chlorine at the pumps where people collect it.";
const SAID = [OPENING, "They started running in early 2023.", "Yes, the water is not safe at the source and we chlorinate where people collect it."];

/** Messages that say nothing about the water, for the tests of one other fact. */
const STARTED = { messages: [OPENING, "They started running in early 2023."] };
const reply = (extra: Record<string, unknown>, known = { messages: SAID }) => readPhoebeAnswer({ reply: "Thank you. When did they start?", answers: [], ...extra }, known);

describe("items 1 and 2: what the person tells her goes into the record", () => {
  test("her answer has a place for it: context, heard and asking, and its shape still starts with needCards", () => {
    const props = PHOEBE_ANSWER_SCHEMA.properties as Record<string, unknown>;
    expect(Object.keys(props)).toEqual(expect.arrayContaining(["context", "heard", "asking"]));
    expect(Object.keys(props)[0]).toBe("needCards");
    expect(PHOEBE_ANSWER_SCHEMA.required).toEqual(["needCards", "reply", "answers", "closes", "cited", "handBack", "abstained"]);
  });
  test("the stage she was told is kept, and written with the person as its source", () => {
    const got = reply({ context: { stage: "running" }, heard: [{ fact: "stage", words: "They started running in early 2023" }] }, STARTED);
    expect(got?.context).toEqual({ stage: "running" });
    const record = addPhoebeFacts(newProjectRecord(), got!.context!).record;
    expect(record.facts.stage).toMatchObject({ value: "running", source: { by: "person", note: "given to phoebe" } });
  });
  test("the safety of the source she confirmed is kept, and Violet joins on the walk's project", () => {
    const got = reply(
      { context: { waterSource: "existing", treatment: "central", sourceSafe: false }, heard: [
        { fact: "waterSource", words: "people already use" },
        { fact: "treatment", words: "we add chlorine at the pumps where people collect it" },
        { fact: "sourceSafe", words: "The water isn't safe at the source" },
      ] },
    );
    expect(got?.context).toEqual({ waterSource: "existing", treatment: "central", sourceSafe: false });
    const base = addGivenFacts(newProjectRecord(), "wellington", { type: "C-19", homeUse: "yes" }).record;
    const r = addPhoebeFacts(base, got!.context!).record;
    expect(r.facts.sourceSafe).toMatchObject({ value: false, source: { by: "person" } });
    const likely: PathwayReading = { reading: "likely", reason: "r", wouldChange: "w", source: { by: "phoebe", note: "made up" } };
    r.place.country = { value: "KEN", source: { by: "person", note: "made up" } };
    r.pathways = { vwba: likely, carbon: { ...likely, reading: "unlikely" }, wqba: { ...likely, reading: "unlikely" }, "wash-ba": { ...likely, reading: "unlikely" } };
    r.agents = { phoebe: { done: true } } as never;
    r.ruling = ruleOn(r);
    expect(r.ruling.pathways.vwba.methods).toEqual(["vwba-d3"]);
    expect(joiningCalculators(agentMap({ place: "paid-site", record: r }).pathways)).toEqual(["violet"]);
  });
  test("a fact with no words of the person's, or words that say the other value, is not kept; a guess about the source needs the messages", () => {
    expect(reply({ context: { sourceSafe: false }, heard: [] }, STARTED)?.context).toBeUndefined();
    expect(reply({ context: { sourceSafe: true }, heard: [{ fact: "sourceSafe", words: "The water isn't safe at the source" }] })?.context?.sourceSafe).toBeUndefined();
    // No messages given: NOTHING is kept (Grok's attack on 113): not the stage, not the start date, not the source, the treatment or its safety.
    const bare = readPhoebeAnswer({
      reply: "Thanks.",
      context: { stage: "running", startDate: "2023", sourceSafe: false, waterSource: "existing" },
      heard: [{ fact: "sourceSafe", words: "The water isn't safe at the source" }, { fact: "stage", words: "running" }, { fact: "startDate", words: "2023" }],
    });
    expect(bare?.context).toBeUndefined();
  });
  test("her opening message sets nothing, and keeps the question it asks (the walks of 11 Dec)", () => {
    const got = reply({ context: { stage: "running" }, heard: [{ fact: "stage", words: "They started running in early 2023" }], asking: "pumpPower" })!;
    expect(openedAnswer(got).context).toBeUndefined();
    expect(openedAnswer(got).asking).toBe("pumpPower");
  });
  test("her instructions say what goes in the record, and in whose words", () => {
    expect(PHOEBE_PROMPT_MD).toMatch(/What the visitor tells you goes into the record/);
    expect(PHOEBE_PROMPT_MD).toMatch(/`startDate`, the year, or "2023-03"; a start date means it is running/);
    expect(PHOEBE_PROMPT_MD).toMatch(/settle the started-within-a-year row, G12, from it/);
  });
});

describe("item 3: no self-introduction and no 'welcome'", () => {
  test("whatever she writes first, the name, the role and the welcome come off", () => {
    expect(reply({ reply: "Hello, and welcome. I'm Phoebe, and my job is to find which funding paths might suit your project. Shall we begin?" })?.reply).toBe(
      "Hello. I will find which funding paths might suit your project. Shall we begin?",
    );
  });
  test("her instructions and her opening note say it", () => {
    expect(PHOEBE_PROMPT_MD).toMatch(/Never say your name or your role, and never say "welcome"/);
    expect(PHOEBE_PROMPT_MD).not.toMatch(/I'm Phoebe/);
    for (const introduced of [true, false]) expect(phoebeNotesBlock({ opened: true, introduced })).toMatch(/Never say your name/);
  });
});

describe("item 4: American spelling", () => {
  test("the reply, the chips and the notes on her rows", () => {
    const got = readPhoebeAnswer({ reply: "Can your organisation fund it?", answers: ["Our organisation"], learnMore: "baseline organisation", rows: [] });
    expect(got?.reply).toBe("Can your organization fund it?");
    expect(got?.answers).toEqual(["Our organization"]);
    expect(got?.learnMore).toBe("baseline organization");
  });
});

describe("the start date (9th paste, 7 Dec): a fact any agent can hear", () => {
  test("a start date she was told is kept with the person's words, and it fills a blank stage with running", () => {
    const got = reply({ context: { startDate: "2023" }, heard: [{ fact: "startDate", words: "They started running in early 2023" }] }, STARTED);
    expect(got?.context).toEqual({ startDate: "2023" });
    const record = addPhoebeFacts(newProjectRecord(), got!.context!).record;
    expect(record.facts.startDate).toMatchObject({ value: "2023", source: { by: "person", note: "given to phoebe" } });
    expect(record.facts.stage).toMatchObject({ value: "running" });
  });
  test("a year the person never said is not kept", () => {
    expect(reply({ context: { startDate: "2019" }, heard: [{ fact: "startDate", words: "They started running in early 2023" }] })?.context?.startDate).toBeUndefined();
  });
});
