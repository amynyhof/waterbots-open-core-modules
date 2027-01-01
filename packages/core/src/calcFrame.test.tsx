// The one calculator frame (the maintainer, 25 Dec 2026, F4.41). Every value here is made up.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { CalcFormula, CalcHero, CalcPerformance, CalcRecordFacts, CalcSlider, CalcStepRow, CalcTag, CalcValueBox } from "./calcFrame";
import { NotesProvider } from "./moduleFrame";

describe("the frame's pieces, drawn as Calvin's", () => {
  it("a tag says its state, and an assumed one is amber in the stylesheet", () => {
    expect(renderToStaticMarkup(<CalcTag state="assumed" />)).toContain('data-calc-tag="assumed"');
    expect(readFileSync(new URL("./base.css", import.meta.url), "utf8")).toMatch(/\[data-calc-tag="assumed"\][^}]*--amber/);
  });
  it("a slider: the line with its tag, box and unit, the track, its two ends and its lines; the frame computes nothing", () => {
    const html = renderToStaticMarkup(<CalcSlider id="days" label="Days" tag="assumed" box={<input />} unit="days" value={300} min={0} max={365} ends={{ floor: "0 days", ceiling: "365 days" }} lines={[{ text: "A made-up line." }]} onSlide={() => {}} />);
    expect(html).toMatch(/data-calc-slider-head[\s\S]*data-calc-tag="assumed"[\s\S]*<input\/>[\s\S]*data-calc-unit[\s\S]*type="range"[\s\S]*data-end="floor">0 days[\s\S]*A made-up line\./);
  });
  it("a typed box on the paid screen has the same line and no track", () => {
    const html = renderToStaticMarkup(<CalcValueBox id="days" label="Days" tag={null} box={<input />} unit="days" />);
    expect(html).toContain('data-calc-box=""');
    expect(html).not.toContain('type="range"');
  });
  it("a step row folds open to what the calculator gives it", () => {
    const html = renderToStaticMarkup(<CalcStepRow id="x" label="A made-up value" tag="calculated" amount="1 m³"><p>How.</p></CalcStepRow>);
    expect(html).toMatch(/<details data-calc-step="x"><summary>[\s\S]*A made-up value[\s\S]*calculated[\s\S]*1 m³<\/span><\/summary><div data-calc-step-body=""><p>How\.<\/p>/);
  });
});

describe("one calculator screen's three questions (the maintainer's boards of 31 Dec 2026)", () => {
  it("what we are calculating: the label, the big number with its unit, and its line", () => {
    const html = renderToStaticMarkup(<CalcHero about="A made-up figure" value="12" unit="units a year" line="A made-up line." />);
    expect(html).toContain("What we are calculating · A made-up figure");
    expect(html).toMatch(/data-calc-hero-value=""[^>]*>12<[\s\S]*units a year[\s\S]*A made-up line\./);
  });
  it("where my project information lives: the record's facts, and the way to the record only where the site has one", () => {
    const facts = [{ label: "Location", value: "A made-up place" }];
    expect(renderToStaticMarkup(<CalcRecordFacts facts={facts} />)).not.toContain("Open the record");
    const html = renderToStaticMarkup(<CalcRecordFacts facts={facts} onOpenRecord={() => {}} />);
    expect(html).toContain("From your project record");
    expect(html).toContain("A made-up place");
    expect(html).toContain("Open the record");
  });
  it("the expected performance: its heading and line over the calculator's rows", () => {
    const html = renderToStaticMarkup(<CalcPerformance><p>A made-up row</p></CalcPerformance>);
    expect(html).toMatch(/Expected project performance[\s\S]*watch the estimate change\.[\s\S]*A made-up row/);
  });
  it("how it is worked out: the summary, its steps folded at the start, and the method's working only with Show notes", () => {
    const steps = [{ op: "" as const, label: "A made-up input", amount: "2", yours: true }, { op: "=" as const, label: "A made-up result", amount: "4" }];
    const on = renderToStaticMarkup(<NotesProvider shown><CalcFormula summary="A − B = C" steps={steps}><p>The method itself</p></CalcFormula></NotesProvider>);
    expect(on).toContain("A − B = C");
    expect(on).toContain("Show the steps");
    expect(on).not.toContain("A made-up input");
    expect(on).toContain("The method itself");
    const off = renderToStaticMarkup(<NotesProvider shown={false}><CalcFormula summary="A − B = C" steps={steps}><p>The method itself</p></CalcFormula></NotesProvider>);
    expect(off).not.toContain("The method itself");
    expect(off).toContain("The method&#x27;s codes and sources show with Show notes.");
  });
});
