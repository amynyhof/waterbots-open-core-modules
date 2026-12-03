"use client";

import type { CSSProperties } from "react";
import { JOURNEY_WORDS } from "./consoleWords.js";
import { RECORD_ITEM, railView, type BarPhase, type PhaseId, type RailGroup, type RailItem, type RailOptions, type RailPhase } from "./journey.js";
import type { ProjectRecord } from "./record.js";
import { TAP_MIN } from "./tap.js";

/**
 * THE PHASE BAR AND THE LEFT RAIL, drawn once for both sites (shared console page of 2 Dec, B3, B4, B5, B6 and B15; the
 * maintainer, 2 Dec). They are data-driven and do no routing: the site passes the record, the picked phase and the open
 * item, and gets the clicks back. Everything they show comes from `railView` in `journey.ts`; they compute nothing.
 *
 * - They are two parts of one view. Hand both the same `record`, `picked`, `openItem` and `options`, and they agree.
 * - A click never changes the agent in the right rail. That is the site's, and these parts never touch it.
 * - Every control is at least `TAP_MIN` high (rules 8 and 20), and no text is smaller than 14 pixels (rule 21).
 * - Colour comes from the site's tokens (`base.css` has starting values). A state is never shown by colour alone.
 */

export interface JourneyProps {
  record: ProjectRecord;
  /** The phase being looked at (B6b). */
  picked: PhaseId;
  /** The item open in the centre: an item's id, or `RECORD_ITEM`. */
  openItem?: string | undefined;
  /** The door, the saved flag, the state lines and the rest (`RailOptions`). `openItem` is set from the prop above. */
  options?: Omit<RailOptions, "openItem">;
}

const reset: CSSProperties = { font: "inherit", color: "inherit", background: "none", border: 0, padding: 0, margin: 0, textAlign: "left", cursor: "pointer" };
/** The options with the open item in them, left out when there is none. */
function withOpen(options: JourneyProps["options"], openItem: string | undefined): RailOptions {
  return openItem === undefined ? { ...options } : { ...options, openItem };
}

const tap: CSSProperties = { minHeight: TAP_MIN, minWidth: TAP_MIN };

// ── The phase bar ────────────────────────────────────────────────────────────────────────────────────────────────

export interface PhaseBarProps extends JourneyProps {
  /** A phase was clicked. The site picks it, and passes it back as `picked`. A phase "after sign-up" is never sent. */
  onPick: (phase: PhaseId) => void;
}

/** The bar's dot for a phase's state. The state is also in words, so colour is never alone. */
const STATE_DOT: Record<BarPhase["state"], string> = {
  "nothing-yet": "var(--fg-4, #7d8a93)",
  "in-progress": "var(--state-pending, #b7791f)",
  due: "var(--state-warn, #c8553d)",
};

/**
 * THE PHASE BAR (B6). It shows each phase's state, and, apart from that, one mark for the phase the person is looking
 * at. Clicking a phase picks which phase the rail shows. On the free site the later three read "after sign-up" and are
 * not buttons (B15).
 */
export function PhaseBar({ record, picked, openItem, options, onPick }: PhaseBarProps) {
  const view = railView(record, picked, withOpen(options, openItem));
  return (
    <nav aria-label={JOURNEY_WORDS.barLabel} data-phase-bar="" data-door={view.door}>
      <ol style={{ display: "flex", flexWrap: "wrap", gap: 8, listStyle: "none", margin: 0, padding: 0 }}>
        {view.bar.map((p) => (
          <li key={p.id} data-phase={p.id} data-state={p.state} data-picked={p.picked ? "" : undefined} data-after-sign-up={p.afterSignUp ? "" : undefined}>
            {p.afterSignUp ? (
              <span aria-disabled="true" style={{ ...tap, display: "inline-flex", alignItems: "center", gap: 6, padding: "0 12px", fontSize: 14, color: "var(--fg-3, #5e6d77)" }}>
                <span data-number="">{p.number}</span> {p.name}
                <small data-after-sign-up-words="" style={{ fontSize: 14 }}>{JOURNEY_WORDS.afterSignUp}</small>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => onPick(p.id)}
                aria-current={p.picked ? "step" : undefined}
                title={p.picked ? JOURNEY_WORDS.looking : undefined}
                style={{
                  ...reset, ...tap, display: "inline-flex", alignItems: "center", gap: 6, padding: "0 12px", fontSize: 14,
                  fontWeight: p.picked ? 700 : 400, borderBottom: p.picked ? "3px solid var(--tide, #0e7c86)" : "3px solid transparent",
                }}
              >
                <span aria-hidden="true" data-state-dot="" style={{ width: 8, height: 8, borderRadius: "50%", background: STATE_DOT[p.state], flex: "none" }} />
                <span data-number="">{p.number}</span> {p.name}
                <small data-state-words="" style={{ fontSize: 14, color: "var(--fg-3, #5e6d77)" }}>{p.stateWords}</small>
              </button>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

// ── The left rail ────────────────────────────────────────────────────────────────────────────────────────────────

export interface JourneyRailProps extends JourneyProps {
  /** The project's name, as the site holds it. It stays in the rail, with a way back above it (B4). */
  projectName: string;
  /** "Home" was clicked: the way back to all the person's projects (B4). */
  onHome: () => void;
  /** The project record was clicked (B5). It opens in the centre; it is never a journey item. */
  onRecord: () => void;
  /** A journey item was clicked. It opens in the centre; the agent in the right rail is the site's. */
  onOpen: (itemId: string) => void;
}

function Item({ item, onOpen }: { item: RailItem; onOpen: (id: string) => void }) {
  return (
    <li data-item={item.id} data-kind={item.kind} data-state={item.state} data-open={item.open ? "" : undefined}>
      <button
        type="button"
        onClick={() => onOpen(item.id)}
        aria-current={item.open ? "true" : undefined}
        style={{ ...reset, ...tap, display: "flex", flexDirection: "column", justifyContent: "center", width: "100%", padding: "4px 8px", fontSize: 14, fontWeight: item.open ? 700 : 400 }}
      >
        <span data-item-name="">{item.name}</span>
        <small data-state-words="" style={{ fontSize: 14, color: "var(--fg-3, #5e6d77)" }}>{item.line ?? item.stateWords}</small>
        {item.standardStage !== undefined ? <small data-standard-stage="" style={{ fontSize: 14, color: "var(--fg-3, #5e6d77)" }}>{item.standardStage}</small> : null}
      </button>
    </li>
  );
}

function Group({ phase, which, group, onOpen }: { phase: RailPhase; which: "outputs" | "others"; group: RailGroup; onOpen: (id: string) => void }) {
  return (
    <div data-group={which}>
      <h4 style={{ margin: "8px 0 2px", fontSize: 14, fontWeight: 600 }}>{JOURNEY_WORDS.groups[which]}</h4>
      {group.notOpenYet ? (
        <p data-not-open-yet="" style={{ margin: 0, padding: "0 8px", fontSize: 14, color: "var(--fg-3, #5e6d77)" }}>{JOURNEY_WORDS.notOpenYet}</p>
      ) : (
        <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {group.items.map((i) => (
            <Item key={i.id} item={i} onOpen={onOpen} />
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * THE LEFT RAIL (B3, B4, B5). Above the project's name is the way back, Home. Under it is the project record, as "Project
 * record and settings" on the paid site. Then the journey, up to the picked phase: the picked phase open, with its items
 * in two groups (formal outputs first); every phase before it above it, greyed, with its items still listed and each
 * item's state. Later phases are not listed. Nothing in it appears in two places.
 */
export function JourneyRail({ record, picked, openItem, options, projectName, onHome, onRecord, onOpen }: JourneyRailProps) {
  const view = railView(record, picked, withOpen(options, openItem));
  return (
    <nav aria-label={JOURNEY_WORDS.railLabel} data-journey-rail="" data-door={view.door}>
      <button type="button" data-home="" onClick={onHome} style={{ ...reset, ...tap, display: "flex", alignItems: "center", fontSize: 14 }}>
        {JOURNEY_WORDS.home}
      </button>
      <h2 data-project-name="" style={{ margin: "4px 0", fontSize: 16, fontWeight: 600 }}>{projectName}</h2>
      <button
        type="button"
        data-record=""
        onClick={onRecord}
        aria-current={openItem === RECORD_ITEM ? "true" : undefined}
        style={{ ...reset, ...tap, display: "flex", alignItems: "center", fontSize: 14, fontWeight: openItem === RECORD_ITEM ? 700 : 400 }}
      >
        {view.recordWords}
      </button>
      {view.rail.map((p) => (
        <section
          key={p.id}
          data-phase={p.id}
          data-state={p.state}
          data-before={p.before ? "" : undefined}
          data-picked={p.picked ? "" : undefined}
          aria-label={p.name}
          style={{ marginTop: 12, color: p.before ? "var(--fg-3, #5e6d77)" : undefined }}
        >
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 600 }}>
            {p.number}. {p.name} <small data-state-words="" style={{ fontSize: 14, fontWeight: 400 }}>{p.stateWords}</small>
          </h3>
          <Group phase={p} which="outputs" group={p.outputs} onOpen={onOpen} />
          <Group phase={p} which="others" group={p.others} onOpen={onOpen} />
        </section>
      ))}
    </nav>
  );
}
