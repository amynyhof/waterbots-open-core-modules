"use client";

/**
 * THE SHARED REPORT FRAME, AS RULES 45 TO 52 SET IT (shared console page, family 4, the walk of 29 Nov 2026; rule 14).
 * One report, never a report inside a report:
 *
 * - ONE MASTHEAD (rule 45): "waterbots.ai" and nothing else, the title, "Prepared" and the day, and the one directional
 *   line, said once in the whole report. No time stamp anywhere else.
 * - ONE ORDER (rule 46): the project record (Wellington), the funding paths (Phoebe), partners and place (Bridget), the
 *   carbon estimate (Calvin), the water estimate (Violet), how these figures were made, the sources, and the appendix
 *   with each calculator's full working; then the footer. Each section names its agent. A section a report does not
 *   have is left out, and the numbers follow the sections it has.
 * - EACH THING SAID ONCE (rule 47): the project's details only in the record; each calculator's assumed values in one
 *   short list under one sentence; each source once, in one numbered list, which lines point to by number
 *   (`SourceRef`); the versions once, as one table.
 * - THE ACCURACY LINE (rule 50) comes from a dated value core holds for each calculator version (`accuracy.ts`), and is
 *   left out while there is none.
 *
 * A calculator gives its part as data (`CalculatorPart`): its section, its working for the appendix, its assumed
 * values, its sources and its version. A calculator's own Export prints this same frame with only its own parts.
 *
 * The frame computes nothing and holds no method's words. Its own words are the ones every report shares.
 */
import { createContext, useContext, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { accuracyLine, type AccuracyCheck } from "./accuracy.js";
import { agentStyle } from "./agentColours.js";
import { safeHref } from "./links.js";
import { typeWords } from "./projectWords.js";
import type { AgentId, ProjectRecord, ProjectStage } from "./record.js";
import { labelReportTables } from "./reportLabels.js";
import { Plain, ShortFormPart, plainStrings } from "./shortForms.js";

/** The words every report shares (rules 45 to 50). */
export const REPORT_WORDS = {
  /** The masthead's one name (rule 45): never the repository's name or the free site's address. */
  brand: "waterbots.ai",
  title: "Screening report",
  /** The page's own title, which a printed page and the report's own tab carry. */
  pageTitle: "WaterBots.AI screening report",
  prepared: "Prepared",
  /** Said once in the whole report (the maintainer allowed "validated" in this one line). */
  directional: "This is a directional estimate, not a validated result.",
  record: "Project record",
  funding: "Funding paths",
  partners: "Partners and place",
  carbon: "Carbon estimate",
  water: "Volumetric water benefits estimate",
  how: "How these figures were made",
  sources: "Sources",
  appendix: "Appendix: each calculator's full working",
  /** The one sentence over the assumed values (rule 47). */
  assumed: "These values are assumed for this first estimate. Your own figures will change the result.",
  /** The deterministic line (rule 50). */
  deterministic:
    "Every figure in this report is worked out by the calculators' fixed steps, from the method documents listed under Sources. The same inputs always give the same figures. No figure is made by artificial intelligence (AI).",
  versionsAgent: "Agent",
  versionsVersion: "Version",
  /** The free site's footer line (rule 46). The paid site keeps its projects, so it passes its own line or none. */
  notKept: "Nothing from this visit is kept on this site.",
} as const;

/** The record's titles, the same on both sites and in every report (rule 39). */
export const RECORD_TITLES = {
  name: "Name",
  does: "Description",
  type: "Type",
  stage: "Stage",
  served: "People served",
  location: "Location",
} as const;

/** A stage as the record and the report show it (rule 39: "Planning" where the record said "On paper"). */
export const REPORT_STAGE_WORDS: Record<ProjectStage, string> = {
  paper: "Planning",
  building: "Being built",
  running: "Already running",
};

/** The sections of one report, in their one order (rule 46). */
export const SCREENING_SECTIONS = ["record", "funding", "partners", "carbon", "water", "how", "sources", "appendix"] as const;
export type ScreeningSectionId = (typeof SCREENING_SECTIONS)[number];

/** A document a report's lines point to. Listed once, numbered in the order the sections first name it. */
export interface ReportSource {
  /** A short id the lines use, such as "gs-m400-12". The same id in two parts is one source. */
  id: string;
  /** The document's full title, as its publisher writes it. */
  title: string;
  /** Its version, date and publisher, in one line. */
  detail?: string;
  /** The publisher's own address. */
  link?: string;
}

/**
 * THE IDS OF THE DOCUMENTS MORE THAN ONE AGENT CITES, so the one list holds each once (rule 47): Phoebe and Calvin both
 * cite Gold Standard's method; Phoebe and Violet both cite the guidebook. The first part to name one gives its line.
 */
export const SOURCE_IDS = {
  carbonV2: "gs-429-v2-methodology",
  carbonV1: "gs-429-v1-methodology",
  vwba: "vwba-2.0",
} as const;

/** One assumed value, for the one short list (rule 47). */
export interface AssumedValue {
  label: string;
  value: string;
}

/** One agent's section. */
export interface ReportPart {
  agent: AgentId;
  agentName: string;
  body: ReactNode;
  /** The documents this part's lines point to. */
  sources?: readonly ReportSource[];
  /** The agent's package version, for the one versions table. */
  version?: string;
  /** The versions of what the agent runs, such as its calculator engine, each a row of the same table. */
  engines?: readonly { name: string; version: string }[];
}

/** A calculator's part: its section, its full working for the appendix, its assumed values and its version. */
export interface CalculatorPart extends ReportPart {
  version: string;
  /**
   * The version of the engine whose math the accuracy line is keyed to (rule 50; the maintainer, 29 Nov). Left out,
   * the report shows no accuracy line for this calculator.
   */
  engineVersion?: string;
  /** The full working: inputs, steps and sources, at the same depth for every calculator (rule 51). */
  working: ReactNode;
  assumed: readonly AssumedValue[];
  /** A warning that must come first in the section, such as a failed self-check. */
  alert?: ReactNode;
}

export interface ScreeningReportProps {
  /** The element's id, so a screen can hand it to `printReport`. */
  id?: string;
  className?: string;
  /** Hidden on screen: the report shows only when printed or opened in its own tab. */
  hidden?: boolean;
  data?: Readonly<Record<`data-${string}`, string>>;
  /** The day it was prepared. Only the day is printed (rule 45), at the right of the header. */
  prepared: Date | string;
  /**
   * The organization, at the left of the header (round 3, item 6: the header of the target, in dark blue text: the organization on the left,
   * the date on the right). Left out (the free site, where nobody has an organization yet): core's one name, waterbots.ai.
   */
  organization?: string;
  /** The time zone the day is read in; the browser's own when left out. */
  timeZone?: string;
  title?: string;

  record?: ReportPart;
  funding?: ReportPart;
  partners?: ReportPart;
  carbon?: CalculatorPart;
  water?: CalculatorPart;

  /** More rows for the versions table, such as the site's own or core's. */
  versions?: readonly { name: string; version: string }[];
  /** The checks the accuracy line reads. Core's list when left out. */
  accuracyChecks?: readonly AccuracyCheck[];
  /** The footer's first line. The free site's words when left out; null leaves it out (the paid site keeps projects). */
  kept?: string | null;
  /** The contact line, in the site's own words. */
  contact?: ReactNode;
}

/** The day, as the masthead prints it: "29 November 2026". */
export function preparedDay(when: Date | string, timeZone?: string): string {
  const day = typeof when === "string" ? new Date(when.length === 10 ? `${when}T12:00:00Z` : when) : when;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", ...(timeZone !== undefined ? { timeZone } : {}) }).format(day);
}

/** The day as YYYY-MM-DD, for the accuracy line's "as of this report's date". */
export function isoDay(when: Date | string, timeZone?: string): string {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}$/.test(when)) return when;
  const day = typeof when === "string" ? new Date(when) : when;
  const parts = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", ...(timeZone !== undefined ? { timeZone } : {}) }).formatToParts(day);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** Every source the parts name, once each, in the order of the sections. */
export function numberSources(parts: readonly (ReportPart | undefined)[]): ReportSource[] {
  const out: ReportSource[] = [];
  for (const part of parts) for (const source of part?.sources ?? []) if (!out.some((s) => s.id === source.id)) out.push(source);
  return out;
}

const SourceNumbers = createContext<ReadonlyMap<string, number>>(new Map());

/**
 * A line's pointer to a source: its number in the one list, and where in it ("p. 46", "§7.3.8"). A source no part
 * named gets no number, never a guessed one.
 */
export function SourceRef({ id, at }: { id: string; at?: string }) {
  const n = useContext(SourceNumbers).get(id);
  const where = at !== undefined && at !== "" ? at : null;
  return (
    <span className="wb-report-ref" data-source-ref={id}>
      {n !== undefined ? `[${n}]` : ""}
      {n !== undefined && where !== null ? " " : ""}
      {where}
    </span>
  );
}

/** The number a source has in this report, for a part that writes its pointers as plain text. */
export function useSourceNumber(id: string): number | undefined {
  return useContext(SourceNumbers).get(id);
}

/** One row of the record, under one of its titles. */
export interface RecordRow {
  title: string;
  value: ReactNode;
}

export interface RecordRowsOptions {
  /** The country's name for its code; the code itself when left out. */
  countryName?: (iso: string) => string | undefined;
}

/**
 * The record's rows under rule 39's titles, from the shared record: only what the record holds, never a guessed value.
 * A row the record has nothing for is left out.
 */
export function recordRows(record: Pick<ProjectRecord, "facts" | "place">, options: RecordRowsOptions = {}): RecordRow[] {
  const { facts, place } = record;
  const rows: RecordRow[] = [];
  if (facts.name) rows.push({ title: RECORD_TITLES.name, value: facts.name });
  if (facts.does) rows.push({ title: RECORD_TITLES.does, value: facts.does.value });
  const type = facts.type ? typeWords(facts.type.value)?.name : undefined;
  if (type !== undefined) rows.push({ title: RECORD_TITLES.type, value: type });
  if (facts.stage) rows.push({ title: RECORD_TITLES.stage, value: REPORT_STAGE_WORDS[facts.stage.value] });
  const pop = facts.population?.value;
  if (pop?.served !== undefined) {
    const unit = pop.mode === "households" ? (pop.served === 1 ? " household" : " households") : pop.mode === "people" ? (pop.served === 1 ? " person" : " people") : "";
    rows.push({ title: RECORD_TITLES.served, value: `${pop.served.toLocaleString("en-GB")}${unit}` });
  }
  const country = place.country ? (options.countryName?.(place.country.value) ?? place.country.value) : undefined;
  // The record's Location shows the place; the basin's details are Bridget's section (the coach, 29 Nov).
  // The country is left out where the person's own words already name it (the coach, 30 Nov). The region is gone: nothing read it (5 Dec).
  const words = place.words?.value;
  const named = (v: string) => words !== undefined && fold(words).includes(fold(v));
  const location = [words, ...[country].filter((v) => v !== undefined && !named(v))].filter((v): v is string => v !== undefined && v !== "");
  if (location.length > 0) rows.push({ title: RECORD_TITLES.location, value: location.join(", ") });
  return rows;
}

/** Folded for matching: no accents, lower case, letters and numbers only. */
function fold(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

/** The record as one table. Its rows are a part of their own for short forms (rule 49). */
export function RecordTable({ rows, extra }: { rows: readonly RecordRow[]; extra?: ReactNode }) {
  return (
    <table className="wb-report-table" data-report-record="">
      <tbody>
        {rows.map((r) => (
          <tr key={r.title}>
            <th scope="row">{r.title}</th>
            <td>{typeof r.value === "string" ? <Plain text={r.value} /> : r.value}</td>
          </tr>
        ))}
        {extra}
      </tbody>
    </table>
  );
}

function Section({ id, n, title, part: given, children }: { id: ScreeningSectionId; n: number; title: string; part?: ReportPart; children: ReactNode }) {
  // THE PROJECT RECORD IS THE PERSON'S (round 3, item 6): no agent's name under its heading, and none of the team lead's colour.
  const part = id === "record" ? undefined : given;
  return (
    <section
      className="wb-report-section"
      data-report-section={id}
      {...(part ? { "data-report-agent": part.agent, style: agentStyle(part.agent) as CSSProperties } : {})}
    >
      <h2>
        {n}. {title}
      </h2>
      {part ? <p className="wb-report-by">{part.agentName}</p> : null}
      {/* Each agent's section is a part of its own: its short forms are spelled out at first use (rule 49). */}
      {given ? <ShortFormPart>{plainStrings(children)}</ShortFormPart> : children}
    </section>
  );
}

function CalculatorSection({ part }: { part: CalculatorPart }) {
  return (
    <>
      {part.alert}
      {plainStrings(part.body)}
      {part.assumed.length > 0 ? (
        <div data-report-assumed="">
          <p>{REPORT_WORDS.assumed}</p>
          <ul>
            {part.assumed.map((a) => (
              <li key={`${a.label}-${a.value}`}>
                <Plain text={`${a.label}: ${a.value}`} />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  );
}

export function ScreeningReport(props: ScreeningReportProps) {
  const { id, className, hidden = false, data = {}, prepared, timeZone, record, funding, partners, carbon, water } = props;
  const title = props.title ?? REPORT_WORDS.title;
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    labelReportTables(root.current);
  });

  const sources = numberSources([record, funding, partners, carbon, water]);
  const numbers = new Map(sources.map((s, i) => [s.id, i + 1]));
  const calculators = [carbon, water].filter((c): c is CalculatorPart => c !== undefined);
  const day = isoDay(prepared, timeZone);
  const accuracy = calculators
    .map((c) => (c.engineVersion !== undefined ? accuracyLine(c.agent, c.engineVersion, day, props.accuracyChecks) : null))
    .filter((l): l is string => l !== null);
  const versions = [
    ...[record, funding, partners, carbon, water]
      .filter((p): p is ReportPart => p !== undefined)
      .flatMap((p) => [...(p.version !== undefined ? [{ name: p.agentName, version: p.version }] : []), ...(p.engines ?? [])]),
    ...(props.versions ?? []),
  ];
  const kept = props.kept === undefined ? REPORT_WORDS.notKept : props.kept;

  let n = 0;
  const next = () => ++n;
  return (
    <div
      ref={root}
      {...data}
      id={id}
      className={["wb-report", className].filter(Boolean).join(" ")}
      data-wb-report="screening"
      data-wb-report-title={REPORT_WORDS.pageTitle}
      {...(hidden ? { "data-wb-report-hidden": "" } : {})}
    >
      <header className="wb-report-head" data-report-section="masthead">
        <div className="wb-report-org-line" data-report-org-line="">
          <span data-report-organization="">{props.organization === undefined || props.organization.trim() === "" ? REPORT_WORDS.brand : props.organization.trim()}</span>
          <span className="wb-report-prepared" data-report-prepared="">
            {preparedDay(prepared, timeZone)}
          </span>
        </div>
        <h1>{title}</h1>
        <p className="wb-report-directional" data-report-directional="">
          {REPORT_WORDS.directional}
        </p>
      </header>

      <SourceNumbers.Provider value={numbers}>
        {record ? (
          <Section id="record" n={next()} title={REPORT_WORDS.record} part={record}>
            {record.body}
          </Section>
        ) : null}
        {funding ? (
          <Section id="funding" n={next()} title={REPORT_WORDS.funding} part={funding}>
            {funding.body}
          </Section>
        ) : null}
        {partners ? (
          <Section id="partners" n={next()} title={REPORT_WORDS.partners} part={partners}>
            {partners.body}
          </Section>
        ) : null}
        {carbon ? (
          <Section id="carbon" n={next()} title={REPORT_WORDS.carbon} part={carbon}>
            <CalculatorSection part={carbon} />
          </Section>
        ) : null}
        {water ? (
          <Section id="water" n={next()} title={REPORT_WORDS.water} part={water}>
            <CalculatorSection part={water} />
          </Section>
        ) : null}

        {calculators.length > 0 || versions.length > 0 ? (
          <Section id="how" n={next()} title={REPORT_WORDS.how}>
            {calculators.length > 0 ? <p>{REPORT_WORDS.deterministic}</p> : null}
            {versions.length > 0 ? (
              <table className="wb-report-table" data-report-versions="">
                <thead>
                  <tr>
                    <th scope="col">{REPORT_WORDS.versionsAgent}</th>
                    <th scope="col">{REPORT_WORDS.versionsVersion}</th>
                  </tr>
                </thead>
                <tbody>
                  {versions.map((v) => (
                    <tr key={v.name}>
                      <th scope="row">{v.name}</th>
                      <td>{v.version}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : null}
            {accuracy.map((line) => (
              <p key={line} data-report-accuracy="">
                {line}
              </p>
            ))}
          </Section>
        ) : null}

        {sources.length > 0 ? (
          <Section id="sources" n={next()} title={REPORT_WORDS.sources}>
            <ol data-report-sources="">
              {sources.map((s) => (
                <li key={s.id} data-source={s.id}>
                  {s.title}
                  {s.detail ? `. ${s.detail}` : ""}
                  {s.link ? (
                    <>
                      {". "}
                      {safeHref(s.link) !== null ? <a href={safeHref(s.link)!}>{s.link}</a> : s.link}
                    </>
                  ) : null}
                </li>
              ))}
            </ol>
          </Section>
        ) : null}

        {calculators.length > 0 ? (
          <Section id="appendix" n={next()} title={REPORT_WORDS.appendix}>
            {calculators.map((c) => (
              <div key={c.agent} className="wb-report-working" data-report-working={c.agent} style={agentStyle(c.agent) as CSSProperties}>
                <h3>
                  {c === carbon ? REPORT_WORDS.carbon : REPORT_WORDS.water}: {c.agentName}
                </h3>
                <ShortFormPart>{plainStrings(c.working)}</ShortFormPart>
              </div>
            ))}
          </Section>
        ) : null}
      </SourceNumbers.Provider>

      <footer className="wb-report-foot" data-report-footer="">
        {kept !== null ? <p>{kept}</p> : null}
        {props.contact !== undefined ? <p>{props.contact}</p> : null}
      </footer>
    </div>
  );
}
