// Family 4, Console and surfaces: Calvin's report on core's one frame, his export through core's print part, his colour
// (M5.4) and his tap size (M5.3). Every project here is INVENTED.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { EXPORT_WORDS } from "@waterbots/core/consoleWords";
import { REPORT_SECTIONS } from "@waterbots/core/report";
import CalculatorControls from "./CalculatorControls";
import CalculatorWork from "./CalculatorWork";
import { useCalculatorState, type CalculatorOptions, type CalculatorState } from "./useCalculatorState";
import { seedCalcState, type CalvinProject } from "./state";
import { applySlider, sliderSpecs } from "./exAnte";

const project = (extra: Partial<CalvinProject> = {}): CalvinProject => ({
  name: "Invented test project",
  standards: [],
  technology: "CWS",
  country: "KEN",
  population: { mode: "people", served: 1200 },
  ...extra,
});
function mount(p: CalvinProject, options: CalculatorOptions = {}, tab = "calculator"): { calc: CalculatorState; html: string; lens: string } {
  let calc: CalculatorState | undefined;
  function Seat() {
    calc = useCalculatorState(p, options);
    return <CalculatorWork calc={calc} project={p} appVersion="0.0.0" tab={tab} />;
  }
  const html = renderToStaticMarkup(<Seat />);
  // The controls are drawn by the centre screen now (the console's second pass, B2). Alone, they are the old lens's markup.
  const lens = renderToStaticMarkup(<CalculatorControls calc={calc!} />);
  return { calc: calc!, html, lens };
}
const here = new URL(".", import.meta.url);
const read = (rel: string): string => readFileSync(new URL(rel, here), "utf8");
const screenFiles = () => readdirSync(here).filter((f) => f.endsWith(".tsx") && !f.includes(".test."));

describe("his report is on core's one frame (rules 45 to 52)", () => {
  const theReport = (html: string) => html.slice(html.indexOf("<div data-calvin-report"));
  it("has one masthead, the record and his part in the one order, and no second report inside it", () => {
    const report = theReport(mount(project()).html);
    const order = [...report.matchAll(/data-report-section="([a-z]+)"/g)].map((m) => m[1]);
    expect(order).toEqual(["masthead", "record", "carbon", "how", "sources", "appendix"]);
    expect(report.match(/<h1>/g)).toHaveLength(1);
    expect(report).toContain('<span data-report-organization="">waterbots.ai</span>');
    expect(report.match(/This is a directional estimate, not a validated result\./g)).toHaveLength(1);
    for (const gone of ["Project details", "How these figures were produced", "On the use of these figures", "Generated ", "made-up"]) expect(report).not.toContain(gone);
  });
  it("names his version and his calculator's in the one table, and his method in the numbered sources", () => {
    const report = theReport(mount(project()).html);
    expect(report).toMatch(/<th scope="row">Calvin<\/th><td>\d+\.\d+\.\d+<\/td>/);
    expect(report).toMatch(/<th scope="row">Calvin’s carbon calculator<\/th>|<th scope="row">Calvin&#x27;s carbon calculator<\/th>/);
    expect(report).toContain('data-source="gs-429-v2-methodology"');
    expect(report).toMatch(/As per <span class="wb-report-ref" data-source-ref="gs-429-v2-methodology">\[1\] §7\.3\.8, version 2\.0<\/span>/);
  });
  it("lists his assumed values once, under the one sentence", () => {
    const report = theReport(mount(project()).html);
    expect(report).toContain("These values are assumed for this first estimate. Your own figures will change the result.");
    expect(report).toMatch(/<li>Days a year the system runs: 365<\/li>/);
    // A blank is nobody's figure: the metered volume nobody gave carries no "entered" tag.
    expect(report).toMatch(/data-vtag="none">Not given: a flow meter or operation sensor reading/);
  });
  it("a slider moved back to where it started does not make the value \"entered\" (the walk of 29 Nov)", () => {
    const state = seedCalcState(project());
    const litres = sliderSpecs(state).find((s) => s.key === "litres")!;
    const back = applySlider(state, litres, litres.start.value);
    expect(back.ok && back.patch.qpwEntered).toBe(false);
    const moved = applySlider(state, litres, 4.5);
    expect(moved.ok && moved.patch.qpwEntered).toBe(true);
  });
  it("a saved analysis's liters alone never make the value \"entered\"; the record's own figure does", () => {
    expect(seedCalcState(project({ analysis: { litresPerPersonPerDay: 4 } })).qpwEntered).toBe(false);
    expect(seedCalcState(project({ analysis: { litresPerPersonPerDay: 4.5, qpwEntered: true } })).qpwEntered).toBe(true);
    expect(seedCalcState(project({ lpcd: 4.5 })).qpwEntered).toBe(true);
  });
  it("carries the id his Export hands to core's print part, and no note line outside the appendix", () => {
    const { html, calc } = mount(project(), { place: "free-site" });
    expect(html).toContain(`id="${calc.reportId}" class="wb-report print-report" data-wb-report="screening"`);
    const report = theReport(html);
    expect(report.indexOf('class="wb-notes"')).toBeGreaterThan(report.indexOf('data-report-section="appendix"'));
  });
  // SWITCHED OFF 2026-11-29, never deleted: the four tests below read the older frame (its header, "Project details", the footer's time stamp). The four
  // above hold the one report.
  it.skip("has the frame's header and its sections in core's order", () => {
    const { html } = mount(project());
    const report = html.slice(html.indexOf('class="wb-report print-report"'));
    const order = [...report.matchAll(/data-report-section="([a-z]+)"/g)].map((m) => m[1]);
    expect(order).toEqual(["header", ...REPORT_SECTIONS.filter((s) => s !== "conditions" && s !== "site")]);
    expect(report).toContain("WaterBots.AI · PAA V2.0 Report");
    expect(report).toContain('data-report-stage="">Ex-ante estimate');
  });
  it.skip("keeps his own words for each section, and his footer line", () => {
    const { html } = mount(project());
    for (const words of ["Emission reductions — result", "Derivation — PAA V2.0 (computation order)", "Parameters &amp; defaults (appendix)", "How these figures were produced", "On the use of these figures"]) expect(html).toContain(`<h2>${words}</h2>`);
    expect(html).toMatch(/data-report-footer="">Generated — · calculator v[\d.]+ · WaterBots\.AI v0\.0\.0 · GS4GG Emissions Calculator \(Calvin\)\.<\/footer>/);
  });
  it.skip("the report carries the id his Export hands to core's print part", () => {
    const { html, calc } = mount(project());
    expect(calc.reportId).toMatch(/^calvin-report-/);
    expect(html).toContain(`id="${calc.reportId}" class="wb-report print-report" data-wb-report="calvin"`);
    expect(calc.exportOutcome).toBeNull();
  });
  it.skip("prints his notes in core's one table", () => {
    const { html } = mount(project(), { place: "free-site" });
    expect(html).toMatch(/class="wb-notes" data-report-section="notes"><section data-notes-on-values="">/);
  });
});

describe("one Export, the same words on both buttons (rule 13)", () => {
  it("both buttons have the one name, with the line that says Save as PDF", () => {
    const { lens } = mount(project());
    const report = mount(project(), {}, "report").html;
    for (const html of [lens, report]) {
      expect(html).toContain(`>${EXPORT_WORDS.button}</button>`);
      expect(html).toContain("Choose &quot;Save as PDF&quot; there.");
    }
    expect(report).not.toContain("Export (PDF)<");
  });
  it("a site that hides them hides both", () => {
    expect(mount(project(), { hideExportButton: true }).lens).not.toContain(EXPORT_WORDS.button);
    expect(mount(project(), { hideExportButton: true }, "report").html).not.toContain(EXPORT_WORDS.button);
  });
  it("prints through core's print part, never with the page's own print", () => {
    const hook = read("./useCalculatorState.ts");
    expect(hook).toContain("printReport(report, exportModeRef.current !== undefined ? { mode: exportModeRef.current } : {}).then(setExportOutcome)");
    expect(hook).not.toContain("window.print()");
  });
  // The sites' walk of core 0.6.0 (27 Nov): a small or built-in screen (shared rule 22).
  it("a site in an app's browser tells both his Export buttons to open the report in its own tab, and both say so", () => {
    const tab = { lens: mount(project(), { exportMode: "tab" }).lens, report: mount(project(), { exportMode: "tab" }, "report").html };
    for (const html of Object.values(tab)) {
      expect(html).toContain('data-export-mode="tab"');
      expect(html).toContain(EXPORT_WORDS.hintTab.replace(/"/g, "&quot;"));
      expect(html).not.toContain("Your browser opens a print window");
    }
    expect(mount(project(), { exportMode: "tab" }).calc.exportMode).toBe("tab");
    expect(mount(project()).calc.exportMode).toBeUndefined();
    expect(mount(project()).lens).toContain('data-export-mode="print"');
  });
});

describe("readable text (shared rule 21)", () => {
  // The free site's walk of core 0.6.1 (28 Nov): his status boxes set 14-pixel text; box text is 16.
  it("the text in his status boxes is 16 pixels: the facts asked for, the pump's emissions, and every refusal", () => {
    const work = read("./CalculatorWork.tsx");
    const boxes = [...work.matchAll(/<p className="t-body[^"]*" style=\{\{ fontSize: (\d+) \}\}/g)].map((m) => Number(m[1]));
    expect(boxes).toHaveLength(5);
    for (const size of boxes) expect(size).toBe(16);
    const missing = mount(project({ country: undefined })).html;
    expect(missing).toContain('<p class="t-body mt-2 text-fg-1" style="font-size:16px">The calculator can&#x27;t run yet');
  });
  it("no text on his screens is set under 14 pixels; his printed report keeps its own sizes", () => {
    for (const file of screenFiles().filter((f) => f !== "ReportView.tsx" && f !== "FallbackDial.tsx")) {
      for (const m of read(`./${file}`).matchAll(/fontSize: ?(\d+(?:\.\d+)?)/g)) expect(Number(m[1]), file).toBeGreaterThanOrEqual(14);
    }
  });
  it("his stylesheet sets body text at 16, captions and labels at 14, a box at 16, and no faintest grey", () => {
    const css = read("../styles.css");
    expect(css).toContain(".calvin-screen { --fg-4: var(--fg-3, #5e6d77); --agent-text: color-mix(in oklab, var(--agent) 75%, #000000); font-size: 16px; }");
    expect(css).toContain(".calvin-screen :is(.t-caption, .text-caption, .eyebrow) { font-size: 14px; }");
    expect(css).toContain(".calvin-screen .t-body { font-size: 16px; }");
    expect(css).toMatch(/\.calvin-screen select, \.calvin-screen textarea \{ font-size: 16px; \}/);
    expect(css).toContain(".calvin-screen button { font-family: inherit; font-size: inherit; }");
    expect(css).toContain(".calvin-screen :is(sub, sup) { font-size: 14px; }");
  });
  it("a figure in his colour is a darker shade of Reef, which passes the contrast test", () => {
    const css = read("../styles.css");
    expect(css).toContain("--agent-text: color-mix(in oklab, var(--agent) 75%, #000000);");
    for (const file of screenFiles()) expect(read(`./${file}`), file).not.toMatch(/style=\{\{ color: "var\(--agent\)" \}\}/);
  });
  it("no word on his screens or in his report is broken to narrow a column (the sites' walk, 27 Nov)", () => {
    for (const file of screenFiles()) expect(read(`./${file}`), file).not.toContain('"anywhere"');
  });
});

describe("one colour, Reef, from one token (M5.4)", () => {
  it("every root of his screens sets --agent from core's colour list", () => {
    const { html, lens } = mount(project());
    expect(html.startsWith('<div class="calvin-screen" data-agent="calvin" style="display:contents;--agent:#0E8A94">')).toBe(true);
    expect(lens.startsWith('<div class="calvin-screen" data-agent="calvin" style="display:contents;--agent:#0E8A94">')).toBe(true);
    expect(mount(project({ country: undefined })).html.startsWith('<div class="calvin-screen"')).toBe(true);
  });
  it("his screens and his stylesheet name no other colour for him", () => {
    for (const f of screenFiles()) expect(read(f), f).not.toMatch(/--tide|[a-z:-]+-tide\b/);
    const css = read("../styles.css");
    expect(css).not.toContain("--tide");
    expect(css).toMatch(/\.calvin-pin \{[^}]*border-top: 3px solid var\(--agent\);/);
    expect(css).not.toMatch(/\.calvin-pin \{[^}]*--agent:/);
  });
});

describe("big enough to tap at every width (M5.3; shared rule 20)", () => {
  it("at every width, his rows, buttons, boxes, tabs and folds are at least 44 pixels", () => {
    const css = read("../styles.css");
    const tap = css.slice(css.indexOf("/* The tap size"), css.indexOf("/* A box's text"));
    for (const sel of [".calvin-screen button", ".calvin-screen select", ".calvin-screen summary", '.calvin-screen [role="tab"]', ".calvin-screen input:not("]) expect(tap).toContain(sel);
    expect(tap).toMatch(/\{ min-height: var\(--wb-tap, 44px\); \}/);
    expect(tap).toMatch(/\.calvin-screen \.calvin-row \{ min-height: var\(--wb-tap, 44px\); align-items: center; \}/);
    // Not only on a phone: the rules sit in no media query.
    expect(tap).not.toContain("@media");
    expect(css).not.toContain("(pointer: coarse)");
  });
  it("his value rows carry the row class the rule reads", () => {
    expect(mount(project()).html).toContain('class="calvin-row');
  });
});

describe("the built stylesheet carries core's frame first", () => {
  const built = new URL("../../../../dist/styles.css", here);
  it.runIf(existsSync(built))("dist/styles.css starts with core's report.css, then Calvin's own", () => {
    const css = readFileSync(built, "utf8").replace(/\r\n/g, "\n");
    const core = readFileSync(new URL("../../../../../core/src/report.css", here), "utf8").replace(/\r\n/g, "\n");
    expect(css.startsWith(core)).toBe(true);
    expect(css).toContain("/* Calvin's stylesheet");
  });
});

// The console's second pass (B2 and B9): a tool is the centre, never a rail slot. The controls are part of the one centre
// screen, and there is no separate lens for a site to mount in the rail.
describe("the controls are in the centre screen (the console's second pass)", () => {
  it("the centre screen draws the Export control after the work, on the calculator tab and on the report tab", () => {
    for (const tab of ["calculator", "report"]) {
      const html = mount(project(), {}, tab).html;
      expect(html).toContain(EXPORT_WORDS.button);
    }
    const html = mount(project()).html;
    expect(html.lastIndexOf(EXPORT_WORDS.button)).toBeGreaterThan(html.indexOf("data-figure-block"));
  });
  it("draws the host's own header and the read-only reason, and leaves Export out when the site hides it", () => {
    let calc: CalculatorState | undefined;
    function Seat() {
      calc = useCalculatorState(project(), { readOnly: true });
      return <CalculatorWork calc={calc} project={project()} appVersion="0.0.0" tab="calculator" header={<p>The host&apos;s own header</p>} readOnlyReason="Made-up reason this seat cannot save." />;
    }
    const html = renderToStaticMarkup(<Seat />);
    expect(html).toContain("The host&#x27;s own header");
    expect(html).toContain("Made-up reason this seat cannot save.");
    expect(mount(project(), { hideExportButton: true }, "calculator").html).not.toContain(EXPORT_WORDS.button);
  });
  it("the screen entry no longer offers a lens, and no source file says the rail holds one", () => {
    const entry = readFileSync(new URL("../../../screen.ts", import.meta.url), "utf8");
    expect(entry).not.toContain("CalculatorLens");
    expect(existsSync(new URL("./CalculatorLens.tsx", import.meta.url))).toBe(false);
    const here = new URL("./", import.meta.url);
    const stale = readdirSync(here).filter((f) => /\.tsx?$/.test(f) && !f.endsWith(".test.tsx") && /leaf lens|rail's leaf|CalculatorLens/.test(readFileSync(new URL(f, here), "utf8")));
    expect(stale).toEqual([]);
  });
});
