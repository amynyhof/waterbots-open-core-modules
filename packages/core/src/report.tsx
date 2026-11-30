"use client";

/**
 * THE SHARED REPORT FRAME (shared console page, family 4, rule 14; one frame for every calculator is v1, the
 * maintainer, 26 Nov 2026). Calvin's report, Violet's and every later calculator's use it, so a report has:
 *
 * - the same header: the WaterBots line with the report's kind, its stage, the title and the project's name;
 * - the same sections, in the same order: project details, the result, how it is worked out, the values and their
 *   sources, what must be true, the site's own section, the notes on values, how the figures were produced, and the
 *   use of the figures;
 * - the same footer, with one time stamp (`reportStamp`);
 * - one width, and one notes table (`report.css`).
 *
 * The frame computes nothing and holds no method's words. Each calculator gives its own words for each section; the
 * frame's own words are the section names a report shares.
 *
 * @deprecated since core 0.6.4: the report is now one shared frame for the whole screening (rules 45 to 52), and each
 * calculator gives its part to it (`ScreeningReport` and `CalculatorPart`, in `screeningReport.tsx`, exported from here
 * too). This frame stays only so a package built on core 0.6.3 or earlier still builds.
 */
import { useLayoutEffect, useRef, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { agentStyle } from "./agentColours.js";
import { EXPORT_WORDS, exportHint, exportOutcomeLine } from "./consoleWords.js";
import { SMALL_SCREEN_QUERY, exportMode, type ExportMode, type ExportOutcome } from "./print.js";
import { labelReportTables } from "./reportLabels.js";
import { TAP_MIN } from "./tap.js";
import { NotesOnValues } from "./notes.js";
import type { NoteLine } from "./noteFacts.js";
import type { AgentId } from "./record.js";

export * from "./screeningReport.js";
export * from "./shortForms.js";

/** The frame's own words: the sections every report shares. */
export const REPORT_FRAME_WORDS = {
  brand: "WaterBots.AI",
  details: "Project details",
  produced: "How these figures were produced",
  use: "On the use of these figures",
  generated: "Generated",
} as const;

/** The order of a report's sections. A section a report does not have is left out; the order never changes. */
export const REPORT_SECTIONS = ["details", "result", "method", "values", "conditions", "site", "notes", "produced", "use"] as const;
export type ReportSectionId = (typeof REPORT_SECTIONS)[number];

/** One section a calculator fills: its heading, in its own words, and what it holds. */
export interface ReportSection {
  title: ReactNode;
  body: ReactNode;
}

export interface ReportFrameProps {
  /** Whose report it is: it sets the report's colour from core's list. */
  agent: AgentId;
  /** The agent's name, for its notes' label. */
  agentName: string;
  /** The element's id, so the screen can hand it to `printReport`. */
  id?: string;
  /** Extra classes a calculator's own stylesheet uses. */
  className?: string;
  /** Hidden on screen: the report shows only when printed or opened in its own tab. */
  hidden?: boolean;
  /** Data attributes a calculator's tests and sites read, such as `data-view`. */
  data?: Readonly<Record<`data-${string}`, string>>;

  /** The report's kind, after the WaterBots line: "PAA V2.0 Report". */
  kind: string;
  /** Its stage, where a reader looks first: "Ex-ante estimate", "Draft — pending expert review". */
  stage: string;
  title: string;
  projectName: string;
  /** A short paragraph under the title. */
  intro?: ReactNode;
  /** Warnings that must come before everything else, such as a failed self-check. */
  alerts?: ReactNode;

  /** The project details: rows of facts. Its heading is the frame's. */
  details: ReactNode;
  result: ReportSection;
  method: ReportSection;
  values: ReportSection;
  conditions?: ReportSection;
  /** A site's own section (the paid site's monitoring periods). */
  site?: ReactNode;

  /** The notes on values: the person's and the agent's, in core's one table. */
  noteLines: readonly NoteLine[];

  /** How the figures were produced, and their use, in the calculator's own words. */
  produced: ReactNode;
  use: ReactNode;

  /** The footer's line: the time stamp, then the versions and the calculator's name. */
  generatedAt: string;
  versions: readonly string[];
}

/** One time stamp for every report: the day, the month in words, the year, the time and the time zone. */
export function reportStamp(when: Date = new Date(), timeZone?: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
    ...(timeZone !== undefined ? { timeZone } : {}),
  }).format(when);
}

/** The footer's line, as the frame prints it. */
export function reportFooterLine(generatedAt: string, versions: readonly string[]): string {
  return `${REPORT_FRAME_WORDS.generated} ${generatedAt || "—"} · ${versions.join(" · ")}`;
}

function Section({ id, title, children }: { id: ReportSectionId; title: ReactNode; children: ReactNode }) {
  return (
    <section className="wb-report-section" data-report-section={id}>
      <h2>{title}</h2>
      {children}
    </section>
  );
}

/** @deprecated Use `ScreeningReport` (rules 45 to 52). */
export function ReportFrame(props: ReportFrameProps) {
  const { agent, agentName, id, className, hidden = false, data = {}, kind, stage, title, projectName, intro, alerts } = props;
  // Every draw, each table cell gets its column's name, so the narrow layout can show it (`reportLabels.ts`).
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    labelReportTables(root.current);
  });
  return (
    <div
      ref={root}
      {...data}
      id={id}
      className={["wb-report", className].filter(Boolean).join(" ")}
      data-wb-report={agent}
      {...(hidden ? { "data-wb-report-hidden": "" } : {})}
      style={agentStyle(agent) as CSSProperties}
    >
      {alerts}
      <header className="wb-report-head" data-report-section="header">
        <div className="wb-report-brand">
          <span className="wb-report-kicker">
            {REPORT_FRAME_WORDS.brand} · {kind}
          </span>
          <span className="wb-report-stage" data-report-stage="">
            {stage}
          </span>
        </div>
        <h1>{title}</h1>
        <div className="wb-report-project">{projectName}</div>
        {intro !== undefined ? <div className="wb-report-intro">{intro}</div> : null}
      </header>

      <Section id="details" title={REPORT_FRAME_WORDS.details}>
        {props.details}
      </Section>
      <Section id="result" title={props.result.title}>
        {props.result.body}
      </Section>
      <Section id="method" title={props.method.title}>
        {props.method.body}
      </Section>
      <Section id="values" title={props.values.title}>
        {props.values.body}
      </Section>
      {props.conditions !== undefined ? (
        <Section id="conditions" title={props.conditions.title}>
          {props.conditions.body}
        </Section>
      ) : null}
      {props.site !== undefined && props.site !== null ? <div data-report-section="site">{props.site}</div> : null}

      <div className="wb-notes" data-report-section="notes">
        <NotesOnValues lines={props.noteLines} agent={agentName} />
      </div>

      <div className="wb-report-closing">
        <Section id="produced" title={REPORT_FRAME_WORDS.produced}>
          {props.produced}
        </Section>
        <Section id="use" title={REPORT_FRAME_WORDS.use}>
          {props.use}
        </Section>
      </div>

      <footer className="wb-report-foot" data-report-footer="">
        {reportFooterLine(props.generatedAt, props.versions)}
      </footer>
    </div>
  );
}

/**
 * THE WIDTH, AS REACT READS IT (the attack on #76, point 3). A screen drawn in the browser reads the width on its very
 * first draw, so on a small screen the line beside the button says "its own tab" from the start. A page drawn on the
 * server knows no width: it draws "print", and when the browser takes the page over, React draws it once more with the
 * width it reads there, with no mismatch. It follows the width as the window is resized.
 */
export const exportModeStore = {
  subscribe(onChange: () => void): () => void {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};
    const small = window.matchMedia(SMALL_SCREEN_QUERY);
    small.addEventListener?.("change", onChange);
    return () => small.removeEventListener?.("change", onChange);
  },
  /** In the browser: the mode the width gives now. */
  getSnapshot: (): ExportMode => exportMode(),
  /** On the server, and while the browser takes over a page drawn there: no width is known. */
  getServerSnapshot: (): ExportMode => "print",
};

/** The mode Export uses on this screen now (`exportMode`): the site's choice, or the width. */
export function useExportMode(choice?: ExportMode): ExportMode {
  const byWidth = useSyncExternalStore(exportModeStore.subscribe, exportModeStore.getSnapshot, exportModeStore.getServerSnapshot);
  return choice ?? byWidth;
}

/** The smallest label text on a screen, in pixels (shared console page, rule 21). Body text is at least 16. */
export const LABEL_TEXT_PX = 14;

/**
 * THE EXPORT CONTROL (rules 13 and 22): the one Export button every calculator screen shows, with the line that says
 * what it will do and to choose "Save as PDF", and what the last export did when it did not print. The same words on
 * both sites.
 */
export function ExportControl({ onExport, outcome, className, compact = false, mode }: {
  onExport: () => void;
  /** What the last export did (`printReport`), or null. */
  outcome: ExportOutcome | null;
  /** The screen's own classes for the button. */
  className?: string;
  /** The hint sits beside the button, not under it. */
  compact?: boolean;
  /** The site's choice of mode ("tab" inside a browser built into an app). Without it, the width decides. */
  mode?: ExportMode;
}) {
  const now = useExportMode(mode);
  const said = exportOutcomeLine(now, outcome);
  return (
    <div data-export-control="" data-export-mode={now} style={{ display: "flex", flexDirection: compact ? "row" : "column", flexWrap: "wrap", alignItems: compact ? "center" : "stretch", gap: compact ? "4px 10px" : 4 }}>
      <button type="button" data-export="" onClick={onExport} className={className} style={{ minHeight: TAP_MIN, minWidth: TAP_MIN }}>
        {EXPORT_WORDS.button}
      </button>
      <span data-export-hint="" style={{ color: "var(--fg-2, #3a4a55)", fontSize: LABEL_TEXT_PX, lineHeight: 1.4 }}>
        {exportHint(now)}
      </span>
      {said !== null && outcome !== null ? (
        <span role="status" data-export-outcome={outcome} style={{ flexBasis: "100%", color: outcome === "in-tab" ? "var(--approved-text, #1d6b49)" : "var(--warn-text, #8a3b23)", fontSize: LABEL_TEXT_PX, lineHeight: 1.4 }}>
          {said}
        </span>
      ) : null}
    </div>
  );
}
