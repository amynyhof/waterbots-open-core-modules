/**
 * HOW A FREE SCREENING WORKS (the maintainer, 18 Dec 2026). Wellington is the host and gathers the facts. An agent a person can open says
 * what it does and never starts its task without what it needs. In the Agent Commons each agent asks for what it needs itself.
 */
import { describe, expect, test } from "vitest";
import { agentMap, readTaskWaits, ruleOn, taskWaits } from "./agentMap.js";
import { gatherBrings, railView } from "./journey.js";
import { chatContext, waitingBlock, waitingFacts } from "./chat.js";
import { AGENTS, DRINKING_WATER_TYPE, addGivenFacts, emptyRecord, newProjectRecord, type PathwayReading, type ProjectRecord } from "./record.js";
import { hostWayBack } from "./consoleCalls.js";
import { withBasics } from "../test-helpers/basics";

describe("an agent opened before its task is ready", () => {
  test("on a site, an empty project: the eligibility agent waits on the record's facts, and every other agent waits too", () => {
    for (const place of ["free-site", "paid-site"] as const) {
      const map = agentMap({ place, record: withBasics(emptyRecord()) });
      const hers = taskWaits(map, "phoebe");
      expect(hers).toEqual({ on: "facts", facts: ["waterSource", "treatment", "homeUse"] });
      for (const agent of AGENTS) {
        if (agent === "wellington" || agent === "phoebe") continue;
        const call = map.agents.find((a) => a.agent === agent);
        if (call === undefined || call.called) continue;
        // Not called for a wait, or for an answer about the project: never called and silent about why.
        expect(taskWaits(map, agent) === null || taskWaits(map, agent)?.on === "facts").toBe(true);
      }
    }
  });

  test("in the Agent Commons nothing waits: the agent works alone and asks for what it needs itself", () => {
    for (const agent of ["phoebe", "bridget", "calvin", "violet"] as const) {
      const map = agentMap({ place: "agent-commons", record: withBasics(emptyRecord()), opened: agent });
      expect(taskWaits(map, agent)).toBeNull();
    }
  });

  test("the way back under his hosting turn is the Project record while facts are blank, and nothing once the agent is called", () => {
    const record = withBasics(emptyRecord());
    const map = agentMap({ place: "free-site", record });
    expect(hostWayBack(record, map, "phoebe")).toEqual({ kind: "project record", label: "Project record" });
    expect(hostWayBack(record, agentMap({ place: "agent-commons", record, opened: "phoebe" }), "phoebe")).toBeNull();
  });

  test("a wait read off a request is core's own shape or nothing", () => {
    expect(readTaskWaits({ on: "facts", facts: ["treatment", "made up", "waterSource"] })).toEqual({ on: "facts", facts: ["waterSource", "treatment"] });
    expect(readTaskWaits({ on: "agent", agent: "phoebe" })).toEqual({ on: "agent", agent: "phoebe" });
    for (const bad of [null, "x", {}, { on: "facts", facts: [] }, { on: "facts", facts: ["nope"] }, { on: "agent", agent: "nobody" }]) expect(readTaskWaits(bad)).toBeNull();
  });

  test("the facts an agent is told: it starts nothing, asks for none of its facts, and Wellington is the host", () => {
    const facts = waitingFacts({ on: "facts", facts: ["waterSource", "treatment"] });
    expect(facts[0]).toBe("Your work on this project cannot start yet: the project record still needs the water source, where the project treats the water.");
    // Plain words (F1.85): "role", "your project", the real thing.
    expect(facts.join(" ")).toMatch(/never a "part"/);
    expect(facts.join(" ")).not.toMatch(/your part/);
    expect(facts.join(" ")).toMatch(/Do not start your task/);
    expect(facts.join(" ")).toMatch(/Wellington is the host, and he gathers what is missing on the Project record/);
    const after = waitingFacts({ on: "agent", agent: "phoebe" });
    expect(after[0]).toBe("Your work on this project cannot start yet: Phoebe's work comes first.");
    expect(waitingBlock({ on: "agent", agent: "bridget" }).split("\n")[0]).toBe("# Your task waits");
  });

  test("a calculator agent's turn asks for nothing while it waits, and never says its part is done", () => {
    const base = { place: "free-site" as const, asks: [{ key: "served", about: "how many people", why: "the count", from: "the project", needed: true }], kept: [], figureShows: false, screen: "The tool." };
    const ready = chatContext(base as Parameters<typeof chatContext>[0]);
    expect(ready).toMatch(/The one thing to ask now: how many people/);
    const waiting = chatContext({ ...base, waits: { on: "agent", agent: "bridget" } } as Parameters<typeof chatContext>[0]);
    expect(waiting).not.toMatch(/The one thing to ask now/);
    expect(waiting).toMatch(/Nothing now: your task waits/);
    expect(waiting).toMatch(/## Your task waits/);
    expect(waiting).not.toMatch(/## Your part is done/);
  });
});

describe("a box filled in for the first time is not a change the agent remarks on (the walk of 16 Dec)", () => {
  test("only a value that was there and is now different is said back", async () => {
    const { openingFacts, NOTICED_CHANGE } = await import("./opening.js");
    const filled = { entries: [{ revision: 2, fact: "waterSource" as const, after: "a borehole", by: "person" as const, via: "record page" as const }] };
    expect(openingFacts({ agent: "wellington", record: withBasics(emptyRecord()), changes: filled, lastSeen: 1 })).not.toContain(NOTICED_CHANGE);
    const changed = { entries: [{ revision: 2, fact: "waterSource" as const, before: "a river", after: "a borehole", by: "person" as const, via: "record page" as const }] };
    expect(openingFacts({ agent: "wellington", record: withBasics(emptyRecord()), changes: changed, lastSeen: 1 })).toContain(NOTICED_CHANGE);
  });
});

describe("F1.87: the rail reads the pathways the site reads", () => {
  const read = (reading: PathwayReading["reading"]): PathwayReading => ({ reading, reason: "made up", wouldChange: "made up", source: { by: "phoebe", note: "made up" } });
  const TOOLS = gatherBrings({
    phoebe: { agent: "phoebe", brings: [{ id: "made-up-check", name: "A made-up check", kind: "tool", phase: "eligibility" }] },
  });
  function finishedHere(): ProjectRecord {
    const facts = addGivenFacts(withBasics(newProjectRecord()), "wellington", { type: DRINKING_WATER_TYPE, country: "XKX", waterSource: "new", treatment: "central", homeUse: "yes" }).record;
    const record: ProjectRecord = { ...facts, pathways: { carbon: read("likely"), vwba: read("likely") }, agents: { phoebe: { done: true } } };
    return { ...record, ruling: ruleOn(record) };
  }
  const stateOf = (record: ProjectRecord, reads?: readonly ("carbon" | "vwba")[]) =>
    railView(record, "eligibility", { door: "free-site", brings: TOOLS, ...(reads ? { reads } : {}) })
      .rail.find((p) => p.id === "eligibility")!.listed.items.find((i) => i.id === "made-up-check")!.state;

  test("her check reads every pathway this site reads: the rail says submitted", () => {
    expect(stateOf(finishedHere(), ["carbon", "vwba"])).toBe("submitted");
  });

  test("left out, every pathway is read, so two pathways she never reads keep it in progress", () => {
    expect(stateOf(finishedHere())).toBe("in progress");
  });
});
