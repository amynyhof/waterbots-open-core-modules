// Her eligibility progress in the rail, and the pathway's one name (shared console page, family 4, rules 53, 54 and 59;
// F4.5 and F4.6). Every project is made up.
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { addGivenFacts, newProjectRecord } from "@waterbots/core/record";
import { EligibilityProgress, EligibilityWorksheet } from "./screen.js";
import { addPhoebeResults, recordEligibilityProgress } from "./reading.js";
import { verdictRows } from "./generated/worksheet.generated.js";
import { EMPTY_SHEET, PROGRESS_WORDS, applyUpdates, criteriaMetLine, eligibilityProgress, pathwayName, worksheetTally } from "./worksheet.js";

const W = "vwba-2.0";
const C = "gs-paa-v2.0";

describe("the pathway's one name (rule 53)", () => {
  it("is Volumetric water benefits on every label she writes: the worksheet, the tally and the progress", () => {
    expect(pathwayName(W)).toBe("Volumetric water benefits");
    const sheet = applyUpdates(EMPTY_SHEET, { rows: [{ pack: W, id: "1", state: "met" }] });
    expect(worksheetTally(sheet, [{ pack: W }])[0]!.name).toBe("Volumetric water benefits");
    expect(eligibilityProgress(sheet, [{ pack: W }])[0]!.name).toBe("Volumetric water benefits");
    const html = renderToStaticMarkup(<EligibilityWorksheet sheet={sheet} gsClass="" herPacks={[W, C]} />);
    expect(html).toContain("Volumetric water benefits</h2>");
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
  it("reads the record for a site's rail", () => {
    let record = addGivenFacts(newProjectRecord(), "wellington", { name: "Made-up village borehole", does: "A new borehole for a made-up village" }).record;
    record = addPhoebeResults(record, applyUpdates(EMPTY_SHEET, { rows: [{ pack: W, id: "1", state: "met" }] }));
    const progress = recordEligibilityProgress(record);
    expect(progress.map((p) => p.pack)).toEqual([W, C]);
    expect(progress[0]!.met).toBe(1);
  });
  it("her screen part draws the heading, the line and the criteria, in her words", () => {
    const sheet = applyUpdates(EMPTY_SHEET, { rows: [{ pack: W, id: "1", state: "met" }] });
    const html = renderToStaticMarkup(<EligibilityProgress progress={eligibilityProgress(sheet, [{ pack: W }])} />);
    expect(html).toContain(`<h2 style="margin:0 0 8px;font-size:15px;font-weight:600">${PROGRESS_WORDS.heading}</h2>`);
    expect(PROGRESS_WORDS.heading).toBe("Eligibility progress");
    expect(html).toContain("Volumetric water benefits</h3>");
    expect(html).toContain(`<p data-progress-line="" style="margin:2px 0 6px;font-size:14px">${criteriaMetLine(1, verdictRows(W).length)}</p>`);
    expect(html).toContain('data-criterion="1" data-mark="met"');
    expect(html).toContain('<span data-mark-words="">open</span>');
    expect(html).not.toMatch(/\b\d+ met\b/);
    // No text in it is under the 14-pixel floor (the maintainer, 1 Dec).
    const sizes = [...html.matchAll(/font-size:(\d+)px/g)].map((m) => Number(m[1]));
    expect(sizes.length).toBeGreaterThan(0);
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(14);
  });
});
