import { createContext, type ReactNode } from 'react';
import type { AgentTurn, Evidence } from './evidence.js';

/**
 * WHAT A HOST CAN FILL IN THE CHAT. Core draws nothing of either when the host passes nothing, so the chat looks as it always did.
 */
export interface HostSlots {
  /**
   * A place under an agent's answer (a per-answer feedback control, say). The host supplies the control and what it does; core only
   * gives it the turn and where it stands, and draws what it returns. Returning null draws nothing. Asked once for each of the
   * agent's real turns in the conversation, never for the team lead's note about the dispatches or a reply that is still arriving.
   */
  underAnswer?: (turn: AgentTurn, where: { index: number; latest: boolean }) => ReactNode;
  /**
   * The host's own way to show a citation's source passage. Core draws one small control on each citation line, and calls this with the
   * evidence when a person asks; the pop-out is the host's to draw. Left out: no control.
   */
  seePassage?: (item: Evidence) => void;
}

export const HostSlotsContext = createContext<HostSlots>({});
