/**
 * THE FAINT THUMBS UNDER AN AGENT'S ANSWER (the maintainer, 5 Dec). A thumbs up and a thumbs down that show only when the person
 * hovers over that answer, and stay once one is picked. No words beside them. Core owns the look, so both sites are the same; the host
 * passes what happens on a pick (`onFeedback`). Core remembers the pick while the chat is on screen and lets the person take it back.
 */

import { useContext, useRef, useState, type ReactNode } from 'react';
import { FEEDBACK_WORDS } from '../consoleWords.js';
import type { AgentTurn } from './evidence.js';
import { HostSlotsContext, type FeedbackPick } from './hostSlots.js';

function Thumb({ down }: { down?: boolean }): ReactNode {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={down ? { transform: 'rotate(180deg)' } : undefined}>
      <path d="M7 11v9H4a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3Z" />
      <path d="M7 11l4-7a2 2 0 0 1 3 1.6V9h5a2 2 0 0 1 2 2.3l-1.2 7A2 2 0 0 1 17.8 20H7" />
    </svg>
  );
}

/** How long a second click on the same thumb is taken as part of one double click, in milliseconds. */
export const DOUBLE_CLICK_MS = 600;

/** What the thumbs hold: the pick, which thumb was clicked last, and when. */
export interface ThumbState {
  pick: FeedbackPick;
  last: 'up' | 'down' | null;
  at: number;
}

/**
 * ONE CLICK, ONE PICK. A click on a thumb picks it, and a click on the picked thumb takes the pick back. A double click is one click:
 * a second click on the same thumb inside `DOUBLE_CLICK_MS` changes nothing and sends nothing, so one pick is sent once and is not sent
 * and then taken straight back. `send` is whether the host is told, and what it hears is `state.pick`.
 */
export function clickThumb(state: ThumbState, thumb: 'up' | 'down', now: number): { state: ThumbState; send: boolean } {
  if (state.last === thumb && now - state.at < DOUBLE_CLICK_MS) return { state, send: false };
  return { state: { pick: state.pick === thumb ? null : thumb, last: thumb, at: now }, send: true };
}

export default function Feedback({ turn, index, latest }: { turn: AgentTurn; index: number; latest: boolean }) {
  const { onFeedback } = useContext(HostSlotsContext);
  const [pick, setPick] = useState<FeedbackPick>(null);
  /* Kept in a ref as well, so the second click of a double click sees the first even before the screen has been drawn again. */
  const held = useRef<ThumbState>({ pick: null, last: null, at: 0 });
  if (onFeedback === undefined) return null;

  function choose(next: 'up' | 'down') {
    const result = clickThumb(held.current, next, Date.now());
    held.current = result.state;
    if (!result.send) return;
    setPick(result.state.pick);
    onFeedback?.(turn, { index, latest }, result.state.pick);
  }

  return (
    <div className="wb-feedback" role="group" aria-label={FEEDBACK_WORDS.group} data-picked={pick ?? undefined}>
      <button type="button" className="wb-feedback-thumb" aria-pressed={pick === 'up'} aria-label={FEEDBACK_WORDS.up} onClick={() => choose('up')}>
        <Thumb />
      </button>
      <button type="button" className="wb-feedback-thumb" aria-pressed={pick === 'down'} aria-label={FEEDBACK_WORDS.down} onClick={() => choose('down')}>
        <Thumb down />
      </button>
    </div>
  );
}
