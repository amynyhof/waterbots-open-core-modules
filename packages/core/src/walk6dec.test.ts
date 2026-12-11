// The paid preview's walk of 6 Dec 2026 on core 0.8.1: what core fixes (core 0.8.2). Every project here is made up.
import { describe, expect, test } from "vitest";
import { checkAnswerFacts } from "./factGuard";
import { wordsSay } from "./factWords";
import { COUNTRY_SETTLED_NOTE, addPinCountry, countryClash, countryClashLine, countryFromWords, countryIsoFor, settleCountry, withoutPinCountry } from "./country";
import { openingFacts } from "./opening";
import { KIND_ASKS, TREATMENT_LABEL, TREATMENTS, kindRow, knownKindFacts, waterAnswerFor } from "./projectKinds";
import { agentMap, joiningCalculators, ruleOn, rulingReading } from "./agentMap";
import { factsToAsk } from "./facts";
import { addGivenFacts, newProjectRecord } from "./record";
import { trackChanges } from "./changes";

const COUNTRIES = [{ iso: "KEN", name: "Kenya" }, { iso: "UGA", name: "Uganda" }, { iso: "GIN", name: "Guinea" }, { iso: "GNB", name: "Guinea-Bissau" }, { iso: "NER", name: "Niger" }, { iso: "NGA", name: "Nigeria" }];
const NAIROBI = { id: 1, level: 6 as const, areaKm2: 100, stressLabel: "Low", point: { lat: -1.29, lng: 36.82 } };

describe("the words that say a fact (items 1 and 2)", () => {
  test("the source: each answer is said by its own words, and words that fit none or two say nothing", () => {
    expect(wordsSay("waterSource", "new", "We are drilling a new borehole")).toBe(true);
    expect(wordsSay("waterSource", "restored", "The old well stopped working, so we are repairing it")).toBe(true);
    expect(wordsSay("waterSource", "existing", "People already use it")).toBe(true);
    expect(wordsSay("waterSource", "new", "community hand pumps")).toBe(false);
    expect(wordsSay("waterSource", "new", "a borehole with a hand pump")).toBe(false);
    expect(wordsSay("waterSource", "existing", "We are drilling a new borehole where people already use the river")).toBe(false);
    // "New" is kept only for words that make a source (the walk's own bug: putting things in at an existing source is not a new source).
    for (const said of ["we installed filters at the pumps", "chlorine dosers were put in", "we put in chlorine at the pumps", "installing new filters at the spring", "built chlorinators at the spring", "a new treatment plant", "new filters"]) {
      expect(wordsSay("waterSource", "new", said), said).toBe(false);
    }
    for (const said of ["we are digging a new well", "building a new borehole", "they built a spring box at a new spring", "drilled last year", "a new source", "New", "a new one"]) {
      expect(wordsSay("waterSource", "new", said), said).toBe(true);
    }
    expect(wordsSay("waterSource", "new", "")).toBe(true); // nothing to check: the guard asks for words before this
  });
  test("the treatment: dosing where people collect the water is the community choice, and two places are more than one", () => {
    expect(wordsSay("treatment", "central", "We put chlorine in at the pumps where people collect the water, around the community")).toBe(true);
    expect(wordsSay("treatment", "central", "Chlorine dosing at the collection points")).toBe(true);
    expect(wordsSay("treatment", "homes", "People boil it in their homes")).toBe(true);
    expect(wordsSay("treatment", "institution", "A filter at the school")).toBe(true);
    expect(wordsSay("treatment", "none", "No treatment")).toBe(true);
    expect(wordsSay("treatment", "more than one", "A filter at the school and chlorine dosing at the pumps")).toBe(true);
    expect(wordsSay("treatment", "central", "A filter at the school and chlorine dosing at the pumps")).toBe(false);
    expect(wordsSay("treatment", "none", "The pump")).toBe(false);
  });
  test("home use (VWBA 2.0, D-3, p.45, the maintainer 6 Dec): collected at a community point and used is yes, not used at all is no, words about the home alone say neither", () => {
    expect(wordsSay("homeUse", "yes", "Nobody uses it at home, they collect it at the pumps and drink it")).toBe(true);
    expect(wordsSay("homeUse", "no", "Nobody uses it at home, they collect it at the pumps and drink it")).toBe(false);
    expect(wordsSay("homeUse", "yes", "People collect it at the community pumps")).toBe(true);
    expect(wordsSay("homeUse", "no", "The water is not used for drinking or cooking")).toBe(true);
    expect(wordsSay("homeUse", "no", "Nobody uses the water")).toBe(true);
    expect(wordsSay("homeUse", "no", "The water is not used at home")).toBe(false);
    expect(wordsSay("homeUse", "yes", "The water is not used at home")).toBe(false);
    expect(wordsSay("homeUse", "yes", "People drink it at home")).toBe(true);
    // Strip "not at home" first, then test what is left.
    expect(wordsSay("homeUse", "yes", "they drink it, but not at home")).toBe(true);
    expect(wordsSay("homeUse", "no", "they drink it, but not at home")).toBe(false);
    // A double negative says neither, so the agent asks.
    for (const said of ["It is not true that nobody uses the water", "Nobody does not use it", "it is not unused"]) {
      expect(wordsSay("homeUse", "yes", said), said).toBe(false);
      expect(wordsSay("homeUse", "no", said), said).toBe(false);
    }
    expect(wordsSay("homeUse", "yes", "Yes")).toBe(true);
    expect(wordsSay("homeUse", "no", "No")).toBe(true);
    expect(wordsSay("homeUse", "no", "community hand pumps")).toBe(false);
    expect(wordsSay("homeUse", "not sure", "Not sure")).toBe(true);
  });
  test("the guard holds for every agent: words that are in the message but do not say it, on either path, fill nothing", () => {
    const messages = ["It is community hand pumps with chlorine at the pumps."];
    const heard = [{ fact: "waterSource", words: "community hand pumps" }];
    const fact = { key: "waterSource", name: "the source", value: "new" } as const;
    expect(checkAnswerFacts([fact], { messages, heard }).refused[0]?.why).toBe("their words do not say it");
    expect(checkAnswerFacts([fact], { messages, asked: "waterSource", heard }).refused[0]?.why).toBe("their words do not say it");
    expect(checkAnswerFacts([fact], { messages, asked: "waterSource" }).refused[0]?.why).toBe("their words do not say it");
    const yes = checkAnswerFacts([fact], { messages: ["We are building a new well."], heard: [{ fact: "waterSource", words: "building a new well" }] });
    expect(yes.kept).toEqual(["waterSource"]);
    const home = checkAnswerFacts([{ key: "homeUse", name: "home use", value: "no" }], { messages: ["Nobody uses the water."], heard: [{ fact: "homeUse", words: "Nobody uses the water" }] });
    expect(home.kept).toEqual(["homeUse"]);
    const athome = checkAnswerFacts([{ key: "homeUse", name: "home use", value: "no" }], { messages: ["The water is not used at home."], heard: [{ fact: "homeUse", words: "not used at home" }] });
    expect(athome.kept).toEqual([]);
  });
});

describe("where the water is treated reads true for dosing at the pumps (item 3)", () => {
  test("the community choice names where people collect the water, and every choice has a label", () => {
    expect(TREATMENT_LABEL.central).toMatch(/where people collect the water/);
    expect(TREATMENT_LABEL.central).toMatch(/one central point/);
    for (const t of TREATMENTS) expect(TREATMENT_LABEL[t].length).toBeGreaterThan(3);
    const facts = addGivenFacts(newProjectRecord(), "wellington", { waterSource: "existing", treatment: "central" }).record.facts;
    expect(knownKindFacts(facts).join(" ")).toMatch(/where people collect the water/);
  });
});

describe("the change he noticed (item 6)", () => {
  const base = addGivenFacts(newProjectRecord(), "wellington", { waterSource: "new", treatment: "none" }).record;
  const changed = structuredClone(base);
  changed.facts.waterSource = { value: "existing", source: { by: "person", note: "changed on the Project Record page" } };
  const t = trackChanges(base, changed, { via: "record page" });
  test("a change the person made is said back in a few words, once, in the opening facts of every agent", () => {
    const facts = openingFacts({ agent: "calvin", record: t.record, changes: t.log, lastSeen: base.revision ?? 0 });
    expect(facts.join("\n")).toMatch(/water source changed from new to existing/);
    expect(facts.join("\n")).toMatch(/Say in a few words that you noticed it/);
    expect(openingFacts({ agent: "calvin", record: t.record, changes: t.log, lastSeen: t.record.revision ?? 0 }).join("\n")).not.toMatch(/noticed it/);
  });
});

describe("a country the person names (item 7)", () => {
  test("one country, word for word; never a city, a region, two countries or a name inside another", () => {
    expect(countryIsoFor("Kenya", COUNTRIES)).toBe("KEN");
    expect(countryIsoFor("Guinea-Bissau", COUNTRIES)).toBe("GNB");
    expect(countryIsoFor("Guinea", COUNTRIES)).toBe("GIN");
    expect(countryIsoFor("Nairobi", COUNTRIES)).toBeNull();
    expect(countryIsoFor("East Africa", COUNTRIES)).toBeNull();
    expect(countryIsoFor("Kenya and Uganda", COUNTRIES)).toBeNull();
    expect(countryIsoFor("Kenyan hills", COUNTRIES)).toBeNull();
    expect(countryIsoFor("Niger or Nigeria", COUNTRIES)).toBeNull();
  });
  test("only a country the person's own messages name counts", () => {
    expect(countryFromWords("Kenya", ["We are in Kenya"], COUNTRIES)).toBe("KEN");
    expect(countryFromWords("Kenya", ["We are near Nairobi"], COUNTRIES)).toBeNull();
    expect(countryFromWords("Kenya", ["(The visitor opened Calvin's chat.)"], COUNTRIES)).toBeNull();
    expect(countryFromWords("Nairobi", ["We are near Nairobi"], COUNTRIES)).toBeNull();
  });
  test("a pin near a border gives no country by itself, and the person's country is checked against the pin", () => {
    const pinned = addPinCountry(addGivenFacts(newProjectRecord(), "bridget", { basin: NAIROBI }).record);
    expect(pinned.place.country?.value).toBe("KEN");
    expect(countryClash(pinned)).toBeNull(); // a worked-out country is nobody's word
    const said = addGivenFacts(withoutPinCountry(pinned), "wellington", { country: "UGA" }).record;
    expect(said.place.country?.source.by).toBe("person");
    expect(countryClash(said)).toEqual({ said: "UGA", pin: "KEN" });
    expect(countryClashLine(said, (iso) => COUNTRIES.find((c) => c.iso === iso)!.name)).toMatch(/Uganda.*Kenya.*Ask them once/);
    // The same country as the pin: nothing to ask.
    expect(countryClash(addGivenFacts(withoutPinCountry(pinned), "wellington", { country: "KEN" }).record)).toBeNull();
  });
  test("once the person says which is right, nothing more is asked", () => {
    const said = addGivenFacts(withoutPinCountry(addPinCountry(addGivenFacts(newProjectRecord(), "bridget", { basin: NAIROBI }).record)), "wellington", { country: "UGA" }).record;
    const pin = settleCountry(said, "pin");
    expect(pin.place.country?.value).toBe("KEN");
    expect(pin.place.country?.source.by).toBe("person");
    expect(countryClash(pin)).toBeNull();
    const theirs = settleCountry(said, "said");
    expect(theirs.place.country?.value).toBe("UGA");
    expect(theirs.place.country?.source.note).toContain(COUNTRY_SETTLED_NOTE);
    expect(countryClash(theirs)).toBeNull();
    // A later pin never takes a country the person gave.
    expect(addPinCountry(theirs).place.country?.value).toBe("UGA");
    expect(settleCountry(pin, "said")).toBe(pin);
  });
});

describe("F1.70, the maintainer's ruling of 6 Dec: K4 counts when the source is not safe before treatment", () => {
  const BY = { by: "person", note: "made up for a test" } as const;
  const rd = (reading: "likely" | "more to learn" | "unlikely") => ({ reading, reason: "r", wouldChange: "w", source: { by: "phoebe", note: "made up" } as const });
  /** An existing source, treated where people collect the water: the walk's project. */
  function walkProject(given: Record<string, unknown>, reading: "likely" | "more to learn" = "likely") {
    const r = addGivenFacts(newProjectRecord(), "wellington", { type: "C-19", waterSource: "existing", treatment: "central", technology: { label: "Community water supply", code: "CWS" }, ...given } as never).record;
    r.place.country = { value: "XKX", source: BY };
    r.pathways = { carbon: rd("unlikely"), vwba: rd(reading), wqba: rd("unlikely"), "wash-ba": rd("unlikely") };
    r.agents = { phoebe: { done: true } } as never;
    r.ruling = ruleOn(r);
    return r;
  }
  test("not safe before treatment: the method is vwba-d3, Violet joins, and the whole treated volume counts", () => {
    const r = walkProject({ sourceSafe: false });
    expect(r.ruling!.pathways.vwba).toMatchObject({ inPlay: true, methods: ["vwba-d3"] });
    expect(r.ruling!.pathways.vwba.noMethod).toBeUndefined();
    const map = agentMap({ place: "paid-site", record: r });
    expect(map.agents.find((a) => a.agent === "violet")).toMatchObject({ agent: "violet" });
    expect(joiningCalculators(map.pathways)).toEqual(["violet"]);
    expect(waterAnswerFor({ waterSource: "existing", treatment: "central", sourceSafe: false })).toEqual({ says: "counted" });
  });
  test("safe before treatment: it stays not covered yet, and no calculator joins", () => {
    const r = walkProject({ sourceSafe: true });
    expect(r.ruling!.pathways.vwba).toMatchObject({ inPlay: true, methods: [], noMethod: "not covered yet" });
    const map = agentMap({ place: "paid-site", record: r });
    expect(map.agents.find((a) => a.agent === "violet")).toMatchObject({ called: false, because: "not covered yet" });
    expect(joiningCalculators(map.pathways)).toEqual([]);
  });
  test("its safety not said (7 Dec): the next step asks it first, in the one list of facts to ask, and the answer brings Violet", () => {
    const r = walkProject({});
    expect(r.ruling!.pathways.vwba).toMatchObject({ inPlay: true, methods: [], noMethod: "waiting for basic facts" });
    const map = agentMap({ place: "paid-site", record: r });
    expect(map.next).toMatchObject({ step: "gather facts", facts: ["sourceSafe"] });
    expect(factsToAsk(r, map).map((a) => a.fact)[0]).toBe("sourceSafe");
    // The blank safety no longer keeps her out (the walks of 11 Dec): only the walk's order does, while Bridget's step is still open.
    expect(map.agents.find((a) => a.agent === "violet")).toMatchObject({ called: false, because: "waiting for the agent before" });
    expect(joiningCalculators(map.pathways)).toEqual(["violet"]);
    // The person says the water is not safe: the record takes it, the method is vwba-d3 and Violet joins.
    const said = addGivenFacts(r, "wellington", { sourceSafe: false }).record;
    said.ruling = ruleOn(said);
    const after = agentMap({ place: "paid-site", record: said });
    expect(said.ruling!.pathways.vwba).toMatchObject({ methods: ["vwba-d3"] });
    expect(joiningCalculators(after.pathways)).toEqual(["violet"]);
    expect(factsToAsk(said, after).map((a) => a.fact)).not.toContain("sourceSafe");
  });
  test("the table says whose reading it is, with the citation, and no longer says the guidebook gives no way", () => {
    const k4 = kindRow("K4").water.source;
    expect(k4).toMatch(/maintainer's reading of VWBA 2\.0, Appendix D, D-3, p\.45, adopted 6 Dec 2026, to be reviewed in the VWBA work/);
    expect(k4).not.toMatch(/gives no way to count treatment by itself/);
  });
});

describe("a ruling saved before 10 Dec keeps its answer, and one ruling is on the screen (Grok's attack on 117)", () => {
  test("a ruling saved before 10 Dec with a pathway at more to learn brings no calculator, and never no pathway forward", () => {
    const BY = { by: "person", note: "made up for a test" } as const;
    const r = addGivenFacts(newProjectRecord(), "wellington", { type: "C-19", waterSource: "new", treatment: "none", sourceSafe: true, technology: { label: "Community water supply", code: "CWS" } } as never).record;
    r.place.country = { value: "XKX", source: BY };
    const rd = (reading: "more to learn" | "unlikely") => ({ reading, reason: "r", wouldChange: "w", source: { by: "phoebe", note: "made up" } as const });
    r.pathways = { carbon: rd("more to learn"), vwba: rd("more to learn"), wqba: rd("unlikely"), "wash-ba": rd("unlikely") };
    r.agents = { phoebe: { done: true } } as never;
    r.ruling = ruleOn(r);
    // A ruling saved before 10 Dec: "more to learn" was not in play then, and such a ruling keeps its answer.
    // It saved no reading, as rulings before core 0.8.5 did not.
    for (const p of ["carbon", "vwba"] as const) {
      const { reading: _r, ...old } = r.ruling.pathways[p];
      r.ruling.pathways[p] = { ...old, inPlay: false, methods: [] };
    }
    const map = agentMap({ place: "paid-site", record: r });
    expect(map.pathways.filter((p) => p.pathway === "carbon" || p.pathway === "vwba").map((p) => [p.reading, p.inPlay])).toEqual([["more to learn", false], ["more to learn", false]]);
    expect(map.next).toEqual({ step: "report or sign-up" });
    expect(map.agents.find((a) => a.agent === "calvin")).toMatchObject({ called: false });
    expect(map.agents.find((a) => a.agent === "violet")).toMatchObject({ called: false });
    expect(map.agents.some((a) => !a.called && "because" in a && a.because === "no pathway forward")).toBe(false);
    // Every pathway unlikely is still no pathway forward.
    const none = structuredClone(r);
    none.pathways = { carbon: rd("unlikely"), vwba: rd("unlikely"), wqba: rd("unlikely"), "wash-ba": rd("unlikely") };
    none.ruling = ruleOn(none);
    const noneMap = agentMap({ place: "paid-site", record: none });
    expect(noneMap.next).toEqual({ step: "point to the WaterBots team" });
  });
  test("with a ruling in force, the reading on the map is the one it was made on, never one worked out after it", () => {
    const BY = { by: "person", note: "made up for a test" } as const;
    const r = addGivenFacts(newProjectRecord(), "wellington", { type: "C-19", waterSource: "new", treatment: "none", sourceSafe: true, technology: { label: "Community water supply", code: "CWS" } } as never).record;
    r.place.country = { value: "XKX", source: BY };
    const rd = (reading: "likely" | "more to learn" | "unlikely") => ({ reading, reason: "r", wouldChange: "w", source: { by: "phoebe", note: "made up" } as const });
    r.pathways = { carbon: rd("more to learn"), vwba: rd("likely"), wqba: rd("unlikely"), "wash-ba": rd("unlikely") };
    r.agents = { phoebe: { done: true } } as never;
    r.ruling = ruleOn(r);
    expect(r.ruling.pathways.carbon).toMatchObject({ inPlay: true, reading: "more to learn" });
    // Her reading moves on after the ruling; the ruling stands (an update never changes a screening), and so does the reading shown beside it.
    r.pathways = { ...r.pathways, carbon: rd("unlikely") };
    const map = agentMap({ place: "paid-site", record: r });
    expect(map.pathways.find((p) => p.pathway === "carbon")).toMatchObject({ reading: "more to learn", inPlay: true });
    expect(map.tellVisitor.map((t) => t.pathway)).not.toContain("carbon");
    // An old ruling, with no reading saved: in play reads "likely", the only reading in play then.
    const { reading: _r, ...old } = r.ruling.pathways.carbon;
    r.ruling.pathways.carbon = old;
    expect(rulingReading(old, "unlikely")).toBe("likely");
    expect(agentMap({ place: "paid-site", record: r }).pathways.find((p) => p.pathway === "carbon")).toMatchObject({ reading: "likely", inPlay: true });
    expect(rulingReading({ ...old, inPlay: false }, "likely")).toBe("more to learn");
    expect(rulingReading({ ...old, inPlay: false }, "unlikely")).toBe("unlikely");
    expect(rulingReading({ ...old, because: "project facts" }, "likely")).toBeNull();
  });
});

describe("community supply counts (VWBA 2.0, D-3, p.45, the maintainer, 6 Dec): the walk's project re-run", () => {
  const BY = { by: "person", note: "made up for a test" } as const;
  const rd = (reading: "likely" | "unlikely") => ({ reading, reason: "r", wouldChange: "w", source: { by: "phoebe", note: "made up" } as const });
  /** An existing source, not safe, treated at the community pumps, used for drinking. */
  function walk(type: string, homeUse: "yes" | "no" | "not sure") {
    const r = addGivenFacts(newProjectRecord(), "wellington", { type, waterSource: "existing", treatment: "central", sourceSafe: false, homeUse } as never).record;
    r.place.country = { value: "XKX", source: BY };
    r.pathways = { carbon: rd("unlikely"), vwba: rd("likely"), wqba: rd("unlikely"), "wash-ba": rd("unlikely") };
    r.agents = { phoebe: { done: true } } as never;
    r.ruling = ruleOn(r);
    return r;
  }
  test("used for drinking at the pumps (home use yes): method vwba-d3, Violet is called and joins under Quantify", () => {
    for (const type of ["C-19", "C-11"]) {
      const r = walk(type, "yes");
      expect(r.ruling!.pathways.vwba, type).toMatchObject({ inPlay: true, methods: ["vwba-d3"] });
      const map = agentMap({ place: "paid-site", record: r });
      expect(joiningCalculators(map.pathways), type).toEqual(["violet"]);
      expect(map.steps.find((s) => s.id === "quantify")?.agents, type).toEqual(["violet"]);
      expect(map.agents.find((a) => a.agent === "violet")).toMatchObject({ agent: "violet" });
    }
  });
  test("not used for those needs at all (no) is another kind of project; not sure holds", () => {
    expect(walk("C-11", "no").ruling!.pathways.vwba).toMatchObject({ methods: [], noMethod: "another kind of project" });
    expect(walk("C-11", "not sure").ruling!.pathways.vwba.methods).toEqual([]);
  });
  test("the question asks what the guidebook asks, and cites p.45", () => {
    expect(KIND_ASKS.homeUse.about).toMatch(/drinking, cooking or other household needs, wherever they collect it/);
    expect(KIND_ASKS.homeUse.about).toMatch(/public or community point/);
    expect(KIND_ASKS.homeUse.why).toMatch(/VWBA 2\.0, D-3, p\.45/);
  });
});
