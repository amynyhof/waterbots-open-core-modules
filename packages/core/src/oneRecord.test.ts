import { describe, expect, test } from "vitest";
import { agentMap, readRuling, rulingAgain, ruleOn } from "./agentMap";
import { changeSentence, changeWords, changedSinceLines, changesSince, emptyChangeLog, readChangeLog, trackChanges, writeByPerson } from "./changes";
import { PIN_COUNTRY_NOTE, addPinCountry, countryOfPin } from "./country";
import { FACT_TABLE, agentNeeds, asksFor, askOf, factEntry, factsAgentReads } from "./facts";
import { FACT_NAMES } from "./factNames";
import { addGivenFacts, emptyRecord, FACT_KEYS, factText, isBlank, newProjectRecord, type Basin, type ProjectRecord } from "./record";
import { OLDER_SEAL_SHAPES, SEAL_SHAPE, readSeal, writeSeal } from "./seal";

const PIN: Basin = { id: 1234, level: 6, areaKm2: 800, stressLabel: "Low", point: { lat: -1.29, lng: 36.82 } };

function made(given: Parameters<typeof addGivenFacts>[2]): ProjectRecord {
  return addGivenFacts(newProjectRecord(), "wellington", given).record;
}

describe("the fact table", () => {
  test("lists every fact an agent may add, once, with a name and a home", () => {
    expect(FACT_TABLE.map((f) => f.key).sort()).toEqual([...FACT_KEYS].sort());
    for (const f of FACT_TABLE) {
      expect(FACT_NAMES[f.key]).toBe(f.words);
      expect(f.home.length).toBeGreaterThan(0);
      expect(f.writers.length).toBeGreaterThan(0);
    }
  });
  test("the team lead gathers the name, a decent description and people served first (the maintainer, 25 Dec 2026, F1.120)", () => {
    expect(factEntry("name").asked).toBe("journey");
    const record = newProjectRecord();
    const asks = asksFor(record, agentMap({ place: "free-site", record }));
    expect(asks.now.slice(0, 3).map((a) => [a.fact, a.asker])).toEqual([["name", "wellington"], ["does", "wellington"], ["population.served", "wellington"]]);
    // A word or two is not a description yet, so it is still asked; four words or more is one.
    const thin = addGivenFacts(record, "wellington", { does: "boreholes" }).record;
    expect(asksFor(thin, agentMap({ place: "free-site", record: thin })).now.map((a) => a.fact)).toContain("does");
    const decent = addGivenFacts(record, "wellington", { does: "Boreholes for three villages in Kenya" }).record;
    expect(asksFor(decent, agentMap({ place: "free-site", record: decent })).now.map((a) => a.fact)).not.toContain("does");
  });
  test("every agent's reads are listed", () => {
    expect(factsAgentReads("calvin")).toContain("country");
    expect(factsAgentReads("violet")).toContain("accessLevel");
  });
  test("a new project needs the three facts the type is worked out from, on the form beside the team lead; the type is never asked", () => {
    const record = newProjectRecord();
    const asks = asksFor(record, agentMap({ place: "free-site", record }));
    expect(asks.now.map((a) => [a.fact, a.asker]).slice(3)).toEqual([["waterSource", "wellington"], ["treatment", "wellington"], ["homeUse", "wellington"]]);
  });
  test("the source and the treatment follow only for a drinking-water type, and are the team lead's", () => {
    const water = made({ type: "C-19" });
    expect(asksFor(water, agentMap({ place: "free-site", record: water })).now.map((a) => a.fact)).toEqual(["name", "does", "population.served", "waterSource", "treatment"]);
    const other = made({ type: "C-12" });
    const asks = asksFor(other, agentMap({ place: "free-site", record: other })).now;
    expect(asks.map((a) => a.fact)).not.toContain("waterSource");
  });
  test("a fact no called agent needs is never asked", () => {
    const record = made({ type: "C-12" });
    const asks = asksFor(record, agentMap({ place: "free-site", record }));
    expect([...asks.now, ...asks.later].map((a) => a.fact)).not.toContain("treatment");
    expect([...asks.now, ...asks.later].map((a) => a.fact)).not.toContain("accessLevel");
  });
  test("Calvin asks the country once, and only when he is called and there is no pin", () => {
    const record = made({ type: "C-19", waterSource: "new", treatment: "central", technologyClass: "HWT" as never });
    expect(agentNeeds("calvin", record).map((n) => n.fact)).toContain("country");
    const pinned = addPinCountry(addGivenFacts(record, "bridget", { basin: PIN }).record);
    expect(isBlank(pinned, "country")).toBe(false);
    expect(asksFor(pinned, agentMap({ place: "free-site", record: pinned })).now.map((a) => a.fact)).not.toContain("country");
  });
});

describe("the country comes from the pin", () => {
  test("a pin with a location gives the country, and says where it came from", () => {
    const withPin = addGivenFacts(newProjectRecord(), "bridget", { basin: PIN }).record;
    expect(countryOfPin(withPin)).toBe("KEN");
    const out = addPinCountry(withPin);
    expect(out.place.country?.value).toBe("KEN");
    expect(out.place.country?.source.note).toBe(PIN_COUNTRY_NOTE);
    expect(out.revision).toBe((withPin.revision ?? 0) + 1);
  });
  test("no pin, no location, or open sea gives nothing", () => {
    expect(countryOfPin(newProjectRecord())).toBeNull();
    const noPoint = addGivenFacts(newProjectRecord(), "bridget", { basin: { ...PIN, point: undefined as never } }).record;
    expect(addPinCountry(noPoint)).toBe(noPoint);
  });
  test("a country the person gave stays theirs", () => {
    const record = addGivenFacts(addGivenFacts(newProjectRecord(), "calvin", { country: "UGA" }).record, "bridget", { basin: PIN }).record;
    expect(addPinCountry(record).place.country?.value).toBe("UGA");
  });
  test("a country worked out from an earlier pin follows a pin that moved", () => {
    const first = addPinCountry(addGivenFacts(newProjectRecord(), "bridget", { basin: PIN }).record);
    const moved = structuredClone(first);
    moved.place.basin!.value.point = { lat: 0.35, lng: 32.58 };
    expect(addPinCountry(moved).place.country?.value).toBe("UGA");
  });
});

describe("two writes meeting: the revision and the change list", () => {
  test("the revision goes up once for each write that changes a fact, and not for one that changes nothing", () => {
    const a = made({ type: "C-19", stage: "building" });
    expect(a.revision).toBe(1);
    const same = addGivenFacts(a, "wellington", { type: "C-19" });
    expect(same.record.revision).toBe(1);
    expect(addGivenFacts(a, "phoebe", { does: "A well" }).record.revision).toBe(2);
  });
  test("an agent never overwrites a person's fact: the offer is listed as kept", () => {
    const a = made({ stage: "building" });
    const r = addGivenFacts(a, "phoebe", { stage: "running" });
    expect(r.record.facts.stage?.value).toBe("building");
    expect(r.kept).toEqual(["stage"]);
    expect(r.added).toEqual([]);
  });
  test("the person changes their own fact in a tool: the later write stands, as the person's, and is no question asked", () => {
    const a = made({ type: "C-19", stage: "building" });
    const asked = a.agents.wellington?.questionsAsked ?? 0;
    const w = writeByPerson(a, "phoebe", { stage: "running" }, { via: "tool" });
    expect(w.record.facts.stage?.value).toBe("running");
    expect(w.record.facts.stage?.source).toEqual({ by: "person", note: "given in the tool" });
    expect(w.overwritten).toEqual(["stage"]);
    expect(w.record.revision).toBe((a.revision ?? 0) + 1);
    expect(w.record.agents.phoebe?.questionsAsked ?? 0).toBe(0);
    expect(a.agents.wellington?.questionsAsked ?? 0).toBe(asked);
  });
  test("a number that fails the check leaves the old value, and the revision where it was", () => {
    const a = addGivenFacts(newProjectRecord(), "calvin", { population: { served: 500, mode: "people" } }).record;
    const w = writeByPerson(a, "calvin", { population: { served: -5 } }, { via: "tool" });
    expect(w.record.facts.population?.value.served).toBe(500);
    expect(w.record.revision).toBe(a.revision);
  });
  test("a technology under today's rules is worked out, so a typed label cannot replace it", () => {
    const a = made({ type: "C-19", technology: { label: "Borehole" } });
    const w = writeByPerson(a, "phoebe", { technology: { label: "Community water supply" } }, { via: "tool" });
    expect(w.record.facts.technology?.label).toBe("Borehole");
    expect(w.workedOut).toEqual(["technology"]);
    expect(w.record.revision).toBe(a.revision);
  });
  test("the change list records what changed, who wrote it and where", () => {
    const a = made({ type: "C-19", stage: "building" });
    const w = writeByPerson(a, "phoebe", { stage: "running" }, { via: "tool" });
    const t = trackChanges(a, w.record, { via: "tool", agent: "phoebe" }, emptyChangeLog());
    expect(t.entries).toEqual([{ revision: w.record.revision, fact: "stage", before: "building", after: "running", by: "person", via: "tool", agent: "phoebe" }]);
    expect(changeSentence(t.entries[0]!)).toBe("the stage changed from building to running");
    expect(changeWords(t.entries)).toBe("the stage changed from building to running.");
    expect(changeWords([])).toBeNull();
    expect(changedSinceLines(t.log, a.revision ?? 0)).toEqual(["the stage changed from building to running (the person, in phoebe's tool)."]);
    expect(changesSince(t.log, w.record.revision!)).toEqual([]);
  });
  test("several facts in one write are one revision", () => {
    const a = emptyRecord();
    const b = addGivenFacts(a, "wellington", { type: "C-19", stage: "building", does: "A well" }).record;
    const t = trackChanges(a, b, { via: "chat", agent: "wellington" });
    expect(new Set(t.entries.map((e) => e.revision))).toEqual(new Set([1]));
    expect(t.entries.map((e) => e.fact).sort()).toEqual(["does", "stage", "type"]);
  });
  test("a stored list is read back as it came, and a bad entry is left out", () => {
    const a = made({ stage: "building" });
    const t = trackChanges(emptyRecord(), a, { via: "chat", agent: "wellington" });
    const stored = JSON.parse(JSON.stringify(t.log));
    expect(readChangeLog(stored)).toEqual(t.log);
    expect(readChangeLog({ entries: [{ revision: 1, fact: "nonsense", via: "chat" }, 7, null] }).entries).toEqual([]);
    expect(readChangeLog(undefined)).toEqual({ entries: [] });
  });
});

describe("she rules again, once, on her own", () => {
  const typed = (): ProjectRecord => {
    let r = made({ type: "C-19", waterSource: "new", treatment: "central", name: "A made-up project", does: "A made-up supply for the tests here", population: { served: 400, mode: "people" } });
    r = addGivenFacts(r, "wellington", { creditedUnderV1: false }).record;
    r.ruling = ruleOn(r);
    return r;
  };
  test("her ruling carries the revision she ruled at", () => {
    const r = typed();
    expect(r.ruling?.revision).toBe(r.revision);
    expect(rulingAgain(r)).toBeNull();
  });
  test("a fact her ruling reads, changed by the person, calls her once, and says what changed", () => {
    const r = typed();
    const w = writeByPerson(r, "phoebe", { type: "C-11" }, { via: "tool" });
    const log = trackChanges(r, w.record, { via: "tool", agent: "phoebe" }).log;
    const again = rulingAgain(w.record, log);
    expect(again?.facts).toEqual(["type"]);
    expect(changeWords(again!.changes)).toBe("the project type changed from C-19 to C-11.");
    const map = agentMap({ place: "free-site", record: w.record, changes: log });
    expect(map.rulingAgain).not.toBeNull();
    expect(map.agents.find((a) => a.agent === "phoebe")).toMatchObject({ called: true });
    expect(map.next).toEqual({ step: "call", agent: "phoebe" });
  });
  test("her own write never sets her off", () => {
    const r = typed();
    // Her check changes a fact she reads: a write by her check is left out of the list.
    const changed = structuredClone(r);
    changed.facts.stage = { value: "building", source: { by: "phoebe", note: "her check" } };
    changed.facts.technologyClass = { value: "HWT" as never, source: { by: "phoebe", note: "her check" } };
    changed.revision = (r.revision ?? 0) + 1;
    const log = { entries: [{ revision: changed.revision, fact: "technologyClass" as const, after: "HWT", by: "phoebe" as const, via: "her check" as const, agent: "phoebe" as const }] };
    expect(rulingAgain(changed, log)).toBeNull();
  });
  test("she rules once: the new ruling holds the facts as they stand", () => {
    const r = typed();
    const w = writeByPerson(r, "phoebe", { type: "C-11" }, { via: "tool" });
    const log = trackChanges(r, w.record, { via: "tool", agent: "phoebe" }).log;
    const ruled = structuredClone(w.record);
    ruled.ruling = ruleOn(ruled);
    expect(rulingAgain(ruled, log)).toBeNull();
  });
  test("a fact changed and changed back is no change", () => {
    const r = typed();
    const there = writeByPerson(r, "phoebe", { type: "C-11" }, { via: "tool" }).record;
    const back = writeByPerson(there, "phoebe", { type: "C-19" }, { via: "tool" }).record;
    expect(rulingAgain(back)).toBeNull();
  });
  test("with no ruling there is nothing to rule again", () => {
    expect(rulingAgain(made({ type: "C-19" }))).toBeNull();
  });
  test("it blocks nobody: the others carry on", () => {
    const r = typed();
    const saved = agentMap({ place: "paid-site", record: r, saved: true, crew: ["wellington", "phoebe", "bridget", "calvin", "violet"] });
    expect(saved.rulingAgain).toBeNull();
    const w = writeByPerson(r, "phoebe", { type: "C-11" }, { via: "tool" }).record;
    const map = agentMap({ place: "paid-site", record: w, saved: true });
    expect(map.agents.find((a) => a.agent === "phoebe")).toMatchObject({ called: true });
  });
  test("a ruling in a ticket loses its revision and is stamped on arrival", () => {
    const r = typed();
    expect(readRuling(JSON.parse(JSON.stringify(r.ruling)))?.revision).toBeUndefined();
  });
});

describe("the seal", () => {
  const record = (): ProjectRecord => {
    let r = made({ type: "C-19", waterSource: "new", treatment: "central", does: "A borehole with a pump", stage: "building", name: "Test well" });
    r = addGivenFacts(r, "wellington", { population: { served: 400, mode: "people", householdSize: 5 }, placeWords: "Near a made-up town", creditedUnderV1: false }).record;
    r = addPinCountry(addGivenFacts(r, "bridget", { basin: PIN }).record);
    r.eligibility = { wqba: { rows: { r1: { state: "fixable", because: "A test is missing.", routes: ["t1"] }, r2: { state: "met" } } } };
    r.ruling = ruleOn(r);
    return r;
  };
  test("one write and one read carry everything the carry-over test needs", () => {
    const sealed = writeSeal({ record: record(), sealedAt: "2026-12-05T10:00:00.000Z", packs: [{ key: "carbon", name: "Carbon", status: "complete", workedExample: false, answers: { fuel: "wood" } }], wantsHuman: true, humanNote: "  call me " });
    expect(sealed.shape).toBe(SEAL_SHAPE);
    const read = readSeal(JSON.parse(JSON.stringify(sealed)));
    if (!read.ok) throw new Error(read.why);
    const r = read.record;
    for (const key of FACT_KEYS) expect(factText(r, key), key).toBe(factText(record(), key));
    expect(r.place.country?.value).toBe("KEN");
    expect(r.facts.population?.value).toEqual({ served: 400, mode: "people", householdSize: 5 });
    expect(r.ruling?.pathways).toEqual(record().ruling?.pathways);
    expect(r.eligibility?.wqba?.rows.r1).toEqual({ state: "fixable", because: "A test is missing.", routes: ["t1"] });
    expect(read.packs).toEqual(sealed.packs);
    expect(read.wantsHuman).toBe(true);
    expect(read.humanNote).toBe("call me");
    expect(read.older).toBe(false);
    expect(read.ruling).toBe("carried");
  });
  test("the same input gives the same seal, and the person's facts keep the person as their source", () => {
    const a = writeSeal({ record: record(), sealedAt: "t" });
    expect(writeSeal({ record: record(), sealedAt: "t" })).toEqual(a);
    const read = readSeal(a);
    if (!read.ok) throw new Error(read.why);
    expect(read.record.facts.stage?.source).toEqual({ by: "person", note: "carried over from the screening" });
  });
  test("a pack carries answers as strings and never a figure", () => {
    const s = writeSeal({ record: record(), sealedAt: "t", packs: [{ key: "k", name: "n", status: "pending", workedExample: true, answers: { a: 5 as never, b: "ok", c: "x".repeat(500) } }] });
    expect(Object.keys(s.packs[0]!.answers)).toEqual(["b", "c"]);
    expect(s.packs[0]!.answers.c).toHaveLength(200);
  });
  test("a person who did not tick the box has no human note", () => {
    const s = writeSeal({ record: record(), sealedAt: "t", humanNote: "ignored" });
    expect(s.wantsHuman).toBeUndefined();
    expect(s.humanNote).toBeUndefined();
  });
  test("reads the older shape, with her ruling in the ticket and without it, and the country is left blank", () => {
    const old = (ticket: unknown) => ({
      shape: OLDER_SEAL_SHAPES[0],
      sealedAt: "2026-12-05T17:20:00.000Z",
      record: {
        does: { value: "A borehole", source: "typed" },
        type: { value: "C-19", source: "chat" },
        stage: { value: "building", source: "chat" },
        kind: { value: "water", source: "chat" },
        place: { value: "Near a made-up town", source: "typed" },
        name: { value: "Test well", source: "typed" },
        served: { value: "400", unit: "households", source: "typed" },
      },
      kindTicket: ticket,
      pin: { hybasId: 99, pfafId: 7, level: 4, stressLabel: "Low", subAreaKm2: 1200, stressDerived: true },
      worksheet: [{ number: 1, state: "not-yet", routeForward: "Test the water." }, { number: 2, state: "met" }],
      packs: [],
      wantsHuman: true,
      humanNote: "Please call",
    });
    const noRuling = readSeal(old({ waterSource: "new", treatment: "central", rules: 1 }));
    if (!noRuling.ok) throw new Error(noRuling.why);
    expect(noRuling.older).toBe(true);
    expect(noRuling.ruling).toBe("none");
    expect(noRuling.record.facts.waterSource?.value).toBe("new");
    expect(noRuling.record.facts.population?.value).toEqual({ served: 400, mode: "households" });
    expect(noRuling.record.place.basin?.value).toMatchObject({ id: 99, level: 4, areaKm2: 1200 });
    expect(noRuling.record.place.country).toBeUndefined();
    expect(noRuling.olderRows).toEqual([{ number: 1, state: "not-yet", routeForward: "Test the water." }, { number: 2, state: "met" }]);
    expect(noRuling.humanNote).toBe("Please call");
    const withRuling = readSeal(old({ waterSource: "new", treatment: "central", rules: 1, ruling: JSON.parse(JSON.stringify(record().ruling)) }));
    if (!withRuling.ok) throw new Error(withRuling.why);
    expect(withRuling.ruling).toBe("carried");
    expect(withRuling.record.ruling?.pathways).toBeDefined();
  });
  test("refuses what is not a seal, and never throws", () => {
    for (const v of [null, undefined, 5, "x", [], {}, { shape: "something else" }]) expect(readSeal(v).ok).toBe(false);
    expect(readSeal({ shape: SEAL_SHAPE })).toEqual({ ok: false, why: "no facts" });
  });
  test("a bad value of a known key refuses the whole seal, with why, and is never dropped and read on (the coach, 6 Dec)", () => {
    const s = writeSeal({ record: record(), sealedAt: "t" });
    const refuse = (change: (seal: any) => void, detail: string): void => {
      const bad = JSON.parse(JSON.stringify(s));
      change(bad);
      const read = readSeal(bad);
      expect(read).toMatchObject({ ok: false, why: "bad value" });
      if (!read.ok) expect(read.detail).toContain(detail);
    };
    refuse((x) => { x.facts.population.served = -1; }, "population");
    refuse((x) => { x.facts.type = "C-99"; }, "type");
    refuse((x) => { x.facts.population.served = "many"; }, "population.served");
    refuse((x) => { x.facts.population.mode = "crowds"; }, "population.mode");
    refuse((x) => { x.facts.technology = { label: 5 }; }, "technology");
    refuse((x) => { x.pin = { id: "nope" }; }, "pin");
    refuse((x) => { x.ticket.ruling = { version: 99 }; }, "ticket.ruling");
  });
  test("a crossing ruling carries no revision: the ticket holds the ruling without it, and the receiving record stamps its own", () => {
    const r = record();
    r.revision = 7;
    r.ruling = ruleOn(r);
    expect(r.ruling.revision).toBe(7);
    const seal = writeSeal({ record: r, sealedAt: "t" });
    expect(seal.ticket.ruling).not.toBeNull();
    expect("revision" in (seal.ticket.ruling as object)).toBe(false);
    expect(r.ruling.revision).toBe(7);
    const read = readSeal(JSON.parse(JSON.stringify(seal)));
    if (!read.ok) throw new Error(read.why);
    expect(read.ruling).toBe("carried");
    expect(read.record.ruling?.revision).toEqual(expect.any(Number));
  });
});

describe("a project made before the rules stays that way across a seal", () => {
  test("a seal with no rules number does not put the project under today's rules", () => {
    const old = emptyRecord();
    old.facts.technology = { label: "Community water supply", code: "CWS", source: { by: "site intake", note: "made up" } };
    old.place.country = { value: "LSO", source: { by: "site intake", note: "made up" } };
    expect(old.facts.rules).toBeUndefined();
    const read = readSeal(JSON.parse(JSON.stringify(writeSeal({ record: old, sealedAt: "t" }))));
    if (!read.ok) throw new Error(read.why);
    expect(read.record.facts.rules).toBeUndefined();
    expect(read.record.facts.technology?.code).toBe("CWS");
  });
});
