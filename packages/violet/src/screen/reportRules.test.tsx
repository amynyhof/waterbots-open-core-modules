// Her report against rules 45 to 52, and her chat's block from her screen's run (30 Nov 2026). Every project is made up.
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { addGivenFacts, newProjectRecord, type ProjectRecord } from "@waterbots/core/record";
import { violetChatContext, violetRunContext } from "../agent/chat.js";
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
    expect(appendix).toContain('assumed, starting at <span class="wb-report-ref" data-source-ref="vwba-2.0">[1] Appendix D, D-3, Option 3, p.46</span>');
    expect(appendix).toMatch(/data-report-conditions="">.*data-source-ref="vwba-2\.0">\[1\] Appendix D/);
  });
  it("one unit form throughout: a year", () => {
    const r = theReport(renderToStaticMarkup(<D3Screen record={made()} />));
    expect(r).not.toContain("per year");
    expect(r).toContain("8,760 m³ a year");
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
  it("the block built from d3.run is the block built from the same input and result: one figure", () => {
    let block = "";
    let expected = "";
    function Seat() {
      const d3 = useD3State({ record: made(), place: "free-site" });
      const turn = { place: "free-site" as const, projectName: "Made-up village borehole", facts: made().facts };
      block = violetRunContext(d3.run, turn);
      expected = violetChatContext({ ...turn, input: d3.input, result: d3.result });
      return null;
    }
    renderToStaticMarkup(<Seat />);
    expect(block).toBe(expected);
    expect(block).toContain("8,760");
  });
});
