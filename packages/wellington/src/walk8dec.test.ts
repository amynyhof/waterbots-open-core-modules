// The free preview's walk of 8 Dec 2026: the facts the person gave land on the record, and Violet joins without another message to Phoebe. Every project here is made up.
import { describe, expect, test } from "vitest";
import { agentMap, joiningCalculators, ruleOn, rulingAgain } from "@waterbots/core/agentMap";
import { saidIn } from "@waterbots/core/factWords";
import { addGivenFacts, newProjectRecord, type ProjectRecord, type PathwayReading } from "@waterbots/core/record";
import { addWellingtonFacts, readWellingtonAnswer } from "./answer";

const SAID = "We look after community hand pumps in Uganda that people already use, the water is not safe at the source, and chlorine is added where people collect it.";
/** An answer that fills no water fact at all, as in the walk. */
const bare = (message: string, context: Record<string, unknown> = { does: message }) =>
  readWellingtonAnswer({ reply: "Thank you. What stage is it at?", route: "none", abstained: false, context }, { place: "free-site", messages: [message] })!.context;

describe("item 2: the record keeps the facts the person gave", () => {
  test("the source, the treatment, the unsafe source and community use each land, and the type is worked out", () => {
    const record = addWellingtonFacts(newProjectRecord(), bare(SAID)!).record;
    expect(record.facts.waterSource?.value).toBe("existing");
    expect(record.facts.treatment?.value).toBe("central");
    expect(record.facts.sourceSafe?.value).toBe(false);
    expect(record.facts.homeUse?.value).toBe("yes");
    expect(record.facts.type?.value).toBe("C-19");
    expect(record.facts.waterSource?.source.by).toBe("person");
  });
  test("an answer whose own words for a fact were too short still keeps it", () => {
    const got = readWellingtonAnswer(
      { reply: "Thank you.", route: "none", abstained: false, context: { waterSource: "existing" }, heard: [{ fact: "waterSource", words: "community hand pumps" }] },
      { place: "free-site", messages: [SAID] },
    );
    expect(got?.context?.waterSource).toBe("existing");
  });
  test("nothing is kept that the words do not say", () => {
    for (const message of [
      "We have community hand pumps in Uganda.",
      "Is the water at the source safe? Do people use the pumps?",
      "I am not sure whether people already use the pumps.",
      "We already have funding for the work.",
      "We want to make the water safe to drink.",
      "People already use the river water for their fields.",
      "We do not chlorinate at the pumps yet.",
      "The toilets at the school are dirty.",
    ]) {
      const said = saidIn(message).map((f) => f.key);
      expect(said.filter((k) => k !== "waterSource"), message).toEqual([]);
    }
    expect(saidIn("We have community hand pumps in Uganda.")).toEqual([]);
    expect(saidIn("We already have funding for the work.")).toEqual([]);
    expect(saidIn("We will drill a new well that people will use.").map((f) => [f.key, f.value])).toEqual([["waterSource", "new"]]);
  });
  test("a not, a plan, an ending or work on something else is no fact", () => {
    for (const message of ["The well was never broken.", "We are repairing the road to the well.", "We will check that the water is safe at the source.", "We stopped adding chlorine at the pumps."]) {
      expect(saidIn(message), message).toEqual([]);
    }
    for (const message of ["We are repairing the old boreholes.", "Our hand pumps are broken."]) expect(saidIn(message).map((f) => f.value), message).toEqual(["restored"]);
  });
  test("an answer that disagrees with the words keeps neither", () => {
    expect(bare(SAID, { sourceSafe: true })?.sourceSafe).toBeUndefined();
  });
  test("the type is not worked out without home or community use, and the person's own type takes its place", () => {
    const some = addGivenFacts(newProjectRecord(), "wellington", { waterSource: "existing", treatment: "central" }).record;
    expect(some.facts.type).toBeUndefined();
    const worked = addGivenFacts(some, "wellington", { homeUse: "yes" }).record;
    expect(worked.facts.type?.value).toBe("C-19");
    expect(addGivenFacts(worked, "wellington", { type: "C-11" }).record.facts.type?.value).toBe("C-11");
  });
});

describe("item 1: Violet joins when water benefits are likely", () => {
  const likely: PathwayReading = { reading: "likely", reason: "r", wouldChange: "w", source: { by: "phoebe", note: "made up" } };
  const ruled = (record: ProjectRecord): ProjectRecord => {
    record.pathways = { vwba: likely, carbon: { ...likely, reading: "unlikely" }, wqba: { ...likely, reading: "unlikely" }, "wash-ba": { ...likely, reading: "unlikely" } };
    record.agents = { phoebe: { done: true } };
    record.ruling = ruleOn(record);
    return record;
  };
  test("with the facts on the record her ruling names the method, and Violet is part of the project", () => {
    const record = ruled(addWellingtonFacts(newProjectRecord(), bare(SAID)!).record);
    expect(record.ruling?.pathways.vwba.methods).toEqual(["vwba-d3"]);
    const map = agentMap({ place: "free-site", record });
    expect(joiningCalculators(map.pathways)).toEqual(["violet"]);
    expect(map.steps.find((s) => s.id === "quantify")?.agents).toEqual(["violet"]);
  });
  test("a safety asked after her check completes her ruling: nobody sends her another message", () => {
    const before = ruled(addGivenFacts(newProjectRecord(), "wellington", { type: "C-19", waterSource: "existing", treatment: "central", homeUse: "yes" }).record);
    expect(before.ruling?.pathways.vwba.noMethod).toBe("waiting for basic facts");
    const record = addGivenFacts(before, "wellington", { sourceSafe: false }).record;
    expect(rulingAgain(record)).toBeNull();
    const map = agentMap({ place: "free-site", record });
    expect(map.pathways.find((p) => p.pathway === "vwba")?.methods).toEqual(["vwba-d3"]);
    expect(map.agents.find((a) => a.agent === "phoebe")).toMatchObject({ called: false });
    expect(joiningCalculators(map.pathways)).toEqual(["violet"]);
  });
  test("a fact that CHANGES after her check still has her rule again", () => {
    const before = ruled(addWellingtonFacts(newProjectRecord(), bare(SAID)!).record);
    const record: ProjectRecord = { ...before, facts: { ...before.facts, treatment: { value: "homes", source: { by: "person", note: "made up" } } } };
    expect(rulingAgain(record)).not.toBeNull();
  });
});
