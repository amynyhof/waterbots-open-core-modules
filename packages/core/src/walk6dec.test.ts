// The paid preview's walk of 6 Dec 2026 on core 0.8.1: what core fixes (core 0.8.2). Every project here is made up.
import { describe, expect, test } from "vitest";
import { checkAnswerFacts } from "./factGuard";
import { wordsSay } from "./factWords";
import { COUNTRY_SETTLED_NOTE, addPinCountry, countryClash, countryClashLine, countryFromWords, countryIsoFor, settleCountry, withoutPinCountry } from "./country";
import { openingFacts } from "./opening";
import { TREATMENT_LABEL, TREATMENTS, knownKindFacts } from "./projectKinds";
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
  test("home use: not used at home is no, used at home is yes, a bare answer counts, nothing else does", () => {
    expect(wordsSay("homeUse", "no", "The water is not used at home")).toBe(true);
    expect(wordsSay("homeUse", "no", "Nobody uses it at home, they collect it at the pumps")).toBe(true);
    expect(wordsSay("homeUse", "yes", "The water is not used at home")).toBe(false);
    expect(wordsSay("homeUse", "yes", "People drink it at home")).toBe(true);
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
    const home = checkAnswerFacts([{ key: "homeUse", name: "home use", value: "no" }], { messages: ["The water is not used at home."], heard: [{ fact: "homeUse", words: "not used at home" }] });
    expect(home.kept).toEqual(["homeUse"]);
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
