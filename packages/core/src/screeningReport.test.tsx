// The one report (shared console page, family 4, rules 45 to 52), the accuracy line (rule 50) and the chips every agent
// offers (rule 43). Every project here is made up.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ACCURACY_CHECKS, accuracyLine, latestCheck, type AccuracyCheck } from "./accuracy";
import { ANSWER_FIELDS } from "./chat";
import { ANSWERS_SCHEMA } from "./chips";
import { reportTitle } from "./print";
import { emptyRecord } from "./record";
import {
  RECORD_TITLES,
  REPORT_WORDS,
  RecordTable,
  ScreeningReport,
  SourceRef,
  isoDay,
  numberSources,
  preparedDay,
  recordRows,
  type CalculatorPart,
  type ReportPart,
} from "./report";

const GUIDE = { id: "guide", title: "A made-up guidebook", detail: "Made-up publisher, 2025", link: "https://example.org/guide" };
const METHOD = { id: "method", title: "A made-up method" };

const carbon: CalculatorPart = {
  agent: "calvin",
  agentName: "Calvin",
  version: "9.9.9",
  engines: [{ name: "Calvin's calculator", version: "1.2.3" }],
  body: (
    <p>
      Carbon part, see <SourceRef id="method" at="§7.3.8" />.
    </p>
  ),
  working: <p>Carbon working.</p>,
  assumed: [{ label: "Days a year the system runs", value: "347" }],
  sources: [METHOD, GUIDE],
};
const water: CalculatorPart = {
  agent: "violet",
  agentName: "Violet",
  version: "8.8.8",
  body: (
    <p>
      Water part, see <SourceRef id="guide" at="p.46" />.
    </p>
  ),
  working: <p>Water working.</p>,
  assumed: [],
  sources: [GUIDE],
};
const record: ReportPart = { agent: "wellington", agentName: "Wellington", body: <p>The record.</p>, version: "7.7.7" };
const funding: ReportPart = { agent: "phoebe", agentName: "Phoebe", body: <p>Funding.</p> };
const partners: ReportPart = { agent: "bridget", agentName: "Bridget", body: <p>Partners.</p> };

const render = (extra: Partial<Parameters<typeof ScreeningReport>[0]> = {}) =>
  renderToStaticMarkup(<ScreeningReport id="r1" prepared="2026-11-29" record={record} funding={funding} partners={partners} carbon={carbon} water={water} {...extra} />);
const sections = (html: string) => [...html.matchAll(/data-report-section="([a-z]+)"/g)].map((m) => m[1]);

describe("one masthead (rule 45)", () => {
  it("is the header of the target (the organization left, the date right), the title and the directional line, once", () => {
    const html = render();
    expect(html).toContain('<div class="wb-report-org-line" data-report-org-line=""><span data-report-organization="">waterbots.ai</span><span class="wb-report-prepared" data-report-prepared="">29 November 2026</span></div><h1>Screening report</h1>');
    expect(renderToStaticMarkup(<ScreeningReport prepared="2026-11-29" organization=" A made-up water trust " record={record} />)).toContain('<span data-report-organization="">A made-up water trust</span>');
    expect(html).not.toContain("wb-report-kicker");
    expect(html.match(/This is a directional estimate, not a validated result\./g)).toHaveLength(1);
    expect(html.match(/<h1>/g)).toHaveLength(1);
    expect(html).not.toMatch(/open\.waterbots\.ai|waterbots-open-core-modules|\d{2}:\d{2}/);
  });
  it("gives the page its own title, which printing and the report's own tab use", () => {
    expect(render()).toContain('data-wb-report-title="WaterBots.AI screening report"');
    expect(REPORT_WORDS.pageTitle).toBe("WaterBots.AI screening report");
    const el = { getAttribute: (n: string) => (n === "data-wb-report-title" ? REPORT_WORDS.pageTitle : null), querySelector: () => ({ textContent: "Screening report" }) };
    expect(reportTitle(el as unknown as HTMLElement)).toBe("WaterBots.AI screening report");
  });
  it("prints the day only, read in the time zone given", () => {
    expect(preparedDay(new Date("2026-11-29T23:30:00Z"), "UTC")).toBe("29 November 2026");
    expect(isoDay(new Date("2026-11-29T23:30:00Z"), "Pacific/Auckland")).toBe("2026-11-30");
    expect(isoDay("2026-11-29")).toBe("2026-11-29");
  });
});

describe("one order (rule 46)", () => {
  it("record, funding paths, partners and place, carbon, water, how made, sources, appendix; then the footer", () => {
    const html = render();
    expect(sections(html)).toEqual(["masthead", "record", "funding", "partners", "carbon", "water", "how", "sources", "appendix"]);
    for (const [n, words] of [[1, "Project record"], [2, "Funding paths"], [3, "Partners and place"], [4, "Carbon estimate"], [5, "Volumetric water benefits estimate"], [6, "How these figures were made"], [7, "Sources"], [8, "Appendix: each calculator&#x27;s full working"]] as const) {
      expect(html).toContain(`<h2>${n}. ${words}</h2>`);
    }
    expect(html).toMatch(/data-report-footer=""><p>Nothing from this visit is kept on this site\.<\/p><\/footer>/);
  });
  it("names each section's agent, in the agent's colour, but the project record, which is the person's", () => {
    const html = render();
    for (const name of ["Phoebe", "Bridget", "Calvin", "Violet"]) expect(html).toContain(`<p class="wb-report-by">${name}</p>`);
    expect(html).toContain('<section class="wb-report-section" data-report-section="record"><h2>1. Project record</h2>');
    expect(html).not.toContain('<p class="wb-report-by">Wellington</p>');
    expect(html).toContain('data-report-agent="calvin" style="--agent:#0E8A94"');
  });
  it("leaves out a section it does not have, and the numbers follow the sections it has", () => {
    const html = renderToStaticMarkup(<ScreeningReport prepared="2026-11-29" record={record} carbon={carbon} />);
    expect(sections(html)).toEqual(["masthead", "record", "carbon", "how", "sources", "appendix"]);
    expect(html).toContain("<h2>2. Carbon estimate</h2>");
  });
  it("a calculator's part is never a second report: its working sits in the appendix, under its name", () => {
    const html = render();
    const appendix = html.slice(html.indexOf('data-report-section="appendix"'));
    expect(appendix).toContain("<h3>Carbon estimate: Calvin</h3><p>Carbon working.</p>");
    expect(appendix).toContain("<h3>Volumetric water benefits estimate: Violet</h3><p>Water working.</p>");
    expect(html.slice(0, html.indexOf('data-report-section="appendix"'))).not.toContain("Carbon working.");
  });
  it("the paid site keeps its projects, so it can leave the free site's line out and give its own contact line", () => {
    const html = render({ kept: null, contact: "A made-up contact line." });
    expect(html).not.toContain(REPORT_WORDS.notKept);
    expect(html).toContain("<p>A made-up contact line.</p></footer>");
  });
});

describe("each thing said once (rule 47)", () => {
  it("numbers each source once, in the order the sections name them, and lines point to it by number", () => {
    expect(numberSources([record, carbon, water]).map((s) => s.id)).toEqual(["method", "guide"]);
    const html = render();
    expect(html.match(/data-source="guide"/g)).toHaveLength(1);
    expect(html).toContain('<span class="wb-report-ref" data-source-ref="method">[1] §7.3.8</span>');
    expect(html).toContain('<span class="wb-report-ref" data-source-ref="guide">[2] p.46</span>');
    expect(html).toContain('<li data-source="guide">A made-up guidebook. Made-up publisher, 2025. <a href="https://example.org/guide">https://example.org/guide</a></li>');
  });
  it("draws a source's address as a link only when it is safe (the second attack): an unsafe one is plain text", () => {
    for (const bad of ["javascript:alert(1)", "data:text/html,made-up", "//example.test/made-up"]) {
      const html = renderToStaticMarkup(<ScreeningReport prepared="2026-11-29" carbon={{ ...carbon, sources: [{ ...GUIDE, link: bad }] }} />);
      expect(html).not.toContain("<a href=\"" + bad);
      expect(html).toContain(bad);
    }
  });
  it("gives no number to a source no part named", () => {
    const html = renderToStaticMarkup(<ScreeningReport prepared="2026-11-29" carbon={{ ...carbon, sources: [] }} />);
    expect(html).toContain('data-source-ref="method">§7.3.8</span>');
  });
  it("lists the assumed values in one short list under one sentence", () => {
    const html = render();
    expect(html.match(new RegExp(REPORT_WORDS.assumed.replace(/\./g, "\\."), "g"))).toHaveLength(1);
    expect(html).toContain("<li>Days a year the system runs: 347</li>");
  });
  it("gives the versions once, in one table of each agent, and what it runs", () => {
    const html = render();
    expect(html.match(/data-report-versions/g)).toHaveLength(1);
    for (const [name, v] of [["Wellington", "7.7.7"], ["Calvin", "9.9.9"], ["Calvin&#x27;s calculator", "1.2.3"], ["Violet", "8.8.8"]]) expect(html).toContain(`<th scope="row">${name}</th><td>${v}</td>`);
  });
  it("shows the record under rule 39's titles, only what the record holds", () => {
    const r = emptyRecord();
    r.facts.name = "Made-up project";
    r.facts.stage = { value: "paper", source: { by: "wellington", note: "made up" } };
    r.facts.population = { value: { mode: "households", served: 300 }, source: { by: "wellington", note: "made up" } };
    r.place.country = { value: "KEN", source: { by: "wellington", note: "made up" } };
    expect(recordRows(r, { countryName: (iso) => (iso === "KEN" ? "Kenya" : undefined) })).toEqual([
      { title: "Name", value: "Made-up project" },
      { title: "Stage", value: "Planning" },
      { title: "People served", value: "300 households" },
      { title: "Location", value: "Kenya" },
    ]);
    expect(Object.values(RECORD_TITLES)).toEqual(["Name", "Description", "Type", "Stage", "People served", "Location"]);
    expect(renderToStaticMarkup(<RecordTable rows={recordRows(r)} />)).toContain('<th scope="row">Stage</th><td>Planning</td>');
  });
});

describe("the accuracy line (rule 50)", () => {
  const checks: AccuracyCheck[] = [
    { agent: "calvin", engineVersion: "1.2.3", checkedOn: "2026-11-01", filings: 4, averageGap: "3%" },
    { agent: "calvin", engineVersion: "1.2.3", checkedOn: "2026-11-20", filings: 5, averageGap: "2%" },
    { agent: "calvin", engineVersion: "1.2.3", checkedOn: "2026-12-05", filings: 6, averageGap: "1%" },
    { agent: "calvin", engineVersion: "1.2.2", checkedOn: "2026-11-25", filings: 5, averageGap: "9%" },
  ];
  it("holds Session A's check of 29 Nov, keyed to the carbon engine it ran on, and never the largest gap", () => {
    expect(ACCURACY_CHECKS).toEqual([{ agent: "calvin", engineVersion: "0.19.0", checkedOn: "2026-11-29", filings: 5, averageGap: "0.003%" }]);
    for (const c of ACCURACY_CHECKS) expect(Object.keys(c).sort()).toEqual(["agent", "averageGap", "checkedOn", "engineVersion", "filings"]);
    expect(accuracyLine("calvin", "0.19.0", "2026-11-29")).toBe(
      "As of this report's date, using the agent versions listed above, the carbon calculator matched 5 real filings to within 0.003% on average.",
    );
  });
  it("is keyed to the engine's version, not the agent's: no line for another engine, or a part with none", () => {
    expect(render({ accuracyChecks: checks })).not.toContain("data-report-accuracy");
    expect(render({ accuracyChecks: checks, carbon: { ...carbon, engineVersion: "1.2.3" } })).toContain(
      "the carbon calculator matched 5 real filings to within 2% on average.",
    );
    expect(render({ accuracyChecks: checks, carbon: { ...carbon, engineVersion: "9.9.9" } })).not.toContain("data-report-accuracy");
  });
  it("takes the latest check for that exact engine version, made on or before the report's day", () => {
    expect(latestCheck("calvin", "1.2.3", "2026-11-29", checks)?.averageGap).toBe("2%");
    expect(latestCheck("calvin", "1.2.1", "2026-11-29", checks)).toBeNull();
    expect(accuracyLine("calvin", "1.2.3", "2026-11-10", checks)).toBe(
      "As of this report's date, using the agent versions listed above, the carbon calculator matched 4 real filings to within 3% on average.",
    );
  });
  it("keeps the deterministic line and never says made-up test cases", () => {
    const html = render();
    expect(html).toContain(REPORT_WORDS.deterministic.replace(/'/g, "&#x27;"));
    expect(html).not.toMatch(/made-up test cases|made-up inputs/i);
  });
});

describe("chips every time an agent asks a question with a few clear answers (rule 43)", () => {
  it("are in the fields every calculator agent's answer holds, as in every other agent's", () => {
    expect(ANSWER_FIELDS.answers).toBe(ANSWERS_SCHEMA);
    expect(ANSWERS_SCHEMA.description).toMatch(/^Every time the reply ends with a question that has a few clear answers, give them here\./);
  });
});

describe("the page's print settings (rule 45)", () => {
  it("set every top and bottom margin box, so the browser's own date, title and address stay off the page", () => {
    const css = readFileSync(new URL("./report.css", import.meta.url), "utf8");
    for (const box of ["top-left", "top-center", "top-right", "bottom-left", "bottom-center"]) expect(css).toContain(`@${box} { content: ""; }`);
    // The page number sits at the bottom right (round 3, item 6).
    expect(css).toContain('@bottom-right { content: "Page " counter(page) " of " counter(pages); font-size: 9px; }');
  });
});
