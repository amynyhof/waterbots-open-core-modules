// Her saved ruling is the one source for pathways and method (the maintainer, 4 Dec). Every project and thing here is made up.
import { describe, expect, it } from "vitest";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { RULING_VERSION, addScreeningTicket, agentMap, readRuling, rulingFactsChanged, rulingInForce, rulingOf, ruleOn, screeningTicket } from "./agentMap";
import { trackChanges, type ChangeLog } from "./changes";
import { JourneyRail } from "./JourneyRail";
import { JOURNEY_WORDS } from "./consoleWords";
import { gatherBrings, loadedFor, railView } from "./journey";
import { emptyRecord, newProjectRecord, type PathwayReading, type ProjectRecord, type Reading } from "./record";

const by = { by: "person", note: "made up for a test" } as const;
const read = (reading: Reading): PathwayReading => ({ reading, reason: "made-up reason", wouldChange: "made-up change", source: { by: "phoebe", note: "made up for a test" } });

/** A made-up new project with a new source and treatment in the homes, read as likely on both. */
function readProject(): ProjectRecord {
  const r = newProjectRecord();
  r.facts.waterSource = { value: "new", source: by };
  r.facts.treatment = { value: "none", source: by };
  r.facts.technology = { label: "Community water supply", code: "CWS", source: by };
  r.place.country = { value: "XKX", source: by };
  r.pathways = { carbon: read("likely"), vwba: read("likely"), wqba: read("unlikely"), "wash-ba": read("unlikely") };
  return r;
}
const brings = gatherBrings({
  phoebe: { agent: "phoebe", brings: [{ id: "made-up-check", name: "A made-up check", kind: "tool", phase: "eligibility" }] },
  calvin: { agent: "calvin", brings: [
    { id: "made-up-calc", name: "A made-up calculator", kind: "tool", phase: "quantify", methods: ["carbon-v2.0"] },
    { id: "made-up-doc", name: "A made-up document", kind: "output", phase: "quantify", pathways: ["carbon"] },
  ] },
});

describe("the rule, run once", () => {
  it("rules each pathway from her readings, the facts the rule cites, and the method table; the same record, the same ruling", () => {
    const record = readProject();
    const ruling = ruleOn(record);
    expect(ruling.version).toBe(RULING_VERSION);
    expect(ruling.pathways.carbon).toMatchObject({ inPlay: true, because: "reading", methods: ["carbon-v2.0"] });
    expect(ruling.pathways.vwba).toMatchObject({ inPlay: true, because: "reading", methods: ["vwba-d3"] });
    expect(ruling.pathways.wqba).toMatchObject({ inPlay: false, methods: [] });
    expect(ruleOn(record)).toEqual(ruling);
  });
  it("keeps the facts she read, and the version of the rule", () => {
    const ruling = ruleOn(readProject());
    expect(ruling.factsRead).toMatchObject({ waterSource: "new", treatment: "none" });
    expect(ruling.factsRead).not.toHaveProperty("country");
  });
  it("a pathway she has no reading of follows the project fact the rule cites; a reading always wins over it", () => {
    const r = emptyRecord();
    r.facts.creditedUnderV1 = { value: true, source: by };
    expect(ruleOn(r).pathways.carbon).toMatchObject({ inPlay: true, because: "project facts", methods: ["carbon-v2.0", "carbon-v1.0", "carbon-transition"] });
    expect(ruleOn({ ...r, pathways: { carbon: read("unlikely") } }).pathways.carbon).toMatchObject({ inPlay: false, because: "reading", methods: [] });
  });
});

describe("a record with no ruling has no pathway and no method", () => {
  const record = readProject();
  it("the map puts nothing in play, with readings or without", () => {
    for (const place of ["free-site", "paid-site"] as const) {
      const map = agentMap({ place, record });
      expect(map.pathways.every((p) => !p.inPlay && p.methods.length === 0)).toBe(true);
    }
  });
  it("loadedFor loads only what names neither a pathway nor a method", () => {
    const loaded = loadedFor(record, brings, { door: "paid-site" });
    expect(loaded.standards).toEqual([]);
    expect(loaded.methods).toEqual([]);
    expect(loaded.workspace.map((b) => b.id)).toEqual(["made-up-check"]);
    expect(loaded.library).toEqual([]);
  });
  it("Quantify shows every live agent's tool ahead of its turn, with its agent's name; no shelf holds one (F4.26)", () => {
    const view = railView(record, "quantify", { brings, door: "free-site" });
    expect(view.ruled).toBe(false);
    const quantify = view.rail.find((p) => p.id === "quantify")!;
    expect(quantify.listed.items.length).toBeGreaterThan(0);
    expect(quantify.listed.items.every((i) => i.preview === true && i.kind === "tool")).toBe(true);
    expect(quantify.others.items).toEqual([]);
    expect(quantify.eligibilityFirst).toBe(false);
    const html = renderToStaticMarkup(<JourneyRail record={record} current="quantify" options={{ brings, door: "free-site" }} projectName="P" onHome={() => {}} onRecord={() => {}} onOpen={() => {}} />);
    expect(html).toContain('data-preview=""');
    expect(html).toContain("data-item-agent");
    expect(html).not.toContain(JOURNEY_WORDS.eligibilityFirst);
  });
  it("the paid site shows no tool ahead of its turn: an agent shows there only once it is called (F4.30)", () => {
    const view = railView(record, "quantify", { brings, door: "paid-site" });
    expect(view.rail.find((p) => p.id === "quantify")!.listed.items).toEqual([]);
    expect(view.rail.flatMap((p) => p.listed.items).some((i) => i.preview === true)).toBe(false);
    expect(railView(record, "quantify", { brings, door: "free-site" }).rail.find((p) => p.id === "quantify")!.listed.items.length).toBeGreaterThan(0);
  });
  it("with no tool to show, Quantify still says the eligibility check comes first, and one line opens her check", () => {
    const none = gatherBrings({});
    const view = railView(record, "quantify", { brings: none });
    expect(view.rail.find((p) => p.id === "quantify")!.eligibilityFirst).toBe(true);
    const html = renderToStaticMarkup(<JourneyRail record={record} current="quantify" options={{ brings: none }} projectName="P" onHome={() => {}} onRecord={() => {}} onOpen={() => {}} />);
    expect(html).toContain(JOURNEY_WORDS.eligibilityFirst);
  });
});

describe("with her ruling, everything reads it", () => {
  const record = { ...readProject(), ruling: ruleOn(readProject()) };
  it("the map, loadedFor and the rail give the ruling's pathways and methods", () => {
    expect(rulingOf(record)).toBe(record.ruling);
    expect(agentMap({ place: "paid-site", record }).pathways.find((p) => p.pathway === "carbon")).toMatchObject({ inPlay: true, methods: ["carbon-v2.0"] });
    const loaded = loadedFor(record, brings, { door: "paid-site" });
    expect(loaded.methods).toEqual(["carbon-v2.0", "vwba-d3"]);
    expect(loaded.workspace.map((b) => b.id).sort()).toEqual(["made-up-calc", "made-up-check"]);
    const view = railView(record, "quantify", { brings });
    expect(view.ruled).toBe(true);
    expect(view.rail.find((p) => p.id === "quantify")!.eligibilityFirst).toBe(false);
  });
  it("a ruling that says a pathway is out loads nothing for it, whatever the readings say now", () => {
    const out = { ...record, ruling: ruleOn({ ...readProject(), pathways: { carbon: read("unlikely") } }) };
    expect(loadedFor(out, brings, { door: "paid-site" }).workspace.map((b) => b.id)).toEqual(["made-up-check"]);
  });
});

describe("the facts changed since this ruling: a plain flag, and the ruling is kept", () => {
  it("is false with no ruling and right after one; true once a fact the rule reads changes", () => {
    const fresh = readProject();
    expect(rulingFactsChanged(fresh)).toBe(false);
    const ruled = { ...fresh, ruling: ruleOn(fresh) };
    expect(rulingFactsChanged(ruled)).toBe(false);
    const changed = structuredClone(ruled);
    changed.facts.treatment = { value: "central", source: by };
    expect(rulingFactsChanged(changed)).toBe(true);
    expect(agentMap({ place: "paid-site", record: changed }).rulingFactsChanged).toBe(true);
    expect(railView(changed, "quantify", { brings }).rulingFactsChanged).toBe(true);
    // The saved ruling is kept as it was, nothing worked out again; but while she is due to rule again, nothing reads it (6 Dec).
    expect(changed.ruling).toEqual(ruled.ruling);
    const waiting = agentMap({ place: "paid-site", record: changed });
    expect(waiting.pathways.every((p) => !p.inPlay && p.methods.length === 0)).toBe(true);
    expect(agentMap({ place: "paid-site", record: ruled }).pathways.some((p) => p.inPlay)).toBe(true);
  });
  it("a fact the rule does not read is no change", () => {
    const ruled = { ...readProject(), ruling: ruleOn(readProject()) };
    const same = structuredClone(ruled);
    same.facts.name = "A made-up name";
    expect(rulingFactsChanged(same)).toBe(false);
  });
});

describe("her ruling crosses with a screening, as it is", () => {
  const sent = { ...readProject(), ruling: ruleOn(readProject()) };
  const posted = (ticket: unknown) => JSON.parse(JSON.stringify(ticket)) as unknown;
  it("the receiving record gets the very ruling that was saved, and nothing rules again", () => {
    const ticket = posted(screeningTicket(sent));
    const arrived = addScreeningTicket(newProjectRecord(), ticket);
    expect(arrived.ruling).toBe("carried");
    expect(arrived.record.ruling).toEqual(sent.ruling);
    expect(rulingOf(arrived.record)).toEqual(rulingOf(sent));
  });
  it("what is carried is what was saved, even when the facts that came with it would rule differently", () => {
    const odd = { ...sent, ruling: { ...sent.ruling, pathways: { ...sent.ruling.pathways, wqba: { inPlay: true, because: "reading" as const, methods: [] } } } };
    const arrived = addScreeningTicket(newProjectRecord(), posted(screeningTicket(odd)));
    expect(arrived.record.ruling).toEqual(odd.ruling);
  });
  it("a screening made before her check ended carries no ruling, says so, and the project has none", () => {
    const early = { ...readProject() };
    expect(screeningTicket(early).ruling).toBeNull();
    const arrived = addScreeningTicket(newProjectRecord(), posted(screeningTicket(early)));
    expect(arrived.ruling).toBe("none");
    expect(arrived.record.ruling).toBeUndefined();
    expect(addScreeningTicket(newProjectRecord(), { rules: 1 }).ruling).toBe("none");
  });
  it("a ruling already on the record stays", () => {
    const own = { ...readProject(), ruling: ruleOn({ ...readProject(), pathways: { carbon: read("unlikely") } }) };
    const arrived = addScreeningTicket(own, posted(screeningTicket(sent)));
    expect(arrived.ruling).toBe("kept");
    expect(arrived.record.ruling).toEqual(own.ruling);
  });
  it("something that is not a ruling of this rule's version is not written", () => {
    expect(readRuling({ ...sent.ruling, version: 99 })).toBeNull();
    expect(readRuling({ ...sent.ruling, pathways: { ...sent.ruling.pathways, carbon: { inPlay: true, because: "reading", methods: ["made-up-method"] } } })).toBeNull();
    expect(readRuling({ ...sent.ruling, factsRead: { made_up: "x" } })).toBeNull();
    for (const bad of ["x", 5, [], { version: 1 }]) {
      const arrived = addScreeningTicket(newProjectRecord(), { ruling: bad });
      expect(arrived.ruling).toBe("unreadable");
      expect(arrived.record.ruling).toBeUndefined();
    }
  });
  it("the kind facts cross in the same call", () => {
    const arrived = addScreeningTicket(newProjectRecord(), posted(screeningTicket(sent)));
    expect(arrived.record.facts.waterSource?.value).toBe("new");
  });
});

describe("the rail takes the change list (the walk of 6 Dec, item 3)", () => {
  const ruled = { ...readProject(), ruling: ruleOn(readProject()) };
  const calcs = (r: ProjectRecord, changes?: ChangeLog) => loadedFor(r, brings, { door: "paid-site", ...(changes ? { changes } : {}) }).workspace.map((b) => b.id).sort();
  it("while she is due to rule again, the rail shows no calculator, as rulingInForce says", () => {
    const after = structuredClone(ruled);
    after.facts.treatment = { value: "central", source: by };
    const { record, log } = trackChanges(ruled, after, { via: "record page" });
    expect(rulingInForce(record, log)).toBeNull();
    expect(calcs(record, log)).toEqual(["made-up-check"]);
    const view = railView(record, "quantify", { brings, changes: log });
    expect(view.ruled).toBe(false);
    expect(view.methods).toEqual([]);
    // The calculators are back to being shown ahead of their turn, not assigned, until she rules again (F4.26).
    const quantify = view.rail.find((p) => p.id === "quantify")!;
    expect(quantify.listed.items.every((i) => i.preview === true)).toBe(true);
    expect(quantify.others.items).toEqual([]);
  });
  it("a change her own check wrote is no change: the ruling holds and its calculators show", () => {
    const after = structuredClone(ruled);
    after.facts.treatment = { value: "central", source: by };
    const { record, log } = trackChanges(ruled, after, { via: "her check", agent: "phoebe" });
    expect(rulingInForce(record, log)).toBe(record.ruling);
    expect(calcs(record, log)).toEqual(["made-up-calc", "made-up-check"]);
    expect(railView(record, "quantify", { brings, changes: log }).ruled).toBe(true);
  });
  it("with no change list the facts alone say it, as before", () => {
    const after = structuredClone(ruled);
    after.facts.treatment = { value: "central", source: by };
    expect(calcs(after)).toEqual(["made-up-check"]);
    expect(calcs(ruled)).toEqual(["made-up-calc", "made-up-check"]);
  });
});

describe("a pathway that reads more to learn is in play (the maintainer, 10 Dec; replaces the walk of 6 Dec, item 1)", () => {
  it("brings its calculator and its method; only unlikely keeps it out", () => {
    const r = readProject();
    r.pathways = { carbon: read("more to learn"), vwba: read("likely"), wqba: read("unlikely"), "wash-ba": read("unlikely") };
    const ruling = ruleOn(r);
    expect(ruling.pathways.carbon).toMatchObject({ inPlay: true, methods: ["carbon-v2.0"] });
    expect(ruling.pathways.vwba.inPlay).toBe(true);
    expect(ruling.pathways.wqba).toMatchObject({ inPlay: false, methods: [] });
    expect(loadedFor({ ...r, ruling }, brings, { door: "paid-site" }).workspace.map((b) => b.id)).toContain("made-up-calc");
    r.pathways = { ...r.pathways, carbon: read("unlikely") };
    const out = ruleOn(r);
    expect(out.pathways.carbon).toMatchObject({ inPlay: false, methods: [] });
    expect(loadedFor({ ...r, ruling: out }, brings, { door: "paid-site" }).workspace.map((b) => b.id)).not.toContain("made-up-calc");
  });
});

