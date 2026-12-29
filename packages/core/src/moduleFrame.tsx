"use client";

/**
 * THE MODULE FRAME (the maintainer, 29 Dec 2026: "One frame for every module", approved on the Tighter controls canvas). Every tool sits
 * in the same frame, so the agents work alike and a tool can change inside it without touching the frame:
 *
 * - the header: the tool's name, a tab per tool when there are two, how many are answered, and a Show notes switch (notes start hidden);
 * - the tool slot: any tool. The frame asks only three things of a row (`FrameRow`): it can be the row the agent is on (marked, and the
 *   page scrolls to it), and it lights up for a moment when the person changes it;
 * - the hand-off bar: when the agent is done, and the button to the next one.
 *
 * `ToolPage` (ConsoleFrame.tsx) draws the header and the bar; these are the parts a tool uses inside the slot.
 */
import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { LOOK, token } from "./look.js";
import { TAP_MIN } from "./tap.js";

export const MODULE_FRAME_WORDS = {
  /** The count in the header. */
  answered: (done: number, total: number) => `${done} of ${total} answered`,
  /** The switch in the header. */
  showNotes: "Show notes",
  /** The button beside a hidden note. */
  showNote: "Show the note",
  hideNote: "Hide the note",
} as const;

const blue = token("blue", LOOK.colours.blue);
const quiet = token("quiet", LOOK.colours.quiet);
const line = token("line", LOOK.colours.line);
/** The agent's colour where the screen sets `--agent`, else the brand blue. */
const accent = `var(--agent, ${LOOK.colours.blue})`;

// ── Notes: hidden until the person asks ─────────────────────────────────────────────────────────────────────────────

const NotesShown = createContext<boolean>(true);

/** Whether the frame's Show notes switch is on. Outside a frame with a switch, notes show (nothing hides them). */
export function useNotesShown(): boolean {
  return useContext(NotesShown);
}

/** The provider `ToolPage` puts around the slot when it draws the switch. */
export function NotesProvider({ shown, children }: { shown: boolean; children: ReactNode }) {
  return <NotesShown.Provider value={shown}>{children}</NotesShown.Provider>;
}

/**
 * ONE NOTE in a tool. With the switch on it shows. With it off, a small "i" stands in its place, and a tap shows that one note.
 */
export function FrameNote({ children }: { children: ReactNode }) {
  const shown = useNotesShown();
  const [open, setOpen] = useState(false);
  if (shown) return <div data-frame-note="">{children}</div>;
  return (
    <div data-frame-note="" data-hidden={open ? undefined : ""}>
      <button type="button" data-frame-note-toggle="" aria-expanded={open} aria-label={open ? MODULE_FRAME_WORDS.hideNote : MODULE_FRAME_WORDS.showNote} onClick={() => setOpen((o) => !o)} style={{ font: "inherit", fontSize: 12, minWidth: TAP_MIN, minHeight: TAP_MIN, padding: 0, background: "none", border: 0, cursor: "pointer", color: quiet }}>
        <span aria-hidden="true" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 22, height: 22, borderRadius: 11, border: `1px solid ${line}` }}>i</span>
      </button>
      {open ? children : null}
    </div>
  );
}

// ── The row: the one the agent is on, and the one the person just changed ───────────────────────────────────────────

export interface FrameRowProps {
  /** The row's key, as `data-frame-row`. */
  id: string;
  /** The agent is on this row: it is marked, and the page scrolls to it when it becomes so. */
  on?: boolean;
  /** The person just changed this row (`useChangedKeys`): it lights up for a moment. */
  changed?: boolean;
  children: ReactNode;
  style?: CSSProperties;
}

/** ONE ROW of any tool, in the frame's terms. The tool draws what is inside. */
export function FrameRow({ id, on = false, changed = false, children, style }: FrameRowProps) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (on && el !== null && typeof el.scrollIntoView === "function") el.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [on]);
  return (
    <div ref={ref} data-frame-row={id} {...(on ? { "data-frame-on": "" } : {})} {...(changed ? { "data-frame-changed": "" } : {})} style={{ ...rowLook(on, changed), ...style }}>
      {children}
    </div>
  );
}

function rowLook(on: boolean, changed: boolean): CSSProperties {
  return {
    borderRadius: 6,
    margin: "0 -10px",
    padding: "0 10px",
    background: on ? `color-mix(in srgb, ${accent} 6%, white)` : changed ? LOOK.colours.page : "transparent",
    boxShadow: on ? `inset 3px 0 0 ${accent}` : changed ? `inset 3px 0 0 ${LOOK.colours.underline}` : "none",
    transition: "background-color 1.2s ease, box-shadow 1.2s ease",
  };
}

/** How long a changed row stays lit. */
export const CHANGED_MS = 3500;

/**
 * THE ROWS THAT JUST CHANGED, from the tool's values by key: a key whose shown value moved to something new is in the set for
 * `CHANGED_MS`. The first values seen light nothing.
 */
export function useChangedKeys(values: Readonly<Record<string, string | null>>): ReadonlySet<string> {
  const before = useRef<Readonly<Record<string, string | null>> | null>(null);
  const [lit, setLit] = useState<ReadonlySet<string>>(new Set());
  const now = Object.keys(values).sort().map((k) => `${k}=${values[k] ?? ""}`).join("|");
  useEffect(() => {
    const was = before.current;
    before.current = { ...values };
    if (was === null) return;
    const fresh = Object.keys(values).filter((k) => values[k] !== null && k in was && was[k] !== values[k]);
    if (fresh.length === 0) return;
    setLit((l) => new Set([...l, ...fresh]));
    const timer = setTimeout(() => setLit((l) => new Set([...l].filter((k) => !fresh.includes(k)))), CHANGED_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the values are the trigger.
  }, [now]);
  return lit;
}

// ── The header's parts and the hand-off bar ─────────────────────────────────────────────────────────────────────────

export interface FrameTab {
  id: string;
  label: string;
  current: boolean;
  onPick: () => void;
}

export interface FrameHandOff {
  /** The line on the bar: when the agent is done. */
  line: string;
  /** The button to the next agent; left out while there is none yet. */
  button?: { label: string; onClick: () => void; disabled?: boolean };
}

/** The tabs in the header, one per tool, when a page has two. */
export function FrameTabs({ tabs }: { tabs: readonly FrameTab[] }) {
  return (
    <div role="tablist" data-frame-tabs="" style={{ display: "flex", gap: 4 }}>
      {tabs.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={t.current} data-frame-tab={t.id} onClick={t.onPick} style={{ font: "inherit", fontSize: 14, minHeight: TAP_MIN, padding: "0 12px", borderRadius: 8, cursor: "pointer", border: `1px solid ${t.current ? blue : line}`, background: t.current ? `color-mix(in srgb, ${blue} 6%, white)` : LOOK.colours.white, color: t.current ? blue : LOOK.colours.ink, fontWeight: t.current ? 600 : 400 }}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

/** The switch in the header. */
export function NotesSwitch({ shown, onChange }: { shown: boolean; onChange: (shown: boolean) => void }) {
  return (
    <label data-frame-notes-switch="" style={{ display: "inline-flex", alignItems: "center", gap: 8, minHeight: TAP_MIN, fontSize: 14, color: LOOK.colours.ink, cursor: "pointer" }}>
      <input type="checkbox" checked={shown} onChange={(e) => onChange(e.target.checked)} style={{ margin: 0 }} />
      {MODULE_FRAME_WORDS.showNotes}
    </label>
  );
}

/** The bar under the tool: when the agent is done, and the button to the next agent. */
export function HandOffBar({ handOff }: { handOff: FrameHandOff }) {
  const b = handOff.button;
  return (
    <div data-frame-hand-off="" style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 16, padding: "10px 16px", background: LOOK.colours.white, border: `1px solid ${line}`, borderRadius: LOOK.cardRadius }}>
      <span style={{ flex: 1, fontSize: 14, color: LOOK.colours.ink }}>{handOff.line}</span>
      {b === undefined ? null : (
        <button type="button" data-frame-hand-off-button="" onClick={b.onClick} disabled={b.disabled === true} style={{ font: "inherit", fontSize: 14, fontWeight: 600, minHeight: TAP_MIN, padding: "0 16px", border: 0, borderRadius: 8, background: blue, color: LOOK.colours.white, cursor: "pointer", opacity: b.disabled === true ? 0.5 : 1 }}>
          {b.label}
        </button>
      )}
    </div>
  );
}
