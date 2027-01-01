/**
 * THE ONE CALCULATOR FRAME (the maintainer, 25 Dec 2026, F4.41). Calculator templates evolve as one family, like the consoles across the
 * repos, so they never drift apart. Calvin's screens are the templates: his free screen for every calculator on the free site, his paid
 * screen for every calculator on the paid site. These are the frame's pieces, drawn the way his are; a calculator package gives them its
 * values and words and keeps its own sums. Calvin's own screen still draws his copies of these pieces until the maintainer says to move
 * him onto the frame; Violet draws from here.
 *
 * The look is in `base.css` (`[data-calc-…]`), in the screen's `--agent` colour.
 */
import { useState, type ReactNode } from "react";
import { LOOK, labelStyle } from "./look.js";
import { FrameNote, FrameRow, useNotesShown } from "./moduleFrame.js";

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

// ── One calculator screen: what it calculates, the record, the performance, the formula ────────────────────────────

/**
 * THE WORDS EVERY CALCULATOR SCREEN SHARES (the maintainer, 31 Dec 2026, the CalcCalvin and CalcViolet boards on the Tighter controls
 * canvas). Each screen answers three questions in the same order: what are we calculating, where does my project information live, and
 * how is it worked out. The performance values sit between the record and the formula.
 */
export const CALC_WORDS = {
  calculating: "What we are calculating",
  record: "From your project record",
  openRecord: "Open the record",
  performance: "Expected project performance",
  performanceLine: "Move these to match how you expect the project to perform, and watch the estimate change.",
  worked: "How it is worked out",
  showSteps: "Show the steps",
  hideSteps: "Hide the steps",
  yours: "your performance",
  notesFoot: "The method's codes and sources show with Show notes.",
} as const;

/** The agent's colour, a shade darker, for a number set large in it. */
const agentInk = `color-mix(in srgb, var(--agent, ${LOOK.colours.blue}) 82%, black)`;
const agentSoft = `color-mix(in srgb, var(--agent, ${LOOK.colours.blue}) 7%, white)`;
const eyebrow = { ...labelStyle, color: LOOK.colours.quiet } as const;
const thin = `1px solid ${LOOK.colours.line}`;

/** WHAT WE ARE CALCULATING: the label, the big number with its unit, and the line under it (the engine's figure; this draws it). An empty `value` (no figure yet) draws no number. */
export function CalcHero({ about, value, unit, line }: { about: string; value: string; unit: string; line: ReactNode }) {
  return (
    <div data-calc-hero="">
      <span style={eyebrow}>
        {CALC_WORDS.calculating} · {about}
      </span>
      {value === "" ? null : (
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "4px 10px", marginTop: 6 }}>
        <span data-calc-hero-value="" style={{ fontSize: 40, fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.1, color: agentInk }}>
          {value}
        </span>
        <span style={{ fontSize: LOOK.type.read, color: LOOK.colours.ink }}>{unit}</span>
      </div>
      )}
      <p style={{ margin: "6px 0 0", fontSize: LOOK.type.ui, lineHeight: 1.5, color: LOOK.colours.quiet, maxWidth: "62ch" }}>{line}</p>
    </div>
  );
}

/** One fact the record holds, as the screen shows it. */
export interface CalcFact {
  label: string;
  value: ReactNode;
}

/** WHERE MY PROJECT INFORMATION LIVES: the facts the screen reads from the record, and the way to the record where the site has a page for it. */
export function CalcRecordFacts({ facts, onOpenRecord }: { facts: readonly CalcFact[]; onOpenRecord?: () => void }) {
  if (facts.length === 0 && onOpenRecord === undefined) return null;
  return (
    <div data-calc-record="" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px 20px", padding: "12px 16px", borderRadius: 8, background: LOOK.colours.page }}>
      <span style={eyebrow}>{CALC_WORDS.record}</span>
      {facts.map((f) => (
        <span key={f.label} data-calc-fact={f.label} style={{ fontSize: LOOK.type.ui, color: LOOK.colours.ink }}>
          <span style={{ color: LOOK.colours.quiet }}>{f.label}</span> {f.value}
        </span>
      ))}
      {onOpenRecord !== undefined ? (
        <button type="button" data-calc-open-record="" onClick={onOpenRecord} style={{ marginLeft: "auto", font: "inherit", fontSize: LOOK.type.ui, color: LOOK.colours.blue, background: "none", border: 0, padding: 0, minHeight: 32, cursor: "pointer" }}>
          {CALC_WORDS.openRecord}
        </button>
      ) : null}
    </div>
  );
}

/** EXPECTED PROJECT PERFORMANCE: the heading and its line over the values the person can change (the calculator's rows). */
export function CalcPerformance({ children }: { children: ReactNode }) {
  return (
    <section data-calc-performance="" aria-label={CALC_WORDS.performance}>
      <div style={eyebrow}>{CALC_WORDS.performance}</div>
      <p style={{ margin: "4px 0 10px", fontSize: LOOK.type.ui, color: LOOK.colours.quiet }}>{CALC_WORDS.performanceLine}</p>
      <div style={{ border: thin, borderRadius: 8, padding: "4px 20px" }}>{children}</div>
    </section>
  );
}

/** One step of the formula: its sign, its words, its amount, and whether the person's performance values feed it. */
export interface CalcFormulaStep {
  op: "" | "×" | "−" | "+" | "→" | "=";
  label: string;
  amount: string;
  yours?: boolean;
}

/**
 * HOW IT IS WORKED OUT: the formula in plain words on one line, and its steps folded under it, the step the person's performance feeds
 * marked. The method's own working (its codes and sources) is `children`, shown when the frame's Show notes switch is on. The steps'
 * words and amounts are the calculator's, from its engine; this draws them.
 */
export function CalcFormula({ summary, steps, children }: { summary: ReactNode; steps: readonly CalcFormulaStep[]; children?: ReactNode }) {
  const notes = useNotesShown();
  const [open, setOpen] = useState(false);
  return (
    <section data-calc-formula="" style={{ border: thin, borderRadius: 8, padding: "14px 16px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <span style={eyebrow}>{CALC_WORDS.worked}</span>
        <button type="button" data-calc-steps-toggle="" aria-expanded={open} onClick={() => setOpen((o) => !o)} style={{ marginLeft: "auto", font: "inherit", fontSize: LOOK.type.ui, color: LOOK.colours.blue, background: "none", border: 0, padding: 0, minHeight: 32, cursor: "pointer" }}>
          {open ? CALC_WORDS.hideSteps : CALC_WORDS.showSteps}
        </button>
      </div>
      <p data-calc-formula-summary="" style={{ margin: "8px 0 0", fontSize: LOOK.type.read, lineHeight: 1.45, color: LOOK.colours.ink }}>
        {summary}
      </p>
      {open ? (
        <div data-calc-formula-steps="" style={{ marginTop: 10, borderTop: thin, paddingTop: 6 }}>
          {steps.map((st) => (
            <div key={st.label} data-calc-formula-step="" {...(st.yours === true ? { "data-yours": "" } : {})} style={{ display: "grid", gridTemplateColumns: "28px minmax(0, 1fr) auto", alignItems: "center", gap: 10, padding: "8px 10px", borderRadius: 6, background: st.yours === true ? agentSoft : "transparent" }}>
              <span aria-hidden="true" style={{ fontFamily: LOOK.fonts.mono, fontSize: LOOK.type.read, color: LOOK.colours.quiet, textAlign: "center" }}>
                {st.op}
              </span>
              <span style={{ fontSize: LOOK.type.ui, color: LOOK.colours.ink }}>
                {st.label}
                {st.yours === true ? <span style={{ fontSize: LOOK.type.small, color: agentInk }}> · {CALC_WORDS.yours}</span> : null}
              </span>
              <span style={{ fontSize: LOOK.type.ui, fontWeight: 600, whiteSpace: "nowrap", color: st.op === "=" ? agentInk : LOOK.colours.ink }}>{st.amount}</span>
            </div>
          ))}
        </div>
      ) : null}
      {children === undefined ? null : notes ? <div data-calc-formula-method="" style={{ marginTop: 12, borderTop: thin, paddingTop: 12 }}>{children}</div> : <p style={{ margin: "10px 0 0", fontSize: LOOK.type.small, color: LOOK.colours.quiet }}>{CALC_WORDS.notesFoot}</p>}
    </section>
  );
}
