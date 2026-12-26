// The D-3 screen, rendered to markup. Invented projects only.
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import D3Screen, { seedD3Input } from "./D3Screen.js";

const project = { name: "Invented test project", standards: [], population: { mode: "people" as const, served: 1200 } };

describe("the D-3 screen", () => {
  it("starts ex-ante with sliders, and shows a value still awaited as a blank, with no label (0.5.1)", () => {
    const html = renderToStaticMarkup(<D3Screen project={project} />);
    expect(html).toMatch(/type="range"/);
    expect(html).not.toMatch(/awaiting/i);
    // One of core's step rows (F4.41): a blank value has no tag and no amount.
    expect(html).toContain('<details data-calc-step="accessLevel"><summary><span data-calc-step-label="">Full or limited access</span><span data-calc-step-amount=""></span></summary>');
    // J5: the engine's own note on a value sits under its source; a blank value has none.
    expect(html).toMatch(/Table D3\.3, p\.46/);
  });

  it("offers no hours and no flow for a project counted by people served", () => {
    const html = renderToStaticMarkup(<D3Screen project={project} />);
    expect(html).not.toMatch(/Hours the system/);
    expect(html).not.toMatch(/Flow of the system/);
  });

  it("shows typed boxes and no sliders ex-post", () => {
    const html = renderToStaticMarkup(<D3Screen project={project} view="ex-post" />);
    expect(html).not.toMatch(/type="range"/);
    expect(html).toMatch(/Metered water for the year/);
  });

  it("locked to ex-ante, offers no view switch", () => {
    const html = renderToStaticMarkup(<D3Screen project={project} lockView="ex-ante" />);
    expect(html).not.toMatch(/After the project runs/);
  });

  it("takes project facts from the record and guesses none", () => {
    expect(seedD3Input(project, "ex-ante")).toEqual({ view: "ex-ante", option: "beneficiaries", population: { mode: "people", served: 1200 } });
    expect(seedD3Input(undefined, "ex-post")).toEqual({ view: "ex-post", option: "metered" });
  });

  it("never shows a carbon figure or a total", () => {
    const html = renderToStaticMarkup(<D3Screen project={project} />);
    expect(html).not.toMatch(/carbon|tCO/i);
  });
});
