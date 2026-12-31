// What his screen says above the working (the maintainer's CalcCalvin board, 31 Dec 2026). Made-up projects only.
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { computeScenario } from "../engine";
import ExAntePanel from "./ExAntePanel";
import { calvinFacts, calvinSteps } from "./content";
import { fmt } from "./format";
import { seedCalcState, toScenarioInput, type CalvinProject } from "./state";

const invented: CalvinProject = { name: "Invented test project", standards: [], technology: "CWS", country: "LSO", population: { mode: "people", served: 1200 } };
const noop = () => {};

describe("his screen's facts and formula", () => {
  it("reads the record's facts, less the name the page's title already says", () => {
    const facts = calvinFacts(invented, seedCalcState(invented));
    expect(facts.map((f) => f.label)).toEqual(["Location", "People served"]);
  });
  it("steps through the engine's own sum: the baseline, less the project's emissions and leakage, gives the credits", () => {
    const s = seedCalcState(invented);
    const result = computeScenario(toScenarioInput(s));
    const steps = calvinSteps(result);
    expect(steps.map((st) => st.op)).toEqual(["", "×", "→", "−", "−", "="]);
    expect(steps[0]!.yours).toBe(true);
    expect(steps[5]!.amount).toBe(`${fmt(result.result.ER, 0)} t a year`);
    const r = result.result as { BE_CB: number; PE: number; LE: number; ER: number };
    expect(r.BE_CB - r.PE - r.LE).toBeCloseTo(r.ER, 6);
  });
  it("marks the water the system makes while he asks for it and it is blank, the module frame's way", () => {
    const s = seedCalcState(invented);
    const html = (asking: string | null) => renderToStaticMarkup(<ExAntePanel state={s} result={computeScenario(toScenarioInput(s))} patch={noop} asking={asking} />);
    expect(html("meteredVolumeL")).toMatch(/data-frame-row="meteredVolumeL" data-frame-on=""[\s\S]*data-asked-marker/);
    expect(html(null)).not.toContain("data-frame-on");
  });
});
