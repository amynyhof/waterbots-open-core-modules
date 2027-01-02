/**
 * One conversation with one agent — the machinery, without the frame.
 *
 * SPLIT OUT OF AgentChat ON 3 Sep 2026 so that the desk could hold a
 * conversation in the centre of the console without a second chat
 * implementation, and LIFTED INTO THE SHELL the same day so that any second
 * frame around Wellington — the hero chat, when its reference arrives — shows
 * ONE thread with the desk. The dock, the desk and any frame after them are
 * frames around one machine: the same turns, the same pending state, the same
 * honest error, the same abort on unmount. Built twice, two chats
 * diverge — and the part that diverges is the part that must not.
 *
 * NO SCRIPTED MESSAGES AND NO FAKE TYPING. What comes back is a real exchange
 * or an honest statement that something failed. A reply streamed as it is
 * written (`live`, from 13 Nov 2026) is that real exchange arriving, not typing
 * put on for show, and the checked answer replaces it when it lands. A failed turn keeps the
 * question in the transcript so the reader can see what was asked.
 *
 * NO MEMORY. Nothing is stored, here or anywhere else. A reload empties the
 * conversation.
 *
 * A FAILED TURN CAN BE TRIED AGAIN (the maintainer's walk of 30 Nov 2026). The plain message says what happened, and
 * "Try again" sends the same words, or the same opened turn, once more. The question is not drawn twice.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { AgentTurn, Ask, AskMeta, Turn } from './evidence.js';

/** True when the words are one of the chips under the agent's own last turn (its buttons or its answers), the same words (F1.103). */
export function pickedChip(before: readonly Turn[], text: string): boolean {
  const last = [...before].reverse().find((turn) => turn.role === 'agent' && !turn.speaker);
  if (!last || last.role !== 'agent') return false;
  const said = text.trim().toLowerCase();
  const offered = [...(last.buttons ?? []).map((button) => button.label), ...(last.answers ?? [])];
  return offered.some((label) => label.trim().toLowerCase() === said);
}

/** Display-only copies (Wellington on Phoebe's thread) are not sent as that agent's turns. */
function forAsk(turns: Turn[]): { role: 'user' | 'agent'; text: string }[] {
  return turns
    .filter((turn) => turn.role === 'user' || (turn.role === 'agent' && !turn.speaker))
    .map((turn) => ({ role: turn.role, text: turn.text }));
}

export interface Conversation {
  turns: Turn[];
  draft: string;
  setDraft: (value: string) => void;
  pending: boolean;
  /** The reply so far while it streams in, or null. Replaced by the answer. */
  live: string | null;
  error: string | null;
  /** Sends the turn that failed again, when the last turn failed; otherwise null. */
  retry: (() => void) | null;
  /** Send the draft. Does nothing while a turn is in flight or the draft is blank. */
  send: () => Promise<void>;
  /**
   * Send a given text — a frame that already holds the visitor's words hands
   * them over this way, so nothing is retyped. Same rules as `send`. The
   * receiver of a carried question (item S13) says so in `meta`. Returns the
   * answer it added, or null, as `askOpened` does.
   */
  sendText: (text: string, meta?: AskMeta) => Promise<AgentTurn | null>;
  /** Put turns on the thread without asking — Wellington's copied invite. */
  seed: (turns: Turn[]) => void;
  /** Add turns after what is there — Wellington joining another agent's chat. */
  append: (turns: Turn[]) => void;
  /**
   * Ask without adding a visitor bubble. Phoebe's first open this visit:
   * greet after the copied invite. Bridget's pin passes `{ pinned: true }`
   * instead. Does nothing while a turn is in flight.
   */
  askOpened: (meta?: AskMeta) => Promise<AgentTurn | null>;
}

export function useConversation(ask: Ask, hostName: string): Conversation {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState(false);
  const [live, setLive] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  /* The turn that failed, kept so "Try again" can send it once more: the visitor's words, or an opened turn. */
  const [failed, setFailed] = useState<{ text: string; meta?: AskMeta } | { opened: AskMeta } | null>(null);

  const inFlight = useRef<AbortController | null>(null);
  const turnsRef = useRef<Turn[]>([]);
  turnsRef.current = turns;
  useEffect(() => () => inFlight.current?.abort(), []);

  const run = useCallback(
    async (text: string, meta: AskMeta | undefined, before: Turn[]) => {
      const question = text.trim();
      if (!question || pending) return null;

      const history: Turn[] = [...before, { role: 'user', text: question }];
      turnsRef.current = history;
      setTurns(history);
      setDraft('');
      setError(null);
      setFailed(null);
      setPending(true);

      const controller = new AbortController();
      inFlight.current = controller;

      try {
        const sent = pickedChip(before, question) ? { ...meta, picked: true } : meta;
        const answer: AgentTurn = await ask(forAsk(history), controller.signal, sent, setLive);
        // Turns a frame added while the answer was on its way (core's "Filled in on the record" line) stay: the answer goes after them
        // (the builder's walks of 29 Dec, F1.162: the line was added, then lost when the answer came back).
        const next = [...turnsRef.current, answer];
        turnsRef.current = next;
        setTurns(next);
        return answer;
      } catch (failure) {
        if (failure instanceof DOMException && failure.name === 'AbortError') return null;
        setFailed({ text: question, ...(meta ? { meta } : {}) });
        /* An adapter throws only messages already fit for a reader. Anything
           else gets a plain one rather than a stack trace or a silence. */
        setError(
          failure instanceof Error && failure.message
            ? failure.message
            : `Something went wrong reaching ${hostName}. Nothing has been recorded.`
        );
        return null;
      } finally {
        setLive(null);
        setPending(false);
        inFlight.current = null;
      }
    },
    [ask, pending, hostName]
  );

  const sendText = useCallback((text: string, meta?: AskMeta) => run(text, meta, turns), [run, turns]);

  const send = useCallback(async () => void (await sendText(draft)), [sendText, draft]);

  const seed = useCallback((next: Turn[]) => {
    turnsRef.current = next;
    setTurns(next);
  }, []);

  const append = useCallback((more: Turn[]) => {
    const next = [...turnsRef.current, ...more];
    turnsRef.current = next;
    setTurns(next);
  }, []);

  /* Returns the answer it added, so a frame can show the same turn elsewhere
     (Wellington's, in another agent's chat); null when nothing was added. */
  const askOpened = useCallback(async (meta: AskMeta = { opened: true }): Promise<AgentTurn | null> => {
    if (pending) return null;
    setError(null);
    setFailed(null);
    setPending(true);
    const controller = new AbortController();
    inFlight.current = controller;
    const history = turnsRef.current;
    try {
      const answer: AgentTurn = await ask(forAsk(history), controller.signal, meta, setLive);
      const next = [...turnsRef.current, answer];
      turnsRef.current = next;
      setTurns(next);
      return answer;
    } catch (failure) {
      if (failure instanceof DOMException && failure.name === 'AbortError') return null;
      setFailed({ opened: meta });
      setError(
        failure instanceof Error && failure.message
          ? failure.message
          : `Something went wrong reaching ${hostName}. Nothing has been recorded.`
      );
      return null;
    } finally {
      setLive(null);
      setPending(false);
      inFlight.current = null;
    }
  }, [ask, pending, hostName]);

  /* The failed question comes off the thread and is sent again, so it shows once. */
  const retry = useCallback(() => {
    if (!failed || pending) return;
    if ('opened' in failed) void askOpened(failed.opened);
    else {
      const now = turnsRef.current;
      const last = now[now.length - 1];
      void run(failed.text, failed.meta, last?.role === 'user' && last.text === failed.text ? now.slice(0, -1) : now);
    }
  }, [failed, pending, askOpened, run]);

  return { turns, draft, setDraft, pending, live, error, retry: error && failed && !pending ? retry : null, send, sendText, seed, append, askOpened };
}
