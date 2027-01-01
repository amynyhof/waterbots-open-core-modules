"use client";

import type { ReactNode } from "react";
import { AskedMarker, askedHere } from "@waterbots/core/askedMarker";
import { FrameRow } from "@waterbots/core/moduleFrame";
import { useReadOnlySeat } from "../../core/readOnly";
import type { ScenarioResult } from "../engine";
import { EditGlyph, InRowNum, StateBadge } from "./EquationStack";
import HelpTip from "./HelpTip";
import SliderRow from "./SliderRow";
import { WATER_SIDE_WORDS as W, limitingSide, productionTrack, sliderSpecs, type WaterSide } from "./exAnte";
import { fmt } from "./format";
import type { CalcState } from "./state";
import { METERED, refuseIn } from "./valueRanges";

/**
 * WHAT PEOPLE USE AND WHAT THE SYSTEM PRODUCES, SIDE BY SIDE (the open site's walk; the maintainer, 1 Dec 2026). A
 * community system's credits follow the smaller of the two (Eq.4). On the left, what people use: the liters and days
 * sliders. On the right, what the system produces: its own slider. The side that sets the figure is marked. Beside the
 * other, one plain line says it will not change the figure until it drops below the first. Every number is the
 * engine's; this computes nothing.
 */
export default function WaterSides({ state, result, patch, asking = null }: {
  state: CalcState;
  result: ScenarioResult;
  patch: (p: Partial<CalcState>) => void;
  /** The key Calvin's chat is asking about: the production row is marked while he asks for it and it is blank. */
  asking?: string | null;
}) {
  const sets = limitingSide(state, result);
  const specs = sliderSpecs(state).filter((s) => s.key === "litres" || s.key === "days");
  return (
    <div data-water-sides="" className="grid gap-x-6 py-1" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))" }}>
      <Side side="use" sets={sets}
        waits={sets === "production" ? W.useWaits : null}
        total={<>{fmt(result.Q_pop, 0)} L a year</>}>
        {specs.map((spec) => (
          <SliderRow key={spec.key} spec={spec} state={state} result={result} patch={patch} />
        ))}
      </Side>
      <Side side="production" sets={sets}
        waits={sets === "use" && state.meteredVolumeL != null ? W.productionWaits : null}
        total={state.meteredVolumeL != null ? <>{fmt(state.meteredVolumeL, 0)} L a year</> : <span data-not-given="" className="text-fg-2">{W.notGiven}</span>}>
        <ProductionSlider state={state} result={result} patch={patch} asked={askedHere(asking, "meteredVolumeL", state.meteredVolumeL == null)} />
      </Side>
    </div>
  );
}

function Side({ side, sets, waits, total, children }: { side: WaterSide; sets: WaterSide | null; waits: string | null; total: ReactNode; children: ReactNode }) {
  const marked = sets === side;
  return (
    <section data-side={side} data-sets={marked ? "" : undefined} aria-label={W[side]} className="min-w-0 py-1">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <span className="eyebrow" style={{ fontSize: 14 }}>{W[side]}</span>
        {marked ? (
          <HelpTip text={W.setsTip} label={`What does "${W.sets}" mean here?`}>
            <span data-sets-mark="" className="t-mono rounded-sm px-1" style={{ fontSize: 14, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--fg-1)", background: "color-mix(in oklab, var(--agent) 14%, transparent)", boxShadow: "inset 0 0 0 1px color-mix(in oklab, var(--agent) 45%, transparent)" }}>
              {W.sets}
            </span>
          </HelpTip>
        ) : null}
        {total !== null ? <span className="t-mono ml-auto text-fg-1" data-side-total="" style={{ fontSize: 14 }}>{total}</span> : null}
      </div>
      {waits !== null ? (
        <p className="t-caption mt-1" data-waits="" style={{ fontSize: 14, color: "var(--amber)" }}>{waits}</p>
      ) : null}
      <div className="divide-y divide-line">{children}</div>
    </section>
  );
}

/**
 * The system's production in a year: its own slider, empty until somebody gives it. Empty, it has no thumb and no fill
 * (`data-empty`, Calvin's stylesheet), and reads "Not given yet", so it never looks set; setting it gives the value. The
 * pencil types a larger figure.
 */
function ProductionSlider({ state, result, patch, asked }: { state: CalcState; result: ScenarioResult; patch: (p: Partial<CalcState>) => void; asked: boolean }) {
  const readOnly = useReadOnlySeat();
  const track = productionTrack(state, result);
  const given = state.meteredVolumeL != null;
  const refuse = refuseIn("waterProduced", 1, state.mode === "ex-post" ? METERED : {});
  function slide(v: number) {
    // The right end is exactly what people use; anywhere else is a whole number of litres.
    const litres = v >= track.max ? track.max : Math.round(v);
    if (refuse(litres) === null) patch({ meteredVolumeL: litres });
  }
  return (
    <FrameRow id="meteredVolumeL" on={asked}>
    <div className="py-2" data-slider="production">
      <div className="calvin-row flex items-baseline gap-2">
        <span className="t-caption flex-1 text-fg-2" data-production-question="">{asked ? <AskedMarker /> : null}{W.productionQuestion}</span>
        <span className="inline-flex min-w-0 flex-wrap items-baseline gap-2">
          {given ? <StateBadge state="entered" tip={W.enteredTip} /> : null}
          <EditGlyph title="Type the planned production, in liters a year" />
          <InRowNum value={state.meteredVolumeL} onChange={(v) => patch({ meteredVolumeL: v })} refuse={refuse} onClear={() => patch({ meteredVolumeL: null })} optional width={108} />
          <span className="t-mono shrink-0 text-fg-4" style={{ fontSize: 14, minWidth: 18 }}>L</span>
        </span>
      </div>
      <input
        type="range"
        aria-label={W.productionLabel}
        min={track.min}
        max={track.max}
        step="any"
        value={given ? state.meteredVolumeL! : track.min}
        data-empty={given ? undefined : ""}
        aria-valuetext={given ? undefined : W.notGiven}
        onChange={(e) => slide(Number(e.target.value))}
        disabled={readOnly || track.max <= 0}
        className="mt-1 w-full"
        style={{ accentColor: "var(--agent)" }}
      />
      <div className="flex justify-between gap-4 t-caption text-fg-4" style={{ fontSize: 14 }}>
        <span data-end="floor">0 L</span>
        <span data-end="ceiling" className="text-right">{W.use}: {fmt(result.Q_pop, 0)} L</span>
      </div>
      {given ? null : <p className="t-caption mt-1 text-fg-2" data-start="" style={{ fontSize: 14 }}>{W.blank}</p>}
    </div>
    </FrameRow>
  );
}
