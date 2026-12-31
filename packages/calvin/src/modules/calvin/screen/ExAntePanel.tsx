"use client";

import { CalcPerformance } from "@waterbots/core/calcFrame";
import type { ScenarioResult } from "../engine";
import { CalcEditContext } from "./EquationStack";
import SliderRow from "./SliderRow";
import WaterSides from "./WaterSides";
import { hasWaterSides, sliderSpecs } from "./exAnte";
import type { CalcState } from "./state";

/**
 * EXPECTED PROJECT PERFORMANCE — the ex-ante sliders in one place (Road to v1, V3; the maintainer's boards of 31 Dec 2026). Shown only
 * when the site turns sliders on and the run is ex-ante. Core's frame draws the heading and its line (`CalcPerformance`); the hero
 * above shows the engine's yearly credit, so it moves as any slider moves. The equation rows these values feed point here, so each
 * value has one control. A community system shows what people use and what the system produces side by side (`WaterSides`), then
 * the rest. `asking` is the key Calvin's chat is asking about: that row is marked the frame's way.
 */
export default function ExAntePanel({ state, result, patch, asking }: {
  state: CalcState;
  result: ScenarioResult;
  patch: (p: Partial<CalcState>) => void;
  asking?: string | null;
}) {
  const sides = hasWaterSides(state);
  return (
    <CalcEditContext.Provider value={{ state, patch }}>
      <div data-fold="sliders">
        <CalcPerformance>
          {sides ? <WaterSides state={state} result={result} patch={patch} asking={asking ?? null} /> : null}
          <div className="divide-y divide-line">
            {sliderSpecs(state).filter((spec) => !sides || (spec.key !== "litres" && spec.key !== "days")).map((spec) => (
              <SliderRow key={spec.key} spec={spec} state={state} result={result} patch={patch} />
            ))}
          </div>
        </CalcPerformance>
      </div>
    </CalcEditContext.Provider>
  );
}
