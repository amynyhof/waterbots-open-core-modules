// F1.119 (the maintainer's walk of 25 Dec): while the country she gave and the pin's country disagree, the one next step is the pin, so the
// button under his question goes to the map, never on to a calculator. Moving the pin, or changing the country on the record, settles it.
import { describe, expect, test } from "vitest";
import { agentMap, ruleOn } from "./agentMap";
import { addPinCountry, countryClash } from "./country";
import { addGivenFacts, emptyRecord, type PathwayReading, type ProjectRecord } from "./record";
import { withBasics } from "../test-helpers/basics";

const by = { by: "person", note: "made up for a test" } as const;
const read = (reading: PathwayReading["reading"]): PathwayReading => ({ reading, reason: "made up", wouldChange: "made up", source: { by: "phoebe", note: "made up" } });
const NAIROBI = { id: 1, level: 6 as const, areaKm2: 100, stressLabel: "Low", point: { lat: -1.29, lng: 36.82 } };

/** A made-up project read as likely on carbon, with Bridget finished and the pin in Kenya, and the country the person gave. */
function pinned(country: string): ProjectRecord {
  const base = addGivenFacts(withBasics(emptyRecord()), "wellington", { waterSource: "existing", treatment: "central", homeUse: "yes" }).record;
  const record: ProjectRecord = {
    ...base,
    place: { country: { value: country, source: by }, basin: { value: NAIROBI, source: { by: "bridget", note: "made up for a test" } } },
    pathways: { carbon: read("likely"), vwba: read("unlikely") },
    agents: { bridget: { done: true } },
  };
  return addPinCountry({ ...record, ruling: ruleOn(record) });
}

describe("the pin is the next step while the countries disagree (F1.119)", () => {
  test("she said one country and the pin sits in another: the next step is the map, not Calvin", () => {
    const record = pinned("UGA");
    expect(countryClash(record)).toEqual({ said: "UGA", pin: "KEN" });
    const map = agentMap({ place: "paid-site", record, reads: ["carbon", "vwba"] });
    expect(map.next).toEqual({ step: "call", agent: "bridget" });
    expect(map.handOn).toMatchObject({ show: true, to: "bridget" });
  });
  test("once they agree, the next step goes on to the calculator", () => {
    const record = pinned("KEN");
    expect(countryClash(record)).toBeNull();
    expect(agentMap({ place: "paid-site", record, reads: ["carbon", "vwba"] }).next).toEqual({ step: "call", agent: "calvin" });
  });
});
