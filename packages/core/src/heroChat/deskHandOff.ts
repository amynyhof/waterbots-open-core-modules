/**
 * THE DESK'S HAND-OFF, BESIDE ITS TABS — the shared console page, rules 28 and 29 (from the walks of 28 Nov 2026).
 *
 * Below 1280 pixels the desk's own tabs and its hand-off button stay on the page, in one row under the slim bar; only
 * the navigation nests in the menu. The shell knows the journey and the screen does not, so the shell provides, for each
 * desk, the hand-off buttons to the next step (src/lib/steps.ts `onward`, the hand-offs alone), and the agent screen
 * draws them at the end of its tab row, set apart from the tabs. The words and the colour are the ones the chat's
 * hand-off already has: one format for every hand-off (24 Nov 2026).
 *
 * A screen with no provider (the Agent Commons) has no journey, so it has no hand-off.
 */

import { createContext } from 'react';
import type { TurnButton } from './evidence.js';
import type { Surface } from './surfaces.js';

export const DeskHandOff = createContext<(surface: Surface) => TurnButton[]>(() => []);

/**
 * THE HAND-OFF SHOWS ONCE BELOW 1280 PIXELS (the coach's decision, 29 Nov 2026): in the tab row, and not again under the
 * latest chat turn. The agent screen tells the chat which hand-offs its row shows, by their words; the chat marks the
 * same buttons, and the stylesheet hides them below 1280 only (base.css `.wb-handoff-in-row`). From 1280 the row has no
 * hand-off, so the chat's is the one. A hand-off the row does not show (a route to another colleague) stays in the chat.
 */
export const RowHandOffs = createContext<ReadonlySet<string>>(new Set());

/** True when every button given is a hand-off the tab row already shows. */
export function allInRow(buttons: readonly TurnButton[], row: ReadonlySet<string>): boolean {
  return buttons.length > 0 && buttons.every((button) => button.handoff !== undefined && row.has(button.label));
}

/**
 * THE WAY ON IS ABOVE THE DESK (rule 62, 1 Dec 2026): on a desk the visitor came back to, the band across its top holds
 * "Continue with [next agent]" (src/components/StillOpen.tsx). The shell names that desk; its screen then tells its chat
 * to leave out the hand-offs under an earlier turn, so the one way on is the band's and nothing older points elsewhere.
 */
export const WayOnAbove = createContext<Surface | null>(null);
export const HideHandOffs = createContext(false);
