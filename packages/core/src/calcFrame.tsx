/**
 * THE ONE CALCULATOR FRAME (the maintainer, 25 Dec 2026, F4.41). Calculator templates evolve as one family, like the consoles across the
 * repos, so they never drift apart. Calvin's screens are the templates: his free screen for every calculator on the free site, his paid
 * screen for every calculator on the paid site. These are the frame's pieces, drawn the way his are; a calculator package gives them its
 * values and words and keeps its own sums. Calvin's own screen still draws his copies of these pieces until the maintainer says to move
 * him onto the frame; Violet draws from here.
 *
 * The look is in `base.css` (`[data-calc-…]`), in the screen's `--agent` colour.
 */
import type { ReactNode } from "react";
import { FrameNote, FrameRow } from "./moduleFrame.js";

/** A value's tag, as Calvin's screen shows it. */
export type CalcTagState = "entered" | "default" | "calculated" | "assumed";

const TAG_WORDS: Record<CalcTagState, { text: string; tip: string }> = {
  entered: { text: "entered", tip: "Entered: typed in for this project, with its source named." },
  default: { text: "default", tip: "Default: the value from the methodology or a cited reference, with its source and version." },
  calculated: { text: "calculated", tip: "Calculated: worked out from other values." },
  assumed: { text: "assumed", tip: "Assumed: a cautious estimate of how the project will perform. Change it to match your project." },
};

/** The tag beside a value: a small capitalised box, amber for an assumed value, as on Calvin's screen. */
export function CalcTag({ state }: { state: CalcTagState }) {
  const t = TAG_WORDS[state];
  return (
    <span data-calc-tag={state} title={t.tip}>
      {t.text}
    </span>
  );
}

/**
 * ONE ANTICIPATED VALUE WITH ITS SLIDER, laid out as Calvin's: the label, its tag and the exact box with its unit on one line; the track
 * the full width under it; its two ends under the track; then the lines that explain the value. The calculator passes its own exact box
 * (`box`), which checks the range where it is typed, and its own lines; the frame computes nothing.
 */
export function CalcSlider({
  id,
  label,
  tag,
  box,
  unit,
  value,
  min,
  max,
  step = 1,
  ends,
  sources,
  lines = [],
  disabled = false,
  on = false,
  onSlide,
}: {
  /** The value's key, as `data-calc-slider`. */
  id: string;
  label: string;
  tag: CalcTagState | null;
  /** The exact box, drawn by the calculator. */
  box: ReactNode;
  unit: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  /** The words at the two ends of the track. */
  ends: { floor: string; ceiling: string };
  /** Where the start and the two ends come from, behind the info mark. */
  sources?: string;
  /** The lines under the track: what the value is, which way the figure moves, a cap, a note. */
  lines?: readonly { text: string; tone?: "plain" | "quiet" | "warn" }[];
  disabled?: boolean;
  /** The agent is on this value: the module frame marks it and scrolls to it (29 Dec 2026). */
  on?: boolean;
  onSlide: (n: number) => void;
}) {
  return (
    <FrameRow id={id} on={on}>
    <div data-calc-slider={id}>
      <div data-calc-slider-head="">
        <span data-calc-slider-label="">{label}</span>
        <span data-calc-slider-controls="">
          {sources ? (
            <span data-calc-info="" title={sources} aria-label={`Where the ${label.toLowerCase()} values come from`} role="img">
              i
            </span>
          ) : null}
          {tag !== null ? <CalcTag state={tag} /> : null}
          {box}
          <span data-calc-unit="">{unit}</span>
        </span>
      </div>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onSlide(Number(e.target.value))}
      />
      <div data-calc-ends="">
        <span data-end="floor">{ends.floor}</span>
        <span data-end="ceiling">{ends.ceiling}</span>
      </div>
      <CalcLines lines={lines} />
    </div>
    </FrameRow>
  );
}

/**
 * ONE ROW OF THE CALCULATION, STEP BY STEP, as Calvin's derivation rows: the value's name, its tag and its amount on one line, in a box
 * that folds open to show how it is worked out and where it comes from (`children`). The calculator gives the words; the frame draws them.
 */
export function CalcStepRow({ id, label, tag, amount, children }: { id: string; label: string; tag: CalcTagState | null; amount: string; children?: ReactNode }) {
  return (
    <details data-calc-step={id}>
      <summary>
        <span data-calc-step-label="">{label}</span>
        {tag !== null ? <CalcTag state={tag} /> : null}
        <span data-calc-step-amount="">{amount}</span>
      </summary>
      {children !== undefined ? <div data-calc-step-body="">{children}</div> : null}
    </details>
  );
}

/**
 * ONE ANTICIPATED VALUE AS A TYPED BOX, where a screen shows no sliders (the paid site, as on Calvin's paid screen): the same line as the
 * slider's, the label, its tag, the box and its unit, then its lines.
 */
export function CalcValueBox({ id, label, tag, box, unit, sources, lines = [], on = false }: { id: string; label: string; tag: CalcTagState | null; box: ReactNode; unit: string; sources?: string; lines?: readonly { text: string; tone?: "plain" | "quiet" | "warn" }[]; on?: boolean }) {
  return (
    <FrameRow id={id} on={on}>
    <div data-calc-slider={id} data-calc-box="">
      <div data-calc-slider-head="">
        <span data-calc-slider-label="">{label}</span>
        <span data-calc-slider-controls="">
          {sources ? (
            <span data-calc-info="" title={sources} aria-label={`Where the ${label.toLowerCase()} values come from`} role="img">
              i
            </span>
          ) : null}
          {tag !== null ? <CalcTag state={tag} /> : null}
          {box}
          <span data-calc-unit="">{unit}</span>
        </span>
      </div>
      <CalcLines lines={lines} />
    </div>
    </FrameRow>
  );
}

/**
 * A VALUE'S LINES, as one note in the module frame (29 Dec 2026): shown where nothing hides notes, behind a small "i" while the frame's
 * Show notes switch is off. A warning line always shows: it is not a note.
 */
function CalcLines({ lines }: { lines: readonly { text: string; tone?: "plain" | "quiet" | "warn" }[] }) {
  const warn = lines.filter((l) => l.tone === "warn");
  const rest = lines.filter((l) => l.tone !== "warn");
  const p = (l: { text: string; tone?: "plain" | "quiet" | "warn" }) => (
    <p key={l.text} data-calc-line={l.tone ?? "plain"}>
      {l.text}
    </p>
  );
  return (
    <>
      {warn.map(p)}
      {rest.length === 0 ? null : <FrameNote>{rest.map(p)}</FrameNote>}
    </>
  );
}
