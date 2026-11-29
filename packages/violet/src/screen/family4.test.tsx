// Family 4, Console and surfaces: Violet's report on core's one frame, her export through core's print part, one time
// stamp, her colour from core's list and her tap size. Every project here is made up.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { EXPORT_WORDS } from "@waterbots/core/consoleWords";
import { REPORT_SECTIONS } from "@waterbots/core/report";
import { emptyRecord, type ProjectRecord } from "@waterbots/core/record";
import D3Screen, { SCREEN_WORDS, type D3ScreenProps } from "./D3Screen.js";
import { REPORT_WORDS } from "./D3Report.js";

const by = { by: "site intake", note: "made up" } as const;
function made(): ProjectRecord {
  const r = emptyRecord();
  r.facts.name = "Made-up test project";
  r.facts.population = { value: { mode: "people", served: 1200 }, source: by };
  return r;
}
const render = (props: D3ScreenProps) => renderToStaticMarkup(<D3Screen {...props} />);
// Her report's root is core's one report now (rules 45 to 52), with her own mark on it.
const report = (html: string) => html.slice(html.indexOf("<div data-violet-report"));
const theReport = (html: string) => html.slice(html.indexOf("<div data-violet-report"));
const here = new URL(".", import.meta.url);
const read = (rel: string): string => readFileSync(new URL(rel, here), "utf8").replace(/\r\n/g, "\n");

describe("her report is on core's one frame (rules 45 to 52)", () => {
  it("has one masthead, the record and her part in the one order, and no second report inside it", () => {
    const r = theReport(render({ record: made(), place: "paid-site", view: "ex-ante" }));
    const order = [...r.matchAll(/data-report-section="([a-z]+)"/g)].map((m) => m[1]);
    expect(order).toEqual(["masthead", "record", "water", "how", "sources", "appendix"]);
    expect(r.match(/<h1>/g)).toHaveLength(1);
    expect(r.match(/This is a directional estimate, not a validated result\./g)).toHaveLength(1);
    expect(r).toContain(REPORT_WORDS.intro);
    for (const gone of ["Generated ", "WaterBots.AI · "]) expect(r).not.toContain(gone);
  });
  it("shows her inputs, her steps and their sources at the same depth as Calvin's (rule 51)", () => {
    const r = theReport(render({ record: made(), place: "free-site", lockView: "ex-ante" }));
    const appendix = r.slice(r.indexOf('data-report-section="appendix"'));
    for (const words of [REPORT_WORDS.values, REPORT_WORDS.steps, REPORT_WORDS.conditions]) expect(appendix).toContain(`<h4>${words}</h4>`);
    expect(appendix).toContain("data-report-values");
    expect(appendix).toContain("data-report-steps");
    // Each guidebook line points to the one numbered source, by number and page.
    expect(appendix).toMatch(/data-source-ref="vwba-2\.0">\[1\] Appendix D, [^<]*p\.\d+<\/span>/);
    expect(r).toContain('data-source="vwba-2.0">Volumetric Water Benefit Accounting 2.0');
  });
  it("names her version and her engine's in the one table", () => {
    const r = theReport(render({ record: made() }));
    expect(r).toMatch(/<th scope="row">Violet<\/th><td>\d+\.\d+\.\d+<\/td>/);
    expect(r).toMatch(/<th scope="row">Violet(&#x27;|’|')s D-3 engine<\/th><td>\d+\.\d+\.\d+<\/td>/);
  });
  it("is hidden on the page and carries an id for her Export", () => {
    const r = theReport(render({ record: made() }));
    expect(r).toMatch(/^<div data-violet-report="" data-view="ex-ante" id="violet-report-[^"]+" class="wb-report violet-report" data-wb-report="screening" data-wb-report-title="WaterBots.AI screening report" data-wb-report-hidden="">/);
    expect(r).toContain('data-report-agent="violet" style="--agent:#A457D4"');
  });
  // SWITCHED OFF 2026-11-29, never deleted: the four tests below read the older frame (its header, its section names, the footer's time stamp, its root).
  // The four above hold the one report. The note test after them still holds.
  it.skip("has the frame's header and its sections in core's order", () => {
    const r = report(render({ record: made(), place: "paid-site", view: "ex-ante" }));
    const order = [...r.matchAll(/data-report-section="([a-z]+)"/g)].map((m) => m[1]);
    expect(order).toEqual(["header", ...REPORT_SECTIONS.filter((s) => s !== "site")]);
    expect(r).toContain(`WaterBots.AI · ${REPORT_WORDS.title}`);
    expect(r).toContain("<h1>VWBA 2.0 D-3 Volume Provided</h1>");
    expect(r).toContain('data-report-stage="">Draft — pending expert review');
  });
  it.skip("keeps her words for each section, and her footer line", () => {
    const r = report(render({ record: made(), place: "free-site", lockView: "ex-ante" }));
    for (const words of ["Volumetric water benefit — result", REPORT_WORDS.steps, REPORT_WORDS.values, REPORT_WORDS.conditions]) expect(r).toContain(`<h2>${words}</h2>`);
    expect(r).toContain("Every figure here is worked out by the D-3 engine, step by step from the guidebook. No figure is made by AI.");
    expect(r).toContain("This is an estimate, not a checked result. Only an independent auditor checks a claim.");
    expect(r).toMatch(/data-report-footer="">Generated — · D-3 engine v\d+\.\d+\.\d+ · Violet \(VWBA 2\.0\)<\/footer>/);
  });
  it.skip("is hidden on the page, carries an id for her Export, and her colour on its own root", () => {
    const r = report(render({ record: made() }));
    expect(r).toMatch(/^<div data-violet-report="" data-view="ex-ante" id="violet-report-[^"]+" class="wb-report violet-report" data-wb-report="violet" data-wb-report-hidden="" style="--agent:#A457D4">/);
  });
  it("prints her notes in core's one table, and every note the person wrote", () => {
    const record = made();
    record.agents.violet = {
      notes: {
        peopleServed: { text: "Counted at a site visit.", changed: "2026-11-26T00:00:00Z", label: "People with access" },
        gone: { text: "A note on a value the report no longer shows.", changed: "2026-11-26T00:00:00Z", label: "An older value" },
      },
    } as NonNullable<ProjectRecord["agents"]["violet"]>;
    const r = report(render({ record, place: "paid-site" }));
    expect(r).toMatch(/class="wb-notes" data-report-notes=""><section data-notes-on-values="">/);
    expect(r).toContain("Counted at a site visit.");
    expect(r).toContain("A note on a value the report no longer shows.");
    expect(r).toContain("An older value");
  });
});

describe("one Export (rule 13)", () => {
  it("her button has the one name, with the line that says Save as PDF", () => {
    const html = render({ record: made() });
    expect(SCREEN_WORDS.export).toBe(EXPORT_WORDS.button);
    expect(html).toContain(`>${EXPORT_WORDS.button}</button>`);
    expect(html).toContain("Choose &quot;Save as PDF&quot; there.");
    expect(render({ record: made(), hideExportButton: true })).not.toContain(EXPORT_WORDS.button);
  });
  it("prints through core's print part, stamps the time in core's one way, also before a site's own export", () => {
    const screen = read("./D3Screen.tsx");
    expect(screen).toContain("if (report) void printReport(report, exportMode !== undefined ? { mode: exportMode } : {}).then(setExportOutcome);");
    expect(screen).not.toContain("window.print()");
    // The report prints the day only (rule 45).
    expect(screen).toMatch(/function exportReport\(\) \{\n    setPrintAt\(isoDay\(new Date\(\)\)\);/);
    expect(screen).not.toContain("toISOString());\n  }");
  });
  // The sites' walk of core 0.6.0 (27 Nov): a small or built-in screen (shared rule 22).
  it("a site in an app's browser tells her Export to open the report in its own tab, and it says so", () => {
    const tab = render({ record: made(), exportMode: "tab" });
    expect(tab).toContain('data-export-mode="tab"');
    expect(tab).toContain(EXPORT_WORDS.hintTab.replace(/"/g, "&quot;"));
    expect(tab).not.toContain("Your browser opens a print window");
    expect(render({ record: made() })).toContain('data-export-mode="print"');
  });
});

describe("readable text (shared rule 21)", () => {
  it("her body text is 16 pixels, no text is under 14, a box is 16, and no text uses the faintest grey", () => {
    const css = read("../styles.css");
    expect(css).toMatch(/^\.violet-d3 \{[^}]*font-size: 16px;/m);
    for (const m of css.matchAll(/font-size: (\d+(?:\.\d+)?)px/g)) expect(Number(m[1])).toBeGreaterThanOrEqual(14);
    expect(css).not.toMatch(/(?<![-\w])color: var\(--fg-4\)/);
    expect(css).toContain(".violet-d3 { --fg-4: var(--fg-3, #5e6d77); --agent-text: color-mix(in oklab, var(--agent) 75%, #000000); }");
    expect(css).toMatch(/\.violet-d3 select, \.violet-d3 textarea \{ font-size: 16px; \}/);
    expect(css).toMatch(/\.violet-d3 \[data-tile\] \[data-status\] \{ padding: 0 5px; font-size: 14px; line-height: normal; \}/);
    // Her tile's figure is a darker shade of Orchid, which passes the contrast test.
    expect(css).toContain("--agent-text: color-mix(in oklab, var(--agent) 75%, #000000);");
    expect(css).toMatch(/\.violet-d3 \[data-tile-total\] \{ min-height: 15px; color: var\(--agent-text\);/);
  });
});

describe("her colour and her tap size", () => {
  it("Orchid from core's list on her screen's root; her stylesheet reads only --agent", () => {
    expect(render({ record: made() })).toMatch(/^<section class="violet-d3"[^>]*style="--agent:#A457D4">/);
    const css = read("../styles.css");
    expect(css).not.toMatch(/--orchid/);
    expect(css).toMatch(/\.violet-d3 \[data-pinned-header\] \{[^}]*border-top: 3px solid var\(--agent\);/);
  });
  it("at every width, everything she shows to tap is at least 44 pixels (shared rule 20)", () => {
    const css = read("../styles.css");
    const tap = css.slice(css.indexOf("/* The tap size"), css.indexOf("/* READABLE TEXT"));
    for (const sel of [".violet-d3 button", ".violet-d3 select", ".violet-d3 summary", ".violet-d3 input:not("]) expect(tap).toContain(sel);
    expect(tap).toMatch(/\{ min-height: var\(--wb-tap, 44px\); \}/);
    // Not only on a phone: the rules sit in no media query, and no button is 36 pixels any more.
    expect(tap).not.toContain("@media");
    expect(css).not.toContain("(pointer: coarse)");
    expect(css).not.toContain("min-height: 36px");
  });
  it("her own print rules are gone: core's print part prints her report", () => {
    const css = read("../styles.css");
    expect(css).not.toContain("@media print");
    expect(css).not.toContain("visibility: hidden");
  });
});

describe("the built stylesheet carries core's frame first", () => {
  const built = new URL("../../dist/styles.css", here);
  it.runIf(existsSync(built))("dist/styles.css starts with core's report.css, then her own", () => {
    const css = readFileSync(built, "utf8").replace(/\r\n/g, "\n");
    const core = readFileSync(new URL("../../../core/src/report.css", here), "utf8").replace(/\r\n/g, "\n");
    expect(css.startsWith(core)).toBe(true);
    expect(css).toContain("/* Violet's screen styles");
  });
});
