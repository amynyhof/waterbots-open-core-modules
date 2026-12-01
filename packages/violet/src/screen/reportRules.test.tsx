// Her report against rules 45 to 52, and her chat's block from her screen's run (30 Nov 2026). Every project is made up.
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { addGivenFacts, newProjectRecord, type ProjectRecord } from "@waterbots/core/record";
import * as chat from "../agent/chat.js";
import * as main from "../index.js";
import { violetRunContext } from "../agent/chat.js";
import { d3Run } from "../agent/tools.js";
import D3Screen from "./D3Screen.js";
import { useD3State } from "./useD3State.js";

const made = (): ProjectRecord =>
  addGivenFacts(newProjectRecord(), "wellington", {
    name: "Made-up village borehole",
    does: "A new borehole for a made-up village",
    population: { mode: "people", served: 1200 },
    accessLevel: "full",
    withoutProjectM3PerYear: 0,
    waterSource: "new",
    treatment: "none",
    homeUse: "yes",
    country: "KEN",
  }).record;
const theReport = (html: string) => html.slice(html.indexOf("<div data-violet-report"));

describe("rule 47: her rows point to the numbered list", () => {
  it("wherever a line cites the guidebook, at its start or inside it, never in full words", () => {
    const r = theReport(renderToStaticMarkup(<D3Screen record={made()} place="free-site" />));
    const appendix = r.slice(r.indexOf('data-report-section="appendix"'));
    expect(appendix).not.toContain("VWBA 2.0,");
    // The days of access are assumed, so their line is in the assumed list now, not the working (rule 47).
    expect(appendix).toContain('data-source-ref="vwba-2.0">[1] Appendix D, Table D3.3, p.46</span>');
    expect(appendix).toMatch(/data-report-conditions="">.*data-source-ref="vwba-2\.0">\[1\] Appendix D/);
  });
  it("one unit form throughout: a year", () => {
    const r = theReport(renderToStaticMarkup(<D3Screen record={made()} />));
    expect(r).not.toContain("per year");
    expect(r).toContain("8,760 m³ a year");
  });
});

describe("rule 53: the pathway's one name (F4.5)", () => {
  it("her screen and her report say Volumetric water benefits, never water benefits alone or the water estimate", () => {
    const html = renderToStaticMarkup(<D3Screen record={made()} />);
    expect(html).toContain('<span data-pill="">Volumetric water benefits</span>');
    expect(theReport(html)).toContain("<h2>2. Volumetric water benefits estimate</h2>");
    const found = /.{30}(?:(?<!volumetric )water benefits?\b|water estimate|water-benefit).{10}/i.exec(html);
    expect(found?.[0]).toBeUndefined();
    expect(html).not.toMatch(/"Water"|>Water</);
  });
});

describe("rules 45 and 46: her own Export", () => {
  it("shows the full record the site passes, and takes the same footer lines as every report", () => {
    const r = theReport(renderToStaticMarkup(<D3Screen record={made()} reportFooter={{ kept: null, contact: "A made-up contact line." }} />));
    expect(r).toContain('<th scope="row">Description</th>');
    expect(r).toContain('<th scope="row">People served</th><td>1,200 people</td>');
    expect(r).toContain("<p>A made-up contact line.</p></footer>");
    expect(r).not.toContain("Nothing from this visit is kept");
    expect(theReport(renderToStaticMarkup(<D3Screen record={made()} />))).toContain("Nothing from this visit is kept on this site.");
  });
  it("shows the same record when a site passes its own state instead", () => {
    function Seat() {
      const d3 = useD3State({ record: made() });
      return <D3Screen state={d3} />;
    }
    expect(theReport(renderToStaticMarkup(<Seat />))).toContain('<th scope="row">Description</th>');
  });
});

describe("her chat reads her screen's run (the coach, 29 Nov)", () => {
  it("the block built from d3.run is the block for the same run: one figure", () => {
    let block = "";
    let expected = "";
    function Seat() {
      const d3 = useD3State({ record: made(), place: "free-site" });
      const turn = { place: "free-site" as const, projectName: "Made-up village borehole", facts: made().facts };
      block = violetRunContext(d3.run, turn);
      expected = violetRunContext(d3Run(d3.input, d3.run.stop), turn);
      return null;
    }
    renderToStaticMarkup(<Seat />);
    expect(block).toBe(expected);
    expect(block).toContain("8,760");
  });
  it("the old path that took any input and result is gone: the only way to build her turn reads the run (the outside review of 30 Nov)", () => {
    expect("violetChatContext" in chat).toBe(false);
    expect("violetChatContext" in main).toBe(false);
    expect(typeof main.violetRunContext).toBe("function");
  });
});

describe("rule 47, each thing once: an assumed value shows once, in her assumed list (the open site's export, 30 Nov)", () => {
  it("her working and her notes point to the list, and never repeat the value", async () => {
    const { violetAgentNoteLines } = await import("../exportNotes.js");
    const { violetReportPart } = await import("./D3Report.js");
    const { ScreeningReport } = await import("@waterbots/core/report");
    const { d3InputFromRecord } = await import("../record.js");
    const { computeD3 } = await import("../d3/compute.js");
    const input = d3InputFromRecord(made(), "ex-ante");
    const result = computeD3(input);
    // Her words and number style come from her package: the site passes neither.
    const html = renderToStaticMarkup(<ScreeningReport prepared="2026-11-30" water={violetReportPart({ input, result, noteLines: violetAgentNoteLines(result) })} />);
    expect(html.match(/Days of access in a year: 365 days/g)).toHaveLength(1);
    expect(html).toContain("assumed for this first estimate and listed with the volumetric water benefits estimate: Days of access in a year.");
    expect(html).toContain("The note on each assumed value is the sentence over the list with the volumetric water benefits estimate.");
    expect(html).not.toContain("Days of access in a year is an assumed value for now");
    expect(html).toContain("The volume is worked out from the people served (handpumps, household systems).");
  });
  it("her own words and number style are exported for the sites", async () => {
    const words = await import("../screen.js");
    expect(words.D3_OPTION_WORDS.beneficiaries).toBe("From the people served (handpumps, household systems)");
    expect(words.D3_VIEW_WORDS["ex-ante"]).toBe("Before the project runs");
    expect(words.d3Shown(8760)).toBe("8,760");
    expect(words.d3Shown("full")).toBe("full access");
  });
});
