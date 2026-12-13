"use client";

/**
 * THE CONSOLE'S SMALLER PARTS, asked for by both sites in round 1 (second half):
 *
 * - The rail list pieces for the Home and Manage rails (A 7.9): a label, a fold, an item with its current dot. The project's own rail is
 *   `JourneyRail`; these draw the same look for a rail that is not a project's.
 * - The "About [agent]" page in core's frame (B C6, A 7.14): the tab row, About, Knowledge pack and Credentials, for every agent, the team lead
 *   included. The words come from the crew list and `ABOUT_WORDS`; the site passes the Knowledge Pack and the credentials it holds.
 * - The report reader (A 7.17, B C12): the report as a letter page on a desk, opened on screen, with Export in it. Export prints the page with
 *   core's print rules (`printReport`). It takes any report (`ScreeningReport`, the paid report's sections) and the transition checklist.
 *
 * Each takes only data the site has already read, and reads or writes nothing itself (A's risk 6).
 */
import { useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CenterFrame } from "./ConsoleFrame.js";
import { ABOUT_WORDS, EMPTY_WORDS, EXPORT_WORDS } from "./consoleWords.js";
import { CREW } from "./crew.js";
import { LOOK, labelStyle, token } from "./look.js";
import { printReport, type ExportMode, type ExportOutcome } from "./print.js";
import { exportOutcomeLine } from "./consoleWords.js";
import { TAP_MIN } from "./tap.js";

const reset: CSSProperties = { font: "inherit", color: "inherit", background: "none", border: 0, padding: 0, margin: 0, cursor: "pointer", textAlign: "left" };
const blue = token("blue", LOOK.colours.blue);
const ink = token("ink", LOOK.colours.ink);
const quiet = token("quiet", LOOK.colours.quiet);
const line = token("line", LOOK.colours.line);
const DOT = "#C9D2E3";

// ── The rail list (A 7.9) ────────────────────────────────────────────────────────────────────────────────────────

/** A small spaced label over a group in a rail. */
export function RailLabel({ children }: { children: ReactNode }) {
  return <p data-rail-label="" style={{ ...labelStyle, margin: "20px 0 6px", padding: "0 16px", color: quiet }}>{children}</p>;
}

/** One item in a rail: its name, with the blue dot when it is the current one. A button when it has `onOpen`. */
export function RailListItem({ name, current = false, onOpen, after }: { name: ReactNode; current?: boolean; onOpen?: () => void; after?: ReactNode }) {
  const inner = (
    <>
      <span aria-hidden="true" data-dot="" style={{ width: 6, height: 6, borderRadius: "50%", flex: "none", background: current ? blue : DOT }} />
      <span style={{ flex: 1 }}>{name}</span>
      {after}
    </>
  );
  const style: CSSProperties = { display: "flex", alignItems: "center", gap: 10, width: "100%", minHeight: TAP_MIN, padding: "0 16px", boxSizing: "border-box", fontSize: 15, color: current ? ink : quiet, fontWeight: current ? 600 : 400 };
  return (
    <li data-rail-item="" {...(current ? { "data-current": "" } : {})} style={{ listStyle: "none" }}>
      {onOpen === undefined ? (
        <span style={style}>{inner}</span>
      ) : (
        <button type="button" onClick={onOpen} aria-current={current ? "page" : undefined} style={{ ...reset, ...style }}>
          {inner}
        </button>
      )}
    </li>
  );
}

/** A fold in a rail: its label opens and closes the items under it. Open at first unless `closed`. */
export function RailFold({ label, children, closed = false }: { label: ReactNode; children: ReactNode; closed?: boolean }) {
  const [open, setOpen] = useState(!closed);
  const id = useId();
  return (
    <div data-rail-fold="" {...(open ? { "data-open": "" } : {})}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} style={{ ...reset, display: "flex", alignItems: "center", gap: 8, width: "100%", minHeight: TAP_MIN, padding: "0 16px", boxSizing: "border-box", fontSize: 15, color: ink, fontWeight: 600 }}>
        <span aria-hidden="true" style={{ display: "inline-block", width: 10, transform: open ? "rotate(90deg)" : "none" }}>›</span>
        <span>{label}</span>
      </button>
      <ul id={id} hidden={!open} style={{ margin: 0, padding: "0 0 0 12px" }}>
        {children}
      </ul>
    </div>
  );
}

/** A list of rail items, with an optional label over it. */
export function RailList({ label, children }: { label?: ReactNode; children: ReactNode }) {
  return (
    <nav data-rail-list="" aria-label={typeof label === "string" ? label : undefined}>
      {label === undefined ? null : <RailLabel>{label}</RailLabel>}
      <ul style={{ margin: 0, padding: 0 }}>{children}</ul>
    </nav>
  );
}

// ── The "About [agent]" page (B C6, A 7.14) ──────────────────────────────────────────────────────────────────────

export type AboutTab = keyof typeof ABOUT_WORDS.tabs;

export interface AboutAgentPageProps {
  /** The agent's id in the crew list (the team lead, a calculator, a later agent). */
  agent: string;
  /** The open tab. Left out: About. */
  tab?: AboutTab;
  /** A tab was picked. Left out: the page keeps its own tab. */
  onTab?: (tab: AboutTab) => void;
  /** The agent's Knowledge Pack, as the site holds it. Left out: the line that says the agent carries none. */
  knowledgePack?: ReactNode;
  /** The agent's credentials, as the site holds them. Left out: the line that says it holds none of its own. */
  credentials?: ReactNode;
  /** The card's action (Back to the chat). */
  action?: ReactNode;
}

/** THE "ABOUT [AGENT]" PAGE in core's frame: the agent's seat as the quiet line, then one card with the tab row and the open tab. */
export function AboutAgentPage({ agent, tab, onTab, knowledgePack, credentials, action }: AboutAgentPageProps) {
  const seat = CREW.find((s) => s.id === agent);
  const [own, setOwn] = useState<AboutTab>("about");
  const open = tab ?? own;
  if (seat === undefined) throw new Error(`AboutAgentPage: "${agent}" is not in the crew list.`);
  const pick = (t: AboutTab) => (onTab === undefined ? setOwn(t) : onTab(t));
  const tabs = (Object.keys(ABOUT_WORDS.tabs) as AboutTab[]).map((t) => (
    <button
      key={t}
      type="button"
      role="tab"
      data-about-tab={t}
      aria-selected={open === t}
      onClick={() => pick(t)}
      style={{ ...reset, minHeight: TAP_MIN, padding: "0 4px", fontSize: 15, color: open === t ? ink : quiet, fontWeight: open === t ? 600 : 400, borderBottom: `2px solid ${open === t ? blue : "transparent"}` }}
    >
      {ABOUT_WORDS.tabs[t]}
    </button>
  ));
  return (
    <div data-about-page={agent}>
      <CenterFrame title={ABOUT_WORDS.title(seat.name)} line={`${seat.seat}. ${seat.job}`} cardTitle={null} {...(action === undefined ? {} : { action })}>
        <div role="tablist" aria-label={ABOUT_WORDS.title(seat.name)} style={{ display: "flex", gap: 24, borderBottom: `1px solid ${line}`, margin: "-8px 0 20px" }}>
          {tabs}
        </div>
        <div role="tabpanel" data-about-panel={open} style={{ fontSize: 15, color: ink, lineHeight: 1.5 }}>
          {open === "about" ? (
            <>
              <h3 style={{ ...labelStyle, margin: "0 0 8px", color: quiet }}>{ABOUT_WORDS.helpsWith}</h3>
              <ul style={{ margin: "0 0 20px", paddingLeft: 20 }}>
                {seat.helpsWith.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
              <h3 style={{ ...labelStyle, margin: "0 0 8px", color: quiet }}>{ABOUT_WORDS.phase}</h3>
              <p style={{ margin: 0 }}>{seat.phase === "all" ? ABOUT_WORDS.allPhases : seat.phase}</p>
            </>
          ) : open === "knowledgePack" ? (
            <>
              <h3 style={{ ...labelStyle, margin: "0 0 8px", color: quiet }}>{ABOUT_WORDS.knowledgePack}</h3>
              {knowledgePack ?? <p style={{ margin: 0, color: quiet }}>{EMPTY_WORDS.noKnowledgePack(seat.name)}</p>}
            </>
          ) : (
            <>
              <h3 style={{ ...labelStyle, margin: "0 0 8px", color: quiet }}>{ABOUT_WORDS.credentials}</h3>
              {credentials ?? <p style={{ margin: 0, color: quiet }}>{ABOUT_WORDS.noCredentials(seat.name)}</p>}
            </>
          )}
        </div>
      </CenterFrame>
    </div>
  );
}

// ── The report reader (A 7.17, B C12) ────────────────────────────────────────────────────────────────────────────

export const REPORT_READER_WORDS = {
  label: "The report",
  close: "Close",
} as const;

export interface ReportReaderProps {
  /** The report itself: `ScreeningReport`, or the paid report's sections. */
  children: ReactNode;
  /** After the report, on the same page: the transition checklist. */
  after?: ReactNode;
  /** Close the reader. */
  onClose: () => void;
  /** The site's choice of mode ("tab" inside a browser built into an app). Without it, the width decides. */
  mode?: ExportMode;
  /** Told what Export did, for a site that records it. */
  onExported?: (outcome: ExportOutcome) => void;
}

/**
 * THE REPORT READER: the report as a white letter page on the faded-blue desk, over the console, with Close and Export at the top. Export prints
 * only the page, with core's print rules; when the browser opens no print window, the reader says so in core's words.
 */
export function ReportReader({ children, after, onClose, mode, onExported }: ReportReaderProps) {
  const page = useRef<HTMLDivElement>(null);
  const [outcome, setOutcome] = useState<ExportOutcome | null>(null);
  const exportIt = async () => {
    if (page.current === null) return;
    const done = await printReport(page.current, mode === undefined ? {} : { mode });
    setOutcome(done);
    onExported?.(done);
  };
  const said = outcome === null ? null : outcome === "failed" ? EMPTY_WORDS.noPrintWindow : exportOutcomeLine(mode ?? "print", outcome);
  const button: CSSProperties = { ...reset, display: "inline-flex", alignItems: "center", minHeight: TAP_MIN, padding: "0 16px", borderRadius: 10, fontSize: 15, fontWeight: 600 };
  return (
    <div data-report-reader="" role="dialog" aria-modal="true" aria-label={REPORT_READER_WORDS.label} style={{ position: "fixed", inset: 0, zIndex: 50, overflow: "auto", background: token("page", LOOK.colours.page), fontFamily: LOOK.fonts.sans }}>
      <div data-reader-bar="" style={{ position: "sticky", top: 0, display: "flex", alignItems: "center", gap: 12, padding: "12px 28px", background: LOOK.colours.white, borderBottom: `1px solid ${line}` }}>
        <span style={{ ...labelStyle, color: quiet, flex: 1 }}>{REPORT_READER_WORDS.label}</span>
        {said === null ? null : <span role="status" data-reader-outcome={outcome ?? ""} style={{ fontSize: 14, color: quiet }}>{said}</span>}
        <button type="button" data-reader-close="" onClick={onClose} style={{ ...button, color: blue, border: `1px solid ${blue}` }}>{REPORT_READER_WORDS.close}</button>
        <button type="button" data-export="" onClick={() => void exportIt()} style={{ ...button, color: "#FFFFFF", background: blue }}>{EXPORT_WORDS.button}</button>
      </div>
      <div style={{ padding: "32px 16px 64px" }}>
        <div ref={page} data-letter-page="" style={{ boxSizing: "border-box", maxWidth: 816, margin: "0 auto", padding: "56px 64px", background: LOOK.colours.white, boxShadow: LOOK.shadow, border: `1px solid ${line}`, borderRadius: 4 }}>
          {children}
          {after === undefined ? null : <div data-reader-after="" style={{ marginTop: 32 }}>{after}</div>}
        </div>
      </div>
    </div>
  );
}
