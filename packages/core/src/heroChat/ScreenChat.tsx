/**
 * The Chat tab of an agent screen — the host's header, the turns in bubbles,
 * the one composer. Item S16, slice 3, 9 Sep 2026.
 *
 * MOVED OUT OF Desk.tsx, where slice 2 built it for Wellington, so Phoebe's
 * screen and every screen after hers draw the conversation with one
 * component. Built twice, two chats diverge; the desk is now this file's
 * first consumer and Phoebe's screen its second.
 *
 * IT HOLDS NO CONVERSATION. The Conversation arrives from whoever owns it —
 * the shell for Wellington, Phoebe's own seat for Phoebe — and this draws it.
 * One conversation per agent, one composer per screen (BRAND.md §6). No
 * scripted messages, no fake typing, no memory: a reload empties it, and the
 * left rail's record says nothing is kept between visits.
 *
 * SHARED CHAT LANGUAGE — carried by the maintainer on 13 Sep 2026 from paid
 * docs/chat/SHARED_CHAT.md (this repository does not read the paid tree).
 * Column 816px; padding 16 sides / 24 top-bottom; composer strip 16/12;
 * outlined composer + Send; header 48 tile / 35 face / 10 corner, still.
 * Chat surface radii 10 / 14. No leftover 22 / 24 / 34.
 *
 * NO BETA TAG beside the name from 21 Nov 2026 — the maintainer's word. The
 * site says it is early once, beside waterbots.ai in the left rail.
 */

import { useContext, useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import AgentFace from './AgentFace.js';
import Transcript from './Transcript.js';
import type { AgentHost } from './evidence.js';
import type { Conversation } from './useConversation.js';
import { ScreenMore } from './screenMore.js';
import { BETA_NOTE } from '../consoleWords.js';

/**
 * ONE QUIET LINE BELOW THE TYPING BOX, AND NOTHING ELSE (the shared console page, rule 27, the maintainer's word of
 * 28 Nov 2026; it replaces rule 3 and rule 26's beta and send-box lines). At every width the line is core's BETA_NOTE,
 * whole (core 0.6.3): "WaterBots is in beta and can get things wrong." Nothing sits above the box, and no agent's own
 * note sits by it. What WaterBots covers today is core's SCOPE_NOTE, in the left rail, which is in the menu under 1280
 * pixels (NavRail.tsx).
 */

/** Shared chat column: 816px. */
export const SCREEN_COLUMN = 760;

export default function ScreenChat({
  host,
  chat,
  composerId,
  waitingFor,
  teamLead = false,
  afterFirst,
  afterLast,
  underBox,
}: {
  host: AgentHost;
  chat: Conversation;
  /** Unique per mounted chat, so two screens on one page keep valid label ids. */
  composerId: string;
  /** Who is about to speak here first: Wellington, writing his hand-off line (24 Nov 2026). The box waits for him. */
  waitingFor?: AgentHost;
  /** This is the team lead’s own screen, where a screening starts, so nobody joins there. */
  teamLead?: boolean;
  /** Drawn right under the host’s first message: the team lead’s note about the dispatches, and the dispatches. */
  afterFirst?: ReactNode;
  /** Drawn right under the newest message, once nothing is pending: the team lead's "Pick up where I left off" (the walk of 15 Dec, finding 7). */
  afterLast?: ReactNode;
  /** A row the host supplies under the typing box and its beta line (the lobby’s own buttons). The console passes nothing. */
  underBox?: ReactNode;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  /* THE BOX GROWS AS THE VISITOR TYPES, up to three lines, then scrolls. It is
     measured, not guessed: one row's height is reset first so a shorter draft
     (or a sent one, which empties it) shrinks the box back. */
  useLayoutEffect(() => {
    const box = composer.current;
    if (!box) return;
    const style = window.getComputedStyle(box);
    const line = parseFloat(style.lineHeight) || 19.5;
    const extra =
      parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) +
      parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
    box.style.height = 'auto';
    const most = line * 3 + extra;
    box.style.height = `${Math.min(box.scrollHeight + (style.boxSizing === 'border-box' ? parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth) : 0), most)}px`;
    box.style.overflowY = box.scrollHeight > most ? 'auto' : 'hidden';
  }, [chat.draft]);
  /* THE CHAT OPENS ON ITS NEWEST MESSAGE (the walk of 15 Dec, finding 6). A chat that opens with history jumps to its end at once:
     a smooth scroll there could stop short while the page is still laying out, and leave the person at the top. Later
     messages scroll in smoothly. */
  const opened = useRef(false);
  useEffect(() => {
    if (chat.turns.length > 0 || chat.pending || chat.error) {
      const el = scroller.current;
      if (el !== null) el.scrollTo({ top: el.scrollHeight, behavior: opened.current ? 'smooth' : 'auto' });
      opened.current = true;
    }
  }, [chat.turns, chat.pending, chat.error, chat.live]);

  /* THE BOX TAKES THE CURSOR (the maintainer's evening walk of 25 Dec, free F1.24): when the chat comes on screen (a new tab or page shows
     it) and each time it is free to type again, so the person never has to click into it. Never from a box the person is typing in. */
  const ready = !chat.pending && waitingFor === undefined;
  const readyRef = useRef(ready);
  readyRef.current = ready;
  useEffect(() => {
    const box = composer.current;
    if (box === null) return;
    const take = (): void => {
      if (!readyRef.current || box.offsetParent === null) return;
      const here = document.activeElement;
      if (here instanceof HTMLElement && here !== document.body && here !== box && (here.tagName === 'INPUT' || here.tagName === 'TEXTAREA' || here.tagName === 'SELECT' || here.isContentEditable)) return;
      box.focus({ preventScroll: true });
    };
    take();
    if (typeof IntersectionObserver === 'undefined') return;
    const seen = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) take();
    });
    seen.observe(box);
    return () => seen.disconnect();
  }, [ready]);

  return (
    <>
      {/* THE CHAT PAGE STARTS NEAR THE TOP (the standard, 30 Dec 2026): while the chat is short the typing box sits right under the last
          message; once it fills the page the messages scroll and the box stays at the bottom. The side panel keeps its box at the bottom. */}
      {/* The typing box stays at the bottom on every screen, as in every messaging app; the messages fill the space above (F4.61, the maintainer's walk of 31 Dec). */}
      <div ref={scroller} data-chat-scroll="" style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
        <div data-chat-column="" style={{ maxWidth: SCREEN_COLUMN, margin: '0 auto', padding: '24px 16px' }}>
          {/* The head stays in view while a long chat scrolls under it (the walk of 14 Dec, waiting item 12). */}
          <div data-host-head="" style={{ position: 'sticky', top: 0, zIndex: 1, background: 'var(--paper, #FFFFFF)', paddingTop: 4 }}>
            <HostHeader host={host} />
          </div>
          <Transcript
            host={host}
            turns={chat.turns}
            pending={chat.pending || waitingFor !== undefined}
            {...(waitingFor === undefined ? {} : { thinkingHost: waitingFor })}
            /* "[Name] is joining…" (rule 64): after a hand-off, until the agent of this desk has spoken. Wellington's own desk
               is where a screening starts, so nobody joins there. */
            joining={!teamLead && (waitingFor !== undefined || chat.pending) && chat.turns.every((turn) => turn.role === 'agent' && turn.speaker !== undefined)}
            error={chat.error}
            onRetry={chat.retry}
            live={chat.live}
            {...(afterFirst === undefined ? {} : { afterFirst })}
          />
          {afterLast !== undefined && !chat.pending && waitingFor === undefined && chat.turns.length > 0 ? <div data-after-last="">{afterLast}</div> : null}
        </div>
      </div>

      {/* The one composer, at the bottom of the centre, on the white page with no grey strip (the walk of 15 Dec, finding 1). 16/12 around
          the 816 column; the textarea and the button on one baseline. The
          label is for screen readers. One quiet line beneath it (rule 27). */}
      <div
        data-composer-strip=""
        style={{
          flex: 'none',
          background: 'transparent',
          border: 0,
          padding: '12px 0',
        }}
      >
        <div data-chat-column="" style={{ maxWidth: SCREEN_COLUMN, margin: '0 auto', padding: '0 16px' }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
            <textarea
              ref={composer}
              id={composerId}
              className="wb-composer wb-composer-desk"
              rows={1}
              value={chat.draft}
              disabled={chat.pending || waitingFor !== undefined}
              onChange={(e) => chat.setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void chat.send();
                }
              }}
              placeholder={host.composerPlaceholder}
              aria-label={`Message ${host.name}`}
              aria-describedby={`${composerId}-beta`}
              style={{ flex: 1, minWidth: 0 }}
            />
            <button
              type="button"
              className="wb-send-desk"
              onClick={() => void chat.send()}
              disabled={chat.pending || waitingFor !== undefined || chat.draft.trim() === ''}
            >
              {chat.pending ? 'Sending…' : 'Send'}
            </button>
          </div>
          {/* Rule 27: the one short grey line under the typing box. */}
          <p id={`${composerId}-beta`} className="wb-beta-note">
            {BETA_NOTE}
          </p>
          {underBox}
        </div>
      </div>
    </>
  );
}

/**
 * The host's header — 48px framed tile, 35px face, 10px corner, still.
 * Name uses the book's H3 token. Role as an eyebrow.
 */
export function HostHeader({ host }: { host: AgentHost }) {
  /* On a screen that opens on its chat alone, the way to its other tabs. */
  const more = useContext(ScreenMore);
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 14 }}>
      <span
        aria-hidden
        style={{
          width: 32,
          height: 32,
          borderRadius: 8,
          flex: 'none',
          display: 'grid',
          placeItems: 'center',
          background: `color-mix(in oklab, var(${host.colourToken}) 12%, var(--card))`,
          border: `1px solid color-mix(in oklab, var(${host.colourToken}) 30%, transparent)`,
          overflow: 'hidden',
        }}
      >
        <AgentFace portrait={host.portrait} name={host.name} size={24} />
      </span>
      <div style={{ minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <h1
            style={{
              fontSize: 'var(--fs-h3)',
              fontWeight: 600,
              margin: 0,
              letterSpacing: '-0.015em',
              lineHeight: 1.15,
            }}
          >
            {host.name}
          </h1>
          {more && (
            <button type="button" className="wb-row-action wb-about-link" onClick={more}>
              About {host.name}
            </button>
          )}
        </div>
        <div
          className="t-mono"
          style={{
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            color: 'var(--ink-3)',
            fontSize: 11,
            marginTop: 2,
          }}
        >
          {host.role}
        </div>
      </div>
    </div>
  );
}
