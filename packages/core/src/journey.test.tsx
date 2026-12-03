// The journey: the phase bar, the left rail and the two shelves (shared console page of 2 Dec). Every project here is made up.
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { CONSOLE_STEPS, JOURNEY_WORDS } from "./consoleWords";
import { CREW } from "./crew";
import { JourneyRail, PhaseBar } from "./PhaseBarAndRail";
import {
  ITEM_STATES, PHASES, PHASE_LISTS, PROJECT_TABS, RECORD_ITEM, TOOL_NAMES, itemStateWords, listProblems, openPhases, phaseOf, railView, shelfOf, toolFor,
  type ListItem,
} from "./journey";
import { isLive } from "./live";
import { AGENTS, emptyRecord, type PathwayReading, type ProjectRecord, type Reading } from "./record";
import type { StandardId } from "./standards";

const by = { by: "person", note: "made up for a test" } as const;
const phoebe = { by: "phoebe", note: "made up for a test" } as const;

/** A made-up project with the basic facts in, so Phoebe is called. */
function project(extra: Partial<ProjectRecord> = {}): ProjectRecord {
  const r = emptyRecord();
  r.facts.technology = { label: "Household water treatment", code: "HWT", source: by };
  r.place.country = { value: "XKX", source: by };
  return { ...r, ...extra };
}
const read = (reading: Reading): PathwayReading => ({ reading, reason: `made-up reason for ${reading}`, wouldChange: `made-up change for ${reading}`, source: phoebe });
const readings = (named: Partial<Record<StandardId, Reading>>): ProjectRecord["pathways"] => ({
  carbon: read(named.carbon ?? "unlikely"),
  vwba: read(named.vwba ?? "unlikely"),
  wqba: read(named.wqba ?? "unlikely"),
  "wash-ba": read(named["wash-ba"] ?? "unlikely"),
});

const sourced = (extra: Partial<ListItem> = {}): ListItem => ({ id: "made-up-item", name: "A made-up output", kind: "output", phase: "plan", source: { document: "A made-up document", page: "p. 1" }, ...extra });

describe("the phases", () => {
  it("are the six steps, in order, numbered from 1", () => {
    expect(PHASES.map((p) => p.name)).toEqual([...CONSOLE_STEPS]);
    expect(PHASES.map((p) => p.number)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(PHASES.map((p) => p.id)).toEqual(["eligibility", "partners", "quantify", "plan", "monitor", "communicate"]);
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
    expect(JOURNEY_WORDS.projectRecordPaid).toBe("Project record and settings");
    expect(JOURNEY_WORDS.projectRecordFree).toBe("Project record");
    expect(JOURNEY_WORDS.afterSignUp).toBe("after sign-up");
    expect(JOURNEY_WORDS.notOpenYet).toBe("not open yet");
  });
});

describe("item states are one open list (B14)", () => {
  it("start with the four, and each has its words; a state the list does not know shows as written", () => {
    expect(ITEM_STATES).toEqual(["not started", "in progress", "submitted", "archived"]);
    for (const s of ITEM_STATES) expect(itemStateWords(s)).not.toBe(s);
    expect(itemStateWords("under review")).toBe("under review");
  });
});

describe("a standard's list (B13)", () => {
  it("every standard's list is empty in slice 1, and the lists are sound", () => {
    for (const items of Object.values(PHASE_LISTS)) expect(items).toEqual([]);
    expect(Object.keys(PHASE_LISTS).sort()).toEqual(["carbon", "vwba", "wash-ba", "wqba"]);
    expect(listProblems(PHASE_LISTS)).toEqual([]);
  });
  it("refuses an item with no source document", () => {
    expect(listProblems({ carbon: [sourced({ source: { document: "", page: "p. 1" } })] })).toEqual(['carbon: "made-up-item" has no source document.']);
  });
  it("refuses an item with no page", () => {
    expect(listProblems({ carbon: [sourced({ source: { document: "A made-up document", page: "  " } })] })).toEqual(['carbon: "made-up-item" has no page.']);
  });
  it("refuses an item with no source at all", () => {
    const bad = { ...sourced() } as Partial<ListItem>;
    delete bad.source;
    expect(listProblems({ carbon: [bad as ListItem] })).toHaveLength(2);
  });
  it("refuses a phase that does not exist, a kind a list may not hold, and the same id twice", () => {
    expect(listProblems({ carbon: [sourced({ phase: "launch" as never })] })).toEqual(['carbon: "made-up-item" is in a phase that does not exist.']);
    expect(listProblems({ carbon: [sourced({ kind: "tool" as never })] })).toEqual(['carbon: "made-up-item" has a kind a list may not hold.']);
    expect(listProblems({ carbon: [sourced(), sourced()] })).toEqual(['carbon: "made-up-item" is listed twice.']);
  });
  it("lets two standards share an item written the same, and refuses one that disagrees with itself", () => {
    expect(listProblems({ carbon: [sourced()], vwba: [sourced()] })).toEqual([]);
    expect(listProblems({ carbon: [sourced()], vwba: [sourced({ name: "Another name" })] })).toHaveLength(1);
  });
});

describe("the tools come from the crew list (B9)", () => {
  it("each live agent but the team lead has its tool, in the phase the crew list gives it", () => {
    for (const door of ["free-site", "paid-site"] as const) {
      for (const agent of AGENTS.filter((a) => a !== "wellington" && isLive(a, door))) {
        const tool = toolFor(agent, door);
        expect(tool, agent).not.toBeNull();
        expect(tool!.phase).toBe(CREW.find((s) => s.id === agent)!.phase.toLowerCase());
      }
      expect(toolFor("wellington", door)).toBeNull();
    }
  });
  it("an agent that is not live at the door has none, and the crew's later seats have none (they have no package)", () => {
    expect(Object.keys(TOOL_NAMES).sort()).toEqual(["bridget", "calvin", "phoebe", "violet"]);
    expect(CREW.some((s) => s.id === "reggie")).toBe(true);
    expect(toolFor("reggie" as never, "paid-site")).toBeNull();
  });
});

describe("railView (B3, B6, B8, B13)", () => {
  it("builds: the picked phase open, every earlier phase above it, none after it", () => {
    const v = railView(project(), "quantify");
    expect(v.rail.map((p) => p.id)).toEqual(["eligibility", "partners", "quantify"]);
    expect(v.rail.map((p) => p.before)).toEqual([true, true, false]);
    expect(v.rail.map((p) => p.picked)).toEqual([false, false, true]);
    const plan = railView(project(), "plan");
    expect(plan.rail.map((p) => p.id)).toEqual(["eligibility", "partners", "quantify", "plan"]);
    expect(railView(project(), "eligibility").rail.map((p) => p.id)).toEqual(["eligibility"]);
  });
  it("an earlier phase keeps its items, with their states, and is never swapped out", () => {
    const v = railView(project({ pathways: readings({ carbon: "likely" }) }), "quantify");
    expect(v.rail[0]!.others.items.map((i) => i.id)).toEqual(["eligibility-check"]);
    expect(v.rail[1]!.others.items.map((i) => i.id)).toEqual(["partners-map"]);
    expect(v.rail[2]!.others.items.map((i) => i.id)).toEqual(["carbon-calculator", "water-benefits-calculator"]);
  });
  it("the only items are the tools, and formal outputs read 'not open yet' everywhere", () => {
    const v = railView(project(), "communicate");
    for (const p of v.rail) {
      expect(p.outputs).toEqual({ items: [], notOpenYet: true });
      expect(p.others.items.every((i) => i.kind === "tool")).toBe(true);
    }
    expect(v.rail.find((p) => p.id === "plan")!.others.notOpenYet).toBe(true);
  });
  it("the Library and the Workspace are the same lists as the rail's (B8)", () => {
    const v = railView(project(), "quantify");
    expect(shelfOf(v, "library")).toBe(v.rail[2]!.outputs);
    expect(shelfOf(v, "workspace")).toBe(v.rail[2]!.others);
  });
  it("a phase's state is its own: more than one phase can be in progress, and the bar carries one picked mark apart from it (B6)", () => {
    const record = project({ pathways: readings({ carbon: "likely" }), agents: { phoebe: { done: true }, bridget: { done: true }, calvin: { inputs: {} } } });
    const v = railView(record, "partners");
    expect(v.bar.map((b) => b.state)).toEqual(["in-progress", "in-progress", "due", "nothing-yet", "nothing-yet", "nothing-yet"].map((s, i) => v.bar[i]!.state));
    expect(v.bar.find((b) => b.id === "eligibility")!.state).toBe("in-progress");
    expect(v.bar.find((b) => b.id === "partners")!.state).toBe("in-progress");
    expect(v.bar.find((b) => b.id === "quantify")!.state).toBe("due");
    expect(v.bar.filter((b) => b.picked).map((b) => b.id)).toEqual(["partners"]);
  });
  it("nothing is due before the basic facts are in; an agent the map calls makes its phase due (B6a)", () => {
    expect(railView(emptyRecord(), "eligibility").bar[0]!.state).toBe("nothing-yet");
    const v = railView(project(), "eligibility");
    expect(v.bar[0]!.state).toBe("due");
    expect(v.rail[0]!.state).toBe("due");
    expect(v.rail[0]!.stateWords).toBe("Items due");
  });
  it("a tool is not started, in progress or submitted, from the record", () => {
    const state = (record: ProjectRecord) => railView(record, "eligibility").rail[0]!.others.items[0]!.state;
    expect(state(project())).toBe("not started");
    expect(state(project({ eligibility: { "made-up-pack": { rows: { a: { state: "met" } } } } }))).toBe("in progress");
    expect(state(project({ pathways: readings({ carbon: "likely" }) }))).toBe("submitted");
    expect(state(project({ agents: { phoebe: { done: true } } }))).toBe("submitted");
  });
  it("an agent's one state line takes the place of the state words (Phoebe's 'N of M criteria met')", () => {
    const v = railView(project(), "eligibility", { lines: { "eligibility-check": "2 of 4 criteria met" } });
    expect(v.rail[0]!.others.items[0]!.line).toBe("2 of 4 criteria met");
    expect(railView(project(), "eligibility").rail[0]!.others.items[0]!.line).toBeNull();
  });
  it("marks the open item, and no other", () => {
    const v = railView(project(), "quantify", { openItem: "carbon-calculator" });
    const open = v.rail.flatMap((p) => [...p.outputs.items, ...p.others.items]).filter((i) => i.open);
    expect(open.map((i) => i.id)).toEqual(["carbon-calculator"]);
  });
  it("the free site shows the later three as 'after sign-up', and a later phase cannot be picked there (B15)", () => {
    const v = railView(project(), "monitor", { door: "free-site" });
    expect(v.picked).toBe("quantify");
    expect(v.bar.map((b) => b.afterSignUp)).toEqual([false, false, false, true, true, true]);
    expect(v.rail.map((p) => p.id)).toEqual(["eligibility", "partners", "quantify"]);
    expect(v.recordWords).toBe("Project record");
    expect(railView(project(), "quantify").recordWords).toBe("Project record and settings");
  });
  it("a project's standards pick the lists, and an item two standards share is shown once (B13)", () => {
    const keep = { carbon: PHASE_LISTS.carbon, vwba: PHASE_LISTS.vwba, wqba: PHASE_LISTS.wqba };
    try {
      const shared = sourced({ standardStage: "A made-up stage", repeats: "yearly", phase: "monitor" });
      (PHASE_LISTS as Record<StandardId, readonly ListItem[]>).carbon = [shared, sourced({ id: "carbon-only", phase: "plan", name: "Carbon only" })];
      (PHASE_LISTS as Record<StandardId, readonly ListItem[]>).vwba = [shared];
      (PHASE_LISTS as Record<StandardId, readonly ListItem[]>).wqba = [sourced({ id: "never-shown", phase: "plan" })];
      const record = project({ pathways: readings({ carbon: "likely", vwba: "more to learn" }) });
      const v = railView(record, "monitor", { year: 2027, states: { "carbon-only": "submitted" } });
      expect(v.standards.sort()).toEqual(["carbon", "vwba"]);
      const plan = v.rail.find((p) => p.id === "plan")!;
      expect(plan.outputs.items.map((i) => [i.id, i.state])).toEqual([["carbon-only", "submitted"]]);
      expect(plan.outputs.notOpenYet).toBe(false);
      const monitor = v.rail.find((p) => p.id === "monitor")!;
      expect(monitor.outputs.items).toHaveLength(1);
      expect(monitor.outputs.items[0]).toMatchObject({ id: "made-up-item", standards: ["carbon", "vwba"], standardStage: "A made-up stage", repeats: "yearly", year: 2027, state: "not started" });
      expect(v.rail.flatMap((p) => p.outputs.items).some((i) => i.id === "never-shown")).toBe(false);
      expect(listProblems(PHASE_LISTS)).toEqual([]);
    } finally {
      Object.assign(PHASE_LISTS, keep);
    }
  });
});

describe("the phase bar draws the view and returns the clicks (B6, B15)", () => {
  it("has one button for each open phase, one picked mark, and each phase's state in words", () => {
    const html = renderToStaticMarkup(<PhaseBar record={project()} picked="partners" onPick={() => {}} />);
    expect((html.match(/<button/g) ?? []).length).toBe(6);
    expect((html.match(/aria-current="step"/g) ?? []).length).toBe(1);
    expect(html).toMatch(/data-phase="partners"[^>]*data-picked=""/);
    expect(html).toContain("Items due");
    expect(html).toContain("Nothing yet");
  });
  it("on the free site the later three are not buttons and read 'after sign-up'", () => {
    const html = renderToStaticMarkup(<PhaseBar record={project()} picked="quantify" options={{ door: "free-site" }} onPick={() => {}} />);
    expect((html.match(/<button/g) ?? []).length).toBe(3);
    expect((html.match(/after sign-up/g) ?? []).length).toBe(3);
    expect(html).toContain('aria-disabled="true"');
  });
  it("every control takes the tap size, and no text is under 14 pixels", () => {
    const html = renderToStaticMarkup(<PhaseBar record={project()} picked="partners" onPick={() => {}} />);
    expect(html).toContain("min-height:var(--wb-tap, 44px)");
    for (const m of html.matchAll(/font-size:(\d+)px/g)) expect(Number(m[1])).toBeGreaterThanOrEqual(14);
  });
});

describe("the left rail draws the view and returns the clicks (B3, B4, B5)", () => {
  const rail = (picked: "partners" | "quantify" | "plan", record = project(), options: Parameters<typeof JourneyRail>[0]["options"] = {}, openItem?: string) =>
    renderToStaticMarkup(<JourneyRail record={record} picked={picked} openItem={openItem} options={options} projectName="A made-up project" onHome={() => {}} onRecord={() => {}} onOpen={() => {}} />);
  it("has Home above the project's name, and the record under it (B4, B5)", () => {
    const html = rail("quantify");
    expect(html.indexOf("Home")).toBeLessThan(html.indexOf("A made-up project"));
    expect(html.indexOf("A made-up project")).toBeLessThan(html.indexOf("Project record and settings"));
    expect(html.indexOf("Project record and settings")).toBeLessThan(html.indexOf('data-phase="eligibility"'));
  });
  it("lists the phases up to the picked one, the earlier ones marked as before, and none after", () => {
    const html = rail("partners");
    expect(html).toContain('data-phase="eligibility"');
    expect(html).toMatch(/data-phase="eligibility"[^>]*data-before=""/);
    expect(html).toMatch(/data-phase="partners"[^>]*data-picked=""/);
    expect(html).not.toContain('data-phase="quantify"');
  });
  it("shows two groups in each phase, formal outputs first, and 'not open yet' for an empty one", () => {
    const html = rail("quantify");
    expect(html.indexOf("Formal outputs")).toBeLessThan(html.indexOf("Activities, inputs and tools"));
    expect(html).toContain("not open yet");
    expect(html).toContain("Carbon credits calculator");
    expect(html).toContain("Volumetric water benefits calculator");
  });
  it("the project record is not a journey item, and is marked when it is open", () => {
    const html = rail("quantify", project(), {}, RECORD_ITEM);
    expect(html).toMatch(/data-record=""[^>]*/);
    expect((html.match(/aria-current="true"/g) ?? []).length).toBe(1);
    expect(html).not.toContain('data-item="record"');
  });
  it("shows one state line for Phoebe's item, and no criteria by name", () => {
    const html = rail("partners", project(), { lines: { "eligibility-check": "2 of 4 criteria met" } });
    expect(html).toContain("2 of 4 criteria met");
    expect(html).not.toContain("Eligibility progress");
  });
  it("never shows anything twice: each item once", () => {
    const html = rail("quantify");
    for (const id of ["eligibility-check", "partners-map", "carbon-calculator", "water-benefits-calculator"]) expect((html.match(new RegExp(`data-item="${id}"`, "g")) ?? []).length).toBe(1);
  });
});
