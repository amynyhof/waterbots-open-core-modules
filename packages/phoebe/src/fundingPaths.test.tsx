// The funding paths in the one report (shared console page, family 4, rule 48). Every project here is made up.
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ScreeningReport } from "@waterbots/core/report";
import { emptyRecord } from "@waterbots/core/record";
import { cardFor, routeFor } from "./cards.js";
import { phoebeReportPart } from "./FundingPathsReport.js";
import { fundingPaths } from "./fundingPaths.js";
import { addPhoebeResults } from "./reading.js";
import { EMPTY_SHEET, applyUpdates } from "./worksheet.js";

const W = "vwba-2.0";
function made() {
  const r = emptyRecord();
  r.facts.name = "Made-up project";
  const sheet = applyUpdates(EMPTY_SHEET, {
    pathways: [
      { pack: W, id: "W1", state: "applies" },
      { pack: W, id: "W2", state: "applies", because: "A drinking-water supply maps to the guidebook's Volume Provided method." },
    ],
    rows: [
      { pack: W, id: "1", state: "met", because: "The project counts the water its new supply gives the people it serves." },
      { pack: W, id: "4", state: "fixable", because: "Nothing shows yet that the supply would not have been built anyway." },
    ],
  });
  return addPhoebeResults(r, sheet, { handedOn: true });
}

describe("each path's lines (rule 48)", () => {
  const water = fundingPaths(made()).find((p) => p.pathway === "vwba")!;
  it("names the path in full, with her reading under it", () => {
    expect(water.name).toBe("Volumetric water benefits under Volumetric Water Benefit Accounting (VWBA)");
    expect(water.reading).toBe("more to learn");
  });
  it("gives the criterion, where the source states it, how the project meets it, and the source for that part", () => {
    const line = water.lines.find((l) => l.row === "1")!;
    const card = cardFor(W, "eligibility/1")!;
    expect(line.criterion).toBe(card.plain);
    expect(line.statedIn).toEqual(card.citation);
    expect(line.meets).toBe("The project counts the water its new supply gives the people it serves.");
    // Volumetric water benefits: the counting method in the guidebook's appendix, D-3 Volume Provided, from her route card.
    expect(line.meetsSource).toEqual(routeFor(W, "R-8")!.citation);
    expect(line.meetsSource!.section).toMatch(/Appendix D/);
  });
  it("takes every page from her cards, which hold one for every source line", () => {
    for (const p of fundingPaths(made())) for (const l of [...p.lines, ...p.open]) expect(l.statedIn.page).toMatch(/^pp?\.\s*\d+/);
  });
  it("names each question she has not asked yet, with why it matters", () => {
    const open = water.open.find((q) => q.row === "2")!;
    expect(open.question).toBe(cardFor(W, "eligibility/2")!.plain);
    expect(open.why).toBe("This path's reading rests on the answer.");
  });
});

describe("her part of the one report", () => {
  const html = renderToStaticMarkup(<ScreeningReport prepared="2026-11-29" funding={phoebeReportPart(made())} />);
  it("sits under Funding paths, named as hers, with the path's name as its heading and the reading under it", () => {
    expect(html).toContain("<h2>1. Funding paths</h2><p class=\"wb-report-by\">Phoebe</p>");
    expect(html).toContain('<div data-funding-path="vwba"><h3>Volumetric water benefits under Volumetric Water Benefit Accounting (VWBA)</h3><p data-funding-reading="">More to learn</p>');
  });
  it("puts the sources apart in small print, by number and page, and lists each document once", () => {
    expect(html).toMatch(/<small>Where the source states it: <span class="wb-report-ref" data-source-ref="vwba-2\.0">\[\d+\] pp?\.\s?\d+[^<]*<\/span>/);
    expect(html.match(/<li data-source="vwba-2\.0"/g)).toHaveLength(1);
    // Gold Standard's method and the guidebook by their full titles, with the ids the calculators use, so each is listed once.
    expect(html).toContain('<li data-source="gs-429-v2-methodology">Emission Reductions from Safe Drinking Water Supply. Gold Standard for the Global Goals (GS4GG), Paris Agreement Aligned (PAA) methodology M400-12, Version 2.0, 9 July 2026.');
    expect(html).toContain('<li data-source="vwba-2.0">Volumetric Water Benefit Accounting 2.0. ');
  });
  it("numbers the sources with no gap: only the one open question shown names its document", () => {
    const numbers = [...html.matchAll(/data-source-ref="[^"]+">\[(\d+)\]/g)].map((m) => Number(m[1]));
    const listed = (html.match(/<li data-source=/g) ?? []).length;
    expect(Math.max(...numbers)).toBe(listed);
  });
  it("a carbon line shows its source once: the criterion's own source covers how the project meets it", () => {
    const r = emptyRecord();
    const sheet = applyUpdates(EMPTY_SHEET, { rows: [{ pack: "gs-paa-v2.0", id: "M1", state: "met", because: "The project uses a handpump, which the method names." }] });
    const carbon = fundingPaths(addPhoebeResults(r, sheet, { handedOn: true })).find((p) => p.pathway === "carbon")!;
    const line = carbon.lines.find((l) => l.row === "M1")!;
    expect(line.meetsSource).toBeUndefined();
    const out = renderToStaticMarkup(<ScreeningReport prepared="2026-11-29" funding={phoebeReportPart(addPhoebeResults(r, sheet, { handedOn: true }))} />);
    const div = out.slice(out.indexOf('data-funding-line="M1"'), out.indexOf("</div>", out.indexOf('data-funding-line="M1"')));
    expect(div.match(/data-source-ref=/g)).toHaveLength(1);
    // Her own text spells out its short forms at first use in her part (rule 49).
    expect(div).toContain("ultraviolet (UV) light");
  });
  it("in the exported report, a test record with her sheet filled shows each path's reading and the four-part lines (rule 48)", () => {
    const out = html.slice(html.indexOf('data-report-section="funding"'), html.indexOf('data-report-section="how"'));
    for (const [path, reading] of [["carbon", "More to learn"], ["vwba", "More to learn"]]) {
      const at = out.indexOf(`data-funding-path="${path}"`);
      expect(out.slice(at, at + 400)).toContain(`<p data-funding-reading="">${reading}</p>`);
    }
    const line = out.slice(out.indexOf('data-funding-line="1"'), out.indexOf("</div>", out.indexOf('data-funding-line="1"')));
    // 1 the criterion, 2 where the source states it, 3 how the project meets it, 4 the source for that part.
    expect(line).toContain(`<p>${cardFor(W, "eligibility/1")!.plain.slice(0, 40)}`);
    expect(line).toContain("<p>The project counts the water its new supply gives the people it serves.</p>");
    const n = html.match(/data-source-ref="vwba-2\.0">\[(\d+)\]/)![1];
    expect(line).toContain(`<small>Where the source states it: <span class="wb-report-ref" data-source-ref="vwba-2.0">[${n}] p. 32</span>. How the project meets it: <span class="wb-report-ref" data-source-ref="vwba-2.0">[${n}] pp. 44–45</span>.</small>`);
  });
  it("uses no label a person cannot read", () => {
    for (const label of ["In place", "Can be fixed", "a technology the method names", "Finding out:", "Fixing:"]) expect(html).not.toContain(label);
  });
});

describe("a project that crossed shows what she ruled (paid F10.19, 25 Dec 2026)", () => {
  it("with her saved ruling and no worked-out readings, each path's reading is the ruling's", async () => {
    const { ruleOn, rulingReading } = await import("@waterbots/core/agentMap");
    const r = made();
    const before = fundingPaths(r);
    const ruling = ruleOn(r);
    // As a crossing reads it: the ruling kept, the worked-out readings not carried.
    const crossed = { ...r, ruling, pathways: {} } as typeof r;
    const after = fundingPaths(crossed);
    for (const p of after) {
      const ruled = ruling.pathways[p.pathway];
      const expected = rulingReading(ruled, undefined) ?? undefined;
      expect(p.reading).toBe(expected);
    }
    expect(after.map((p) => p.reading)).toEqual(before.map((p) => p.reading));
    // Without a ruling the report shows the reading on the record, as before.
    const { ruling: _kept, ...bare } = r;
    expect(fundingPaths({ ...bare, pathways: {} } as typeof r).every((p) => p.reading === undefined)).toBe(true);
  });
});
