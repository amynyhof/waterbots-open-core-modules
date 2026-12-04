"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { KEEPER_COLOUR, PERSON_BUBBLE, agentColour, agentTint } from "./agentColours.js";
import { safeHref } from "./links.js";
import { BETA_NOTE, CHAT_WORDS, FRAME_WORDS } from "./consoleWords.js";
import { CREW } from "./crew.js";
import { PROJECT_TABS, type ProjectTab } from "./journey.js";
import { LOOK, labelStyle, rightRailWidth, token } from "./look.js";
import type { AgentId } from "./record.js";
import { TAP_MIN } from "./tap.js";

/**
 * THE CONSOLE'S SHARED FRAME, drawn once for both sites (the new look of 3 Dec, rules 1, 3, 5 and 8): the top bar in its
 * three kinds, the agent's tile and slim head, the center's frame, the one width rule (`ConsoleShell`), the agent's panel, the team lead's hero chat and the dispatches. They take the
 * site's own links, buttons, pictures and words as inputs and do no routing; core ships no sample content in any of them.
 *
 * - Every control is at least `TAP_MIN` high (rules 8 and 20). The small spaced labels are 12 pixels (rule 6, as ruled on 3 Dec); every other
 *   word is 14 or more. Colour is never the only sign of a state.
 * - The numbers and colours come from `LOOK` (`look.ts`), as defaults of `--wb-*` tokens a site may set.
 */

const reset: CSSProperties = { font: "inherit", color: "inherit", background: "none", border: 0, padding: 0, margin: 0, cursor: "pointer", textAlign: "left" };
const blue = token("blue", LOOK.colours.blue);
const ink = token("ink", LOOK.colours.ink);
const quiet = token("quiet", LOOK.colours.quiet);
const line = token("line", LOOK.colours.line);

// ── The top bar (rule 1) ────────────────────────────────────────────────────────────────────────────────────────────

export const TOP_BAR_KINDS = ["public", "free", "signed-in"] as const;
export type TopBarKind = (typeof TOP_BAR_KINDS)[number];

/** One link on the bar. The site's own: `href` makes a link, `onClick` a button. */
export interface BarLink {
  id: string;
  label: string;
  href?: string;
  onClick?: () => void;
}

/** The inputs every kind of top bar takes. */
interface TopBarCommon {
  /** The word mark's click: the front page, or Home. */
  onBrand?: () => void;
  /** The right end: "Sign in" and "Sign up" on the public and free bars, the account on the signed-in one. The site's own. */
  right?: ReactNode;
}

/**
 * THE TOP BAR'S INPUTS, by kind. Each kind takes only its own parts, so a part that would be quietly ignored does not
 * type-check (and a plain-JavaScript site that passes one gets an error):
 * - `public` (white; the front page and the Agent Commons): `nav` and `open`.
 * - `free` (bright blue, with the label "Free screening"): none.
 * - `signed-in` (navy): `logo`, and `tabs` inside a project (leave `tabs` out at Home and in Manage, where the bar holds none).
 * `onBrand` and `right` go with every kind. A link's `href` is checked by `safeHref`; an unsafe one draws no link.
 */
export type TopBarProps =
  | (TopBarCommon & {
      kind: "public";
      /** The menu links. The open one (`open`) sits in a white outlined pill. */
      nav?: readonly BarLink[];
      /** The id of the open menu link. */
      open?: string;
      logo?: undefined;
      tabs?: undefined;
    })
  | (TopBarCommon & { kind: "free"; nav?: undefined; open?: undefined; logo?: undefined; tabs?: undefined })
  | (TopBarCommon & {
      kind: "signed-in";
      /** The logo tile before the word mark. The site supplies the picture. */
      logo?: ReactNode;
      /** Inside a project: the six tabs, with the open one. Left out at Home and in Manage. */
      tabs?: { open: ProjectTab | null; onTab: (tab: ProjectTab) => void };
      nav?: undefined;
      open?: undefined;
    });

const BAR_LOOK: Record<TopBarKind, { background: string; text: string; quiet: string; border: string }> = {
  public: { background: LOOK.colours.white, text: LOOK.colours.ink, quiet: LOOK.colours.ink, border: LOOK.colours.line },
  free: { background: LOOK.colours.blue, text: "#FFFFFF", quiet: "#FFFFFF", border: "transparent" },
  "signed-in": { background: LOOK.colours.navy, text: "#FFFFFF", quiet: "rgba(255, 255, 255, 0.72)", border: "transparent" },
};

/**
 * A link on the bar. The address goes on the page only after `safeHref` allows it (relative, `https:`, `http:` or `#`).
 * An unsafe one (`javascript:`, `data:` and the rest) draws no link: a button when the link has an `onClick`, otherwise
 * plain text.
 */
function LinkOrButton({ link, style }: { link: BarLink; style: CSSProperties }) {
  const href = safeHref(link.href);
  if (href !== null) return <a href={href} onClick={link.onClick} style={{ ...style, textDecoration: "none" }}>{link.label}</a>;
  if (link.onClick !== undefined) return <button type="button" onClick={link.onClick} style={{ ...reset, ...style }}>{link.label}</button>;
  return <span data-no-link="" style={style}>{link.label}</span>;
}

/** THE TOP BAR, 66 pixels tall on every screen, in three kinds. It holds no project name (rule 2): the rail does. */
export function TopBar({ kind, logo, onBrand, nav, open, tabs, right }: TopBarProps) {
  const stray = [["nav", nav, "public"], ["open", open, "public"], ["logo", logo, "signed-in"], ["tabs", tabs, "signed-in"]] as const;
  for (const [name, value, owner] of stray) if (value !== undefined && kind !== owner) throw new Error(`TopBar: "${name}" belongs to the ${owner} bar, and this is the ${kind} bar.`);
  const l = BAR_LOOK[kind];
  const mark = (
    <button type="button" data-brand="" onClick={onBrand} style={{ ...reset, display: "flex", alignItems: "center", gap: 10, fontWeight: 600, fontSize: 20, color: l.text, minHeight: TAP_MIN }}>
      {kind === "signed-in" ? logo : null}
      <span>
        {FRAME_WORDS.brand.name}
        <span data-brand-suffix="" style={{ color: kind === "signed-in" ? LOOK.colours.underline : kind === "public" ? LOOK.colours.blue : l.text }}>{FRAME_WORDS.brand.suffix}</span>
      </span>
    </button>
  );
  return (
    <header
      data-top-bar={kind}
      style={{
        display: "flex", alignItems: "center", gap: 24, boxSizing: "border-box", height: token("bar-height", `${LOOK.barHeight}px`), padding: "0 28px",
        background: l.background, color: l.text, borderBottom: `1px solid ${l.border}`, fontFamily: LOOK.fonts.sans,
      }}
    >
      {mark}
      {kind === "free" ? <span data-free-label="" style={{ ...labelStyle, color: l.text }}>{FRAME_WORDS.freeScreening}</span> : null}
      {kind === "public" && nav !== undefined ? (
        <nav aria-label={FRAME_WORDS.navLabel} style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {nav.map((n) => (
            <LinkOrButton
              key={n.id}
              link={n}
              style={{
                ...{ display: "inline-flex", alignItems: "center", minHeight: TAP_MIN, padding: "0 16px", fontSize: 15, color: l.text, borderRadius: 8 },
                border: `1px solid ${n.id === open ? line : "transparent"}`, background: LOOK.colours.white,
                boxShadow: n.id === open ? LOOK.shadow : "none", fontWeight: n.id === open ? 500 : 400,
              }}
            />
          ))}
        </nav>
      ) : null}
      {kind === "signed-in" && tabs !== undefined ? (
        <nav aria-label={FRAME_WORDS.tabsLabel} data-project-tabs="" style={{ display: "flex", alignSelf: "stretch", alignItems: "stretch", gap: 4, marginLeft: 12 }}>
          {PROJECT_TABS.map((t) => {
            const isOpen = tabs.open === t.id;
            return (
              <button
                key={t.id}
                type="button"
                data-tab={t.id}
                data-open={isOpen ? "" : undefined}
                aria-current={isOpen ? "page" : undefined}
                onClick={() => tabs.onTab(t.id)}
                style={{
                  ...reset, display: "inline-flex", alignItems: "center", minHeight: TAP_MIN, padding: "0 16px", fontSize: 15,
                  color: isOpen ? "#FFFFFF" : l.quiet, fontWeight: isOpen ? 600 : 400, borderBottom: `3px solid ${isOpen ? LOOK.colours.underline : "transparent"}`,
                }}
              >
                {t.name}
              </button>
            );
          })}
        </nav>
      ) : null}
      <div data-bar-right="" style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 16, color: l.text }}>{right}</div>
    </header>
  );
}

// ── The agent's tile and head (rule 5) ──────────────────────────────────────────────────────────────────────────────

/** What a screen needs to draw an agent: a name, a role, a colour. Core's own agents fill them from the crew list and the brand. */
export interface AgentLook {
  name: string;
  role: string;
  colour: string;
}

/**
 * An agent's name, role and colour, for core's own five: the name and role from the crew list, the colour from the brand
 * list (`AGENT_COLOURS`). Null when the maintainer has not ruled the colour. Another agent (the Library's keeper) is drawn
 * from the name, role and colour the site passes.
 */
export function agentLook(id: AgentId): AgentLook | null {
  const c = agentColour(id);
  const seat = CREW.find((s) => s.id === id);
  return c === null || seat === undefined ? null : { name: seat.name, role: seat.seat, colour: c.hex };
}

/**
 * THE LIBRARY'S KEEPER, as `AgentHead`, `AgentPanel`, `HeroChat` and `Dispatch` take him (`look={KEEPER_LOOK}`): the registrar and the
 * librarian, in plum. His name is the crew list's. He is not built, so this is a look and nothing more: no chat, no tool.
 */
export const KEEPER_LOOK: AgentLook = { name: CREW.find((s) => s.id === "reggie")!.name, role: "Registrar and librarian", colour: KEEPER_COLOUR.hex };

/**
 * WHICH AGENT A PIECE DRAWS: one of two paths, never both. Either `agent` (one of core's five, by id: the name and role come
 * from the crew list and the colour from the brand) or `look` (a whole `AgentLook` for any other agent, such as the Library's
 * keeper: `KEEPER_LOOK`). The types refuse a mix; at run time a mix, or neither, throws an error naming the piece.
 */
export type AgentChoice = { agent: AgentId; look?: undefined } | { agent?: undefined; look: AgentLook };

function resolveAgent(piece: string, choice: { agent?: AgentId | undefined; look?: AgentLook | undefined }): AgentLook {
  if (choice.agent !== undefined && choice.look !== undefined) throw new Error(`${piece}: pass an agent id or a look, not both.`);
  if (choice.look !== undefined) {
    const { name, role, colour } = choice.look;
    if ([name, role, colour].some((v) => typeof v !== "string" || v === "")) throw new Error(`${piece}: a look needs a name, a role and a colour.`);
    return choice.look;
  }
  if (choice.agent === undefined) throw new Error(`${piece}: pass an agent id or a look.`);
  const found = agentLook(choice.agent);
  if (found === null) throw new Error(`${piece}: "${choice.agent}" has no colour ruled yet, so pass a look.`);
  return found;
}

export interface AgentTileProps {
  /** The agent's colour. */
  colour: string;
  /** The agent's picture. The site supplies it; core draws the soft tinted tile behind it. */
  picture?: ReactNode;
  /** The tile's side, in pixels. Default 46. */
  size?: number;
}

/** THE TILE: a soft tint of the agent's colour behind the agent's picture (rule 5). */
export function AgentTile({ colour, picture, size = 46 }: AgentTileProps) {
  return (
    <span
      data-agent-tile=""
      aria-hidden="true"
      style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", flex: "none", width: size, height: size, borderRadius: 12, background: agentTint(colour), color: colour }}
    >
      {picture}
    </span>
  );
}

/**
 * The head's inputs. **Together:** one agent (`agent` or `look`, see `AgentChoice`), then `picture` (the site's picture for the
 * tile) and `onAbout` (left out, no About link shows).
 */
export type AgentHeadProps = AgentChoice & {
  picture?: ReactNode;
  onAbout?: () => void;
};

/**
 * THE RIGHT RAIL'S HEAD: slim, one row: the tile, the name, the role on one line and "About" at the right, under a 3-pixel
 * line of the agent's color along the very top (rule 5). It does not grow tall. Put it at the top of the right rail.
 */
export function AgentHead({ agent, look, picture, onAbout }: AgentHeadProps) {
  const { name, role, colour } = resolveAgent("AgentHead", { agent, look });
  return (
    <header
      data-agent-head={agent ?? ""}
      style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 20px", background: LOOK.colours.white, borderTop: `3px solid ${colour}`, borderBottom: `1px solid ${line}`, fontFamily: LOOK.fonts.sans }}
    >
      <AgentTile colour={colour} picture={picture} />
      <span style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
        <span data-agent-name="" style={{ fontSize: 16, fontWeight: 600, color: ink }}>{name}</span>
        <span data-agent-role="" style={{ fontSize: 14, color: quiet, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{role}</span>
      </span>
      {onAbout === undefined ? null : (
        <button type="button" data-about="" onClick={onAbout} style={{ ...reset, minHeight: TAP_MIN, marginLeft: "auto", fontSize: 14, color: blue }}>{FRAME_WORDS.about}</button>
      )}
    </header>
  );
}

// ── The center (rule 3) ─────────────────────────────────────────────────────────────────────────────────────────────

export interface CenterFrameProps {
  /** The page's title (26 px, weight 600). */
  title: string;
  /** The one quiet line under it. */
  line?: string;
  /** The one white card's title. */
  cardTitle: string;
  /**
   * The card's one outlined action, at the right of its title row (Export, Save, See all). A tool that draws its own Save
   * and Export keeps them, and then this stays empty: never two Saves (rule 10).
   */
  action?: ReactNode;
  /** The card's content. */
  children?: ReactNode;
}

/** THE CENTER'S FRAME: the page title, one quiet line, then one white card with a title row and one action (rule 3). */
export function CenterFrame({ title, line: quietLine, cardTitle, action, children }: CenterFrameProps) {
  return (
    <main data-center-frame="" style={{ width: "100%", fontFamily: LOOK.fonts.sans }}>
      <h1 data-page-title="" style={{ margin: 0, fontSize: LOOK.titlePx, fontWeight: LOOK.titleWeight, color: ink }}>{title}</h1>
      {quietLine === undefined ? null : <p data-page-line="" style={{ margin: "4px 0 16px", fontSize: 15, color: quiet }}>{quietLine}</p>}
      <section aria-label={cardTitle} data-card="" style={{ background: LOOK.colours.white, borderRadius: LOOK.cardRadius, boxShadow: LOOK.shadow, border: `1px solid ${line}` }}>
        <div data-card-title-row="" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "16px 24px", borderBottom: `1px solid ${line}` }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600, color: ink }}>{cardTitle}</h2>
          {action}
        </div>
        <div data-card-body="" style={{ padding: 24 }}>{children}</div>
      </section>
    </main>
  );
}

// ── The shell: the one width rule (rulings section 12) ──────────────────────────────────────────────────────────────

/** The center's one padding: the page, the hero and every frame share it, so everything sits on one left edge. */
const PAGE_PAD = "24px 32px";

export interface ConsoleShellProps {
  /** The top bar (`TopBar`). */
  top: ReactNode;
  /** The left rail (`JourneyRail`). Left out: no left column (the public pages). */
  left?: ReactNode;
  /** The right rail (`AgentPanel`). Left out: no right column (the team lead's screens, where he is the hero). */
  right?: ReactNode;
  /** The center's page: a `CenterFrame` or a `HeroChat`. It is given the one measure; it never sets a width. */
  children: ReactNode;
}

/**
 * THE CONSOLE'S FRAME: the top bar, then the left rail, the center and the right rail, sharing the screen by ONE rule that no
 * page or site overrides (the maintainer, 4 Dec). The columns are three from 1280 px wide (one below, where the site's menu takes
 * the rail). The left rail is fixed. The right rail is 352 px at 1280 and grows in a straight line to 450 px at 2560, so an
 * agent's message uses its full width on a wide screen. The center is what is left, and every page in it has the same
 * measure (`LOOK.measure`), centred, hero included: no page stretches edge to edge while another sits in a narrow column.
 * The rails stay in view while the center scrolls.
 */
export function ConsoleShell({ top, left, right, children }: ConsoleShellProps) {
  const cols = [left === undefined ? null : token("left-rail", `${LOOK.leftRail}px`), "minmax(0, 1fr)", right === undefined ? null : token("right-rail", rightRailWidth)].filter((c) => c !== null).join(" ");
  return (
    <div data-shell="" style={{ display: "flex", flexDirection: "column", minHeight: "100vh", background: token("page", LOOK.colours.page), fontFamily: LOOK.fonts.sans }}>
      {top}
      <div data-shell-body="" style={{ "--shell-cols": cols, flex: 1, minHeight: 0 } as CSSProperties}>
        {left === undefined ? null : <aside data-shell-left="" style={{ minWidth: 0 }}>{left}</aside>}
        <div data-shell-center="" style={{ minWidth: 0, padding: PAGE_PAD, boxSizing: "border-box" }}>
          <div data-measure="" style={{ maxWidth: token("measure", `${LOOK.measure}px`), width: "100%", margin: "0 auto" }}>{children}</div>
        </div>
        {right === undefined ? null : <aside data-shell-right="" style={{ minWidth: 0, borderLeft: `1px solid ${line}`, background: LOOK.colours.white }}>{right}</aside>}
      </div>
    </div>
  );
}

// ── A conversation: the thread, the typing box and the beta line, drawn once ────────────────────────────────────────

/** One message in a conversation. The site holds the conversation and passes it; core draws it and writes none of it. */
export interface ChatMessage {
  id: string;
  from: "agent" | "person";
  body: ReactNode;
}

/** The inputs a conversation takes, in the team lead's hero and in an agent's panel. */
export interface ChatProps {
  /** The conversation, oldest first. The agent's greeting is its first message. */
  messages: readonly ChatMessage[];
  /** The person sent a message (Enter, or the send button). Empty text is never sent. */
  onSend: (text: string) => void;
  /** The agent is answering: sending waits. */
  busy?: boolean;
  /** The tiny answer buttons under the newest message ("Yes, let's start"): the only things core calls chips. */
  answers?: readonly string[];
  /** An answer button was pressed. Needed with `answers`. */
  onAnswer?: (answer: string) => void;
  /** The typing box's hint. Default `CHAT_WORDS.placeholder`. */
  placeholder?: string;
}

/** THE BETA NOTE: the one short grey line under a typing box, centred under it and never cut off, at any width. */
export function BetaNote() {
  return (
    <p data-beta-note="" style={{ margin: "8px 0 0", width: "100%", boxSizing: "border-box", fontSize: 14, color: quiet, textAlign: "center", overflowWrap: "anywhere" }}>{BETA_NOTE}</p>
  );
}

function Thread({ colour, messages, answers, onAnswer }: Pick<ChatProps, "messages" | "answers" | "onAnswer"> & { colour: string }) {
  if (answers !== undefined && answers.length > 0 && onAnswer === undefined) throw new Error("A conversation with answer buttons needs onAnswer.");
  const bubble: CSSProperties = { padding: "12px 16px", borderRadius: 14, fontSize: 16, lineHeight: 1.5, boxSizing: "border-box", overflowWrap: "anywhere" };
  return (
    <>
      <ol data-thread="" aria-live="polite" style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 10 }}>
        {messages.map((m) =>
          m.from === "agent" ? (
            <li key={m.id} data-message="agent" style={{ ...bubble, width: "100%", background: agentTint(colour), color: ink }}>{m.body}</li>
          ) : (
            <li key={m.id} data-message="person" style={{ ...bubble, alignSelf: "flex-end", maxWidth: "100%", background: PERSON_BUBBLE.background, color: PERSON_BUBBLE.color }}>{m.body}</li>
          ),
        )}
      </ol>
      {answers === undefined || answers.length === 0 ? null : (
        <ul data-answers="" aria-label={CHAT_WORDS.answersLabel} style={{ listStyle: "none", margin: "10px 0 0", padding: 0, display: "flex", flexWrap: "wrap", gap: 8 }}>
          {answers.map((a) => (
            <li key={a}>
              <button type="button" data-answer-chip="" onClick={() => onAnswer?.(a)} style={{ ...reset, minHeight: TAP_MIN, padding: "0 16px", fontSize: 14, color: blue, background: LOOK.colours.white, border: `1px solid ${blue}`, borderRadius: 999 }}>{a}</button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function TypingBox({ onSend, busy = false, placeholder = CHAT_WORDS.placeholder }: Pick<ChatProps, "onSend" | "busy" | "placeholder">) {
  const [text, setText] = useState("");
  const send = (): void => {
    const t = text.trim();
    if (t === "" || busy) return;
    onSend(t);
    setText("");
  };
  return (
    <form data-typing-box="" onSubmit={(e) => { e.preventDefault(); send(); }} style={{ display: "flex", gap: 8, alignItems: "flex-end", width: "100%" }}>
      <textarea
        aria-label={CHAT_WORDS.typingLabel}
        value={text}
        rows={2}
        placeholder={placeholder}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
        style={{ flex: 1, minWidth: 0, boxSizing: "border-box", resize: "none", padding: "10px 12px", fontFamily: "inherit", fontSize: 16, color: ink, border: `1px solid ${line}`, borderRadius: 12 }}
      />
      <button
        type="submit"
        disabled={busy || text.trim() === ""}
        style={{ ...reset, minHeight: TAP_MIN, padding: "0 18px", fontSize: 15, fontWeight: 600, color: LOOK.colours.white, background: blue, borderRadius: 12, opacity: busy || text.trim() === "" ? 0.5 : 1 }}
      >
        {CHAT_WORDS.send}
      </button>
    </form>
  );
}

// ── The agent panel (the right rail) ────────────────────────────────────────────────────────────────────────────────

/** The panel's inputs. **Together:** one agent (`agent` or `look`, see `AgentChoice`), its `picture`, `onAbout`, and the conversation (`ChatProps`). */
export type AgentPanelProps = AgentChoice & ChatProps & {
  picture?: ReactNode;
  onAbout?: () => void;
};

/**
 * THE AGENT PANEL, for the right rail (the maintainer, 4 Dec; the utility worked example): the header names the agent ONCE, then
 * plain full-width messages (no name label above them), the typing box at the bottom and the beta line centred under it, never
 * cut off. It fills the rail, and the rail grows on a wide screen, so a message uses the rail's full width.
 */
export function AgentPanel(props: AgentPanelProps) {
  const { picture, onAbout, messages, onSend, busy, answers, onAnswer, placeholder } = props;
  const choice = props as AgentChoice;
  const { colour } = resolveAgent("AgentPanel", choice);
  return (
    <section data-agent-panel="" style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0, background: LOOK.colours.white, fontFamily: LOOK.fonts.sans }}>
      <AgentHead {...choice} {...(picture === undefined ? {} : { picture })} {...(onAbout === undefined ? {} : { onAbout })} />
      <div data-panel-thread="" style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "16px 20px" }}>
        <Thread colour={colour} messages={messages} {...(answers === undefined ? {} : { answers })} {...(onAnswer === undefined ? {} : { onAnswer })} />
      </div>
      <div data-panel-foot="" style={{ padding: "12px 20px 16px", borderTop: `1px solid ${line}` }}>
        <TypingBox onSend={onSend} {...(busy === undefined ? {} : { busy })} {...(placeholder === undefined ? {} : { placeholder })} />
        <BetaNote />
      </div>
    </section>
  );
}

// ── Dispatches (rule 8, as ruled again on 4 Dec) ────────────────────────────────────────────────────────────────────

/**
 * One dispatch's inputs. **Together:** the agent it comes from (`agent` or `look`, see `AgentChoice`) and its `picture`; then
 * `project` and `message` and `onOpen` (all three needed). A dispatch is a message from an agent about what needs to happen
 * next; it is never called a chip (a chip is the tiny answer button in a conversation).
 */
export type DispatchItem = AgentChoice & {
  /** Any stable id the site likes; used only as the list key. */
  id?: string;
  picture?: ReactNode;
  /** The project it is about, by name. */
  project: string;
  /** What needs to happen, in the agent's words. The site's real dispatch; core ships no sample one. */
  message: string;
  /** Opens the project at the right spot. */
  onOpen: () => void;
};

/**
 * A DISPATCH reads like a message: the sending agent's face and name, the project, and what needs to happen. It is one button
 * for the whole message, so a click anywhere opens it, and a keyboard or a screen reader finds one control. "Open" is a word
 * inside it. Its accessible name leads with the visible word and names the project and the agent.
 */
export function Dispatch({ agent, look, picture, project, message, onOpen, openLabel = FRAME_WORDS.open }: DispatchItem & { openLabel?: string }) {
  const { name, colour } = resolveAgent("Dispatch", { agent, look });
  return (
    <li data-dispatch="" data-agent={agent ?? ""} style={{ listStyle: "none", width: "100%" }}>
      <button
        type="button"
        data-dispatch-button=""
        aria-label={FRAME_WORDS.dispatchName(openLabel, project, message, name)}
        onClick={onOpen}
        style={{
          ...reset, display: "flex", alignItems: "flex-start", gap: 12, width: "100%", boxSizing: "border-box", padding: "14px 16px", background: LOOK.colours.white,
          border: `1px solid ${line}`, borderRadius: LOOK.cardRadius, boxShadow: LOOK.shadow, fontFamily: LOOK.fonts.sans,
        }}
      >
        <AgentTile colour={colour} picture={picture} size={40} />
        <span style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0, flex: 1 }}>
          <span style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", columnGap: 8 }}>
            <span data-dispatch-from="" style={{ fontSize: 15, fontWeight: 600, color: ink }}>{name}</span>
            <span data-dispatch-project="" style={{ fontSize: 14, color: quiet }}>{project}</span>
          </span>
          <span data-dispatch-message="" style={{ fontSize: 16, lineHeight: 1.45, color: ink, overflowWrap: "anywhere" }}>{message}</span>
        </span>
        <span data-dispatch-open="" style={{ alignSelf: "center", fontSize: 14, color: blue, fontWeight: 500, whiteSpace: "nowrap" }}>
          {openLabel} <span aria-hidden="true">›</span>
        </span>
      </button>
    </li>
  );
}

const sameWords = (s: string): string => s.trim().replace(/\s+/g, " ").toLowerCase();

/** The same dispatch never shows twice: one from the same agent, about the same project, with the same ask, is dropped (the first stays). */
export function dedupeDispatches<T extends DispatchItem>(items: readonly T[]): T[] {
  const seen = new Set<string>();
  return items.filter((d) => {
    const key = [d.agent ?? d.look?.name ?? "", d.project, d.message].map(sameWords).join("\u0001");
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/** THE DISPATCHES: one column, as wide as the chat above them, one message each, repeats dropped. */
export function DispatchList({ items }: { items: readonly DispatchItem[] }) {
  const shown = dedupeDispatches(items);
  if (shown.length === 0) return null;
  return (
    <ul data-dispatches="" style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 10, width: "100%" }}>
      {shown.map((d, i) => <Dispatch key={d.id ?? i} {...d} />)}
    </ul>
  );
}

// ── The team lead's hero chat ───────────────────────────────────────────────────────────────────────────────────────

/**
 * The hero chat's inputs. **Together:** the agent who is the hero (`agent` or `look`, see `AgentChoice`; the team lead) and his
 * `picture`; the conversation (`ChatProps`: his greeting is its first message); and `dispatches` under it. There is no slot for
 * a bar, a banner or a count above his greeting, and no site builds its own chat for him.
 */
export type HeroChatProps = AgentChoice & ChatProps & {
  picture?: ReactNode;
  /** The dispatches under the chat. The frame drops a repeat. Left out: none. */
  dispatches?: readonly DispatchItem[];
};

/**
 * THE TEAM LEAD'S HERO CHAT (rulings section 12), the one both sites use as it is, and the same one on the front page and the
 * free screening: his face and name once at the top, his greeting as his own message and his conversation, the typing box with the
 * beta line centred under it, and under the chat his dispatches. Everything on one left edge and one width: the center's one measure.
 */
export function HeroChat(props: HeroChatProps) {
  const { picture, messages, onSend, busy, answers, onAnswer, placeholder, dispatches } = props;
  const { name, role, colour } = resolveAgent("HeroChat", props as AgentChoice);
  return (
    <section data-hero="" aria-label={name} style={{ display: "flex", flexDirection: "column", gap: 16, width: "100%", fontFamily: LOOK.fonts.sans }}>
      <header style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <AgentTile colour={colour} picture={picture} size={56} />
        <span style={{ display: "flex", flexDirection: "column" }}>
          <span data-agent-name="" style={{ fontSize: 18, fontWeight: 600, color: ink }}>{name}</span>
          <span data-agent-role="" style={{ fontSize: 14, color: quiet }}>{role}</span>
        </span>
      </header>
      <div data-chat="">
        <Thread colour={colour} messages={messages} {...(answers === undefined ? {} : { answers })} {...(onAnswer === undefined ? {} : { onAnswer })} />
      </div>
      <div data-typing="">
        <TypingBox onSend={onSend} {...(busy === undefined ? {} : { busy })} {...(placeholder === undefined ? {} : { placeholder })} />
        <BetaNote />
      </div>
      {dispatches === undefined ? null : <DispatchList items={dispatches} />}
    </section>
  );
}
