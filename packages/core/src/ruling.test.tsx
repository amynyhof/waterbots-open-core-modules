// Her saved ruling is the one source for pathways and method (the maintainer, 4 Dec). Every project and thing here is made up.
import { describe, expect, it } from "vitest";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import fs from "node:fs";
import path from "node:path";
import { RULING_VERSION, agentMap, rulingFactsChanged, rulingOf, ruleOn } from "./agentMap";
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
  it("Quantify says the eligibility check comes first, and one line opens her check", () => {
    const view = railView(record, "quantify", { brings });
    expect(view.ruled).toBe(false);
    expect(view.rail.find((p) => p.id === "quantify")!.eligibilityFirst).toBe(true);
    const opened: [string, string][] = [];
    const html = renderToStaticMarkup(<JourneyRail record={record} current="quantify" options={{ brings }} projectName="P" onHome={() => {}} onRecord={() => {}} onOpen={(id, shelf) => opened.push([id, shelf])} />);
    expect(html).toContain(JOURNEY_WORDS.eligibilityFirst);
    expect(html).toContain(JOURNEY_WORDS.openEligibility);
    expect(html).not.toMatch(/data-phase="quantify"[\s\S]*?coming soon[\s\S]*?data-phase="plan"/);
    expect(opened).toEqual([]);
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
    // Kept as it was: the same pathways and methods, nothing worked out again.
    expect(changed.ruling).toEqual(ruled.ruling);
    expect(agentMap({ place: "paid-site", record: changed }).pathways).toEqual(agentMap({ place: "paid-site", record: ruled }).pathways);
  });
  it("a fact the rule does not read is no change", () => {
    const ruled = { ...readProject(), ruling: ruleOn(readProject()) };
    const same = structuredClone(ruled);
    same.facts.name = "A made-up name";
    expect(rulingFactsChanged(same)).toBe(false);
  });
});

describe("only her check computes a pathway or a method", () => {
  const packages = path.resolve(__dirname, "..", "..");
  const sources = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) return e.name === "node_modules" || e.name === "dist" ? [] : sources(p);
      return /\.(ts|tsx)$/.test(e.name) && !/\.test\./.test(e.name) ? [p] : [];
    });
  const all = fs.readdirSync(packages).flatMap((pkg) => (fs.existsSync(path.join(packages, pkg, "src")) ? sources(path.join(packages, pkg, "src")) : []));
  const rel = (f: string) => path.relative(packages, f).replace(/\\/g, "/");
  const callers = (word: RegExp) => all.filter((f) => word.test(fs.readFileSync(f, "utf8"))).map(rel).sort();

  it("the rule is called by her package and by nothing else", () => {
    expect(callers(/\bruleOn\(/)).toEqual(["core/src/agentMap.ts", "phoebe/src/reading.ts"]);
  });
  it("the method table's own functions are not exported and are used only inside the map's file", () => {
    for (const name of ["methodsFor", "noMethodFor", "FACT_RULES"]) {
      expect(callers(new RegExp(`\\b${name}\\b`)), name).toEqual(["core/src/agentMap.ts"]);
      expect(fs.readFileSync(path.join(packages, "core/src/agentMap.ts"), "utf8")).not.toMatch(new RegExp(`export (function|const) ${name}\\b`));
    }
    expect(callers(/\.counts\??\.?\(/), "a method's own test of a project").toEqual(["core/src/agentMap.ts"]);
  });
  it("the rail and the loading read the saved ruling: they do not read a reading to decide what is in play", () => {
    const journey = fs.readFileSync(path.join(packages, "core/src/journey.ts"), "utf8");
    expect(journey).not.toMatch(/\.reading\b/);
    expect(journey).not.toMatch(/FACT_RULES|methodsFor|noMethodFor/);
  });
});
