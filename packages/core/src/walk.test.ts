import { describe, expect, test } from "vitest";
import { agentMap } from "./agentMap";
import { addGivenFacts, newProjectRecord, type PathwayReading } from "./record";
import { readSeal, writeSeal } from "./seal";
import { countQuestions, differingFacts, runLobby, runWalk, sameFacts, type WalkScript } from "./walk";
import { withBasics } from "../test-helpers/basics";

const by = { by: "phoebe" as const, note: "her check" };
const likely = (): PathwayReading => ({ reading: "likely", reason: "A made-up reason.", wouldChange: "Nothing here.", source: by });

/** A made-up project: a borehole with a tap stand, new, with no treatment, for people at home. All of it is invented. */
const SCRIPT: WalkScript = {
  volunteered: { does: "A borehole and a tap stand for a made-up village", stage: "building", placeWords: "Near a made-up village" },
  answers: {
    name: { name: "A made-up village supply" },
    type: { type: "C-19" },
    technologyClass: { technologyClass: "HWT" as never },
    waterSource: { waterSource: "new" },
    treatment: { treatment: "none" },
    sourceSafe: { sourceSafe: true },
    country: { country: "KEN" },
    "population.served": { population: { served: 400, mode: "people" } },
    "population.mode": { population: { mode: "people" } },
    accessLevel: { accessLevel: "full" },
    withoutProjectM3PerYear: { withoutProjectM3PerYear: 0 },
    homeUse: { homeUse: "yes" },
    pumpPower: { pumpPower: "hand" },
    creditedUnderV1: { creditedUnderV1: false },
  },
  readings: { carbon: likely(), vwba: likely(), wqba: likely(), "wash-ba": { ...likely(), reading: "unlikely" } },
  pin: { id: 1234, level: 6, areaKm2: 800, stressLabel: "Low", point: { lat: -1.29, lng: 36.82 } },
};

describe("the journey test: a made-up project through every agent, on recorded answers", () => {
  const walk = runWalk(SCRIPT);
  test("it reaches the end, and every agent has its turn", () => {
    expect(walk.stuckOn).toBeNull();
    expect(walk.called).toEqual(expect.arrayContaining(["wellington", "phoebe", "bridget"]));
  });
  test("beside the form, the team lead gathers the record's basics (F1.120), then the three facts the type is worked out from", () => {
    expect(walk.asked[0]).toEqual({ agent: "wellington", fact: "name" });
    const lead = walk.asked.filter((a) => a.agent === "wellington").map((a) => a.fact);
    expect(lead).toEqual(["name", "population.served", "waterSource", "treatment", "homeUse"]);
  });
  test("no one is asked twice; a decent description said at the start is not asked again", () => {
    expect(walk.askedTwice).toEqual([]);
    expect(walk.asked.map((a) => a.fact)).not.toContain("does");
  });
  test("the country comes from the pin, so nobody asks it", () => {
    expect(walk.asked.map((a) => a.fact)).not.toContain("country");
    expect(walk.record.place.country?.value).toBe("KEN");
  });
  test("with no pin, the carbon agent asks the country once, when he needs it", () => {
    const { pin: _pin, ...noPin } = SCRIPT;
    const w = runWalk(noPin);
    expect(w.stuckOn).toBeNull();
    const country = w.asked.filter((a) => a.fact === "country");
    expect(country).toEqual([{ agent: "calvin", fact: "country" }]);
  });
  test("the count of questions on the whole journey, by agent, stays what it is", () => {
    expect(countQuestions(walk.asked)).toMatchInlineSnapshot(`
      {
        "calvin": 1,
        "violet": 2,
        "wellington": 5,
      }
    `);
    // People served is gathered with its unit now (F1.164), so Calvin no longer asks the unit.
    expect(walk.asked.length).toMatchInlineSnapshot(`8`);
  });
  test("nobody is asked the type: it is worked out from the answers (the console target of 12 Dec)", () => {
    expect(walk.asked.map((a) => a.fact)).not.toContain("type");
    expect(walk.record.facts.type?.value).toBeDefined();
  });
});

describe("the same numbers on both sites", () => {
  test("a screening sealed after her check and read on the paid site continues without asking anything twice", () => {
    // The free site runs as far as the partners step, then the person saves: the seal crosses.
    const free = runWalk({ ...SCRIPT, answers: { type: SCRIPT.answers.type!, waterSource: SCRIPT.answers.waterSource!, treatment: SCRIPT.answers.treatment! } });
    expect(free.stuckOn).not.toBeNull();
    const read = readSeal(JSON.parse(JSON.stringify(writeSeal({ record: free.record, sealedAt: "2026-12-05T10:00:00.000Z" }))));
    if (!read.ok) throw new Error(read.why);
    expect(differingFacts(free.record, read.record)).toEqual([]);
    const paid = runWalk(SCRIPT, { place: "paid-site", from: read.record, saved: true });
    expect(paid.stuckOn).toBeNull();
    const all = [...free.asked, ...paid.asked].map((a) => a.fact);
    expect(new Set(all).size).toBe(all.length);
  });
  test("both sites end on the same facts as one unbroken walk", () => {
    const whole = runWalk(SCRIPT);
    const free = runWalk({ ...SCRIPT, answers: { type: SCRIPT.answers.type!, waterSource: SCRIPT.answers.waterSource!, treatment: SCRIPT.answers.treatment! } });
    const read = readSeal(JSON.parse(JSON.stringify(writeSeal({ record: free.record, sealedAt: "t" }))));
    if (!read.ok) throw new Error(read.why);
    const paid = runWalk(SCRIPT, { place: "paid-site", from: read.record, saved: true });
    expect(differingFacts(whole.record, paid.record)).toEqual([]);
    expect(sameFacts(whole.record, paid.record)).toBe(true);
    expect(agentMap({ place: "paid-site", record: paid.record, saved: true }).next).toEqual(agentMap({ place: "paid-site", record: whole.record, saved: true }).next);
  });
  test("the walk starts from a new record when none is given", () => {
    expect(runWalk({ answers: {}, readings: {} }).asked).toEqual([]);
    expect(withBasics(newProjectRecord()).revision).toBeUndefined();
    expect(addGivenFacts(withBasics(newProjectRecord()), "wellington", {}).added).toEqual([]);
  });
});

describe("the lobby: open chat, no intake (the maintainer's ruling of 6 Dec 2026)", () => {
  /** What the live lobby asked before the ruling, in order (the findings of 6 Dec): new or repair, treated or not, at the pump or at home, stage, size, people or households, country. */
  const BEFORE = ["new or repair", "treated or not", "at the pump or at home", "stage", "size", "people or households", "country"];

  test("a visitor describes a project: no project question is asked, and the free screening or the sign-up is offered", () => {
    const lobby = runLobby({ does: "A borehole and a tap stand for a made-up village" });
    expect(BEFORE).toHaveLength(7);
    expect(lobby.asked).toEqual([]);
    expect(lobby.asked).toHaveLength(0);
    expect(lobby.step).toBe("answer questions");
    expect(lobby.offers).toEqual(["free screening", "sign-up"]);
  });
  test("what the visitor already said carries into the screening, and the screening does not ask it again", () => {
    const lobby = runLobby({ does: "A borehole and a tap stand for a made-up village", stage: "building", type: "C-19" });
    const screening = runWalk(SCRIPT, { from: lobby.carried });
    expect(screening.asked.map((a) => a.fact)).not.toContain("type");
    expect(screening.stuckOn).toBeNull();
  });
});
