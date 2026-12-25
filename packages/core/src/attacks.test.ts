// The attacks on one record's core, each as a case: a bad seal, a border pin, the lobby, a stale ruling. Every project here is made up.
import { describe, expect, test } from "vitest";
import { PATHWAYS, agentMap, ruleOn } from "./agentMap";
import { trackChanges, writeByPerson } from "./changes";
import { addPinCountry, countryOfPin } from "./country";
import { BORDER_JITTER_DEGREES, BORDER_MARGIN_KM, countryAt } from "./countryBorders";
import { agentNeeds, asksFor } from "./facts";
import { addGivenFacts, emptyRecord, newProjectRecord, type Basin, type ProjectRecord } from "./record";
import { OLDER_SEAL_SHAPES, SEAL_LIMITS, SEAL_SHAPE, readSeal, writeSeal } from "./seal";
import { withBasics } from "../test-helpers/basics";

function made(given: Parameters<typeof addGivenFacts>[2]): ProjectRecord {
  return addGivenFacts(withBasics(newProjectRecord()), "wellington", given).record;
}

// ── 1. A seal is refused whole, never clipped ────────────────────────────────────────────────────────────────────

describe("a seal that is forged, too big or carries a key the shape does not know is refused whole", () => {
  const base = (): ProjectRecord => {
    let r = made({ type: "C-19", waterSource: "new", treatment: "central", does: "A borehole with a pump", stage: "building" });
    r = addGivenFacts(r, "wellington", { population: { served: 400, mode: "people" }, placeWords: "Near a made-up town", creditedUnderV1: false }).record;
    r.eligibility = { wqba: { rows: { r1: { state: "fixable", because: "A test is missing.", routes: ["t1"] }, r2: { state: "met" } } } };
    r.ruling = ruleOn(r);
    return r;
  };
  const seal = (): Record<string, any> =>
    JSON.parse(JSON.stringify(writeSeal({ record: base(), sealedAt: "t", packs: [{ key: "carbon", name: "Carbon", status: "complete", workedExample: false, answers: { fuel: "wood" } }], wantsHuman: true, humanNote: "call me" })));
  const refused = (value: unknown, why: string): void => {
    const read = readSeal(value);
    expect(read.ok).toBe(false);
    if (!read.ok) expect(read.why).toBe(why);
  };

  test("a seal the writer made is read, so the checks below catch only what the writer never makes", () => {
    expect(readSeal(seal()).ok).toBe(true);
  });
  test("a seal past the byte limit is refused, however well formed", () => {
    const s = seal();
    s.facts.does = "x".repeat(SEAL_LIMITS.bytes);
    refused(s, "too big");
  });
  test("a key the shape does not know is refused, at the top and at every depth", () => {
    const top = seal();
    top.signature = "forged";
    refused(top, "unknown key");
    const facts = seal();
    facts.facts.isAdmin = true;
    refused(facts, "unknown key");
    const pack = seal();
    pack.packs[0].extra = 1;
    refused(pack, "unknown key");
    const row = seal();
    row.eligibility.wqba.rows.r1.verdict = "met";
    refused(row, "unknown key");
    const sheet = seal();
    sheet.eligibility.wqba.note = "x";
    refused(sheet, "unknown key");
    const ruling = seal();
    ruling.ticket.ruling.pathways.carbon.score = 9;
    refused(ruling, "unknown key");
    const pin = seal();
    pin.pin = { id: 1, level: 6, areaKm2: 1, stressLabel: "Low", extra: true };
    refused(pin, "unknown key");
    const ticket = seal();
    ticket.ticket.admin = true;
    refused(ticket, "unknown key");
  });
  test("a key that would change an object's prototype is refused", () => {
    const s = seal();
    s.packs[0].answers = JSON.parse('{"__proto__": "x"}');
    refused(s, "unknown key");
    const t = seal();
    t.eligibility = JSON.parse('{"__proto__": {"rows": {}}}');
    refused(t, "unknown key");
  });
  test("every cap refuses the seal when it is passed, and none clips", () => {
    const over = (change: (s: Record<string, any>) => void): void => {
      const s = seal();
      change(s);
      refused(s, "over a limit");
    };
    over((s) => (s.packs = Array.from({ length: SEAL_LIMITS.packs + 1 }, () => s.packs[0])));
    over((s) => (s.packs[0].answers = Object.fromEntries(Array.from({ length: SEAL_LIMITS.answers + 1 }, (_, i) => [`a${i}`, "x"]))));
    over((s) => (s.packs[0].answers.fuel = "x".repeat(SEAL_LIMITS.answer + 1)));
    over((s) => (s.packs[0].answers["k".repeat(SEAL_LIMITS.label + 1)] = "x"));
    over((s) => (s.packs[0].name = "n".repeat(SEAL_LIMITS.label + 1)));
    over((s) => (s.packs[0].key = "n".repeat(SEAL_LIMITS.label + 1)));
    over((s) => (s.humanNote = "n".repeat(SEAL_LIMITS.humanNote + 1)));
    over((s) => (s.eligibility = Object.fromEntries(Array.from({ length: SEAL_LIMITS.sheets + 1 }, (_, i) => [`p${i}`, { rows: {} }]))));
    over((s) => (s.eligibility.wqba.rows = Object.fromEntries(Array.from({ length: SEAL_LIMITS.rows + 1 }, (_, i) => [`r${i}`, { state: "met" }]))));
    over((s) => (s.eligibility.wqba.rows.r1.because = "b".repeat(501)));
    over((s) => (s.eligibility.wqba.rows.r1.routes = Array.from({ length: SEAL_LIMITS.routes + 1 }, () => "t")));
    over((s) => (s.eligibility.wqba.rows.r1.routes = ["t".repeat(SEAL_LIMITS.route + 1)]));
    over((s) => (s.eligibility.wqba.sorts = Array.from({ length: SEAL_LIMITS.sorts + 1 }, () => "s")));
  });
  test("the older shape is read with the same refusals, until the v1 launch", () => {
    const old = (): Record<string, any> => ({
      shape: OLDER_SEAL_SHAPES[0],
      sealedAt: "t",
      record: { does: { value: "A borehole", source: "typed" }, type: { value: "C-19", source: "chat" } },
      kindTicket: { waterSource: "new", treatment: "central", rules: 1 },
      pin: { hybasId: 99, pfafId: 7, level: 4, stressLabel: "Low", subAreaKm2: 1200, stressDerived: true },
      worksheet: [{ number: 1, state: "not-yet", routeForward: "Test the water." }],
      packs: [],
    });
    expect(readSeal(old()).ok).toBe(true);
    const extra = old();
    extra.consent = true;
    refused(extra, "unknown key");
    const deep = old();
    deep.record.does.admin = 1;
    refused(deep, "unknown key");
    const big = old();
    big.worksheet[0].routeForward = "r".repeat(SEAL_LIMITS.routeForward + 1);
    refused(big, "over a limit");
    const rows = old();
    rows.worksheet = Array.from({ length: SEAL_LIMITS.worksheetRows + 1 }, (_, i) => ({ number: i, state: "met" }));
    refused(rows, "over a limit");
    const huge = old();
    huge.record.does.value = "x".repeat(SEAL_LIMITS.bytes);
    refused(huge, "too big");
  });
  test("a seal the writer makes always passes the reader, even from a record with more than the caps", () => {
    const r = base();
    r.eligibility = Object.fromEntries(Array.from({ length: SEAL_LIMITS.sheets + 5 }, (_, i) => [`p${i}`, { rows: Object.fromEntries(Array.from({ length: SEAL_LIMITS.rows + 5 }, (_, j) => [`r${j}`, { state: "met" as const }])) }]));
    const written = JSON.parse(JSON.stringify(writeSeal({ record: r, sealedAt: "t" })));
    expect(Object.keys(written.eligibility)).toHaveLength(SEAL_LIMITS.sheets);
    expect(readSeal(written).ok).toBe(true);
    expect(SEAL_SHAPE).toBe("waterbots-open-core/seal/1");
  });
});

// ── 2. A pin near a border gives no country, so the carbon agent asks ────────────────────────────────────────────

describe("a country is not worked out within sight of a border", () => {
  // Kenya and Uganda meet near Busia: in this data the line is at about 34.1 east at this latitude. All of these points are made up.
  const NEAR: [number, number] = [0.46, 34.1];
  const FAR_KEN: [number, number] = [0.46, 34.6];
  const pin = (lat: number, lng: number): Basin => ({ id: 1, level: 6, areaKm2: 800, stressLabel: "Low", point: { lat, lng } });

  test("the distance and the jitter are stated", () => {
    expect(BORDER_MARGIN_KM).toBe(10);
    expect(BORDER_JITTER_DEGREES).toBe(0.05);
  });
  test("a point a few kilometres from the line gives no country, from either side; one well inside still does", () => {
    expect(countryAt(NEAR[0], NEAR[1])).toBeNull();
    expect(countryAt(0.46, 34.05)).toBeNull();
    expect(countryAt(0.46, 34.15)).toBeNull();
    expect(countryAt(0.46, 33.85)).toBe("UGA");
    expect(countryAt(FAR_KEN[0], FAR_KEN[1])).toBe("KEN");
    expect(countryAt(-1.29, 36.82)).toBe("KEN");
  });
  test("a point on a coast with no other country near still gets its country", () => {
    expect(countryAt(-4.05, 39.67)).toBe("KEN"); // near Mombasa
  });
  test("the pin near a border leaves the country blank, and the carbon agent asks it once", () => {
    let r = made({ type: "C-19", waterSource: "new", treatment: "central" });
    r = addPinCountry(addGivenFacts(r, "bridget", { basin: pin(NEAR[0], NEAR[1]) }).record);
    expect(countryOfPin(r)).toBeNull();
    expect(r.place.country).toBeUndefined();
    expect(agentNeeds("calvin", r).map((n) => n.fact)).toContain("country");
    // Nothing worked it out, so it is still a blank fact the carbon agent needs, and he asks it once, when he is called.
    expect(agentNeeds("calvin", r).find((n) => n.fact === "country")).toBeDefined();
    // A pin well inside Kenya is worked out, and nobody asks.
    const inside = addPinCountry(addGivenFacts(made({ type: "C-19" }), "bridget", { basin: pin(FAR_KEN[0], FAR_KEN[1]) }).record);
    expect(inside.place.country?.value).toBe("KEN");
  });
});

// ── 3. The lobby asks nothing ────────────────────────────────────────────────────────────────────────────────────

describe("the lobby asks nothing", () => {
  test("the map in the lobby returns zero asks and no next agent, however blank the record", () => {
    for (const record of [withBasics(emptyRecord()), withBasics(newProjectRecord()), made({ does: "A made-up borehole", stage: "paper" })]) {
      const map = agentMap({ place: "lobby-chat", record });
      expect(map.next.step).toBe("answer questions");
      expect(map.agents.filter((a) => a.called).map((a) => a.agent)).toEqual(["wellington"]);
      const asks = asksFor(record, map);
      expect(asks).toEqual({ now: [], later: [] });
    }
  });
  test("a needs list passed in does not make the lobby ask either", () => {
    const record = withBasics(newProjectRecord());
    const asks = asksFor(record, agentMap({ place: "lobby-chat" }), { wellington: agentNeeds("wellington", record), calvin: agentNeeds("calvin", record) });
    expect(asks.now).toEqual([]);
    expect(asks.later).toEqual([]);
  });
});

// ── 4. No work on a stale ruling ─────────────────────────────────────────────────────────────────────────────────

describe("a fact change leaves the pathways unknown until she rules again", () => {
  const ruled = (): ProjectRecord => {
    let r = made({ type: "C-19", waterSource: "new", treatment: "central" });
    r = addGivenFacts(r, "wellington", { creditedUnderV1: false }).record;
    r.ruling = ruleOn(r);
    r.agents.phoebe = { done: true } as never;
    return r;
  };
  test("before the change the ruling's pathways are in play", () => {
    const map = agentMap({ place: "free-site", record: ruled() });
    expect(map.pathways.some((p) => p.inPlay)).toBe(true);
  });
  test("after the change no pathway is in play, no method is read, and she is next", () => {
    const r = ruled();
    const w = writeByPerson(r, "phoebe", { type: "C-11" }, { via: "tool" });
    const log = trackChanges(r, w.record, { via: "tool", agent: "phoebe" }).log;
    const map = agentMap({ place: "free-site", record: w.record, changes: log });
    expect(map.rulingAgain).not.toBeNull();
    expect(map.pathways.every((p) => !p.inPlay && p.methods.length === 0 && p.noMethod === undefined)).toBe(true);
    expect(map.next).toEqual({ step: "call", agent: "phoebe" });
    expect(map.agents.filter((a) => a.called).map((a) => a.agent)).toEqual(["wellington", "phoebe"]);
    expect(map.next.step).not.toBe("point to the WaterBots team");
  });
  test("the saved ruling is not changed, and once she rules again the pathways are back", () => {
    const r = ruled();
    const w = writeByPerson(r, "phoebe", { type: "C-11" }, { via: "tool" });
    expect(w.record.ruling).toEqual(r.ruling);
    const again = structuredClone(w.record);
    again.ruling = ruleOn(again);
    expect(agentMap({ place: "free-site", record: again }).rulingAgain).toBeNull();
    expect(agentMap({ place: "free-site", record: again }).pathways.map((p) => p.inPlay)).toEqual(PATHWAYS.map((p) => again.ruling!.pathways[p].inPlay));
  });
  test("her own write never sets her off, so nothing is held back for it", () => {
    const r = ruled();
    const changed = structuredClone(r);
    changed.facts.technologyClass = { value: "HWT" as never, source: { by: "phoebe", note: "her check" } };
    changed.revision = (r.revision ?? 0) + 1;
    const log = { entries: [{ revision: changed.revision, fact: "technologyClass" as const, after: "HWT", by: "phoebe" as const, via: "her check" as const, agent: "phoebe" as const }] };
    const map = agentMap({ place: "free-site", record: changed, changes: log });
    expect(map.rulingAgain).toBeNull();
    expect(map.pathways.some((p) => p.inPlay)).toBe(true);
  });
});
