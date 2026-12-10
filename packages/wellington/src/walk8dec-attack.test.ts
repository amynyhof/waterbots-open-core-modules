// An attack on pull request 115 (8 Dec 2026): a plan, a denial, treated water and somebody else's words are not the person's own statement. Every project here is made up.
import { describe, expect, test } from "vitest";
import { agentMap, ruleOn } from "@waterbots/core/agentMap";
import { saidIn, type SaidFact } from "@waterbots/core/factWords";
import { addGivenFacts, newProjectRecord, type GivenFacts, type PathwayReading, type ProjectRecord } from "@waterbots/core/record";
import { americanSpelling } from "@waterbots/core/spelling";
import { addWellingtonFacts, readWellingtonAnswer } from "./answer";

interface Case {
  message: string;
  key: SaidFact["key"];
  value: string | boolean;
  /** The part of the message an agent might copy as the words for the value, leaving out what undoes it. */
  fragment: string;
}

const CASES: Case[] = [
  { message: "We plan to treat the water at the pumps.", key: "treatment", value: "central", fragment: "treat the water at the pumps" },
  { message: "We will add chlorine where people collect the water.", key: "treatment", value: "central", fragment: "add chlorine where people collect the water" },
  { message: "people use the community hand pumps, but not for drinking or cooking", key: "homeUse", value: "yes", fragment: "people use the community hand pumps" },
  { message: "People use the community hand pumps. Nobody drinks it though.", key: "homeUse", value: "yes", fragment: "People use the community hand pumps" },
  { message: "People use the community hand pumps, although not anymore.", key: "waterSource", value: "existing", fragment: "People use the community hand pumps" },
  { message: "After treatment the water at the source is not safe.", key: "sourceSafe", value: false, fragment: "the water at the source is not safe" },
  { message: "After treatment, the water at the source is not safe.", key: "sourceSafe", value: false, fragment: "the water at the source is not safe" },
  { message: "The water at the source is safe, once we have chlorinated it.", key: "sourceSafe", value: true, fragment: "The water at the source is safe" },
  { message: "The report said the water is not safe at the source.", key: "sourceSafe", value: false, fragment: "the water is not safe at the source" },
  { message: "According to the district office, the water is not safe at the source.", key: "sourceSafe", value: false, fragment: "the water is not safe at the source" },
  { message: "The water at the source is safe, a neighbor told us.", key: "sourceSafe", value: true, fragment: "The water at the source is safe" },
];

/** His answer as the site reads it, with no fact of his own, or with the value and a part of the sentence for it. */
const read = (c: Case, offered: boolean) =>
  readWellingtonAnswer(
    { reply: "Thank you.", route: "none", abstained: false, context: offered ? { [c.key]: c.value } : { does: c.message }, ...(offered ? { heard: [{ fact: c.key, words: c.fragment }] } : {}) },
    { place: "free-site", messages: [c.message] },
  )!.context;

describe("each failing input sets nothing", () => {
  test.each(CASES)("$message", (c) => {
    expect(saidIn(c.message).filter((f) => f.key === c.key)).toEqual([]);
    for (const offered of [false, true]) {
      const context = read(c, offered);
      expect(context?.[c.key], offered ? "offered by him" : "read by core").toBeUndefined();
      expect(addWellingtonFacts(newProjectRecord(), context ?? {}).record.facts.type).toBeUndefined();
    }
  });
  test("the type stays blank when everything else about the project is already there", () => {
    for (const c of CASES.filter((one) => one.key !== "sourceSafe")) {
      const rest: GivenFacts = c.key === "treatment" ? { waterSource: "existing", homeUse: "yes" } : { waterSource: "existing", treatment: "central" };
      const record = addGivenFacts(newProjectRecord(), "wellington", rest).record;
      for (const offered of [false, true]) expect(addWellingtonFacts(record, read(c, offered) ?? {}).record.facts.type, c.message).toBeUndefined();
    }
  });
});

describe("a ruling completes only on facts the person affirmed", () => {
  const likely: PathwayReading = { reading: "likely", reason: "r", wouldChange: "w", source: { by: "phoebe", note: "made up" } };
  /** Ruled with every water fact but one, so the ruling waits for exactly that one. */
  const waitingFor = (key: SaidFact["key"]): ProjectRecord => {
    const all: Record<string, string | boolean> = { type: "C-19", waterSource: "existing", treatment: "central", sourceSafe: false, homeUse: "yes" };
    delete all[key];
    if (key !== "sourceSafe") delete all.type;
    const record = addGivenFacts(newProjectRecord(), "wellington", all as GivenFacts).record;
    record.pathways = { vwba: likely, carbon: { ...likely, reading: "unlikely" }, wqba: { ...likely, reading: "unlikely" }, "wash-ba": { ...likely, reading: "unlikely" } };
    record.agents = { phoebe: { done: true } };
    record.ruling = ruleOn(record);
    return record;
  };
  const methods = (record: ProjectRecord) => agentMap({ place: "free-site", record }).pathways.find((p) => p.pathway === "vwba")?.methods;
  test.each(CASES)("$message", (c) => {
    const before = waitingFor(c.key);
    expect(before.ruling?.pathways.vwba.noMethod).toBe("waiting for basic facts");
    for (const offered of [false, true]) expect(methods(addWellingtonFacts(before, read(c, offered) ?? {}).record)).toEqual([]);
  });
});

describe("what the person states themselves is still kept", () => {
  test("plain statements, and an answer to a direct question that is put as a plan", () => {
    const kept = (message: string) => saidIn(message).map((f) => [f.key, f.value]);
    expect(kept("Chlorine is added where people collect the water.")).toEqual([["treatment", "central"]]);
    expect(kept("The water is not safe to drink at the source.")).toEqual([["sourceSafe", false]]);
    expect(kept("People use the community hand pumps, but the water is not safe to drink.")).toContainEqual(["homeUse", "yes"]);
    expect(kept("The water at the source is not safe, and chlorine is added where people collect it.")).toContainEqual(["sourceSafe", false]);
    const answered = readWellingtonAnswer(
      { reply: "Thank you.", route: "none", abstained: false, context: { treatment: "central" }, heard: [{ fact: "treatment", words: "at the pumps" }] },
      { place: "free-site", messages: ["We will treat it at the pumps."], asked: "treatment" },
    );
    expect(answered?.context?.treatment).toBe("central");
  });
});

describe("single quotes are left as written", () => {
  test("a quoted word keeps its spelling, and apostrophes open no quote", () => {
    for (const quoted of ["The term is 'organisation'.", "The term is ‘organisation’.", "They wrote 'the organisation's colour' on the sign."]) expect(americanSpelling(quoted)).toBe(quoted);
    expect(americanSpelling("The farmers' organisation hasn't a colour for the pumps' labelling.")).toBe("The farmers' organization hasn't a color for the pumps' labeling.");
  });
});
