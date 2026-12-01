"use client";

// VIOLET'S PART OF THE ONE REPORT (shared console page, family 4, rules 45 to 52). `violetReportPart` gives her
// section (the volumetric water benefits estimate), her full working for the appendix (her inputs, her steps and their sources, at the same
// depth as Calvin's: rule 51), her assumed values, her sources and her version, as core's `CalculatorPart`. A site's
// screening report hands it to core's `ScreeningReport` beside the other agents' parts. `D3Report` is her own Export: the
// same frame, with the project record and her part only. It is on the page but hidden; Export prints it through core's
// print part. It computes nothing: every number, note and source comes from `computeD3`.
//
// Water only. It never shows a carbon figure, and never a total of water and carbon (open item N14).

import { NotesOnValues, type NoteLine } from "@waterbots/core/notes";
import { Plain, RecordTable, SOURCE_IDS, ScreeningReport, SourceRef, isoDay, recordRows, type AssumedValue, type CalculatorPart, type ReportSource } from "@waterbots/core/report";
import type { ProjectRecord } from "@waterbots/core/record";
import type { ReactNode } from "react";
import { VERSION } from "../card.js";
import { D3_ENGINE_VERSION } from "../d3/defaults.js";
import { VWBA_2_0 } from "../d3/sources.js";
import type { D3Input, D3Result } from "../d3/types.js";
import { D3_OPTION_WORDS, d3Shown } from "./words.js";

/** The words her part adds. Every other line is the engine's own, the screen's, or the frame's. */
export const REPORT_WORDS = {
  title: "Volumetric water benefit report",
  project: "Name",
  how: "How the volume is worked out",
  view: "View",
  benefit: "Volumetric water benefit",
  values: "The values used",
  steps: "How the benefit is worked out",
  conditions: "What must be true for this method",
  /** Her one line on what the method is. */
  intro:
    "Violet works out the water this project provides, as the Volumetric Water Benefit Accounting (VWBA) guidebook counts it with its Volume Provided method (D-3): the water provided with the project, less the water provided without it.",
  draft: "Her method is a draft until an outside expert on the guidebook has checked it.",
  /** Where her note on an assumed value is: the sentence over the one list with her estimate (rule 47). */
  notesPointer: "The note on each assumed value is the sentence over the list with the volumetric water benefits estimate.",
} as const;

/** The guidebook, once in the report's numbered list. */
export const VWBA_SOURCE: ReportSource = {
  id: SOURCE_IDS.vwba,
  title: VWBA_2_0.title,
  detail: `${VWBA_2_0.publisher}, ${VWBA_2_0.year}, ${VWBA_2_0.licence}`,
  link: VWBA_2_0.link,
};

/** Where a line cites the guidebook: "VWBA 2.0, <the place>, p.46", anywhere in the line. */
const CITED = /VWBA 2\.0, ([^()]*?p\.\s?\d+(?:[–-]\d+)?)/;

/**
 * A line, pointing to the guidebook by its number wherever it cites it (rule 47): "VWBA 2.0, Appendix D, Table D3.3,
 * p.46" becomes "[n] Appendix D, Table D3.3, p.46", at the start of a line or inside it. Its other words are plain, with
 * their short forms spelled out at first use (rule 49).
 */
export function SourceLine({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let rest = text;
  for (let m = CITED.exec(rest); m !== null; m = CITED.exec(rest)) {
    if (m.index > 0) out.push(<Plain key={out.length} text={rest.slice(0, m.index)} />);
    out.push(<SourceRef key={out.length} id={VWBA_SOURCE.id} at={m[1]!} />);
    rest = rest.slice(m.index + m[0].length);
  }
  if (rest !== "") out.push(<Plain key={out.length} text={rest} />);
  return <>{out}</>;
}

/** One unit form throughout (rule 47): "a year", as Calvin's figures say it. */
export const unitWords = (unit: string): string => unit.replace(/\bper year\b/g, "a year");

export interface VioletReportProps {
  input: D3Input;
  result: D3Result;
  /** The words for the volume's option and the view. Her own (`D3_OPTION_WORDS`, `D3_VIEW_WORDS`) when left out. */
  optionLabel?: string;
  viewLabel?: string;
  /** The "Notes on values": the person's notes on the Paid site, and Violet's, each under its own label. */
  noteLines: readonly NoteLine[];
  /** Shows a number the engine returned. Her own number style (`d3Shown`) when left out. */
  shown?: (v: number | string | null) => string;
}

/** Her part of the one report. */
export function violetReportPart({ input, result, optionLabel = D3_OPTION_WORDS[input.option], noteLines, shown = d3Shown }: VioletReportProps): CalculatorPart {
  const vwb = result.vwbM3PerYear;
  const amount = (v: (typeof result.values)[number]): string => `${shown(v.value)}${v.value !== null && v.unit ? ` ${unitWords(v.unit)}` : ""}`;
  // EACH THING ONCE (rule 47): an assumed value is in the one list with her estimate. Her working and her notes point to it.
  const assumedValues = result.values.filter((v) => v.origin === "assumed" && v.value !== null);
  const assumedKeys = new Set<string>(assumedValues.map((v) => v.key));
  const assumed: AssumedValue[] = assumedValues.map((v) => ({ label: v.label, value: amount(v) }));
  const notes = noteLines.filter((l) => !(l.by === "agent" && assumedKeys.has(l.key)));

  const body: ReactNode = (
    <>
      <p>
        {REPORT_WORDS.intro} <SourceRef id={VWBA_SOURCE.id} />
      </p>
      <p>
        The volume is worked out {optionLabel.charAt(0).toLowerCase() + optionLabel.slice(1)}.{" "}
        {input.view === "ex-ante" ? "This is an estimate made before the project runs." : "These figures use the values measured after the project ran."}{" "}
        {REPORT_WORDS.draft}
      </p>
      <table className="wb-report-table" data-report-result="">
        <tbody>
          <tr>
            <th scope="row">{REPORT_WORDS.benefit}</th>
            <td data-report-vwb="">{vwb !== null ? `${shown(vwb)} m³ a year` : ""}</td>
          </tr>
        </tbody>
      </table>
    </>
  );

  const working: ReactNode = (
    <>
      <h4>{REPORT_WORDS.values}</h4>
      <table className="wb-report-table" data-report-values="">
        <thead>
          <tr>
            <th scope="col">Value</th>
            <th scope="col">Amount</th>
            <th scope="col">Where it came from</th>
            <th scope="col">Source</th>
          </tr>
        </thead>
        <tbody>
          {result.values.filter((v) => !assumedKeys.has(v.key)).map((v) => (
            <tr key={v.key} data-value={v.key}>
              <th scope="row">{v.label}</th>
              <td>
                {amount(v)}
                {v.value !== v.used ? ` (the sum uses ${shown(v.used)})` : ""}
              </td>
              <td>{v.origin ?? ""}</td>
              <td>
                <SourceLine text={v.source} />
                {v.value !== null && v.note ? <small> {v.note}</small> : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {assumedValues.length > 0 ? (
        <p data-assumed-here="">
          Also used, assumed for this first estimate and listed with the volumetric water benefits estimate: {assumedValues.map((v) => v.label).join("; ")}.
        </p>
      ) : null}
      <h4>{REPORT_WORDS.steps}</h4>
      <ol data-report-steps="">
        {result.steps.map((s) => (
          <li key={s.label}>
            <Plain text={`${s.label}: ${s.how} = ${shown(s.value)} ${unitWords(s.unit)}`} /> (<SourceLine text={s.source} />)
          </li>
        ))}
      </ol>
      {result.notes.length > 0 ? (
        <ul>
          {result.notes.map((n) => (
            <li key={n}>
              <SourceLine text={n} />
            </li>
          ))}
        </ul>
      ) : null}
      <h4>{REPORT_WORDS.conditions}</h4>
      <ul data-report-conditions="">
        {result.conditions.map((c) => (
          <li key={c}>
            <SourceLine text={c} />
          </li>
        ))}
      </ul>
      <div className="wb-notes" data-report-notes="">
        {notes.length < noteLines.length ? <p data-notes-pointer="">{REPORT_WORDS.notesPointer}</p> : null}
        <NotesOnValues lines={notes} agent="Violet" />
      </div>
    </>
  );

  return {
    agent: "violet",
    agentName: "Violet",
    version: VERSION,
    engines: [{ name: "Violet's D-3 engine", version: D3_ENGINE_VERSION }],
    body,
    working,
    assumed,
    sources: [VWBA_SOURCE],
  };
}

export interface D3ReportProps extends VioletReportProps {
  /** The report's element id, so the screen's Export can hand it to core's print part. */
  id?: string;
  projectName: string;
  /** The site's full project record: her own Export's record section shows every row it holds (rules 39 and 46). */
  record?: ProjectRecord;
  /** The footer's lines, as every report takes them (rules 45 and 46): the kept line (null leaves it out) and the contact. */
  kept?: string | null;
  contact?: ReactNode;
  /** The day the export was asked for (YYYY-MM-DD). Blank until then. */
  generatedAt: string;
}

/** Her own Export: core's one frame, with the project record and her part only (rule 14). */
export default function D3Report(props: D3ReportProps) {
  const { id, projectName, input, generatedAt, record, kept, contact } = props;
  return (
    <ScreeningReport
      {...(id !== undefined ? { id } : {})}
      className="violet-report"
      hidden
      data={{ "data-violet-report": "", "data-view": input.view }}
      prepared={/^\d{4}-\d{2}-\d{2}$/.test(generatedAt) ? generatedAt : isoDay(new Date())}
      record={{
        agent: "wellington",
        agentName: "Wellington",
        body: <RecordTable rows={record !== undefined ? recordRows(record) : projectName !== "" ? [{ title: REPORT_WORDS.project, value: projectName }] : []} />,
      }}
      water={violetReportPart(props)}
      {...(kept !== undefined ? { kept } : {})}
      {...(contact !== undefined ? { contact } : {})}
    />
  );
}
