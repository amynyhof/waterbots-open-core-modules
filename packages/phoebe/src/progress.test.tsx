// Her eligibility progress, its one line for the rail, and the pathway's one name (shared console page, family 4, rules 53, 54 and 59;
// F4.5 and F4.6). Every project is made up.
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { addGivenFacts, newProjectRecord } from "@waterbots/core/record";
import { PHOEBE_BRINGS } from "./brings.js";
import { EligibilityWorksheet } from "./screen.js";
import { addPhoebeResults, recordEligibilityLine, recordEligibilityProgress } from "./reading.js";
import { HER_PACKS, TOOL_SECTIONS, verdictRows } from "./generated/worksheet.generated.js";
import { EMPTY_SHEET, applyUpdates, contextFor, criteriaMetLine, eligibilityLine, eligibilityProgress, pathwayName, worksheetTally, type Sheet, type Verdicts } from "./worksheet.js";

const W = "vwba-2.0";
const C = "gs-paa-v2.0";

describe("the pathway's one name (rule 53)", () => {
  it("is Volumetric water benefits on every label she writes: the worksheet, the tally and the progress", () => {
    expect(pathwayName(W)).toBe("Volumetric water benefits");
    const sheet = applyUpdates(EMPTY_SHEET, { rows: [{ pack: W, id: "1", state: "met" }] });
    expect(worksheetTally(sheet, [{ pack: W }])[0]!.name).toBe("Volumetric water benefits");
    expect(eligibilityProgress(sheet, [{ pack: W }])[0]!.name).toBe("Volumetric water benefits");
    const html = renderToStaticMarkup(<EligibilityWorksheet sheet={sheet} gsClass="" herPacks={[W, C]} />);
    expect(html).toContain("Volumetric water benefits <span");
    expect(html).not.toMatch(/the water pathway|(?<!volumetric )water benefits|water-benefit/i);
  });
});

describe("eligibility progress (rules 54 and 59)", () => {
  it("lists every pathway from the start, each criterion by name and open, and reads in full words", () => {
    const progress = eligibilityProgress(EMPTY_SHEET, [{ pack: W }, { pack: C }]);
    expect(progress.map((p) => p.name)).toEqual(["Volumetric water benefits", "Carbon credits"]);
    const water = progress[0]!;
    const rows = verdictRows(W);
    expect(water.of).toBe(rows.length);
    expect(water.line).toBe(`0 of ${rows.length} criteria met`);
    expect(water.criteria.map((c) => c.name)).toEqual(rows.map((r) => r.title));
    expect(water.criteria.every((c) => c.mark === "open" && c.markWords === "open")).toBe(true);
    // The tests that say whether a pathway is in play are not criteria.
    expect(water.criteria.some((c) => c.id === "W1" || c.id === "W2")).toBe(false);
  });
  it("marks each criterion met, open or not met, from her verdicts", () => {
    const sheet = applyUpdates(EMPTY_SHEET, {
      rows: [
        { pack: W, id: "1", state: "met" },
        { pack: W, id: "2", state: "unknown" },
        { pack: W, id: "4", state: "fixable" },
      ],
    });
    const water = eligibilityProgress(sheet, [{ pack: W }])[0]!;
    const mark = (id: string) => water.criteria.find((c) => c.id === id)!;
    expect(mark("1").markWords).toBe("met");
    expect(mark("2").markWords).toBe("open");
    expect(mark("4").markWords).toBe("not met");
    expect(mark("4").state).toBe("fixable");
    expect(water.met).toBe(1);
    expect(water.line).toBe(`1 of ${water.of} criteria met`);
  });
  it("keeps the total fixed from the start of her check to its end; rows that do not apply count as not yet checked", () => {
    const section = TOOL_SECTIONS.find((part) => part.pack === C)!;
    const classes = section.appliesTo.map((value) => value.id);
    const all = verdictRows(C, {}).length;
    const narrowed = classes.find((id) => verdictRows(C, { gsClass: id }).length < all);
    expect(narrowed, "a class that hides at least one carbon row").toBeDefined();
    const context = { gsClass: narrowed! };
    const hidden = verdictRows(C, {}).filter((row) => !verdictRows(C, context).some((r) => r.id === row.id));
    expect(hidden.length).toBeGreaterThan(0);
    // Before the class is known and after it is: the same total.
    const before = eligibilityProgress(EMPTY_SHEET, [{ pack: C }])[0]!;
    const after = eligibilityProgress(EMPTY_SHEET, [{ pack: C, context }])[0]!;
    expect(before.of).toBe(all);
    expect(after.of).toBe(all);
    expect(after.line).toBe(`0 of ${all} criteria met`);
    // A hidden row is listed, not yet checked, and never met, even if the sheet once held a verdict on it.
    const withVerdicts = applyUpdates(EMPTY_SHEET, { rows: [{ pack: C, id: hidden[0]!.id, state: "met" }] });
    const row = eligibilityProgress(withVerdicts, [{ pack: C, context }])[0]!.criteria.find((c) => c.id === hidden[0]!.id)!;
    expect(row.state).toBe("unchecked");
    expect(row.markWords).toBe("open");
    // Only the number met moves, and the line over every pathway keeps one total across the whole check.
    const shown = verdictRows(C, context)[0]!;
    const worked = applyUpdates(EMPTY_SHEET, { rows: [{ pack: C, id: shown.id, state: "met" }] });
    const total = (sheet: typeof EMPTY_SHEET, ctx?: { gsClass: string }) => eligibilityProgress(sheet, [{ pack: W }, { pack: C, ...(ctx ? { context: ctx } : {}) }]).reduce((n, p) => n + p.of, 0);
    expect(total(EMPTY_SHEET)).toBe(total(worked, context));
    expect(eligibilityLine(eligibilityProgress(worked, [{ pack: W }, { pack: C, context }]))).toBe(criteriaMetLine(1, total(worked, context)));
  });
  it("keeps one total for every pathway and every order of answers, and a row that applies only after a later fact can still be met once she asks it", () => {
    /** The progress of every pathway she reads, the way the record gives it: each pack's rows sorted by what the sheet knows so far. */
    const progressOf = (sheet: Sheet) => eligibilityProgress(sheet, HER_PACKS.map((pack) => ({ pack, context: contextFor(sheet, pack, "") })));
    const permutations = <T,>(items: T[]): T[][] => (items.length <= 1 ? [items] : items.flatMap((item, i) => permutations([...items.slice(0, i), ...items.slice(i + 1)]).map((rest) => [item, ...rest])));
    for (const part of TOOL_SECTIONS.filter((p) => HER_PACKS.includes(p.pack))) {
      const everyRow = verdictRows(part.pack, {});
      const total = everyRow.length;
      const classes = part.appliesTo.map((word) => word.id).filter((id) => id !== "all");
      const versions = part.versionFlags.map((word) => word.id);
      // Every thing she can learn about the project: each class, each version, and each row's verdict. Applied in every order.
      const learn: Verdicts[] = [
        ...classes.slice(0, 2).map((value): Verdicts => ({ sorts: [{ pack: part.pack, value }] })),
        ...versions.slice(0, 1).map((value): Verdicts => ({ sorts: [{ pack: part.pack, value }] })),
        ...everyRow.slice(0, 2).map((row): Verdicts => ({ rows: [{ pack: part.pack, id: row.id, state: "met" }] })),
      ];
      expect(learn.length, `${part.pack} has something to learn`).toBeGreaterThan(0);
      for (const order of permutations(learn)) {
        let sheet: Sheet = EMPTY_SHEET;
        const at = (when: string) => expect(progressOf(sheet).find((p) => p.pack === part.pack)!.of, `${part.pack}, ${when}`).toBe(total);
        at("at the start");
        for (const [i, step] of order.entries()) {
          sheet = applyUpdates(sheet, step);
          at(`after ${i + 1} of ${order.length} answers`);
        }
        // The met count never goes past the rows that apply, and a row that applies in the end and was marked met counts as met.
        const finish = progressOf(sheet).find((p) => p.pack === part.pack)!;
        const applying = new Set(verdictRows(part.pack, contextFor(sheet, part.pack, "")).map((row) => row.id));
        for (const row of everyRow.slice(0, 2)) {
          expect(finish.criteria.find((c) => c.id === row.id)!.state, `${part.pack} row ${row.id}`).toBe(applying.has(row.id) ? "met" : "unchecked");
        }
      }
      // A row that applies only to a class or version she learns later: marked met after the fact is known, it counts; asked while the
      // fact is not yet known, it counts the same once the fact arrives.
      for (const row of everyRow) {
        for (const value of [...classes, ...versions]) {
          const known = applyUpdates(EMPTY_SHEET, { sorts: [{ pack: part.pack, value }] });
          if (!verdictRows(part.pack, contextFor(known, part.pack, "")).some((r) => r.id === row.id)) continue;
          const met = { rows: [{ pack: part.pack, id: row.id, state: "met" as const }] };
          const afterFact = applyUpdates(known, met);
          const beforeFact = applyUpdates(applyUpdates(EMPTY_SHEET, met), { sorts: [{ pack: part.pack, value }] });
          for (const sheet of [afterFact, beforeFact]) {
            const found = progressOf(sheet).find((p) => p.pack === part.pack)!;
            expect(found.of).toBe(total);
            expect(found.criteria.find((c) => c.id === row.id)!.state, `${part.pack} row ${row.id} with ${value}`).toBe("met");
            expect(found.met).toBe(1);
          }
        }
      }
    }
  });
  it("reads the record for a site", () => {
    let record = addGivenFacts(newProjectRecord(), "wellington", { name: "Made-up village borehole", does: "A new borehole for a made-up village" }).record;
    record = addPhoebeResults(record, applyUpdates(EMPTY_SHEET, { rows: [{ pack: W, id: "1", state: "met" }] }));
    const progress = recordEligibilityProgress(record);
    expect(progress.map((p) => p.pack)).toEqual([W, C]);
    expect(progress[0]!.met).toBe(1);
  });
  it("gives the rail's Eligibility item one state line, counted over every pathway, and no criteria by name", () => {
    const sheet = applyUpdates(EMPTY_SHEET, { rows: [{ pack: W, id: "1", state: "met" }] });
    const progress = eligibilityProgress(sheet, [{ pack: W }, { pack: C }]);
    const of = progress.reduce((n, p) => n + p.of, 0);
    expect(eligibilityLine(progress)).toBe(criteriaMetLine(1, of));
    expect(eligibilityLine(progress)).not.toMatch(/Volumetric|Carbon|Eligibility progress/);
    expect(eligibilityLine([])).toBeNull();
  });
  it("the record gives her card its one line, and the rail does not (rule 10)", () => {
    let record = addGivenFacts(newProjectRecord(), "wellington", { name: "Made-up village borehole", does: "A new borehole for a made-up village" }).record;
    record = addPhoebeResults(record, applyUpdates(EMPTY_SHEET, { rows: [{ pack: W, id: "1", state: "met" }] }));
    expect(recordEligibilityLine(record)).toMatch(/^1 of [0-9]+ criteria met$/);
    expect(PHOEBE_BRINGS.brings.map((b) => b.id)).toEqual(["eligibility-check"]);
  });
  it("is gone as a rail block: her screen part is the worksheet alone", async () => {
    const screen = await import("./screen.js");
    expect(Object.keys(screen).sort()).toEqual(["EligibilityWorksheet", "FundingPaths", "citationSource", "fundingSources", "phoebeReportPart", "rowToolKey", "worksheetToolKeys"]);
  });
});
