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
import { printReport, type ExportMode, type ExportOutcome } from "@waterbots/core/print";
import { ExportControl, isoDay } from "@waterbots/core/report";
import { EXPORT_WORDS } from "@waterbots/core/consoleWords";
import { refuseD3, type D3NumberKey } from "../ranges.js";
import { violetAgentNoteLines } from "../exportNotes.js";
import { d3StopMessage } from "../supply.js";
import { AWAITING, D3_STATUS, type D3Input, type D3Option, type D3Result, type D3Slider, type D3Value, type D3ValueKey, type D3View } from "../d3/types.js";
import D3Report from "./D3Report.js";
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
  else if (pop.mode === "households" && pop.householdSize === undefined) out.push("people per household");
  return out;
}

const OPTION_LABEL: Record<D3Option, string> = {
  metered: "From meter readings",
  capacity: "From what the system can supply (motor pumps, treatment plants)",
  beneficiaries: "From the people served (handpumps, household systems)",
};

const VIEW_LABEL: Record<D3View, string> = { "ex-ante": "Before the project runs", "ex-post": "After the project runs" };

/** The new words on her screen (J5). Every other line was already on it, or is the engine's own. */
export const SCREEN_WORDS = {
  /** The sentence under the header card. */
  under: "The water benefit is the water the project provides, less the water this supply gave before it.",
  /** Beside the headline figure, on the part that folds. */
  headline: "Water benefit a year",
  /** Over the sliders. */
  sliders: "For a planned project, move the slider to match how it is expected to run, or type an exact number.",
  /** Over the typed boxes, where a site shows no sliders (the Paid site). */
  boxes: "For a planned project, type the figure you expect. Until you do, the assumed value is used.",
  calculation: "The calculation, step by step",
  /** The one Export name on every screen and both sites (family 4, rule 13): core's. */
  export: EXPORT_WORDS.button,
} as const;

/** Shows a number the engine returned. Display only. A missing value is blank, with no label (0.5.1). */
function shown(v: number | string | null): string {
  if (v === null) return "";
  if (typeof v === "string") return v === "full" ? "full access" : v === "limited" ? "limited access" : v;
  return v.toLocaleString("en", { maximumFractionDigits: 2 });
}

/** A value's amount as the table shows it, for the export's notes. Display only. */
function amountOf(v: D3Value): string {
  return v.value === null ? "" : `${shown(v.value)} ${v.unit}`.trim();
}

/**
 * One value in the table. The engine's own note on the value (such as "the sum uses the cap") sits under its source
 * (J5). On the Paid site the last cell holds the person's note.
 */
function ValueRow({ v, notes }: { v: D3Value; notes: boolean }) {
  const capped = v.value !== v.used;
  return (
    <tr data-value={v.key}>
      <th scope="row">{v.label}</th>
      <td>
        {shown(v.value)} {v.value !== null ? v.unit : ""}
        {capped ? <span data-used> (the sum uses {shown(v.used)})</span> : null}
      </td>
      <td data-origin>{v.origin ?? ""}</td>
      <td data-source>
        {v.source}
        {v.value !== null && v.note ? <small data-engine-note="">{v.note}</small> : null}
      </td>
      {notes ? (
        <td data-your-note="">
          <RowNote noteKey={v.key} label={v.label} />
        </td>
      ) : null}
    </tr>
  );
}

/** What a number box needs of the screen: her input, and a way to put it back as it was. */
interface BoxProps {
  range: D3NumberKey;
  disabled: boolean;
  input: D3Input;
  restore: (was: D3Input) => void;
}

/** A box that refuses a number outside its range, with the message under it (value ranges, ruled 2026-11-23). */
function useBox({ range, input, restore }: BoxProps, value: number | null | undefined, set: (n: number) => void, clear?: () => void) {
  return useRangedNumber<D3Input>({ value, onSet: set, onClear: clear, refuse: (v) => refuseD3(range, v), snapshot: () => input, restore });
}

function SliderRow({ s, set, ...box }: { s: D3Slider; set: (n: number) => void } & BoxProps) {
  const { disabled } = box;
  const b = useBox(box, s.start, set);
  return (
    <div data-slider={s.key}>
      <label>
        {s.label} <span data-label>{s.startLabel === AWAITING ? "" : s.startLabel}</span>
        <input
          type="range"
          aria-label={s.label}
          min={s.floor}
          max={s.ceiling}
          step={1}
          value={s.start ?? s.floor}
          disabled={disabled}
          onChange={(e) => set(Number(e.target.value))}
        />
      </label>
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
      <small>
        From {s.floor} ({s.floorSource}) to {s.ceiling} ({s.ceilingSource}). Starts at: {s.startSource}.
      </small>
    </div>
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
  return (
    <div data-slider-box={s.key}>
      <label>
        {s.label} <span data-label>{entered ? "entered" : s.startLabel === AWAITING ? "" : s.startLabel}</span>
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
        <span data-unit="">{s.unit}</span>
      </label>
      <RangeMessage message={b.message} />
      <small>
        From {s.floor} ({s.floorSource}) to {s.ceiling} ({s.ceilingSource}). Starts at: {s.startSource}.
      </small>
    </div>
  );
}

function NumberBox({ label, value, set, ...box }: { label: string; value: number | undefined; set: (n: number | undefined) => void } & BoxProps) {
  const { disabled } = box;
  const b = useBox(box, value, set, () => set(undefined));
  return (
    <label>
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
      People served: {n} {pop.mode === "households" ? `households of ${pop.householdSize!.toLocaleString("en")} people` : "people"}, from the project record.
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
      {v.origin !== null ? <span data-tag="">{v.origin}</span> : null}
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

  const box = (range: D3NumberKey): BoxProps => ({ range, disabled: readOnly, input, restore: update });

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
      <section className="violet-d3" data-place={place} data-stopped={stop.because} aria-label="Water benefit, VWBA 2.0 D-3" style={agentStyle("violet") as CSSProperties}>
        <h2>Water provided (VWBA 2.0, D-3)</h2>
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

  /** The hero tile: her figure, in the same format and height as Calvin's. Her draft label sits on it. */
  const tile = (
    <div data-pinned-main="">
      <div data-tiles="">
        <div data-tile="" aria-label="Water benefit, VWBA 2.0 D-3">
          <div data-pills="">
            <span data-pill="">Water</span>
            <p data-status="">{D3_STATUS}</p>
          </div>
          <span data-tile-name="">VWBA 2.0 D-3</span>
          <span data-tile-total="">{vwb !== null ? `${shown(vwb)} m³/yr` : ""}</span>
        </div>
      </div>
    </div>
  );
  /** The smaller figures and the source line, right under the tile. */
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
    <section className="violet-d3" data-view={input.view} data-place={place} aria-label="Water benefit, VWBA 2.0 D-3" style={agentStyle("violet") as CSSProperties}>
      <h2>Water provided (VWBA 2.0, D-3)</h2>

      {/* THE HEADER CARD (J5). It stays at the top while the reader scrolls. On a phone only the tile stays. */}
      <div data-pinned-header="" data-figure-block={unpinFigureBlock ? "scrolls" : "pinned"}>
        {tile}
        {unpinFigureBlock ? null : figureBlock}
      </div>
      <p data-under="">{SCREEN_WORDS.under}</p>
      {unpinFigureBlock ? figureBlock : null}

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
        <div role="group" aria-label="How the volume is worked out">
          {options.map((o) => (
            <button key={o} type="button" aria-pressed={input.option === o} disabled={readOnly} onClick={() => choose(o)}>
              {OPTION_LABEL[o]}
            </button>
          ))}
        </div>
        <NumberBox label="Water this supply gave before the project (m³ a year)" value={input.withoutProjectM3PerYear} {...box("withoutProjectM3PerYear")} set={(n) => update(patchNumber(input, "withoutProjectM3PerYear", n))} />
        {input.option === "capacity" ? (
          <NumberBox label="Flow of the system (m³ an hour)" value={input.flowM3PerHour} {...box("flowM3PerHour")} set={(n) => update(patchNumber(input, "flowM3PerHour", n))} />
        ) : null}
        {input.option === "beneficiaries" ? (
          <div role="group" aria-label="Full or limited access">
            {(["full", "limited"] as const).map((a) => (
              <button key={a} type="button" aria-pressed={input.accessLevel === a} disabled={readOnly} onClick={() => update({ ...input, accessLevel: a })}>
                {a === "full" ? "Full access" : "Limited access"}
              </button>
            ))}
          </div>
        ) : null}
        {input.option === "beneficiaries" ? <PeopleFromRecord input={input} recordPage={recordPage} /> : null}
        {refusals.map((m) => (
          <RangeMessage key={m} message={m} />
        ))}
      </Fold>

      {input.view === "ex-ante" ? (
        result.sliders.length > 0 ? (
          <Fold name="sliders" title="Anticipated performance" headline={headline}>
            <p data-caption="">{sliders ? SCREEN_WORDS.sliders : SCREEN_WORDS.boxes}</p>
            {result.sliders.map((s) =>
              sliders ? (
                <SliderRow key={s.key} s={s} {...box(s.key)} set={(n) => update(patchNumber(input, s.key, n))} />
              ) : (
                <SliderAsBox key={s.key} s={s} entered={input[s.key] !== undefined} {...box(s.key)} set={(n) => update(patchNumber(input, s.key, n))} />
              ),
            )}
          </Fold>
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

      <Fold name="calculation" title={SCREEN_WORDS.calculation}>
        <div data-result>
          <table>
            <thead>
              <tr>
                <th scope="col">Value</th>
                <th scope="col">Amount</th>
                <th scope="col">Where it came from</th>
                <th scope="col">Source</th>
                {showsPersonNotes ? <th scope="col">Your note</th> : null}
              </tr>
            </thead>
            <tbody>
              {result.values.map((v) => (
                <ValueRow key={v.key} v={v} notes={showsPersonNotes} />
              ))}
            </tbody>
          </table>

          {/* EACH SUM FOLDS OPEN TO SHOW ITS FORMULA (J5), as Calvin's equation rows do. */}
          <ol aria-label="How the benefit is worked out">
            {result.steps.map((s) => (
              <li key={s.label}>
                <details>
                  <summary>
                    {s.label}: {shown(s.value)} {s.value !== null ? s.unit : ""}
                  </summary>
                  {s.how} = {shown(s.value)} {s.unit} ({s.source})
                </details>
              </li>
            ))}
          </ol>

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
