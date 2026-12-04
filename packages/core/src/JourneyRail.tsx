"use client";

import type { CSSProperties, ReactNode } from "react";
import { JOURNEY_WORDS } from "./consoleWords.js";
import { LOOK, labelStyle, token } from "./look.js";
import { RECORD_ITEM, railView, type PhaseId, type RailItem, type RailOptions, type RailPhase } from "./journey.js";
import type { ProjectRecord } from "./record.js";
import { TAP_MIN } from "./tap.js";

/**
 * THE LEFT RAIL, drawn once for both sites (shared console page of 2 Dec, B3 to B5; the new look of 3 Dec, rules 2 and 4).
 * It is data-driven and does no routing: the site passes the record, the current phase, the open item and what the open tab
 * lists, and gets the clicks back. Everything it shows comes from `railView` in `journey.ts`; it computes nothing.
 *
 * - The head: a back link and a small tag naming the level, the name once, and one line under it (`RailHead`).
 * - The rail follows the tab: on the Library it lists formal outputs, on the Workspace activities, inputs and tools,
 *   phase by phase; on any other tab (`list: "none"`) the phases and their states, no items.
 * - All six phases, in small capitals. A finished phase has a quiet check. The current phase is open and carries the one
 *   "YOU ARE HERE". The open item sits on a white pill with a small blue dot. A later phase is pale, and still folds open.
 * - The separate journey bar across the top is retired from the console: the journey shows once, here.
 * - A click never changes the agent in the right rail. That is the site's, and this part never touches it.
 * - Every control is at least `TAP_MIN` high (rules 8 and 20). The small spaced labels are 12 pixels (new look, rule 6, as ruled on 3 Dec);
 *   every other word is 14 or more. A state is never shown by colour alone.
 */

const reset: CSSProperties = { font: "inherit", color: "inherit", background: "none", border: 0, padding: 0, margin: 0, textAlign: "left", cursor: "pointer" };
const tap: CSSProperties = { minHeight: TAP_MIN, minWidth: TAP_MIN };
const blue = token("blue", LOOK.colours.blue);
const hidden: CSSProperties = { position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" };

// ── The head ────────────────────────────────────────────────────────────────────────────────────────────────────────

export interface RailHeadProps {
  /** The level the rail is on. Its tag reads HOME, PROJECT or MANAGE. */
  level: "home" | "project" | "manage";
  /** The way back, above the name. `label` defaults to "Home" (the free screening's reads "Main site"). */
  back: { onClick: () => void; label?: string };
  /** The name of the level, shown once: the project's name, "Home", "Manage". */
  name: string;
  /** The one line under it. A project passes the record link; Home and Manage pass a quiet sentence. */
  line?: ReactNode;
}

/** THE RAIL'S HEAD, for every level: a back link on the left, the level's tag on the right, the name, one line (rule 4). */
export function RailHead({ level, back, name, line }: RailHeadProps) {
  return (
    <header data-rail-head="" data-level={level} style={{ padding: "12px 24px 14px", borderBottom: `1px solid ${token("line", LOOK.colours.line)}` }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <button type="button" data-back="" onClick={back.onClick} style={{ ...reset, ...tap, display: "flex", alignItems: "center", fontSize: 14, color: blue }}>
          <span aria-hidden="true">‹&nbsp;</span>{back.label ?? JOURNEY_WORDS.home}
        </button>
        <span data-level-tag="" style={{ ...labelStyle, border: `1px solid ${token("line", LOOK.colours.line)}`, borderRadius: 999, padding: "3px 10px", color: token("quiet", LOOK.colours.quiet) }}>
          {JOURNEY_WORDS.levels[level]}
        </span>
      </div>
      <h2 data-name="" style={{ margin: "2px 0 0", fontSize: 20, fontWeight: 600, color: token("ink", LOOK.colours.ink) }}>{name}</h2>
      {line === undefined ? null : <div data-head-line="" style={{ fontSize: 14, color: token("quiet", LOOK.colours.quiet) }}>{line}</div>}
    </header>
  );
}

// ── The rail ────────────────────────────────────────────────────────────────────────────────────────────────────────

export interface JourneyRailProps {
  record: ProjectRecord;
  /**
   * The project's current phase: it is open and carries "YOU ARE HERE". Null where no phase is current (a screen with no
   * journey position): nothing says "you are here" and nothing is pale.
   */
  current: PhaseId | null;
  /** The item open in the centre: an item's id, or `RECORD_ITEM`. */
  openItem?: string | undefined;
  /**
   * The door, the saved flag, what the packages bring, what the tab lists (`list`), the note on later phases and the rest
   * (`RailOptions`). `openItem` is set from the prop above.
   */
  options?: Omit<RailOptions, "openItem">;
  /** The project's name, as the site holds it. It shows once, here (rule 2). */
  projectName: string;
  /** The back link was clicked: Home (or the free screening's Main site). */
  onHome: () => void;
  /** The back link's words, when not "Home". */
  homeLabel?: string;
  /** The project record was clicked (B5). It opens in the centre; it is never a journey item. */
  onRecord: () => void;
  /** A journey item was clicked. It opens in the centre; the agent in the right rail is the site's. */
  onOpen: (itemId: string) => void;
  /** The rail's foot, which stays at the bottom: "Manage" on the paid site, "Sign up to manage projects" and the menu links on the free one. */
  foot?: ReactNode;
}

function Item({ item, onOpen }: { item: RailItem; onOpen: (id: string) => void }) {
  return (
    <li data-item={item.id} data-kind={item.kind} data-state={item.state} data-open={item.open ? "" : undefined}>
      <button
        type="button"
        onClick={() => onOpen(item.id)}
        aria-current={item.open ? "true" : undefined}
        style={{
          ...reset, ...tap, display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "4px 12px", fontSize: 15, borderRadius: 8,
          fontWeight: item.open ? 600 : 400, color: item.open ? token("ink", LOOK.colours.ink) : token("quiet", LOOK.colours.quiet),
          background: item.open ? token("white", LOOK.colours.white) : "transparent",
          boxShadow: item.open ? LOOK.shadow : "none",
        }}
      >
        <span aria-hidden="true" data-dot="" style={{ width: 6, height: 6, borderRadius: "50%", flex: "none", background: item.open ? blue : "transparent" }} />
        <span data-item-name="">{item.name}</span>
        <span data-state-words="" style={hidden}>{item.stateWords}</span>
      </button>
    </li>
  );
}

function Items({ phase, onOpen }: { phase: RailPhase; onOpen: (id: string) => void }) {
  if (phase.listed.items.length === 0) {
    // "coming soon" says so once: in the current phase, where the person is looking. Other phases stay quiet.
    return phase.current && phase.listed.notOpenYet ? (
      <p data-not-open-yet="" style={{ margin: 0, padding: "4px 12px 8px 40px", fontSize: 14, color: token("quiet", LOOK.colours.quiet) }}>{JOURNEY_WORDS.notOpenYet}</p>
    ) : null;
  }
  return (
    <ul style={{ listStyle: "none", margin: 0, padding: "0 0 8px 12px" }}>
      {phase.listed.items.map((i) => (
        <Item key={i.id} item={i} onOpen={onOpen} />
      ))}
    </ul>
  );
}

function PhaseRow({ phase }: { phase: RailPhase }) {
  const pale = phase.later;
  return (
    <span style={{ display: "inline-flex", verticalAlign: "middle", alignItems: "center", justifyContent: "space-between", gap: 8, minHeight: TAP_MIN, width: "calc(100% - 22px)", boxSizing: "border-box" }}>
      <span style={{ display: "flex", flexDirection: "column" }}>
        <span
          data-phase-name=""
          style={{ fontSize: 14, letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: pale ? 400 : 600, color: pale ? token("pale", LOOK.colours.pale) : token("ink", LOOK.colours.ink) }}
        >
          {phase.name}
        </span>
        <span data-state-words="" style={phase.state === "nothing-yet" || phase.current || phase.finished ? hidden : { fontSize: 14, color: token("quiet", LOOK.colours.quiet) }}>
          {phase.stateWords}
        </span>
      </span>
      {phase.finished ? (
        <span data-finished-mark="" style={{ color: token("quiet", LOOK.colours.quiet), fontSize: 14 }}>
          <span aria-hidden="true">✓</span>
          <span style={hidden}>{JOURNEY_WORDS.finished}</span>
        </span>
      ) : null}
      {phase.current ? (
        <span data-you-are-here="" style={{ ...labelStyle, color: blue, fontWeight: 700 }}>{JOURNEY_WORDS.youAreHere}</span>
      ) : phase.note !== null ? (
        <span data-note="" style={{ fontSize: 14, color: token("pale", LOOK.colours.pale) }}>{phase.note}</span>
      ) : null}
    </span>
  );
}

/**
 * THE LEFT RAIL. The head, then (inside a project) a small spaced label naming what the rail lists, the journey's title, and
 * the six phases. A phase folds open and shut (a native fold, so it needs no script); the current one starts open. A phase
 * with nothing in it, and every phase on a tab that lists nothing, is a plain row.
 */
export function JourneyRail({ record, current, openItem, options, projectName, onHome, homeLabel, onRecord, onOpen, foot }: JourneyRailProps) {
  const view = railView(record, current, openItem === undefined ? { ...options } : { ...options, openItem });
  const listed = view.list !== "none";
  return (
    <nav
      aria-label={JOURNEY_WORDS.railLabel}
      data-journey-rail=""
      data-door={view.door}
      data-list={view.list}
      style={{
        display: "flex", flexDirection: "column", boxSizing: "border-box", width: token("left-rail", `${LOOK.leftRail}px`), minHeight: "100%",
        background: token("rail", LOOK.colours.rail), borderRight: `1px solid ${token("line", LOOK.colours.line)}`, fontFamily: LOOK.fonts.sans,
      }}
    >
      <RailHead
        level="project"
        back={homeLabel === undefined ? { onClick: onHome } : { onClick: onHome, label: homeLabel }}
        name={projectName}
        line={
          <button
            type="button"
            data-record=""
            onClick={onRecord}
            aria-current={openItem === RECORD_ITEM ? "true" : undefined}
            style={{ ...reset, ...tap, display: "flex", alignItems: "center", fontSize: 14, color: blue, fontWeight: openItem === RECORD_ITEM ? 600 : 400 }}
          >
            {view.recordWords}
          </button>
        }
      />
      <div style={{ padding: "16px 24px 0", flex: 1 }}>
        {listed ? <div data-list-label="" style={{ ...labelStyle, color: token("ink", LOOK.colours.ink), letterSpacing: "0.16em" }}>{JOURNEY_WORDS.lists[view.list as "library" | "workspace"]}</div> : null}
        <div data-journey-title="" style={{ fontSize: 14, color: token("quiet", LOOK.colours.quiet), margin: "2px 0 8px" }}>{JOURNEY_WORDS.journeyTitle}</div>
        {view.rail.map((p) => {
          const foldable = listed && (p.listed.items.length > 0 || p.current);
          const attrs = {
            "data-phase": p.id, "data-state": p.state, "data-current": p.current ? "" : undefined, "data-later": p.later ? "" : undefined,
            "data-finished": p.finished ? "" : undefined, "data-after-sign-up": p.afterSignUp ? "" : undefined,
          };
          return foldable ? (
            <details key={p.id} open={p.current} aria-label={p.name} {...attrs}>
              <summary style={{ cursor: "pointer", display: "list-item", listStylePosition: "inside" }}><PhaseRow phase={p} /></summary>
              <Items phase={p} onOpen={onOpen} />
            </details>
          ) : (
            <section key={p.id} aria-label={p.name} {...attrs} style={{ paddingLeft: 22 }}>
              <PhaseRow phase={p} />
            </section>
          );
        })}
      </div>
      {foot === undefined ? null : <footer data-rail-foot="" style={{ borderTop: `1px solid ${token("line", LOOK.colours.line)}`, padding: "8px 24px", fontSize: 14 }}>{foot}</footer>}
    </nav>
  );
}
