/**
 * THE MARKER FOR WHAT THE AGENT IS ASKING ABOUT (the walk of 15 Dec, findings 14 and 32a; waiting item 10). One core part, so the record form
 * and, later, the calculators' screens mark the asked box the same way: a small square in the agent's colour before its label (the words for screen readers), and the box outlined. It
 * shows only while the box is blank: once a chip or the person fills it, the marker and the outline go (`askedHere`).
 */
import type { CSSProperties } from "react";
import { LOOK } from "./look.js";

export const ASKED_WORDS = {
  marker: "Asked now",
} as const;

/** The outline on the asked box. */
export const ASKED_OUTLINE: CSSProperties = { border: `1.5px solid ${LOOK.colours.blue}`, boxShadow: "0 0 0 3px rgba(43, 91, 255, 0.12)" };

/** True while the agent asks about this box and it is still blank. */
export function askedHere(asking: string | null | undefined, key: string, blank: boolean): boolean {
  return asking !== null && asking !== undefined && asking === key && blank;
}

/**
 * The marker before the asked box's label (the module frame's picture, 29 Dec 2026): a small square in the agent's colour. The words stay for
 * screen readers only.
 */
export function AskedMarker() {
  return (
    <span data-asked-marker="" style={{ display: "inline-flex", alignItems: "center", marginRight: 8 }}>
      <span aria-hidden="true" style={{ width: 14, height: 14, borderRadius: 4, background: `var(--agent, ${LOOK.colours.blue})`, flex: "none" }} />
      <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>{ASKED_WORDS.marker}</span>
    </span>
  );
}
