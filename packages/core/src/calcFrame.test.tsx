// The one calculator frame (the maintainer, 25 Dec 2026, F4.41). Every value here is made up.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { CalcSlider, CalcStepRow, CalcTag, CalcValueBox } from "./calcFrame";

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
