"use client";

import { Fragment, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { JOURNEY_WORDS } from "./consoleWords.js";
import { LOOK, labelStyle, token } from "./look.js";
import { RECORD_ITEM, firstItem, railView, type PhaseId, type RailItem, type RailOptions, type RailPhase, type Shelf } from "./journey.js";
import type { ProjectRecord } from "./record.js";
import { TAP_MIN } from "./tap.js";

/**
 * THE LEFT RAIL, drawn once for both sites (shared console page of 2 Dec, B3 to B5; the new look of 3 Dec, rules 2 and 4).
 * It is data-driven and does no routing: the site passes the record, the current phase, the open item and what the open tab
 * lists, and gets the clicks back. Everything it shows comes from `railView` in `journey.ts`; it computes nothing.
 *
 * - The head: a back link and a small tag naming the level, the name once, and one line under it (`RailHead`).
 * - The rail is the same on every tab (the walk of 4 Dec): every phase lists both its tools and its documents. Choosing one
 *   gives the site its shelf (`onOpen(id, shelf)`), so the site takes the person there. A phase's name folds and unfolds its list;
 *   only the list of the phase the person is on starts open (the maintainer, 20 Dec). A phase with nothing in it reads "coming soon" when opened: no phase is a dead end.
 * - All six phases, numbered, in title case (the console target of 12 Dec, change 3). The current and earlier phases are bold; a later one
 *   is pale and carries one quiet note, and still opens: pale means "not yet due", never "locked". No fold arrows, no "YOU ARE HERE", no count.
 *   Under a phase, its deliverables (tools and documents) in lighter text, each with a gray dot; the open one has dark text and a blue dot.
 * - The separate journey bar across the top is retired from the console: the journey shows once, here.
 * - A click never changes the agent in the right rail. That is the site's, and this part never touches it.
 * - Every control is at least `TAP_MIN` high (rules 8 and 20). The small spaced labels are 12 pixels (new look, rule 6, as ruled on 3 Dec);
 *   every other word is 14 or more. A state is never shown by colour alone.
 */

const reset: CSSProperties = { font: "inherit", color: "inherit", background: "none", border: 0, padding: 0, margin: 0, textAlign: "left", cursor: "pointer" };
const tap: CSSProperties = { minHeight: TAP_MIN, minWidth: TAP_MIN };
const blue = token("blue", LOOK.colours.blue);
/** A deliverable's gray dot; the open one's is blue. */
const DOT = "#C3C8D6";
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
      <h2 data-name="" style={{ margin: "2px 0 0", fontSize: 16, fontWeight: 600, color: token("ink", LOOK.colours.ink) }}>{name}</h2>
      {line === undefined ? null : <div data-head-line="" style={{ fontSize: 14, color: token("quiet", LOOK.colours.quiet) }}>{line}</div>}
    </header>
  );
}

// ── The rail ────────────────────────────────────────────────────────────────────────────────────────────────────────

export interface JourneyRailProps {
  record: ProjectRecord;
  /**
   * The project's current phase: the phases after it are pale. Null where no phase is current (a screen with no
   * journey position): no phase is pale for being after it.
   */
  current: PhaseId | null;
  /** The item open in the centre: an item's id, or `RECORD_ITEM`. */
  openItem?: string | undefined;
  /**
   * The door, the saved flag, what the packages bring, the note on later phases and the rest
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
  /**
   * The project's front page, the first stop: the team lead's chat with what is waiting under it (the walk of 19 Dec, F4.27). It sits under the
   * project's name and above the record, with his face, and is marked while the person is there. Left out, the rail draws no such row.
   */
  projectHome?: { onClick: () => void; open: boolean; portrait?: string; name: string };
  /**
   * A journey item was clicked, with the shelf it belongs to (`"workspace"` or `"library"`): the site takes the person there
   * and opens the item in the centre. The item itself comes third, with its phase and agent, so the site needs no click rule of its own
   * to know which item was opened (B C5). The agent in the right rail is the site's.
   */
  onOpen: (itemId: string, shelf: Shelf, item: RailItem) => void;
  /** The rail's foot, which stays at the bottom: "Manage" on the paid site, "Sign up to manage projects" and the menu links on the free one. */
  foot?: ReactNode;
}

function Item({ item, onOpen }: { item: RailItem; onOpen: (id: string, shelf: Shelf, item: RailItem) => void }) {
  return (
    <li data-item={item.id} data-kind={item.kind} data-shelf={item.shelf} data-state={item.state} data-open={item.open ? "" : undefined} data-preview={item.preview ? "" : undefined}>
      <button
        type="button"
        onClick={() => onOpen(item.id, item.shelf, item)}
        aria-current={item.open ? "true" : undefined}
        style={{ ...reset, ...tap, display: "flex", alignItems: "center", gap: 8, width: "100%", padding: "0 0 0 22px", fontSize: 14, lineHeight: 1.3, color: item.open ? token("ink", LOOK.colours.ink) : token("quiet", LOOK.colours.quiet) }}
      >
        <span aria-hidden="true" data-dot="" style={{ width: 5, height: 5, borderRadius: "50%", flex: "none", background: item.open ? blue : DOT }} />
        <span data-item-name="" style={{ flex: 1 }}>{item.name}</span>
        {/* Who works it, beside a thing shown ahead of its turn (F4.26). */}
        {item.preview ? <span data-item-agent="" style={{ fontSize: 12, color: token("pale", LOOK.colours.pale) }}>{item.agentName}</span> : null}
        <span data-state-words="" style={hidden}>{item.stateWords}</span>
        <span data-opens-in="" style={hidden}>{JOURNEY_WORDS.opensIn[item.shelf]}</span>
      </button>
    </li>
  );
}

/**
 * WHERE A PROJECT HAS NO SAVED RULING YET: no pathway and no method, so the place says the eligibility check comes first, and one
 * line opens her check. One piece, drawn the same on the rail's Quantify and on the paid site's project record (where the pathways
 * are shown, never picked). `onOpen` is left out where the site has no way to open her check: then it is the sentence alone.
 */
export function EligibilityFirst({ onOpen, indent = true }: { onOpen?: () => void; indent?: boolean }) {
  return (
    <div data-eligibility-first="" style={{ padding: indent ? "4px 12px 8px 40px" : 0, fontSize: 14, color: token("quiet", LOOK.colours.quiet) }}>
      <p style={{ margin: 0 }}>{JOURNEY_WORDS.eligibilityFirst}</p>
      {onOpen === undefined ? null : (
        <button type="button" data-open-eligibility="" onClick={onOpen} style={{ ...reset, ...tap, display: "flex", alignItems: "center", fontSize: 14, color: blue }}>
          {JOURNEY_WORDS.openEligibility} ›
        </button>
      )}
    </div>
  );
}

/**
 * ONE PHASE (the console target of 12 Dec, change 3): its number and its name in title case, bold while it is current or done, pale when it
 * is later, with one quiet note at the right on a later phase ("after sign-up" on the free site; on the paid site the agent who is coming, from
 * the crew list). Its deliverables follow, each with a dot. There are no folds and no marks. A later phase still opens: choosing it opens its
 * first deliverable, and a phase with none says so in place ("coming soon", or that the eligibility check comes first), so no phase is a dead end.
 */
function Phase({ phase, attrs, onOpen, check }: { phase: RailPhase; attrs: Record<string, string | undefined>; onOpen: (id: string, shelf: Shelf, item: RailItem) => void; check: RailItem | null }) {
  const [said, setSaid] = useState(false);
  // A phase with things folds and unfolds its list when its name is clicked (the maintainer, 20 Dec, F4.29). Every list starts folded
  // except the one of the phase the person is on; when they move to another phase, that one opens and the person's own folding is
  // forgotten. Its things open by their own rows. A phase with nothing yet says why when its name is clicked, as before.
  const [chosen, setChosen] = useState<boolean | null>(null);
  useEffect(() => setChosen(null), [phase.current, phase.next]);
  // Open by itself: the page's own phase, and the phase of the journey's one next step (the walk of 24 Dec, F4.36).
  const folded = chosen ?? !(phase.current || phase.next);
  const has = phase.listed.items.length > 0;
  const choose = (): void => (has ? setChosen(!folded) : setSaid((v) => !v));
  return (
    <section aria-label={phase.name} {...attrs} style={{ marginBottom: 6 }}>
      <button
        type="button"
        data-phase-row=""
        onClick={choose}
        aria-expanded={has ? !folded : said}
        style={{ ...reset, ...tap, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, width: "100%" }}
      >
        <span data-phase-name="" style={{ fontSize: 14, fontWeight: phase.later ? 400 : 600, color: phase.later ? token("pale", LOOK.colours.pale) : token("ink", LOOK.colours.ink) }}>
          <span data-phase-number="" style={{ color: token("pale", LOOK.colours.pale), fontWeight: 400, marginRight: 10 }}>{phase.number}</span>
          {phase.name}
        </span>
        {phase.note === null ? (phase.later ? <span style={hidden}>{JOURNEY_WORDS.notYetDue}</span> : null) : (
          <span data-note="" style={{ fontSize: 14, color: token("pale", LOOK.colours.pale), textAlign: "right" }}>{phase.note}</span>
        )}
      </button>
      {/* Every phase lists its things, a later one too, so the person sees what is ahead (the walk of 19 Dec, F4.26). */}
      {has ? (
        folded ? null : <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {phase.listed.items.map((i) => (
            <Item key={i.id} item={i} onOpen={onOpen} />
          ))}
        </ul>
      ) : said || (!phase.later && phase.eligibilityFirst) ? (
        phase.eligibilityFirst ? (
          <EligibilityFirst {...(check === null ? {} : { onOpen: () => onOpen(check.id, check.shelf, check) })} />
        ) : (
          <p data-not-open-yet="" style={{ margin: 0, padding: "0 0 8px 22px", fontSize: 14, color: token("quiet", LOOK.colours.quiet) }}>{JOURNEY_WORDS.notOpenYet}</p>
        )
      ) : null}
    </section>
  );
}

/** THE LEFT RAIL. The head, then the six phases with their deliverables. */
export function JourneyRail({ record, current, openItem, options, projectName, onHome, homeLabel, onRecord, projectHome, onOpen, foot }: JourneyRailProps) {
  const view = railView(record, current, openItem === undefined ? { ...options } : { ...options, openItem });
  const check = firstItem(view, { phase: "eligibility" });
  return (
    <nav
      aria-label={JOURNEY_WORDS.railLabel}
      data-journey-rail=""
      data-door={view.door}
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
          <>
            {projectHome === undefined ? null : (
              <button
                type="button"
                data-project-home=""
                onClick={projectHome.onClick}
                aria-current={projectHome.open ? "true" : undefined}
                style={{ ...reset, ...tap, display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: blue, fontWeight: projectHome.open ? 600 : 400 }}
              >
                {projectHome.portrait === undefined ? null : <img src={projectHome.portrait} alt="" width={22} height={22} style={{ borderRadius: 6, flex: "none" }} />}
                <span>{JOURNEY_WORDS.projectHome}</span>
                <span style={hidden}>{projectHome.name}</span>
              </button>
            )}
            {/* Under "Project home" the record is its one activity, drawn like a phase's item: indented, with a dot (the maintainer, 19 Dec). */}
            <button
              type="button"
              data-record=""
              data-nested={projectHome === undefined ? undefined : ""}
              onClick={onRecord}
              aria-current={openItem === RECORD_ITEM ? "true" : undefined}
              style={{
                ...reset, ...tap, display: "flex", alignItems: "center", gap: 10, fontSize: 14, fontWeight: openItem === RECORD_ITEM ? 600 : 400,
                ...(projectHome === undefined ? { color: blue } : { width: "100%", padding: "0 0 0 22px", color: openItem === RECORD_ITEM ? token("ink", LOOK.colours.ink) : token("quiet", LOOK.colours.quiet) }),
              }}
            >
              {projectHome === undefined ? null : <span aria-hidden="true" data-dot="" style={{ width: 5, height: 5, borderRadius: "50%", flex: "none", background: openItem === RECORD_ITEM ? blue : DOT }} />}
              {view.recordWords}
            </button>
          </>
        }
      />
      <div style={{ padding: "16px 24px 0", flex: 1 }}>
        {view.rail.map((p) => {
          const attrs = {
            "data-phase": p.id, "data-state": p.state, "data-current": p.current ? "" : undefined, "data-later": p.later ? "" : undefined,
            "data-finished": p.finished ? "" : undefined, "data-after-sign-up": p.afterSignUp ? "" : undefined,
          };
          return (
            <Fragment key={p.id}>
              {p.firstAfterSignUp ? (
                <p data-after-sign-up-heading="" style={{ ...labelStyle, margin: "14px 0 6px", paddingTop: 12, borderTop: `1px solid ${token("line", LOOK.colours.line)}`, color: token("quiet", LOOK.colours.quiet) }}>
                  {JOURNEY_WORDS.afterSignUp}
                </p>
              ) : null}
              <Phase phase={p} attrs={attrs} onOpen={onOpen} check={check} />
            </Fragment>
          );
        })}
      </div>
      {foot === undefined ? null : <footer data-rail-foot="" style={{ borderTop: `1px solid ${token("line", LOOK.colours.line)}`, padding: "8px 24px", fontSize: 14 }}>{foot}</footer>}
    </nav>
  );
}
