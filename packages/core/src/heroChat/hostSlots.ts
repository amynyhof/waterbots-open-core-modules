import { createContext } from 'react';
import type { AgentTurn, Evidence } from './evidence.js';

/** What a person picked under an answer, or `null` when they took the pick back. */
export type FeedbackPick = 'up' | 'down' | null;

/**
 * WHAT A HOST CAN HAND THE CHAT. Core draws the look of both, so both sites are the same. With nothing passed, nothing is drawn of
 * the feedback, and a citation still opens its pop-up (the pop-up needs nothing from the host).
 */
export interface HostSlots {
  /**
   * What happens when a person picks a faint thumb under an agent's answer, or takes the pick back. Core draws the two thumbs (they
   * show when the person hovers over that answer and stay once one is picked) and remembers the pick while the chat is on screen;
   * the host decides what to do with it. Asked for each of the agent's real turns, never the team lead's note about the dispatches or
   * a reply still arriving. Left out: no thumbs are drawn.
   */
  onFeedback?: (turn: AgentTurn, where: { index: number; latest: boolean }, pick: FeedbackPick) => void;
  /**
   * Called when a person opens a citation's pop-up, with the evidence. A host that fetches the passage or the plain English on demand
   * starts it here, and hands the updated evidence on its next turn. Left out: nothing is called.
   */
  onCitationOpen?: (item: Evidence) => void;
}

export const HostSlotsContext = createContext<HostSlots>({});
