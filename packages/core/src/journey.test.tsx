// The journey: the phases, what the packages bring, and the left rail (shared console page of 2 Dec; the new look of 3 Dec,
// rules 2, 4, 9 and 10). Every project and every thing brought here is made up.
import { describe, expect, it } from "vitest";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CONSOLE_STEPS, JOURNEY_WORDS } from "./consoleWords";
import { JourneyRail } from "./JourneyRail";
import {
  BringsError, ITEM_STATES, PHASES, firstItem, PROJECT_TABS, RECORD_ITEM, bringsProblems, gatherBrings, itemStateWords, loadedFor, openPhases, phaseOf, railView, shelfOf,
  type AgentBrings,
} from "./journey";
import { ruleOn } from "./agentMap";
import { AGENTS, emptyRecord, newProjectRecord, type PathwayReading, type ProjectRecord, type Reading } from "./record";
import type { StandardId } from "./standards";
import { withBasics } from "../test-helpers/basics";

const by = { by: "person", note: "made up for a test" } as const;
const phoebe = { by: "phoebe", note: "made up for a test" } as const;

/** A made-up project with the basic facts in, so Phoebe is called. */
function project(extra: Partial<ProjectRecord> = {}, technology: { label: string; code: "HWT" | "CWS" } = { label: "Household water treatment", code: "HWT" }): ProjectRecord {
  const r = withBasics(emptyRecord());
  r.facts.technology = { ...technology, source: by };
  r.place.country = { value: "XKX", source: by };
  const out = { ...r, ...extra };
  // A project her check has read is a project with her one saved ruling; one she has not read has none.
  return extra.ruling === undefined && extra.pathways !== undefined ? { ...out, ruling: ruleOn(out) } : out;
}
const read = (reading: Reading): PathwayReading => ({ reading, reason: `made-up reason for ${reading}`, wouldChange: `made-up change for ${reading}`, source: phoebe });
const readings = (named: Partial<Record<StandardId, Reading>>): ProjectRecord["pathways"] => ({
  carbon: read(named.carbon ?? "unlikely"),
  vwba: read(named.vwba ?? "unlikely"),
  wqba: read(named.wqba ?? "unlikely"),
  "wash-ba": read(named["wash-ba"] ?? "unlikely"),
});

/** What made-up packages declare. The real ones are each package's own `brings`, checked in that package. */
const declaredList: AgentBrings[] = [
  { agent: "phoebe", brings: [{ id: "made-up-check", name: "A made-up check", kind: "tool", phase: "eligibility" }] },
  {
    agent: "calvin",
    brings: [
      { id: "made-up-carbon-tool", name: "A made-up carbon tool", kind: "tool", phase: "quantify", pathways: ["carbon"] },
      { id: "made-up-carbon-output", name: "A made-up carbon output", kind: "output", phase: "quantify", pathways: ["carbon"] },
    ],
  },
  { agent: "violet", brings: [{ id: "made-up-water-tool", name: "A made-up water tool", kind: "tool", phase: "quantify", pathways: ["vwba"] }] },
  { agent: "bridget", brings: [{ id: "made-up-activity", name: "A made-up activity", kind: "activity", phase: "partners" }] },
];
const byAgent = Object.fromEntries(declaredList.map((d) => [d.agent, d])) as Record<AgentBrings["agent"], AgentBrings>;
const declared = gatherBrings(byAgent);

describe("the phases", () => {
  it("are the six steps, in order, numbered from 1", () => {
    expect(PHASES.map((p) => p.name)).toEqual([...CONSOLE_STEPS]);
    expect(PHASES.map((p) => p.number)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(phaseOf("plan").name).toBe("Plan");
  });
  it("the free site opens the first three; the paid site opens all six (B15)", () => {
    expect(openPhases("free-site")).toEqual(["eligibility", "partners", "quantify"]);
    expect(openPhases("paid-site")).toHaveLength(6);
  });
  it("the tabs are in the page's order, with the Library before the Workspace (B7)", () => {
    expect(PROJECT_TABS.map((t) => t.name)).toEqual(["Dispatches", "Library", "Workspace", "Map", "Revenue", "Reports"]);
  });
  it("the words are the maintainer's, one copy", () => {
    expect(JOURNEY_WORDS.home).toBe("Home");
    expect(JOURNEY_WORDS.projectRecord).toBe("Project record");
    expect(JOURNEY_WORDS.afterSignUp).toBe("After sign-up");
    expect(JOURNEY_WORDS.projectHome).toBe("Project home");
    expect(JOURNEY_WORDS.notOpenYet).toBe("coming soon");
    expect(JOURNEY_WORDS).not.toHaveProperty("youAreHere");
    expect(JOURNEY_WORDS.coming("Monty")).toBe("Monty, coming soon");
    expect(JOURNEY_WORDS).not.toHaveProperty("journeyTitle");
    expect(JOURNEY_WORDS).not.toHaveProperty("listLabel");
    expect(JOURNEY_WORDS.levels).toEqual({ home: "HOME", project: "PROJECT", manage: "MANAGE" });
  });
});

describe("item states are one open list (B14)", () => {
  it("start with the four, and each has its words; a state the list does not know shows as written", () => {
    expect(ITEM_STATES).toEqual(["not started", "in progress", "submitted", "archived"]);
    for (const s of ITEM_STATES) expect(itemStateWords(s)).not.toBe(s);
    expect(itemStateWords("under review")).toBe("under review");
  });
});

describe("what a package brings (rule 9)", () => {
  it("is sound when every thing has an id, a name, a real phase and kind, and no id repeats", () => {
    expect(bringsProblems(declaredList)).toEqual([]);
    expect(bringsProblems([{ agent: "wellington", brings: [] }])).toEqual([]);
  });
  it("refuses a thing with no name, a phase or kind that does not exist, a repeated id, and a seat that is not an agent", () => {
    const one = (b: Partial<AgentBrings["brings"][number]>): AgentBrings[] => [{ agent: "calvin", brings: [{ id: "x", name: "X", kind: "tool", phase: "plan", ...b }] }];
    expect(bringsProblems(one({ name: " " }))).toEqual(['calvin: "x" has no name.']);
    expect(bringsProblems(one({ phase: "launch" as never }))).toEqual(['calvin: "x" is in a phase that does not exist.']);
    expect(bringsProblems(one({ kind: "poster" as never }))).toEqual(['calvin: "x" has a kind that does not exist.']);
    expect(bringsProblems([...one({}), ...one({})])).toEqual(['calvin: "x" is declared twice.']);
    expect(bringsProblems([{ agent: "reggie" as never, brings: [] }])).toEqual(['"reggie" is not an agent.']);
  });
  it("core keeps no list of its own: with nothing declared, nothing is listed", () => {
    const v = railView(project({ pathways: readings({ carbon: "likely" }) }), "quantify");
    expect(v.rail.flatMap((p) => [...p.outputs.items, ...p.others.items])).toEqual([]);
    expect(v.agents).toEqual([]);
  });
});

describe("which agents load for a project, and what each brings (rule 9)", () => {
  it("a carbon project loads the carbon things; a water project the water thing; a project with no pathway in play, only what has no pathway", () => {
    const carbon = loadedFor(project({ pathways: readings({ carbon: "likely" }) }), declared);
    expect(carbon.standards).toEqual(["carbon"]);
    expect(carbon.library.map((b) => b.id)).toEqual(["made-up-carbon-output"]);
    expect(carbon.workspace.map((b) => b.id)).toEqual(["made-up-check", "made-up-activity", "made-up-carbon-tool"]);
    const water = loadedFor(project({ pathways: readings({ vwba: "likely" }) }), declared);
    expect(water.library).toEqual([]);
    expect(water.workspace.map((b) => b.id)).toEqual(["made-up-check", "made-up-activity", "made-up-water-tool"]);
    const none = loadedFor(project(), declared);
    expect(none.workspace.map((b) => b.id)).toEqual(["made-up-check", "made-up-activity"]);
  });
  it("an agent not live at the door brings nothing there", () => {
    const free = loadedFor(project({ pathways: readings({ carbon: "likely" }) }), declared, { door: "free-site" });
    expect(free.agents.map((a) => a.agent).every((a) => AGENTS.includes(a))).toBe(true);
    const commons = loadedFor(project(), declared, { door: "agent-commons" as never });
    expect(commons.agents.map((a) => a.agent)).not.toContain("bridget");
  });
  it("a thing named by a method shows only where that method applies", () => {
    const byMethod = gatherBrings({ calvin: { agent: "calvin", brings: [{ id: "made-up-method-tool", name: "A made-up tool", kind: "tool", phase: "quantify", methods: ["carbon-transition"] }] } });
    expect(loadedFor(project({ pathways: readings({ carbon: "likely" }) }), byMethod).workspace).toEqual([]);
    const withTransition = project({ pathways: readings({ carbon: "likely" }) });
    withTransition.facts.creditedUnderV1 = { value: true, source: by };
    // The fact changed after she ruled: her saved ruling stands, and nothing here rules again.
    expect(loadedFor(withTransition, byMethod).workspace).toEqual([]);
    withTransition.ruling = ruleOn(withTransition);
    expect(loadedFor(withTransition, byMethod).workspace.map((b) => b.id)).toEqual(["made-up-method-tool"]);
  });
});

describe("a declaration that does not match is refused with a clear error (the second attack, findings 2 and 4)", () => {
  const thing = { id: "made-up", name: "A made-up thing", kind: "tool", phase: "quantify" } as const;
  it.each([
    ["a list under the wrong agent's id", { calvin: { agent: "violet", brings: [thing] } }, 'The declaration under "calvin" says it is violet\'s.'],
    ["a key that is not an agent", { reggie: { agent: "calvin", brings: [thing] } }, '"reggie" is not an agent.'],
    ["a declaration that is not one", { calvin: {} }, 'The declaration under "calvin" is not a declaration.'],
    ["an unknown method", { calvin: { agent: "calvin", brings: [{ ...thing, methods: ["carbon-v9.9"] }] } }, 'names a method core does not know: "carbon-v9.9"'],
    ["a method another agent runs", { violet: { agent: "violet", brings: [{ ...thing, methods: ["carbon-v2.0"] }] } }, 'which calvin runs, not violet'],
    ["an unknown pathway", { calvin: { agent: "calvin", brings: [{ ...thing, pathways: ["made-up"] }] } }, 'names a pathway core does not know: "made-up"'],
    ["an unknown phase", { calvin: { agent: "calvin", brings: [{ ...thing, phase: "launch" }] } }, "is in a phase that does not exist"],
    ["an unknown kind", { calvin: { agent: "calvin", brings: [{ ...thing, kind: "poster" }] } }, "has a kind that does not exist"],
    ["the same id under two agents", { calvin: { agent: "calvin", brings: [thing] }, violet: { agent: "violet", brings: [thing] } }, '"made-up" is declared twice'],
  ])("%s", (_what, bad, message) => {
    expect(() => gatherBrings(bad as never)).toThrow(BringsError);
    expect(() => gatherBrings(bad as never)).toThrow(message);
  });
  it("a package the site meant to pass but forgot is refused when the site says what it expects", () => {
    expect(() => gatherBrings({ phoebe: byAgent.phoebe }, { expect: ["phoebe", "calvin"] })).toThrow("calvin's declaration was expected and is missing.");
    expect(gatherBrings({ phoebe: byAgent.phoebe }, { expect: ["phoebe"] })).toHaveLength(1);
  });
  it("a hand-made list is refused at run time, even past the types", () => {
    expect(() => loadedFor(project(), declaredList as never)).toThrow("did not come from gatherBrings");
    expect(() => railView(project(), "quantify", { brings: declaredList as never })).toThrow(BringsError);
  });
  it("the gathered list cannot be changed afterwards", () => {
    expect(() => (declared as unknown as AgentBrings[]).push({ agent: "calvin", brings: [] })).toThrow();
    expect(Object.isFrozen(declared[0])).toBe(true);
  });
});

describe("which things show on which project, case by case (the second attack, finding 4)", () => {
  const brings = (b: Partial<AgentBrings["brings"][number]>) => gatherBrings({ calvin: { agent: "calvin", brings: [{ id: "made-up", name: "A made-up thing", kind: "output", phase: "quantify", ...b }] } });
  const ids = (record: ProjectRecord, g: ReturnType<typeof gatherBrings>) => [...loadedFor(record, g).library, ...loadedFor(record, g).workspace].map((b) => b.id);
  const on = (...named: StandardId[]) => project({ pathways: readings(Object.fromEntries(named.map((n) => [n, "likely"])) as Partial<Record<StandardId, Reading>>) });
  it.each([
    ["only some of the named pathways are in play", { pathways: ["carbon", "vwba"] }, on("vwba"), ["made-up"]],
    ["none of the named pathways is in play", { pathways: ["carbon", "vwba"] }, on("wqba"), []],
    ["no pathway is in play at all", { pathways: ["carbon"] }, project(), []],
    ["a carbon output on a project with no carbon pathway", { pathways: ["carbon"] }, on("vwba"), []],
    ["a carbon output on a carbon project", { pathways: ["carbon"] }, on("carbon"), ["made-up"]],
    ["only some of the named methods apply", { methods: ["carbon-transition", "carbon-v2.0"] }, on("carbon"), ["made-up"]],
    ["none of the named methods applies", { methods: ["carbon-transition"] }, on("carbon"), []],
    ["a method and a pathway are both named and only the pathway holds", { methods: ["carbon-transition"], pathways: ["carbon"] }, on("carbon"), ["made-up"]],
    ["neither is named, so every project", {}, project(), ["made-up"]],
  ])("%s", (_what, named, record, expected) => {
    expect(ids(record, brings(named as never))).toEqual(expected);
  });
  it("a site that passes only some of the packages gets only their things", () => {
    const some = gatherBrings({ calvin: byAgent.calvin });
    const v = loadedFor(on("carbon", "vwba"), some);
    expect(v.agents.map((a) => a.agent)).toEqual(["calvin"]);
    expect([...v.library, ...v.workspace].map((b) => b.id).sort()).toEqual(["made-up-carbon-output", "made-up-carbon-tool"]);
  });
});

describe("railView (rules 4, 9 and 10)", () => {
  const carbon = () => project({ pathways: readings({ carbon: "likely" }) });
  it("lists all six phases, always, with one current phase", () => {
    for (const phase of ["eligibility", "plan", "communicate"] as const) {
      const v = railView(project(), phase, { declared } as never);
      expect(v.rail.map((p) => p.id)).toEqual(["eligibility", "partners", "quantify", "plan", "monitor", "communicate"]);
      expect(v.rail.filter((p) => p.current).map((p) => p.id)).toEqual([phase]);
    }
  });
  it("a later phase is pale and still has its things; an earlier one is not pale", () => {
    const v = railView(carbon(), "partners", { brings: declared });
    expect(v.rail.map((p) => p.later)).toEqual([false, false, true, true, true, true]);
    expect(v.rail.find((p) => p.id === "quantify")!.listed.items.map((i) => i.id)).toEqual(["made-up-carbon-tool", "made-up-carbon-output"]);
  });
  it("no phase is current on a screen with none: only a phase whose agent is still coming is pale", () => {
    const v = railView(carbon(), null, { brings: declared });
    expect(v.current).toBeNull();
    expect(v.rail.some((p) => p.current)).toBe(false);
    expect(v.rail.filter((p) => p.later).map((p) => p.id)).toEqual(v.rail.filter((p) => p.coming !== null).map((p) => p.id));
    expect(shelfOf(v, "library")).toEqual({ items: [], notOpenYet: true });
  });
  it("the rail is the same on every tab: every phase lists both its tools and its documents, tools first, each with its shelf", () => {
    const phase = (id: string) => railView(carbon(), "quantify", { brings: declared }).rail.find((p) => p.id === id)!;
    expect(phase("quantify").listed.items.map((i) => [i.id, i.shelf])).toEqual([["made-up-carbon-tool", "workspace"], ["made-up-carbon-output", "library"]]);
    expect(phase("eligibility").listed.items.map((i) => [i.id, i.shelf])).toEqual([["made-up-check", "workspace"]]);
    expect(phase("partners").listed.items.map((i) => [i.id, i.shelf])).toEqual([["made-up-activity", "workspace"]]);
    expect(phase("quantify").outputs.items).toHaveLength(1);
    expect(phase("quantify").others.items).toHaveLength(1);
  });
  it("a phase with nothing real in it says so, whatever the current phase is (no dead end)", () => {
    for (const current of ["eligibility", "partners", "quantify", "plan", "monitor", "communicate", null] as const) {
      const v = railView(carbon(), current, { brings: declared });
      for (const id of ["plan", "monitor", "communicate"]) expect(v.rail.find((p) => p.id === id)!.listed).toEqual({ items: [], notOpenYet: true });
      expect(v.rail.find((p) => p.id === "quantify")!.listed.notOpenYet).toBe(false);
    }
  });
  it("the Library and the Workspace are the same lists as the rail's (B8)", () => {
    const v = railView(carbon(), "quantify", { brings: declared });
    expect(shelfOf(v, "library")).toBe(v.rail[2]!.outputs);
    expect(shelfOf(v, "workspace")).toBe(v.rail[2]!.others);
  });
  it("a finished phase needs real things and every one submitted; an empty phase is never finished (rule 10)", () => {
    const done = project({ pathways: readings({ carbon: "likely" }), agents: { phoebe: { done: true } } });
    const v = railView(done, "quantify", { brings: declared });
    expect(v.rail.find((p) => p.id === "eligibility")!.finished).toBe(true);
    expect(v.rail.find((p) => p.id === "quantify")!.finished).toBe(false);
    expect(v.rail.find((p) => p.id === "plan")!.finished).toBe(false);
    const half = railView(done, "quantify", { brings: declared, states: { "made-up-carbon-output": "submitted" } });
    expect(half.rail.find((p) => p.id === "quantify")!.finished).toBe(false);
  });
  it("a phase's state is its own: more than one phase can be in progress (B6)", () => {
    const record = project({ pathways: readings({ carbon: "likely" }), agents: { phoebe: { done: true }, calvin: { inputs: {} } } });
    const v = railView(record, "partners", { brings: declared });
    expect(v.rail.find((p) => p.id === "eligibility")!.state).toBe("in-progress");
    expect(v.rail.find((p) => p.id === "quantify")!.state).toBe("due");
  });
  it("nothing is due before the basic facts are in; an agent the map calls makes its phase due (B6a)", () => {
    expect(railView(withBasics(emptyRecord()), "eligibility", { brings: declared }).rail[0]!.state).toBe("nothing-yet");
    const v = railView(project(), "eligibility", { brings: declared });
    expect(v.rail[0]!.state).toBe("due");
    expect(v.rail[0]!.stateWords).toBe("Items due");
  });
  it("a tool is not started, in progress or submitted, from the record", () => {
    const state = (record: ProjectRecord) => railView(record, "eligibility", { brings: declared }).rail[0]!.others.items[0]!.state;
    expect(state(project())).toBe("not started");
    expect(state(project({ eligibility: { "made-up-pack": { rows: { a: { state: "met" } } } } }))).toBe("in progress");
    expect(state(project({ pathways: readings({ carbon: "likely" }) }))).toBe("submitted");
    // A done mark alone, with no ruling behind it, is not finished (the attack on 125, finding 1).
    expect(state(project({ agents: { phoebe: { done: true } } }))).toBe("in progress");
  });
  it("marks the open item, and no other", () => {
    const v = railView(carbon(), "quantify", { brings: declared, openItem: "made-up-carbon-tool" });
    expect(v.rail.flatMap((p) => [...p.outputs.items, ...p.others.items]).filter((i) => i.open).map((i) => i.id)).toEqual(["made-up-carbon-tool"]);
  });
  it("the free site: a later phase cannot be current, and the three it does not open sit under one 'After sign-up' heading (B15; F4.25)", () => {
    const v = railView(project(), "monitor", { door: "free-site", brings: declared });
    expect(v.current).toBe("quantify");
    expect(v.rail.map((p) => p.afterSignUp)).toEqual([false, false, false, true, true, true]);
    expect(v.rail.map((p) => p.note)).toEqual([null, null, null, null, null, null]);
    expect(v.rail.map((p) => p.firstAfterSignUp)).toEqual([false, false, false, true, false, false]);
    expect(railView(project(), "quantify", { door: "paid-site" }).rail.some((p) => p.firstAfterSignUp)).toBe(false);
    expect(railView(project(), "quantify").recordWords).toBe("Project record");
  });
  it("on the paid site a later phase names the agent who is coming, from the crew list; no site types a name", () => {
    const v = railView(project(), "eligibility", { door: "paid-site" });
    expect(v.rail.map((p) => p.note)).toEqual([null, null, null, "Reggie, coming soon", "Monty, coming soon", "Audrey, coming soon"]);
    expect(v.rail.map((p) => p.later)).toEqual([false, true, true, true, true, true]);
  });
});

type Node = { type: unknown; props: Record<string, unknown> };
/** Expands the function components in a tree (the rail uses no hooks), so a test can find a control and press it. */
const internals = (React as unknown as Record<string, { H: unknown }>)["__CLIENT_INTERNALS_DO_NOT_USE_OR_WARN_USERS_THEY_CANNOT_UPGRADE"]!;
/** Runs a function with a hooks dispatcher that only holds the first value of each state and runs no effect, for a one-pass expansion. */
function withHooks<T>(run: () => T): T {
  const before = internals.H;
  internals.H = { useState: (v: unknown) => [typeof v === "function" ? (v as () => unknown)() : v, () => {}], useRef: (v: unknown) => ({ current: v }), useEffect: () => {} };
  try { return run(); } finally { internals.H = before; }
}
function expandAll(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(expandAll);
  if (node === null || typeof node !== "object" || !("type" in node)) return node;
  const n = node as Node;
  if (typeof n.type === "function") return expandAll(withHooks(() => (n.type as (p: unknown) => unknown)(n.props)));
  return { ...n, props: { ...n.props, children: expandAll(n.props["children"]) } };
}
function findAll(node: unknown, test: (n: Node) => boolean): Node[] {
  if (Array.isArray(node)) return node.flatMap((c) => findAll(c, test));
  if (node === null || typeof node !== "object" || !("type" in node)) return [];
  const n = node as Node;
  return [...(test(n) ? [n] : []), ...findAll(n.props["children"], test)];
}

describe("the left rail draws the view and returns the clicks (rules 2 and 4)", () => {
  const rail = (current: Parameters<typeof JourneyRail>[0]["current"], record = project({ pathways: readings({ carbon: "likely" }) }), options: Parameters<typeof JourneyRail>[0]["options"] = {}, openItem?: string) =>
    renderToStaticMarkup(
      <JourneyRail record={record} current={current} openItem={openItem} options={{ brings: declared, ...options }} projectName="A made-up project" onHome={() => {}} onRecord={() => {}} onOpen={() => {}} />,
    );
  it("has the head: the back link and the PROJECT tag, then the name once, then the record (rules 2 and 4)", () => {
    const html = rail("quantify");
    expect(html.indexOf("Home")).toBeLessThan(html.indexOf("PROJECT"));
    expect(html.indexOf("PROJECT")).toBeLessThan(html.indexOf("A made-up project"));
    expect(html.indexOf("A made-up project")).toBeLessThan(html.indexOf("Project record"));
    expect(html.indexOf("Project record")).toBeLessThan(html.indexOf('data-phase="eligibility"'));
    expect((html.match(/A made-up project/g) ?? []).length).toBe(1);
  });
  it("lists tools and documents together, on every tab, with no heading above the phases", () => {
    const html = rail("quantify");
    expect(html).not.toContain("Tools and documents");
    expect(html).not.toContain("Your journey, phase by phase");
    expect(html).toContain("A made-up carbon tool");
    expect(html).toContain("A made-up carbon output");
    expect(html.indexOf("A made-up carbon tool")).toBeLessThan(html.indexOf("A made-up carbon output"));
    for (const name of CONSOLE_STEPS) expect(html).toContain(name);
  });
  it("every phase is a numbered row in title case: no folds, no triangles, no criteria count", () => {
    for (const current of [null, "eligibility", "partners", "quantify", "plan", "communicate"] as const) {
      const html = rail(current);
      expect(html).not.toContain("<details");
      expect((html.match(/data-phase-row=""/g) ?? []).length).toBe(6);
      expect(html).not.toMatch(/criteria|data-chevron/);
    }
    expect(rail("quantify")).toMatch(/data-phase-number="[^"]*"[^>]*>1<\/span>Eligibility/);
  });
  it("each item says, for a screen reader, which shelf it opens in", () => {
    const html = rail("quantify");
    expect(html).toMatch(/data-item="made-up-carbon-tool"[^>]*data-shelf="workspace"/);
    expect(html).toMatch(/data-item="made-up-carbon-output"[^>]*data-shelf="library"/);
    expect(html).toContain("Opens in the Library");
    expect(html).toContain("Opens in the Workspace");
  });
  it("choosing an item gives the site its id and its shelf; a phase's name gives none; the record gives none", () => {
    const got: [string, string][] = [];
    let recordClicks = 0;
    const tree = expandAll(<JourneyRail record={project({ pathways: readings({ carbon: "likely" }) })} current="eligibility" options={{ brings: declared }} projectName="P" onHome={() => {}} onRecord={() => { recordClicks += 1; }} onOpen={(id, shelf) => got.push([id, shelf])} />);
    const buttons = findAll(tree, (n) => n.type === "button" && typeof n.props.onClick === "function");
    for (const b of buttons.filter((x) => x.props["data-record"] === undefined && x.props["data-back"] === undefined)) (b.props.onClick as () => void)();
    // Each thing opens by its own row; a phase's name folds its list and opens nothing (F4.29). The current phase's list is open, and the
    // list of the journey's next step (F4.36).
    expect(got[0]).toEqual(["made-up-check", "workspace"]);
    expect(got.every(([, shelf]) => shelf === "workspace" || shelf === "library")).toBe(true);
    for (const b of buttons.filter((x) => x.props["data-record"] !== undefined)) (b.props.onClick as () => void)();
    expect(recordClicks).toBe(1);
  });
  it("the phase of the journey's one next step is marked and its list starts open, whichever page is shown (F4.36)", () => {
    const record = project({ pathways: readings({ carbon: "likely" }) });
    const view = railView(record, null, { brings: declared });
    const next = view.rail.filter((p) => p.next);
    expect(next).toHaveLength(1);
    const html = renderToStaticMarkup(<JourneyRail record={record} current={null} options={{ brings: declared }} projectName="P" onHome={() => {}} onRecord={() => {}} onOpen={() => {}} />);
    expect(html).toMatch(new RegExp(`aria-label="${next[0]!.name}"[^>]*>\\s*<button[^>]*data-phase-row=""[^>]*aria-expanded="true"`));
  });
  it("a phase's name folds and unfolds its list; only the phase the person is on starts open (F4.29)", () => {
    const html = renderToStaticMarkup(<JourneyRail record={project({ pathways: readings({ carbon: "likely" }) })} current="partners" options={{ brings: declared }} projectName="P" onHome={() => {}} onRecord={() => {}} onOpen={() => {}} />);
    expect(html).toMatch(/aria-label="Eligibility"[^>]*>\s*<button[^>]*data-phase-row=""[^>]*aria-expanded="false"/);
    expect(html).toMatch(/aria-label="Partners"[^>]*>\s*<button[^>]*data-phase-row=""[^>]*aria-expanded="true"/);
    expect(html).toMatch(/aria-label="Quantify"[^>]*>\s*<button[^>]*data-phase-row=""[^>]*aria-expanded="false"/);
    expect(html).not.toContain('data-item="made-up-check"');
    expect(html).toContain('data-item="made-up-activity"');
    expect(html).not.toContain('data-item="made-up-carbon-tool"');
  });
  it("Project home is the first stop: it sits above the record with the team lead's face, and the record is nested under it with a dot (F4.27)", () => {
    const draw = (open: boolean, openItem?: string) => renderToStaticMarkup(
      <JourneyRail record={project()} current="eligibility" openItem={openItem} options={{ brings: declared }} projectName="P" onHome={() => {}} onRecord={() => {}}
        projectHome={{ onClick: () => {}, open, portrait: "made-up-face.png", name: "Made-up lead" }} onOpen={() => {}} />,
    );
    const there = draw(true);
    expect(there.indexOf("data-project-home")).toBeLessThan(there.indexOf("data-record"));
    expect(there).toMatch(/data-project-home=""[^>]*aria-current="true"/);
    expect(there).toContain('src="made-up-face.png"');
    expect(there).toContain(">Project home<");
    expect(there).toMatch(/data-record=""[^>]*data-nested=""/);
    expect(there).toMatch(/data-record=""[^>]*>\s*<span aria-hidden="true" data-dot=""/);
    expect(draw(false, RECORD_ITEM)).not.toMatch(/data-project-home=""[^>]*aria-current/);
    // A site that passes none draws the record as before, with no row above it.
    const plain = rail("eligibility");
    expect(plain).not.toContain("data-project-home");
    expect(plain).not.toContain("data-nested");
  });
  it("says no YOU ARE HERE anywhere; the current phase is marked for the site only", () => {
    const html = rail("plan");
    expect(html).not.toContain("YOU ARE HERE");
    expect(html).toMatch(/data-phase="plan"[^>]*data-current=""/);
    expect(html).not.toMatch(/data-phase="quantify"[^>]*data-current=""/);
  });
  it("every phase lists its things; a later one is pale and lists them too, so the person sees what is ahead (F4.26)", () => {
    const early = rail("eligibility");
    expect(early).toMatch(/data-phase="quantify"[^>]*data-later=""/);
    expect(early).toContain('data-item="made-up-check"');
    // A later phase's list is there, folded until the person opens it or gets there (F4.29).
    const quantify = railView(project(), "eligibility", { brings: declared, door: "free-site" }).rail.find((p) => p.id === "quantify")!;
    expect(quantify.listed.items.map((i) => i.id)).toContain("made-up-carbon-tool");
    expect(rail("quantify")).toContain('data-item="made-up-carbon-tool"');
  });
  it("draws no finished mark; one heading on the free site and one quiet note on a later phase of the paid site", () => {
    const done = project({ pathways: readings({ carbon: "likely" }), agents: { phoebe: { done: true } } });
    expect(rail("quantify", done)).not.toContain("data-finished-mark");
    const free = rail("eligibility", undefined, { door: "free-site" });
    expect((free.match(/data-after-sign-up-heading=""/g) ?? []).length).toBe(1);
    expect(free).toMatch(/data-after-sign-up-heading=""[^>]*>After sign-up<\/p><section aria-label="Plan"/);
    expect(free).not.toContain("data-note");
    expect(rail("eligibility", undefined, { door: "paid-site" })).not.toContain("data-after-sign-up-heading");
    expect(rail("eligibility", undefined, { door: "paid-site" })).toContain("Monty, coming soon");
  });
  it("a phase with nothing is never a dead end: it says coming soon only when the person opens it", () => {
    const html = rail("eligibility", undefined, { door: "free-site" });
    expect(html).not.toContain("data-not-open-yet");
    expect(html).not.toContain("YOU ARE HERE");
  });
  it("marks the open item with aria-current, and no second line of state under it", () => {
    const html = rail("quantify", undefined, {}, "made-up-carbon-tool");
    expect(html).toMatch(/data-item="made-up-carbon-tool"[^>]*data-open=""/);
    expect((html.match(/aria-current="true"/g) ?? []).length).toBe(1);
  });
  it("the project record is not a journey item, and is marked when it is open", () => {
    const html = rail("quantify", undefined, {}, RECORD_ITEM);
    expect(html).toMatch(/data-record=""[^>]*/);
    expect((html.match(/aria-current="true"/g) ?? []).length).toBe(1);
    expect(html).not.toContain('data-item="record"');
  });
  it("draws the foot where the site puts it, and never shows anything twice: each item once", () => {
    const html = renderToStaticMarkup(
      <JourneyRail record={project({ pathways: readings({ carbon: "likely" }) })} current="quantify" options={{ brings: declared }} projectName="P" onHome={() => {}} onRecord={() => {}} onOpen={() => {}} foot="made-up foot" />,
    );
    expect(html.indexOf("made-up foot")).toBeGreaterThan(html.indexOf('data-phase="communicate"'));
    expect((html.match(/data-item="made-up-carbon-tool"/g) ?? []).length).toBe(1);
    for (const id of ["made-up-check", "made-up-activity"]) expect((html.match(new RegExp(`data-item="${id}"`, "g")) ?? []).length).toBeLessThanOrEqual(1);
  });
  it("every control takes the tap size, and only the small spaced labels are under 14 pixels, at 12", () => {
    const html = rail("quantify");
    expect(html).toContain("min-height:var(--wb-tap, 44px)");
    for (const m of html.matchAll(/font-size:(\d+(?:\.\d+)?)px/g)) expect([12, ...Array.from({ length: 30 }, (_, i) => i + 14)]).toContain(Number(m[1]));
  });
});

describe("an item that does not apply to the project's pathways never shows, on any tab or in any phase", () => {
  const phases = ["eligibility", "partners", "quantify", "plan", "monitor", "communicate", null] as const;
  const carbonOnly = project({ pathways: readings({ carbon: "likely" }) });
  const waterOnly = project({ pathways: readings({ vwba: "likely" }) });
  const neither = project({ pathways: readings({}) });
  const both = project({ pathways: readings({ carbon: "likely", vwba: "likely" }) });
  const CARBON = ["made-up-carbon-tool", "made-up-carbon-output"];
  const WATER = ["made-up-water-tool"];
  const table: [string, ProjectRecord, string[], string[]][] = [
    ["a carbon-only project", carbonOnly, CARBON, WATER],
    ["a water-benefits-only project", waterOnly, WATER, CARBON],
    ["a project on neither", neither, [], [...CARBON, ...WATER]],
    ["a project on both", both, [...CARBON, ...WATER], []],
  ];
  it.each(table)("%s", (_name, record, shown, hidden) => {
    for (const current of phases) {
      const v = railView(record, current, { brings: declared });
      const listed = v.rail.flatMap((p) => p.listed.items.map((i) => i.id));
      const shelves = [...v.rail.flatMap((p) => [...p.outputs.items, ...p.others.items].map((i) => i.id))];
      for (const id of hidden) { expect(listed, `${id} in the rail at ${String(current)}`).not.toContain(id); expect(shelves).not.toContain(id); }
      for (const id of shown) expect(listed, `${id} at ${String(current)}`).toContain(id);
      const html = renderToStaticMarkup(<JourneyRail record={record} current={current} options={{ brings: declared }} projectName="P" onHome={() => {}} onRecord={() => {}} onOpen={() => {}} />);
      for (const id of hidden) expect(html).not.toContain(`data-item="${id}"`);
      for (const shelf of ["library", "workspace"] as const) for (const i of shelfOf(v, shelf).items) expect(hidden).not.toContain(i.id);
    }
  });
});

describe("opening a phase's first real item (firstItem)", () => {
  const record = project({ pathways: readings({ carbon: "likely" }) });
  const view = railView(record, "quantify", { brings: declared });
  it("is the current phase's first item, tools first", () => {
    const item = firstItem(view);
    expect(item).not.toBeNull();
    expect(item).toBe(view.rail.find((p) => p.id === "quantify")!.listed.items[0]);
  });
  it("takes a named phase, and a shelf", () => {
    expect(firstItem(view, { phase: "eligibility" })?.id).toBe("made-up-check");
    const library = firstItem(view, { phase: "quantify", shelf: "library" });
    expect(library?.shelf).toBe("library");
    expect(library?.id).toBe("made-up-carbon-output");
    expect(firstItem(view, { phase: "quantify", shelf: "workspace" })?.shelf).toBe("workspace");
  });
  it("is null for a phase with nothing real in it, and for a shelf that is empty", () => {
    expect(firstItem(view, { phase: "plan" })).toBeNull();
    expect(firstItem(view, { phase: "eligibility", shelf: "library" })).toBeNull();
  });
  it("with no phase current, is the first item of the first phase that has one", () => {
    const none = railView(record, null, { brings: declared });
    expect(none.current).toBeNull();
    expect(firstItem(none)).toBe(none.rail.find((p) => p.listed.items.length > 0)!.listed.items[0]);
  });
});

describe("the loading rule: what a record must hold for each thing to load", () => {
  // A calculator is declared by method; a document by pathway. Made-up declarations, as the real ones are each package's own.
  const brings = gatherBrings({
    calvin: { agent: "calvin", brings: [
      { id: "made-up-calc", name: "A made-up calculator", kind: "tool", phase: "quantify", methods: ["carbon-v2.0"] },
      { id: "made-up-doc", name: "A made-up document", kind: "output", phase: "quantify", pathways: ["carbon"] },
    ] },
    violet: { agent: "violet", brings: [{ id: "made-up-water-calc", name: "A made-up water calculator", kind: "tool", phase: "quantify", methods: ["vwba-d3"] }] },
  } as never);
  const by2 = { by: "person", note: "made up for a test" } as const;
  /** A record made today (the kind is worked out from the yes/no facts, never from the technology label), with facts set. */
  function made(facts: Record<string, string | boolean>): ProjectRecord {
    const r = withBasics(newProjectRecord());
    for (const [k, v] of Object.entries(facts)) (r.facts as Record<string, unknown>)[k] = { value: v, source: by2 };
    r.facts.technology = { label: "Community water supply", code: "CWS", source: by2 };
    r.place.country = { value: "XKX", source: by2 };
    r.pathways = readings({ carbon: "likely", vwba: "likely" });
    r.ruling = ruleOn(r);
    return r;
  }
  const idsOf = (r: ProjectRecord): string[] => loadedFor(r, brings, { door: "paid-site" }).agents.flatMap((a) => a.brings.map((b) => b.id));
  const table: [string, Record<string, string | boolean>, string[]][] = [
    // A blank fact does not keep a calculator out (the maintainer's ruling of 10 Dec, the walks of 11 Dec): while its method waits for a
    // fact, the calculator loads, and the blank fact shows blank on its page.
    ["both pathways set, technology only: both calculators load, waiting for the facts", {}, ["made-up-calc", "made-up-doc", "made-up-water-calc"]],
    ["a water source alone: both load, waiting for the treatment", { waterSource: "existing" }, ["made-up-calc", "made-up-doc", "made-up-water-calc"]],
    ["a treatment alone: both load, waiting for the source", { treatment: "none" }, ["made-up-calc", "made-up-doc", "made-up-water-calc"]],
    ["an existing source with no treatment: neither method is covered yet", { waterSource: "existing", treatment: "none" }, ["made-up-doc"]],
    ["a new source with no treatment: both calculators load", { waterSource: "new", treatment: "none" }, ["made-up-calc", "made-up-doc", "made-up-water-calc"]],
    ["an existing source with central treatment: the carbon calculator loads, and the water one waits for the source's safety", { waterSource: "existing", treatment: "central" }, ["made-up-calc", "made-up-doc", "made-up-water-calc"]],
    ["the same, the source said safe: the water method does not count it, and its calculator does not load", { waterSource: "existing", treatment: "central", sourceSafe: true }, ["made-up-calc", "made-up-doc"]],
    ["a new source with treatment in the homes: the water calculator loads, the carbon one does not", { waterSource: "new", treatment: "homes" }, ["made-up-doc", "made-up-water-calc"]],
  ];
  it.each(table)("%s", (_name, facts, expected) => {
    expect(idsOf(made(facts)).sort()).toEqual([...expected].sort());
  });
  it("an older record, made before the kinds were worked out, loads the calculators from its technology label", () => {
    const old = project({ pathways: readings({ carbon: "likely" }) });
    expect(idsOf(old)).toEqual(expect.arrayContaining(["made-up-calc", "made-up-doc"]));
  });
  it("a document declared by pathway loads as soon as the pathway is in play, with no method", () => {
    expect(idsOf(made({}))).toContain("made-up-doc");
  });
});

describe("the rail\x27s items look like something to click", () => {
  it("an item is gray with a gray dot, and the open one is dark with a blue dot", () => {
    const html = renderToStaticMarkup(<JourneyRail record={project({ pathways: readings({ carbon: "likely" }) })} current="quantify" openItem="made-up-carbon-tool" options={{ brings: declared }} projectName="P" onHome={() => {}} onRecord={() => {}} onOpen={() => {}} />);
    expect(html).not.toContain("data-chevron");
    expect(html).toMatch(/data-item="made-up-carbon-output"[^>]*><button[^>]*color:var\(--wb-quiet[\s\S]*?data-dot=""[^>]*background:#C3C8D6/);
    expect(html).toMatch(/data-item="made-up-carbon-tool"[^>]*><button[^>]*color:var\(--wb-ink[\s\S]*?data-dot=""[^>]*background:var\(--wb-blue/);
  });
});
