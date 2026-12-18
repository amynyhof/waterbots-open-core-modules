// Her check ends in one saved ruling, and the site seals an older project's readings into one (the maintainer, 4 Dec). Made-up projects.
import { describe, expect, test } from "vitest";
import { rulingFactsChanged } from "@waterbots/core/agentMap";
import { addGivenFacts, newProjectRecord, type ProjectRecord } from "@waterbots/core/record";
import { addPhoebeResults } from "./reading.js";
import { EMPTY_SHEET, applyUpdates } from "./worksheet.js";

const W = "vwba-2.0";
const C = "gs-paa-v2.0";
const record = (given: Parameters<typeof addGivenFacts>[2] = {}): ProjectRecord => addGivenFacts(newProjectRecord(), "wellington", given).record;
const BOREHOLE = record({ does: "A new borehole with a hand pump for a village", type: "C-19", stage: "paper", population: { mode: "people", served: 1600 }, placeWords: "A made-up district", waterSource: "new", treatment: "none" });
const rows = (pack: string, ids: string[]) => ids.map((id) => ({ pack, id, state: "met" as const }));
/** A check that has read both pathways: water applies and carbon does not. */
const FULL = applyUpdates(EMPTY_SHEET, {
  pathways: [{ pack: W, id: "W1", state: "applies" }, { pack: W, id: "W2", state: "applies" }, { pack: C, id: "T2", state: "does-not-apply", because: "Safe water already." }],
  rows: rows(W, ["1", "2", "4"]),
});
/** A check that has read water only. */
const HALF = applyUpdates(EMPTY_SHEET, { pathways: [{ pack: W, id: "W1", state: "applies" }, { pack: W, id: "W2", state: "applies" }], rows: rows(W, ["1", "2", "4"]) });

describe("her check ends in one saved ruling", () => {
  test("when every pathway she reads has a reading, the rule runs and its answer is saved with the facts she read", () => {
    const out = addPhoebeResults(BOREHOLE, FULL);
    expect(out.ruling).toBeDefined();
    expect(out.ruling!.pathways.vwba).toMatchObject({ inPlay: true, because: "reading", methods: ["vwba-d3"] });
    expect(out.ruling!.pathways.carbon).toMatchObject({ inPlay: false, methods: [] });
    expect(out.ruling!.factsRead).toMatchObject({ waterSource: "new", treatment: "none" });
    expect(rulingFactsChanged(out)).toBe(false);
    expect(BOREHOLE.ruling).toBeUndefined();
  });
  test("before that there is no ruling, and a ruling already saved stays as it was: she does not rule again until her check ends", () => {
    expect(addPhoebeResults(BOREHOLE, HALF).ruling).toBeUndefined();
    const ruled = addPhoebeResults(BOREHOLE, FULL);
    const changed: ProjectRecord = { ...ruled, facts: { ...ruled.facts, treatment: { value: "central", source: { by: "person", note: "made up" } } }, pathways: {}, agents: { phoebe: { done: false, factsChanged: true } } };
    const again = addPhoebeResults(changed, HALF);
    expect(again.ruling).toEqual(ruled.ruling);
    expect(rulingFactsChanged(again)).toBe(true);
  });
});

describe("her ruling is saved when her check is done, not when every pathway has a reading (the walk of 6 Dec, item 1)", () => {
  test("carbon reads while a carbon row is still unasked: her check is not done, so there is no ruling", async () => {
    const { TOOL_SECTIONS } = await import("./generated/worksheet.generated");
    const carbon = TOOL_SECTIONS.find((s) => s.pack === C)!;
    const open = applyUpdates(EMPTY_SHEET, {
      pathways: [{ pack: W, id: "W1", state: "applies" }, { pack: W, id: "W2", state: "applies" }, { pack: C, id: "T2", state: "applies" }],
      rows: [...rows(W, ["1", "2", "4"]), { pack: C, id: carbon.rows[0]!.id, state: "met" as const }],
    });
    const out = addPhoebeResults(BOREHOLE, open);
    expect(out.agents.phoebe?.done).not.toBe(true);
    expect(out.ruling).toBeUndefined();
    // Once her check is handed on, the ruling is saved.
    const ended = addPhoebeResults(BOREHOLE, open, { handedOn: true });
    expect(ended.agents.phoebe?.done).toBe(true);
    expect(ended.ruling).toBeDefined();
    expect(ended.pathways.carbon?.reading).toBe("more to learn");
    // "More to learn" is in play since the maintainer's ruling of 10 Dec: the calculator comes online; only "unlikely" keeps it out.
    expect(ended.ruling!.pathways.carbon).toMatchObject({ inPlay: true, methods: ["carbon-v2.0"] });
  });
});

describe("her check waits on the record (the maintainer, 18 Dec: how a free screening works)", () => {
  test("opened early she says what she does, is not told to invite the person to begin, and sets nothing", async () => {
    const { phoebeNotesBlock, waitingAnswer } = await import("./turn.js");
    const waits = { on: "facts" as const, facts: ["waterSource" as const, "treatment" as const] };
    const first = phoebeNotesBlock({ opened: true, waits })!;
    expect(first).toMatch(/No invitation to begin/);
    expect(first).not.toMatch(/then an invitation to begin/);
    expect(first).toMatch(/# Your task waits/);
    expect(first).toMatch(/Wellington is the host/);
    expect(phoebeNotesBlock({ opened: false, waits })!).toMatch(/^# Your task waits/);
    // Without a wait her opening is what it was.
    expect(phoebeNotesBlock({ opened: true })!).toMatch(/then an invitation to begin/);
    const held = waitingAnswer({ reply: "I check which funding paths fit.", answers: ["What do you check?"], asking: "pumpPower", cited: ["x"], rows: [{ pack: "p", id: "1", state: "met" }], pathways: [], sorts: [], needCards: "none", handBack: "wellington", showTool: true } as never);
    expect(held).toMatchObject({ reply: "I check which funding paths fit.", rows: [], handBack: "none", showTool: false });
    expect("asking" in held).toBe(false);
  });
});
