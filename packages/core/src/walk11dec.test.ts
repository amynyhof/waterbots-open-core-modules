// The walks of 11 Dec on core 0.8.5: core's part. Every project, place and sentence here is made up.
import { describe, expect, test } from "vitest";
import { agentMap, joiningCalculators, ruleOn } from "./agentMap";
import { checkAnswerFacts } from "./factGuard";
import { chosenIn, saidIn, wordsSay } from "./factWords";
import { gatherBrings, railView } from "./journey";
import type { GivenKindFacts } from "./projectKinds";
import { DRINKING_WATER_TYPE, addGivenFacts, newProjectRecord, type PathwayReading, type ProjectRecord } from "./record";

const sourceIn = (message: string): unknown => saidIn(message).find((f) => f.key === "waterSource")?.value;

describe("item 1: a restored source is kept from the person's words", () => {
  test("the work and the stopping in one sentence say a source brought back", () => {
    for (const m of [
      "We repaired an old handpump borehole in a made-up village that had stopped working two years ago.",
      "We repaired an old handpump borehole in a small made-up village, that had stopped working two years ago.",
      "We fixed a borehole that had broken down.",
      "We brought an old well back into use after it stopped working.",
      "The community well had stopped working, and we rehabilitated it last year.",
      "We restored a spring that had been out of use since the floods.",
    ]) {
      expect(sourceIn(m), m).toBe("restored");
      expect(wordsSay("waterSource", "restored", m), m).toBe(true);
    }
  });

  test("a negation, a hedge, a question, a report, a quote or another water point keeps nothing", () => {
    for (const m of [
      "We repaired the road to the borehole after the bridge broke.",
      "Maybe we fixed the well that had stopped working.",
      "We did not repair the borehole that had stopped working.",
      "The borehole never stopped working, but we repaired the pump anyway.",
      "The report said they repaired an old well that had stopped working.",
      'A neighbor wrote "we repaired the old well that had stopped working" in a letter.',
      "Did you repair the borehole that had stopped working?",
      "After treatment the water is safe, and we repaired the chlorinator that had broken.",
    ]) {
      expect(sourceIn(m), m).toBeUndefined();
    }
  });

  test("a planned repair keeps 'restored', the same as a planned new source keeps 'new' (the maintainer, 11 Dec)", () => {
    for (const m of [
      "We plan to repair the old borehole that had stopped working.",
      "We will rehabilitate an old handpump well in a made-up village that broke down last year.",
    ]) {
      expect(sourceIn(m), m).toBe("restored");
    }
    expect(sourceIn("We plan to drill a new borehole.")).toBe("new");
    // A hedge or a "not" still keeps nothing, plan or no plan.
    expect(sourceIn("We might repair the old borehole that had stopped working.")).toBeUndefined();
    expect(sourceIn("We will not repair the old borehole that had stopped working.")).toBeUndefined();
  });

  test("words that say two answers keep neither", () => {
    expect(sourceIn("We repaired an old borehole that had stopped working, and we drilled a new borehole beside it.")).toBeUndefined();
  });
});

const read = (reading: PathwayReading["reading"]): PathwayReading => ({ reading, reason: "made up", wouldChange: "made up", source: { by: "phoebe", note: "made up" } });

/** The free site's walk: a drinking-water project, the water path "more to learn", her ruling saved, the source not given. */
function walkProject(given: GivenKindFacts = {}): ProjectRecord {
  const facts = addGivenFacts(newProjectRecord(), "wellington", { type: DRINKING_WATER_TYPE, country: "XKX", ...given }).record;
  const record: ProjectRecord = { ...facts, pathways: { carbon: read("unlikely"), vwba: read("more to learn") }, agents: { phoebe: { done: true }, bridget: { done: true } } };
  return { ...record, ruling: ruleOn(record) };
}
const reads = ["carbon", "vwba"] as const;
const WATER_TOOL = gatherBrings({
  violet: { agent: "violet", brings: [{ id: "made-up-water-calculator", name: "A made-up water calculator", kind: "tool", phase: "quantify", methods: ["vwba-d3"] }] },
});

describe("item 2: a calculator joins on 'more to learn' with a fact still blank", () => {
  test("the ruling puts the water path in play, its method waits for the source, and the calculator joins all the same", () => {
    const r = walkProject();
    expect(r.ruling!.pathways.vwba).toMatchObject({ inPlay: true, reading: "more to learn", methods: [], noMethod: "waiting for basic facts" });
    const m = agentMap({ place: "free-site", record: r, reads });
    expect(joiningCalculators(m.pathways)).toEqual(["violet"]);
    expect(m.steps.find((s) => s.id === "quantify")?.agents).toEqual(["violet"]);
    // Called, so it opens ready to use; the source shows blank on its page and it asks for it.
    expect(m.agents.find((a) => a.agent === "violet")).toMatchObject({ called: true });
  });

  test("the rail lists its tool under Quantify, never 'coming soon'", () => {
    const view = railView(walkProject(), "quantify", { door: "free-site", brings: WATER_TOOL });
    const quantify = view.rail.find((p) => p.id === "quantify")!;
    expect(quantify.listed.items.map((i) => i.id)).toEqual(["made-up-water-calculator"]);
    expect(quantify.listed.notOpenYet).toBe(false);
    expect(view.agents).toEqual(["violet"]);
    // No method applies yet: the rail does not claim one.
    expect(view.methods).toEqual([]);
  });

  test("only 'unlikely', or a method that does not count this kind of project, keeps it out", () => {
    const unlikely = walkProject();
    unlikely.pathways.vwba = read("unlikely");
    unlikely.ruling = ruleOn(unlikely);
    const out = railView(unlikely, "quantify", { door: "free-site", brings: WATER_TOOL });
    expect(out.rail.find((p) => p.id === "quantify")!.listed.items).toEqual([]);
    const safe = walkProject({ waterSource: "existing", treatment: "central", sourceSafe: true });
    const m = agentMap({ place: "free-site", record: safe, reads });
    expect(m.agents.find((a) => a.agent === "violet")).toMatchObject({ called: false, because: "not covered yet" });
  });
});

describe("item 3: what powers the pump, from the person's words or the chip they chose", () => {
  test("a chip or words that name one power say it; two, none, a denial or a question say nothing", () => {
    expect(chosenIn("pumpPower", "Solar")).toBe("solar");
    expect(chosenIn("pumpPower", "It runs on a diesel generator.")).toBe("diesel");
    expect(chosenIn("pumpPower", "A hand pump")).toBe("hand");
    for (const m of ["Solar?", "Not solar", "Solar and diesel", "Not sure", "The report said solar", ""]) expect(chosenIn("pumpPower", m), m).toBeNull();
  });

  test("the guard keeps it as the answer to the question asked, and never a value their words do not say", () => {
    const fact = { key: "pumpPower", name: "what powers the pump", value: "solar" };
    expect(checkAnswerFacts([fact], { messages: ["Solar"], asked: "pumpPower", heard: [{ fact: "pumpPower", words: "Solar" }] }).kept).toEqual(["pumpPower"]);
    const guessed = checkAnswerFacts([{ ...fact, value: "grid" }], { messages: ["Solar"], asked: "pumpPower", heard: [{ fact: "pumpPower", words: "Solar" }] });
    expect(guessed.refused.map((r) => r.why)).toEqual(["their words do not say it"]);
  });
});
