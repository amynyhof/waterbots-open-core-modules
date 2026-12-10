// The free preview's walk of 10 Dec 2026 on core 0.8.4, and the maintainer's ruling of the same day: a calculator comes online on "likely" or
// "more to learn", and Phoebe's closing follows the read after her own changes. Every project here is made up.
import { describe, expect, test } from "vitest";
import { agentMap, joiningCalculators, ruleOn } from "@waterbots/core/agentMap";
import { addGivenFacts, newProjectRecord, type ProjectRecord } from "@waterbots/core/record";
import { pathwayRows, verdictRows } from "./generated/worksheet.generated.js";
import { addPhoebeResults, classFor } from "./reading.js";
import { closesOnStaleRead, phoebeTurn, readPhoebeAnswer, readsAfter, REREAD_NOTE, sheetAfter, type PhoebeAnswer } from "./turn.js";
import { EMPTY_SHEET, applyUpdates, contextFor, readiness, type Sheet } from "./worksheet.js";

const W = "vwba-2.0";
const C = "gs-paa-v2.0";

/** A new borehole in a made-up valley, chlorine at the taps, families drink it and boil today, and it started last week. */
const VALLEY: ProjectRecord = addGivenFacts(newProjectRecord(), "wellington", {
  does: "A new borehole in a made-up valley, with chlorine dosed at the taps",
  stage: "running",
  startDate: "2026-12",
  waterSource: "new",
  treatment: "central",
  homeUse: "yes",
  population: { mode: "households", served: 240 },
  placeWords: "A made-up valley",
}).record;
const gsClass = classFor(VALLEY);

/** Every test on both pathways applies and every row she asks is Met, except the rows named, which take the state given. */
function sheetWith(except: Record<string, "fixable" | "blocked" | "unchecked"> = {}): Sheet {
  let sheet = EMPTY_SHEET;
  for (const pack of [W, C]) {
    sheet = applyUpdates(sheet, { pathways: pathwayRows(pack, contextFor(sheet, pack, gsClass)).map((r) => ({ pack, id: r.id, state: "applies" as const })) });
    const rows = verdictRows(pack, contextFor(sheet, pack, gsClass))
      .filter((r) => except[`${pack}/${r.id}`] !== "unchecked")
      .map((r) => {
        const state = except[`${pack}/${r.id}`] ?? "met";
        return { pack, id: r.id, state, because: "Made up for a test.", ...(state === "fixable" ? { routes: ["R-1"] } : {}) } as const;
      });
    sheet = applyUpdates(sheet, { rows: [...rows] });
  }
  return sheet;
}

const answer = (over: Partial<PhoebeAnswer>): PhoebeAnswer => ({ reply: "r", answers: [], cited: [], rows: [], pathways: [], sorts: [], needCards: "none", handBack: "none", showTool: false, learnMore: "", abstained: false, ...over });

describe("item 1: what Phoebe says and who joins come from the same ruling", () => {
  test("G12 Fixable reads carbon \"more to learn\", and Calvin comes online with Violet", () => {
    const sheet = sheetWith({ [`${C}/G12`]: "fixable" });
    expect(readiness(sheet, C, contextFor(sheet, C, gsClass))).toBe("not-enough-known");
    const record = addPhoebeResults(VALLEY, sheet, { handedOn: true });
    expect(record.pathways.carbon?.reading).toBe("more to learn");
    expect(record.ruling?.pathways.carbon).toMatchObject({ inPlay: true, methods: ["carbon-v2.0"] });
    const map = agentMap({ place: "free-site", record });
    expect(joiningCalculators(map.pathways)).toContain("calvin");
    expect(map.steps.find((s) => s.id === "quantify")?.agents).toContain("calvin");
  });
  test("only \"unlikely\" keeps a calculator out", () => {
    const record = addPhoebeResults(VALLEY, sheetWith(), { handedOn: true });
    const out: ProjectRecord = { ...record, pathways: { ...record.pathways, carbon: { ...record.pathways.carbon!, reading: "unlikely" } } };
    out.ruling = ruleOn(out);
    expect(out.ruling.pathways.carbon).toMatchObject({ inPlay: false, methods: [] });
    expect(joiningCalculators(agentMap({ place: "free-site", record: out }).pathways)).not.toContain("calvin");
  });
});

describe("the stale read: her closing follows the read after her own changes that turn", () => {
  const before = sheetWith({ [`${C}/G12`]: "unchecked" });
  const setsG12 = answer({ rows: [{ pack: C, id: "G12", state: "fixable", because: "Started last week: submit within the year.", routes: ["R-1"] }], handBack: "wellington" });
  test("the read she sees is the one before her answer; the one she closes on is the one after it", () => {
    const setsMet = answer({ rows: [{ pack: C, id: "G12", state: "met", because: "Made up." }], handBack: "wellington" });
    const was = readsAfter(before, answer({}), gsClass).find((r) => r.pack === C)!.read;
    const now = readsAfter(before, setsMet, gsClass).find((r) => r.pack === C)!.read;
    expect(now).not.toBe(was);
    expect(phoebeTurn({ door: "free-site", record: VALLEY, sheet: before, sets: [] }).blocks.join("\n")).toContain(was);
    expect(closesOnStaleRead(before, setsMet, gsClass)).toBe(true);
    expect(phoebeTurn({ door: "free-site", record: VALLEY, sheet: sheetAfter(before, setsMet), eligibilityDone: true, reread: true, sets: [] }).blocks.join("\n")).toContain(now);
  });
  test("an answer whose own changes end her check is asked again, with the changes on the worksheet and the read she must say", () => {
    expect(closesOnStaleRead(before, setsG12, gsClass)).toBe(true);
    const applied = sheetAfter(before, setsG12);
    const again = phoebeTurn({ door: "free-site", record: VALLEY, sheet: applied, eligibilityDone: true, reread: true, sets: [] });
    const block = again.blocks.find((b) => b.startsWith("# What the worksheet shows"))!;
    expect(block).toContain("- G12: ");
    expect(block).toContain(readsAfter(before, setsG12, gsClass).find((r) => r.pack === C)!.read);
    expect(again.blocks.join("\n")).toContain(REREAD_NOTE);
    // The second answer sets the same verdict: nothing changes, so it is final.
    expect(closesOnStaleRead(applied, setsG12, gsClass)).toBe(false);
  });
  test("an answer that changes nothing, or that leaves rows still to ask, goes out as it is", () => {
    expect(closesOnStaleRead(sheetWith(), answer({ handBack: "wellington" }), gsClass)).toBe(false);
    const twoOpen = sheetWith({ [`${C}/G12`]: "unchecked", [`${W}/1`]: "unchecked" });
    expect(closesOnStaleRead(twoOpen, answer({ rows: [{ pack: C, id: "G12", state: "met", because: "Made up." }] }), gsClass)).toBe(false);
  });
});

// Grok's attack on 117: she is asked again once only, and the stale answer cannot be shown by accident.
describe("one further call, and nothing stale to show", () => {
  const before = sheetWith({ [`${C}/G12`]: "unchecked" });
  const call = { sheet: before, gsClass };
  const raw = (reply: string, state: "met" | "unknown") => ({
    reply,
    answers: ["Yes"],
    rows: [{ pack: C, id: "G12", state, because: "Started last week: submit within the year.", }],
    handBack: "wellington",
    learnMore: "Carbon credits",
  });
  test("item 2: an answer that closes on a stale read comes back with nothing to show, and the sheet to ask her again with", () => {
    const first = readPhoebeAnswer(raw("Carbon credits look likely too.", "met"), call)!;
    expect([first.reply, first.answers, first.cited, first.learnMore]).toEqual(["", [], [], ""]);
    expect(first.askAgain).toEqual(sheetAfter(before, first));
    // Her verdicts are still there for the site to save.
    expect(first.rows).toHaveLength(1);
  });
  test("item 1: the further call is final, even when the model changes the row again", () => {
    const first = readPhoebeAnswer(raw("Carbon credits look likely too.", "met"), call)!;
    const applied = first.askAgain!;
    const second = readPhoebeAnswer(raw("Carbon has more to learn: submit within a year of starting.", "unknown"), { sheet: applied, gsClass, reread: true })!;
    expect(closesOnStaleRead(applied, second, gsClass)).toBe(true);
    expect(closesOnStaleRead(applied, second, gsClass, true)).toBe(false);
    expect(second.askAgain).toBeUndefined();
    expect(second.reply).toBe("Carbon has more to learn: submit within a year of starting.");
  });
  test("an answer that is not stale, the opened turn, and a read with no sheet go out as they are", () => {
    const fresh = readPhoebeAnswer({ reply: "Which year did it start?", rows: [] }, call)!;
    expect([fresh.reply, fresh.askAgain]).toEqual(["Which year did it start?", undefined]);
    expect(readPhoebeAnswer(raw("Hello.", "met"), { ...call, opened: true })!.askAgain).toBeUndefined();
    expect(readPhoebeAnswer(raw("Carbon credits look likely too.", "met"))!.reply).toBe("Carbon credits look likely too.");
  });
});
