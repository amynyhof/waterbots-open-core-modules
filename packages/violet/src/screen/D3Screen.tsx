"use client";

// Violet's D-3 screen: the ex-ante view (sliders, or typed boxes) and the ex-post view (typed boxes).
// It holds what the user has set and hands it to the engine. It computes nothing: every number it shows,
// every note and every source comes from `computeD3`.
//
// ONE CALCULATOR SCREEN (J5, ruling 2026-11-23). Her screen has the same parts as Calvin's, in the same order and
// with the same look: a header card that stays at the top (her hero number in a tile like his, three smaller
// figures and a source line), a sentence under it, then parts that fold: the project facts, the anticipated
// performance, the calculation step by step, and what must be true for the method. Her colour, Orchid, shows on the
// header. On the Paid site every value takes the person's note, and the report lists them. The report there, on the
// Free site and in the Agent Commons also carries her own notes on the values still blank or assumed, under their own
// label. Those two have no note box.
//
// Water only. This screen never shows a carbon figure, and never a total of water and carbon (open item N14).

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { ModuleProject } from "@waterbots/core/project";
import type { Place } from "@waterbots/core/places";
import { withNote, type ProjectRecord, type ValueNotes } from "@waterbots/core/record";
import { RangeMessage, useRangedNumber } from "@waterbots/core/rangedNumber";
import { exportNoteLines, labelledNoteLines, notesAt, personNoteLines, RowNote, ValueNotesProvider, type NoteLine } from "@waterbots/core/notes";
import { agentStyle } from "@waterbots/core/agentColours";
import { householdSizeDefault } from "@waterbots/core/householdSize";
import { CalcFormula, CalcHero, CalcPerformance, CalcRecordFacts, CalcSlider, CalcStepRow, CalcTag, CalcValueBox, type CalcFact, type CalcFormulaStep } from "@waterbots/core/calcFrame";
import { AskedMarker, askedHere } from "@waterbots/core/askedMarker";
import { FrameRow } from "@waterbots/core/moduleFrame";
import { countryName } from "@waterbots/core/countryNames";
import { printReport, type ExportMode, type ExportOutcome } from "@waterbots/core/print";
import { ExportControl, isoDay } from "@waterbots/core/report";
import { EXPORT_WORDS } from "@waterbots/core/consoleWords";
import { refuseD3, type D3NumberKey } from "../ranges.js";
import { violetAgentNoteLines } from "../exportNotes.js";
import { d3StopMessage } from "../supply.js";
import { AWAITING, type D3Input, type D3Option, type D3Result, type D3Slider, type D3Value, type D3ValueKey, type D3View } from "../d3/types.js";
import D3Report from "./D3Report.js";
import { D3_OPTION_WORDS, D3_VIEW_WORDS, d3Shown } from "./words.js";
import { useD3State, type D3State } from "./useD3State.js";

export { followRecord, recordPopulation, recordRefusals, seedD3Input } from "./recordInput.js";

/**
 * What the record still lacks for a count by people served, in the words Calvin's record check uses. Empty when
 * nothing is missing.
 */
export function missingPopulationFacts(input: D3Input): string[] {
  const pop = input.population ?? {};
  const out: string[] = [];
  if (pop.served === undefined) out.push("people served");
  else if (pop.mode === undefined) out.push("whether people served were counted as people or households");
  // The engine takes the country's household size when the project gives none (core's table, cited), so only a country with no row lacks it (F1.171).
  else if (pop.mode === "households" && pop.householdSize === undefined && householdSizeDefault(input.country) === null) out.push("people per household");
  return out;
}

// Her own words and her number style live in `words.ts`, which her report part and the sites read too.
const OPTION_LABEL = D3_OPTION_WORDS;
const VIEW_LABEL = D3_VIEW_WORDS;

/** The new words on her screen (J5). Every other line was already on it, or is the engine's own. */
export const SCREEN_WORDS = {
  /** What we are calculating (the maintainer's CalcViolet board, 31 Dec 2026), and its unit. */
  about: "Water provided to people",
  unit: "million litres a year",
  line: "A first estimate under the VWBA 2.0 guidebook, method D-3, from the details given so far. It moves as you change the values below.",
  /** The formula in plain words. */
  summary: "Safe water people have with the project − safe water they had before = volumetric water benefit",
  /** Beside the headline figure, on the monitoring part. */
  headline: "Volumetric water benefit a year",
  calculation: "The calculation, step by step",
  /** The one Export name on every screen and both sites (family 4, rule 13): core's. */
  export: EXPORT_WORDS.button,
} as const;

const shown = d3Shown;

/** A value's amount as the table shows it, for the export's notes. Display only. */
function amountOf(v: D3Value): string {
  return v.value === null ? "" : `${shown(v.value)} ${v.unit}`.trim();
}

/** What a number box needs of the screen: her input, and a way to put it back as it was. */
interface BoxProps {
  range: D3NumberKey;
  disabled: boolean;
  input: D3Input;
  restore: (was: D3Input) => void;
  /** The key Violet's chat is asking about (her reply's `asking`): the box it names is marked while it is blank. */
  asking: string | null;
}

/** A box that refuses a number outside its range, with the message under it (value ranges, ruled 2026-11-23). */
function useBox({ range, input, restore }: BoxProps, value: number | null | undefined, set: (n: number) => void, clear?: () => void) {
  return useRangedNumber<D3Input>({ value, onSet: set, onClear: clear, refuse: (v) => refuseD3(range, v), snapshot: () => input, restore });
}

function SliderRow({ s, set, ...box }: { s: D3Slider; set: (n: number) => void } & BoxProps) {
  const { disabled } = box;
  const b = useBox(box, s.start, set);
  // ONE CALCULATOR FRAME (F4.41): laid out as Calvin's slider, from core's frame. Her words and her ranges; the frame computes nothing.
  const assumed = s.startLabel !== AWAITING;
  return (
    <CalcSlider
      id={s.key}
      label={s.label}
      tag={assumed ? "assumed" : null}
      unit={s.unit}
      value={s.start ?? s.floor}
      min={s.floor}
      max={s.ceiling}
      disabled={disabled}
      on={askedHere(box.asking, s.key, box.input[s.key] === undefined)}
      onSlide={set}
      ends={{ floor: `${s.floor} ${s.unit}`, ceiling: `${s.ceiling} ${s.unit}` }}
      sources={`From ${s.floor} (${s.floorSource}) to ${s.ceiling} (${s.ceilingSource}). Starts at: ${s.startSource}.`}
      lines={[
        ...(assumed && s.start !== null ? [{ text: `Assumed: ${s.start} ${s.unit}, starting at ${s.startSource}.${s.startLabel === "assumed: no source yet" ? " No source yet." : ""}` }] : []),
      ]}
      box={
        <>
          <input
            type="number"
            aria-label={`${s.label}, exact value`}
            title={`Type an exact value, from ${s.floor} to ${s.ceiling}.`}
            min={s.floor}
            max={s.ceiling}
            value={b.raw}
            disabled={disabled}
            aria-invalid={b.message !== null ? true : undefined}
            onChange={b.onChange}
            onFocus={b.onFocus}
            onBlur={b.onBlur}
            onKeyDown={b.onKeyDown}
          />
          <RangeMessage message={b.message} />
        </>
      }
    />
  );
}

/**
 * THE SAME VALUE AS A TYPED BOX (J5). Where a site shows no sliders (the Paid site, as on Calvin's paid screen), each
 * anticipated value is a typed box with its tag. Before anything is typed it shows the assumed value the engine
 * uses, tagged "assumed"; typing sets it.
 */
function SliderAsBox({ s, entered, set, ...box }: { s: D3Slider; entered: boolean; set: (n: number | undefined) => void } & BoxProps) {
  const { disabled } = box;
  const b = useBox(box, s.start, set, () => set(undefined));
  // ONE CALCULATOR FRAME (F4.41): the same line as Calvin's typed value on his paid screen, from core's frame.
  const tag = entered ? "entered" : s.startLabel === AWAITING ? null : "assumed";
  return (
    <CalcValueBox
      id={s.key}
      on={askedHere(box.asking, s.key, !entered)}
      label={s.label}
      tag={tag}
      unit={s.unit}
      sources={`From ${s.floor} (${s.floorSource}) to ${s.ceiling} (${s.ceilingSource}). Starts at: ${s.startSource}.`}
      lines={!entered && s.start !== null && tag === "assumed" ? [{ text: `Assumed: ${s.start} ${s.unit}, starting at ${s.startSource}.` }] : []}
      box={
        <>
          <input
            type="number"
            aria-label={`${s.label}, exact value`}
            min={s.floor}
            max={s.ceiling}
            value={b.raw}
            disabled={disabled}
            aria-invalid={b.message !== null ? true : undefined}
            onChange={b.onChange}
            onFocus={b.onFocus}
            onBlur={b.onBlur}
            onKeyDown={b.onKeyDown}
          />
          <RangeMessage message={b.message} />
        </>
      }
    />
  );
}

function NumberBox({ label, value, set, ...box }: { label: string; value: number | undefined; set: (n: number | undefined) => void } & BoxProps) {
  const { disabled } = box;
  const b = useBox(box, value, set, () => set(undefined));
  const asked = askedHere(box.asking, box.range, value === undefined);
  return (
    <FrameRow id={box.range} on={asked}>
    <label>
      {asked ? <AskedMarker /> : null}
      {label}
      <input
        type="number"
        min={0}
        value={b.raw}
        disabled={disabled}
        aria-invalid={b.message !== null ? true : undefined}
        onChange={b.onChange}
        onFocus={b.onFocus}
        onBlur={b.onBlur}
        onKeyDown={b.onKeyDown}
      />
      <RangeMessage message={b.message} />
    </label>
    </FrameRow>
  );
}

/**
 * People served, as the record gives them. Missing: the screen names what is missing and where it is filled in,
 * in Calvin's words, since the record is the one place it is kept.
 */
function PeopleFromRecord({ input, recordPage }: { input: D3Input; recordPage: boolean }) {
  const missing = missingPopulationFacts(input);
  if (missing.length > 0) {
    return (
      <p role="status" data-record-ask="">
        The water can&rsquo;t be worked out from the people served yet: this project&rsquo;s record is missing {missing.join(" and ")}.
        {recordPage ? " Fill it in on the project record and the figures follow." : null}
      </p>
    );
  }
  const pop = input.population!;
  const n = pop.served!.toLocaleString("en");
  return (
    <p data-record-people="">
      People served: {n} {pop.mode === "households" ? `households of ${(pop.householdSize ?? householdSizeDefault(input.country)?.value ?? 0).toLocaleString("en")} people` : "people"}, from the project record.
    </p>
  );
}

/** Drops a key when its value is cleared, so the engine sees it as awaited. */
function patchNumber<K extends keyof D3Input>(input: D3Input, key: K, n: number | undefined): D3Input {
  const next = { ...input };
  if (n === undefined) delete next[key];
  else (next as Record<string, unknown>)[key] = n;
  return next;
}

/** A part that folds, with its title as the toggle, like Calvin's. */
function Fold({ name, title, headline, open = true, children }: { name: string; title: string; headline?: ReactNode; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} data-fold={name}>
      <summary>
        <span data-eyebrow="">{title}</span>
        {headline}
      </summary>
      {children}
    </details>
  );
}

/** One of the smaller figures under the hero tile: the engine's value with its tag. */
function Figure({ v }: { v: D3Value | undefined }) {
  if (v === undefined) return null;
  return (
    <div data-figure={v.key}>
      <span data-figure-number="">{shown(v.value)}</span>
      {v.origin !== null ? <CalcTag state={v.origin} /> : null}
      <span data-figure-label="">{v.label}</span>
      <span data-figure-unit="">{v.unit}</span>
    </div>
  );
}

/** The third smaller figure, by how the volume is worked out. Metered water is already the water with the project. */
const THIRD_FIGURE: Record<D3Option, D3ValueKey | null> = {
  beneficiaries: "peopleServed",
  capacity: "supplyCapacityM3PerYear",
  metered: null,
};

/** Her figure in million litres, as the hero shows it beside Calvin's (display only: the engine's m³, a thousand litres each). */
function millionLitres(m3: number | null): string {
  return m3 === null ? "—" : (m3 / 1000).toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** The facts her screen reads from the record: where the project is and the people it serves, as Calvin's screen shows them. */
export function violetFacts(input: D3Input): CalcFact[] {
  const out: CalcFact[] = [];
  if (input.country) out.push({ label: "Location", value: countryName(input.country) });
  const pop = input.population;
  if (pop?.served !== undefined && pop.mode !== undefined) out.push({ label: "People served", value: `${pop.served.toLocaleString("en-GB")} ${pop.mode === "households" ? "households" : "people"}` });
  return out;
}

/** The steps under her formula, from the engine's own values: with the project, less before, gives the benefit. */
export function violetSteps(result: D3Result): CalcFormulaStep[] {
  const v = (key: D3ValueKey) => result.values.find((x) => x.key === key);
  const litres = (m3: number | null | undefined) => (m3 === null || m3 === undefined ? "—" : `${millionLitres(m3)} million L a year`);
  const withP = v("withProjectM3PerYear");
  const before = v("withoutProjectM3PerYear");
  return [
    { op: "", label: withP?.label ?? "Water with the project", amount: litres(result.withProjectM3PerYear), yours: true },
    { op: "−", label: before?.label ?? "Water this supply gave before the project", amount: litres(typeof before?.used === "number" ? before.used : typeof before?.value === "number" ? before.value : null) },
    { op: "=", label: SCREEN_WORDS.about, amount: litres(result.vwbM3PerYear) },
  ];
}

/** How many of her performance values the person has given, for the module frame's count in the header ("1 of 1 answered"). */
export function violetProgress(result: D3Result, input: D3Input): { done: number; total: number } {
  if (input.view !== "ex-ante") return { done: 0, total: 0 };
  return { done: result.sliders.filter((s) => input[s.key] !== undefined).length, total: result.sliders.length };
}

export interface D3ScreenProps {
  /**
   * HER STATE, FROM `useD3State` (J5). A site whose chat fills her screen calls the hook itself and passes it here. Then
   * `project`, `record`, `view`, `lockView` and `onChange` go to the hook. Left out, the screen keeps its own state.
   */
  state?: D3State;
  project?: ModuleProject;
  /**
   * THE SHARED PROJECT RECORD (J3). When a site passes it, it takes the place of `project`: the screen opens on people
   * served as entered, the access level and the water the supply gave before the project, and follows them when the
   * record changes. Facts the record does not hold stay awaited. Its `agents.violet.notes` are the person's notes.
   */
  record?: ProjectRecord;
  /** Which view to start in. */
  view?: D3View;
  /** Lock the screen to one view (the open site locks to ex-ante). */
  lockView?: D3View;
  /** Called with the input after every change, so a host can save it. */
  onChange?: (input: D3Input, result: D3Result) => void;
  /** Inputs carried from the screening (`violetPackInputs(pack).input`), filled in when the screen opens. Goes to the hook. */
  carried?: Partial<D3Input>;
  /**
   * WHERE VIOLET IS WORKING (J2; agent rule 21). On the Paid site the values take the person's notes, and before the
   * project runs the anticipated values are typed boxes, as on Calvin's paid screen. On the Free site and in
   * the Agent Commons there is no note box, and the values are sliders. On all three the report carries her own notes.
   * Left out: sliders and no notes, as before.
   */
  place?: Place;
  /**
   * SLIDERS BEFORE THE PROJECT RUNS (J5), as Calvin's `exAnteSliders`. Left out: on, except on the Paid site, where
   * the anticipated values are typed boxes, as on Calvin's paid screen.
   */
  exAnteSliders?: boolean;
  /** The person's notes on her values (J5), when the site does not pass the record. On the Paid site only. */
  notes?: ValueNotes;
  /** Told the notes after each change, so the host keeps them on the record and saves them when the person saves. */
  onNotesChange?: (notes: ValueNotes) => void;
  /** Hides her Export (PDF) button, as Calvin's `hideExportButton`. The report is still on the page for a print. */
  hideExportButton?: boolean;
  /** Replaces the default print when the person exports the report. */
  onExport?: () => void;
  /**
   * How Export opens her report (family 4, rule 22), as Calvin's `exportMode`. "tab": in its own tab, with no print
   * window, for a site running in a browser built into an app. Left out, core decides by the width.
   */
  exportMode?: ExportMode;
  /** Lets the smaller figures scroll away with the page, as Calvin's `unpinFigureBlock`. The hero tile stays. */
  unpinFigureBlock?: boolean;
  /**
   * WHETHER THE SITE HAS A PROJECT RECORD PAGE (a door's facts, 2026-11-26). `false`: the screen never points to one, and
   * the person gives each fact in the chat. Left out: the site has one, as before.
   */
  recordPage?: boolean;
  /** The footer's lines for her own Export, as every report takes them (rules 45 and 46). */
  reportFooter?: { kept?: string | null; contact?: ReactNode };
  /** The key Violet's chat is asking about (her reply's `asking`): that value's row is marked the module frame's way. */
  asking?: string | null;
  /** Opens the project record, where the site has a page for it: the "Open the record" link beside the facts. */
  onOpenRecord?: () => void;
}

export default function D3Screen({
  state: givenState,
  project: given,
  record,
  view = "ex-ante",
  lockView,
  onChange,
  place,
  exAnteSliders,
  notes: givenNotes,
  onNotesChange,
  hideExportButton = false,
  onExport,
  exportMode,
  unpinFigureBlock = false,
  recordPage = true,
  reportFooter,
  carried,
  asking = null,
  onOpenRecord,
}: D3ScreenProps) {
  const own = useD3State(
    givenState !== undefined
      ? {}
      : {
          view,
          ...(given !== undefined ? { project: given } : {}),
          ...(record !== undefined ? { record } : {}),
          ...(lockView !== undefined ? { lockView } : {}),
          ...(place !== undefined ? { place } : {}),
          ...(onChange !== undefined ? { onChange } : {}),
          ...(carried !== undefined ? { carried } : {}),
        },
  );
  const { project, input, result, error, readOnly, refusals, stop, update, choose, switchView } = givenState ?? own;
  // The record her report's record section shows: the site's, whether it passed the record or its own state.
  const reportRecord = record ?? (givenState ?? own).record;
  const notesKind = notesAt(place);
  const [notes, setNotes] = useState<ValueNotes>(() => givenNotes ?? record?.agents.violet?.notes ?? {});
  const [printAt, setPrintAt] = useState<string | null>(null);
  const [printRun, setPrintRun] = useState(0);
  const [exportOutcome, setExportOutcome] = useState<ExportOutcome | null>(null);
  const reportId = `violet-report-${useId()}`;
  const sliders = exAnteSliders ?? place !== "paid-site";

  // THE EXPORT PRINTS HER REPORT ALONE (J5), through core's print part (family 4): from a print area of its own under
  // <body>, so no console's layout can clip it. The time stamp is set first, also when a site runs its own export.
  const exportListener = useRef(onExport);
  exportListener.current = onExport;
  useEffect(() => {
    if (printRun === 0 || typeof window === "undefined") return;
    if (exportListener.current) {
      exportListener.current();
      return;
    }
    const report = document.getElementById(reportId);
    if (report) void printReport(report, exportMode !== undefined ? { mode: exportMode } : {}).then(setExportOutcome);
    else setExportOutcome("failed");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [printRun]);

  const box = (range: D3NumberKey): BoxProps => ({ range, disabled: readOnly, input, restore: update, asking });

  function setNote(key: string, text: string, label: string) {
    if (readOnly || notesKind !== "person") return;
    const next = withNote(notes, key, text, new Date().toISOString(), label);
    setNotes(next);
    onNotesChange?.(next);
  }

  function exportReport() {
    setPrintAt(isoDay(new Date()));
    setExportOutcome(null);
    setPrintRun((n) => n + 1);
  }

  // A PROJECT D-3 DOES NOT COUNT: no figure and nothing to fill in, as on Calvin's screen (ruled 2026-11-24).
  if (stop !== null) {
    return (
      <section className="violet-d3" data-place={place} data-stopped={stop.because} aria-label="Volumetric water benefit, VWBA 2.0 D-3" style={agentStyle("violet") as CSSProperties}>
        <p data-record-ask="" role="status">{d3StopMessage(stop)}</p>
      </section>
    );
  }

  const options: D3Option[] = input.view === "ex-post" ? ["metered", "capacity", "beneficiaries"] : ["capacity", "beneficiaries"];
  const value = (key: D3ValueKey) => result.values.find((v) => v.key === key);
  const vwb = result.vwbM3PerYear;
  const third = THIRD_FIGURE[input.option];
  const defaults = result.values.filter((v) => v.origin === "default").length;
  const assumed = result.values.filter((v) => v.origin === "assumed").length;
  const showsPersonNotes = notesKind === "person";
  const noteLines: NoteLine[] = exportNoteLines(
    notesKind,
    // Every note the person wrote, as Calvin's report keeps them (family 4): a note on a value the report no longer
    // shows is kept too, named by the label the note kept.
    [
      ...personNoteLines(notes, result.values.map((v) => ({ key: v.key, label: v.label, amount: amountOf(v) }))),
      ...labelledNoteLines(Object.fromEntries(Object.entries(notes).filter(([k]) => !result.values.some((v) => v.key === k)))),
    ],
    violetAgentNoteLines(result),
  );
  const headline = (
    <span data-headline="">
      {SCREEN_WORDS.headline} <b>{shown(vwb)}</b> {vwb !== null ? "m³" : ""}
    </span>
  );

  /** The smaller figures and the source line: part of the method's working, shown with Show notes. */
  const figureBlock = (
    <section data-figure-numbers="">
      <div data-figure-tiles="">
        <Figure v={value("withProjectM3PerYear")} />
        <Figure v={value("withoutProjectM3PerYear")} />
        {third !== null ? <Figure v={value(third)} /> : null}
      </div>
      <p data-provenance="">
        {result.method} · {defaults} default{defaults === 1 ? "" : "s"} · {assumed} assumed
      </p>
    </section>
  );

  const screen = (
    <section className="violet-d3" data-view={input.view} data-place={place} aria-label="Volumetric water benefit, VWBA 2.0 D-3" style={agentStyle("violet") as CSSProperties}>
      {/* THE THREE QUESTIONS (the maintainer's CalcViolet board, 31 Dec 2026), in the same order as Calvin's. What are we
          calculating: the hero, pinned at the top while the reader scrolls. Where does my project information live: the record's
          facts. Then the expected performance, and how it is worked out, with the method's own working behind Show notes. */}
      <div data-pinned-header="" data-figure-block="scrolls">
        <div data-pinned-main="">
          <CalcHero about={SCREEN_WORDS.about} value={vwb === null ? "" : millionLitres(vwb)} unit={vwb !== null ? SCREEN_WORDS.unit : ""} line={SCREEN_WORDS.line} />
        </div>
      </div>
      <CalcRecordFacts facts={violetFacts(input)} {...(onOpenRecord !== undefined ? { onOpenRecord } : {})} />

      {lockView === undefined ? (
        <div role="group" aria-label="View">
          {(["ex-ante", "ex-post"] as const).map((v) => (
            <button key={v} type="button" aria-pressed={input.view === v} disabled={readOnly} onClick={() => switchView(v)}>
              {VIEW_LABEL[v]}
            </button>
          ))}
        </div>
      ) : null}

      <Fold name="facts" title="Project facts">
        {/* Her choices carry the asked mark too, as her boxes do (the builder's walk of 31 Dec, F4.66). She asks how the volume is worked
            out while she waits for the person's choice, so the mark stays on it while she asks. */}
        <FrameRow id="option" on={askedHere(asking, "option", true)}>
          <div role="group" aria-label="How the volume is worked out">
            {askedHere(asking, "option", true) ? <AskedMarker /> : null}
            {options.map((o) => (
              <button key={o} type="button" aria-pressed={input.option === o} disabled={readOnly} onClick={() => choose(o)}>
                {OPTION_LABEL[o]}
              </button>
            ))}
          </div>
        </FrameRow>
        <NumberBox label="Water this supply gave before the project (m³ a year)" value={input.withoutProjectM3PerYear} {...box("withoutProjectM3PerYear")} set={(n) => update(patchNumber(input, "withoutProjectM3PerYear", n))} />
        {input.option === "capacity" ? (
          <NumberBox label="Flow of the system (m³ an hour)" value={input.flowM3PerHour} {...box("flowM3PerHour")} set={(n) => update(patchNumber(input, "flowM3PerHour", n))} />
        ) : null}
        {input.option === "beneficiaries" ? (
          <FrameRow id="accessLevel" on={askedHere(asking, "accessLevel", input.accessLevel === undefined)}>
            <div role="group" aria-label="Full or limited access">
              {askedHere(asking, "accessLevel", input.accessLevel === undefined) ? <AskedMarker /> : null}
              {(["full", "limited"] as const).map((a) => (
                <button key={a} type="button" aria-pressed={input.accessLevel === a} disabled={readOnly} onClick={() => update({ ...input, accessLevel: a })}>
                  {a === "full" ? "Full access" : "Limited access"}
                </button>
              ))}
            </div>
          </FrameRow>
        ) : null}
        {input.option === "beneficiaries" ? <PeopleFromRecord input={input} recordPage={recordPage} /> : null}
        {refusals.map((m) => (
          <RangeMessage key={m} message={m} />
        ))}
      </Fold>

      {input.view === "ex-ante" ? (
        result.sliders.length > 0 ? (
          <div data-fold="sliders">
          <CalcPerformance>
            {result.sliders.map((s) =>
              sliders ? (
                <SliderRow key={s.key} s={s} {...box(s.key)} set={(n) => update(patchNumber(input, s.key, n))} />
              ) : (
                <SliderAsBox key={s.key} s={s} entered={input[s.key] !== undefined} {...box(s.key)} set={(n) => update(patchNumber(input, s.key, n))} />
              ),
            )}
          </CalcPerformance>
          </div>
        ) : null
      ) : (
        <Fold name="monitoring" title="Monitoring data" headline={headline}>
          {input.option === "metered" ? (
            <NumberBox label="Metered water for the year (m³)" value={input.meteredM3PerYear} {...box("meteredM3PerYear")} set={(n) => update(patchNumber(input, "meteredM3PerYear", n))} />
          ) : null}
          {input.option === "capacity" ? (
            <NumberBox label="Hours the system ran in the year" value={input.operatingHoursPerYear} {...box("operatingHoursPerYear")} set={(n) => update(patchNumber(input, "operatingHoursPerYear", n))} />
          ) : null}
          {input.option === "beneficiaries" ? (
            <NumberBox label="Days of access in the year" value={input.daysOfAccessPerYear} {...box("daysOfAccessPerYear")} set={(n) => update(patchNumber(input, "daysOfAccessPerYear", n))} />
          ) : null}
        </Fold>
      )}

      {error !== null ? <p role="alert">{error}</p> : null}

      <CalcFormula summary={SCREEN_WORDS.summary} steps={violetSteps(result)}>
        <div data-method-working="">
          {figureBlock}
          <Fold name="calculation" title={SCREEN_WORDS.calculation}>
            <div data-result>
              {/* ONE CALCULATOR FRAME (F4.41): each value is one of core's step rows, as Calvin's derivation rows; it folds open to show
                  how it is worked out and where it comes from. */}
              {result.values.map((v) => {
                const step = result.steps.find((st) => st.label === v.label);
                const capped = v.value !== v.used;
                return (
                  <CalcStepRow key={v.key} id={v.key} label={v.label} tag={v.origin} amount={`${shown(v.value)} ${v.value !== null ? v.unit : ""}`.trim()}>
                    {step ? <p data-calc-how="">{step.how} = {shown(step.value)} {step.unit}</p> : null}
                    {capped ? <p data-used="">The sum uses {shown(v.used)} {v.unit}.</p> : null}
                    <p data-source="">{v.source}</p>
                    {v.value !== null && v.note ? <p data-engine-note="">{v.note}</p> : null}
                    {showsPersonNotes ? <RowNote noteKey={v.key} label={v.label} /> : null}
                  </CalcStepRow>
                );
              })}

              {result.notes.length > 0 ? (
                <ul aria-label="Notes">
                  {result.notes.map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              ) : null}

              <p data-vwb>
                Volumetric water benefit: {shown(vwb)} {vwb !== null ? "m³ a year" : ""}
              </p>
            </div>
          </Fold>

          <Fold name="conditions" title="What must be true for this method" open={false}>
            <ul aria-label="What must be true for this method">
              {result.conditions.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </Fold>
        </div>
      </CalcFormula>

      <div data-foot="">
        <p>This is an estimate, not a checked result. Only an independent auditor checks a claim.</p>
        {hideExportButton ? null : <ExportControl compact onExport={exportReport} outcome={exportOutcome} {...(exportMode !== undefined ? { mode: exportMode } : {})} />}
      </div>

      <D3Report
        id={reportId}
        projectName={project?.name ?? ""}
        input={input}
        result={result}
        optionLabel={OPTION_LABEL[input.option]}
        viewLabel={VIEW_LABEL[input.view]}
        noteLines={noteLines}
        generatedAt={printAt ?? ""}
        shown={shown}
        {...(reportRecord !== undefined ? { record: reportRecord } : {})}
        {...(reportFooter?.kept !== undefined ? { kept: reportFooter.kept } : {})}
        {...(reportFooter?.contact !== undefined ? { contact: reportFooter.contact } : {})}
      />
    </section>
  );

  return showsPersonNotes ? (
    <ValueNotesProvider notes={notes} {...(readOnly ? {} : { onChange: setNote })}>
      {screen}
    </ValueNotesProvider>
  ) : (
    screen
  );
}
