// His report against rules 45 to 52, after Session A's export of core 0.6.4 (30 Nov 2026). Every project is made up.
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { SourceRef } from "@waterbots/core/report";
import { addGivenFacts, newProjectRecord } from "@waterbots/core/record";
import CalculatorWork from "./CalculatorWork";
import { useCalculatorState } from "./useCalculatorState";
import { GS_V2 } from "./reportSources";
import type { CalvinProject } from "./state";
import type { ReportSlots } from "./ReportView";

const project = (extra: Partial<CalvinProject> = {}): CalvinProject => ({
  name: "Made-up village borehole",
  standards: [],
  technology: "CWS",
  country: "KEN",
  population: { mode: "people", served: 1200 },
  ...extra,
});
function report(p: CalvinProject, slots: ReportSlots = {}, exAnteSliders = true): string {
  function Seat() {
    const calc = useCalculatorState(p, { exAnteSliders });
    return <CalculatorWork calc={calc} project={p} appVersion="0.0.0" tab="report" report={slots} />;
  }
  const html = renderToStaticMarkup(<Seat />);
  return html.slice(html.indexOf("<div data-calvin-report"));
}
const appendix = (html: string) => html.slice(html.indexOf('data-report-section="appendix"'));

describe("rule 47: sources by number", () => {
  it("the working's value rows point to the numbered list, never the source's full words", () => {
    const a = appendix(report(project()));
    for (const words of ["Methodology V2.0", "V2.0 SDWS", "GS4GG Tool 05", "A6.4-AMT-009", "CDM TOOL33", "UN WPP 2024"]) expect(a).not.toContain(words);
    for (const id of ["gs-429-v2-methodology", "gs-457-daf", "a64-amt-009-fnrb", "cdm-tool33", "un-wpp-2024-pop-age1"]) expect(a).toContain(`data-source-ref="${id}">[`);
  });
  it("the DAF floor's row points to the DAF tool's own number, not the method's (Session A's export of core 0.6.5)", () => {
    // A country with no row in the DAF table takes the tool's floor, cited "457 §5.7.1(b), PDF p.8".
    const a = appendix(report(project({ country: "BEN" })));
    expect(a).toContain('data-source-ref="gs-457-daf">[2] §5.7.1(b), PDF p.8</span>');
    expect(a).not.toMatch(/457 <span|data-source-ref="gs-429-v2-methodology">\[1\] §5\.7\.1/);
  });
  it("every pointer has its number: each document it points to is in the list", () => {
    const html = report(project());
    const pointed = new Set([...html.matchAll(/data-source-ref="([^"]+)"/g)].map((m) => m[1]));
    const listed = new Set([...html.matchAll(/<li data-source="([^"]+)"/g)].map((m) => m[1]));
    for (const id of pointed) expect(listed.has(id), id).toBe(true);
    for (const id of listed) expect(pointed.has(id), `listed but never pointed to: ${id}`).toBe(true);
  });
});

describe("rule 47: each thing once", () => {
  it("an assumed value is in the one list, and never again as a row of the working", () => {
    const html = report(project());
    expect(html).toContain("<li>Days a year the system runs: 347</li>");
    expect(appendix(html)).not.toMatch(/data-vtag="assumed"/);
    expect(appendix(html)).toContain("assumed for this first estimate and listed with the carbon estimate: Days the system was operational for end-users");
    // The stoves and fuels, assumed, are in the list only.
    expect(appendix(html)).not.toContain("The stoves and fuels the project replaces");
  });
  it("one unit form throughout: tCO₂e a year", () => {
    const html = report(project());
    expect(html).not.toContain("tCO₂e/yr");
    expect(html).not.toContain("ML/yr");
    expect(html).toContain("tCO₂e a year");
  });
});

describe("rule 49: short forms spelled out at first use, in every part", () => {
  it("in his section and in his working, each on its own", () => {
    const html = report(project());
    const section = html.slice(html.indexOf('data-report-section="carbon"'), html.indexOf('data-report-section="how"'));
    expect(section).toContain("Method 1, community water supply (CWS)");
    const a = appendix(html);
    expect(a).toContain("Safe Drinking Water Supply (SDWS)");
    expect(a).toContain("Intergovernmental Panel on Climate Change (IPCC)");
    expect(a).toContain("greenhouse gas (GHG)");
    expect(a).toContain("downward adjustment factor (DAF)");
    expect(a.match(/Intergovernmental Panel on Climate Change/g)).toHaveLength(1);
  });
  it("the transition's Paris Agreement Aligned sentence spells out PAA once (Session A's export of core 0.6.5)", () => {
    const html = report(project({ creditedUnderV1: true, analysis: { fnrbFiledV1: 0.3 } }));
    expect(html).toContain("with the Paris Agreement: the Paris Agreement Aligned (PAA)");
    expect(html.match(/Paris Agreement Aligned \(PAA\)/g)).toHaveLength(2); // the sentence, and the method's line in the sources
    expect(html).not.toContain("“Paris Agreement Aligned (PAA)”");
  });
});

describe("rules 45 and 46: his own Export takes the site's record and footer lines", () => {
  const by = { by: "person", note: "made up" } as const;
  it("the full record when the site passes it, and its kept and contact lines", () => {
    const record = addGivenFacts(newProjectRecord(), "wellington", { name: "Made-up village borehole", does: "A new borehole for a made-up village", country: "KEN", population: { mode: "people", served: 1200 } }).record;
    record.facts.stage = { value: "paper", source: by };
    const html = report(project(), { record, kept: null, contact: "A made-up contact line." });
    expect(html).toContain('<th scope="row">Description</th>');
    expect(html).toContain('<th scope="row">Stage</th><td>Planning</td>');
    expect(html).toContain("<p>A made-up contact line.</p></footer>");
    expect(html).not.toContain("Nothing from this visit is kept");
  });
  it("with no footer lines given, the same default line as every report", () => {
    expect(report(project())).toContain("Nothing from this visit is kept on this site.");
  });
  it("a site's own crediting-period row can point to the numbered list, by the ids he exports (rule 47)", () => {
    const html = report(project(), { afterPopulation: <p>Crediting period: 5 years <SourceRef id={GS_V2.id} at="§3.3.1" /></p> });
    expect(html).toContain('<span class="wb-report-ref" data-source-ref="gs-429-v2-methodology">[1] §3.3.1</span>');
  });
});

describe("rule 47, each thing once: his notes point to his one list (the open site's export, 30 Nov)", () => {
  it("an assumed value's note is the list's sentence, and is not repeated in the notes table", () => {
    function Seat() {
      const calc = useCalculatorState(project(), { exAnteSliders: true, place: "free-site" });
      return <CalculatorWork calc={calc} project={project()} appVersion="0.0.0" tab="report" />;
    }
    const html = renderToStaticMarkup(<Seat />);
    const r = html.slice(html.indexOf("<div data-calvin-report"));
    expect(r).toContain("The note on each assumed value is the sentence over the list with the carbon estimate.");
    expect(r.match(/Days a year the system runs: 347/g)).toHaveLength(1);
    const notes = r.slice(r.indexOf('data-report-notes=""'));
    for (const label of ["Days of operation a year", "Share of water tests that pass"]) expect(notes).not.toContain(`<th scope="row">${label}`);
  });
});
