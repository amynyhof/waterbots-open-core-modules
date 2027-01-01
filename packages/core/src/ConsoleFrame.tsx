"use client";

import type { CSSProperties, ReactNode } from "react";
import { KEEPER_COLOUR, agentColour, agentTint } from "./agentColours.js";
import { safeHref } from "./links.js";
import { FRAME_WORDS, FREE_BAR_WORDS, backTo } from "./consoleWords.js";
import { ScreenMore } from "./heroChat/screenMore.js";
import ScreenChat, { SCREEN_COLUMN } from "./heroChat/ScreenChat.js";
import { HandOffButton, HostBubble } from "./heroChat/Transcript.js";
import type { HandOff } from "./consoleCalls.js";
import type { AgentHost } from "./heroChat/evidence.js";
import { HostSlotsContext, type HostSlots } from "./heroChat/hostSlots.js";
import type { Conversation } from "./heroChat/useConversation.js";
import { CREW } from "./crew.js";
import { PROJECT_TABS, type ProjectTab } from "./journey.js";
import { LOOK, labelStyle, rightRailWidth, token } from "./look.js";
import type { AgentId } from "./record.js";
import { TAP_MIN } from "./tap.js";
import { TEAM_LEAD_WORDS } from "./teamLeadWords.js";
import { FrameTabs, HandOffBar, MODULE_FRAME_WORDS, NotesProvider, NotesSwitch, type FrameHandOff, type FrameTab } from "./moduleFrame.js";
import { useState } from "react";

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
  /** True: the link opens in a new tab (a link to the other site, so a chat in progress here is kept). */
  newTab?: boolean;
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
 * - `free` (white, with "Free screening" in blue; the console target of 12 Dec, change 1): `nav` (the site's links: Consulting,
 *   Agent Commons and Register your interest, in `FREE_BAR_WORDS.links`), `signIn`, `save` and `exportIt`. Core draws "Sign in" and the
 *   blue button, which reads "Sign up" until something is on the record (`onRecord`) and "Save and sign up" after; Export shows only once
 *   something is on the record. The site passes only what each does. Navy means signed in.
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
  | (TopBarCommon & {
      kind: "free";
      /** The site's own links (Consulting, Agent Commons), as plain words on the white bar. */
      nav?: readonly BarLink[];
      /**
       * The blue "Free screening" label starts a fresh screening (the maintainer, 25 Dec 2026, free F4.12): where it goes. Core draws the words.
       * Left out: the label is plain words.
       */
      fresh?: { href: string; onClick?: () => void };
      /** "Sign in": what it does. Core draws the words. Left out: no "Sign in". */
      signIn?: { href?: string; onClick?: () => void };
      /** The blue button: what it does. Core draws it: "Sign up", or "Save and sign up" once `onRecord`. Left out: no button. */
      save?: { onClick: () => void; disabled?: boolean };
      /** True once something is on the record: the button reads "Save and sign up", and Export shows. */
      onRecord?: boolean;
      /** Export: what it does. Shown only while `onRecord`. */
      exportIt?: { onClick: () => void; disabled?: boolean };
      /**
       * "Dispatches", in the same spot as the paid bar's Dispatches tab (the walk of 15 Dec, finding 6): what it does, and whether it is open. It
       * opens the team lead's full chat with the next step and the cards (`dispatchesView`). Core draws the word. Left out: no link.
       */
      dispatches?: { onClick: () => void; open?: boolean };
      open?: undefined;
      logo?: undefined;
      tabs?: undefined;
    })
  | (TopBarCommon & {
      kind: "signed-in";
      /** The logo tile before the word mark. The site supplies the picture. */
      logo?: ReactNode;
      /** Inside a project: the six tabs, with the open one. Left out at Home and in Manage. */
      tabs?: { open: ProjectTab | null; onTab: (tab: ProjectTab) => void };
      nav?: undefined;
      open?: undefined;
    });

/** The free bar's two controls, as `TopBar` reads them off any kind (only the free kind has them). */
type FreeControls = {
  fresh?: { href: string; onClick?: () => void } | undefined;
  dispatches?: { onClick: () => void; open?: boolean } | undefined;
  signIn?: { href?: string; onClick?: () => void } | undefined;
  save?: { onClick: () => void; disabled?: boolean } | undefined;
  onRecord?: boolean | undefined;
  exportIt?: { onClick: () => void; disabled?: boolean } | undefined;
};

const BAR_LOOK: Record<TopBarKind, { background: string; text: string; quiet: string; border: string }> = {
  public: { background: LOOK.colours.white, text: LOOK.colours.ink, quiet: LOOK.colours.ink, border: LOOK.colours.line },
  free: { background: LOOK.colours.white, text: LOOK.colours.ink, quiet: LOOK.colours.ink, border: LOOK.colours.line },
  "signed-in": { background: LOOK.colours.navy, text: "#FFFFFF", quiet: "rgba(255, 255, 255, 0.72)", border: "transparent" },
};

/**
 * A link on the bar. The address goes on the page only after `safeHref` allows it (relative, `https:`, `http:` or `#`).
 * An unsafe one (`javascript:`, `data:` and the rest) draws no link: a button when the link has an `onClick`, otherwise
 * plain text.
 */
function LinkOrButton({ link, style, current = false }: { link: BarLink; style: CSSProperties; current?: boolean }) {
  const href = safeHref(link.href);
  if (href !== null) {
    const tab = link.newTab === true ? { target: "_blank", rel: "noreferrer" } : {};
    return <a href={href} onClick={link.onClick} {...tab} aria-current={current ? "page" : undefined} style={{ ...style, textDecoration: "none" }}>{link.label}</a>;
  }
  if (link.onClick !== undefined) return <button type="button" onClick={link.onClick} style={{ ...reset, ...style }}>{link.label}</button>;
  return <span data-no-link="" style={style}>{link.label}</span>;
}

/** THE TOP BAR, 66 pixels tall on every screen, in three kinds. It holds no project name (rule 2): the rail does. */
export function TopBar(props: TopBarProps) {
  const { kind, logo, onBrand, nav, open, tabs, right } = props;
  const { signIn, save, onRecord, exportIt, dispatches, fresh } = props as FreeControls;
  const stray = [["nav", nav, ["public", "free"]], ["open", open, ["public"]], ["logo", logo, ["signed-in"]], ["tabs", tabs, ["signed-in"]], ["signIn", signIn, ["free"]], ["save", save, ["free"]], ["onRecord", onRecord, ["free"]], ["exportIt", exportIt, ["free"]], ["dispatches", dispatches, ["free"]], ["fresh", fresh, ["free"]]] as const;
  for (const [name, value, owners] of stray) if (value !== undefined && !(owners as readonly string[]).includes(kind)) throw new Error(`TopBar: "${name}" belongs to the ${owners.join(" or ")} bar, and this is the ${kind} bar.`);
  const l = BAR_LOOK[kind];
  const mark = (
    <button type="button" data-brand="" onClick={onBrand} style={{ ...reset, display: "flex", alignItems: "center", gap: 10, fontWeight: 600, fontSize: 20, color: l.text, minHeight: TAP_MIN }}>
      {kind === "signed-in" ? logo : null}
      <span>
        {FRAME_WORDS.brand.name}
        <span data-brand-suffix="" style={{ color: kind === "signed-in" ? LOOK.colours.underline : LOOK.colours.blue }}>{FRAME_WORDS.brand.suffix}</span>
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
      {kind === "free" ? (
        fresh ? (
          <a data-free-label="" href={fresh.href} onClick={fresh.onClick} style={{ ...labelStyle, color: blue, textDecoration: "none" }}>
            {FRAME_WORDS.freeScreening}
          </a>
        ) : (
          <span data-free-label="" style={{ ...labelStyle, color: blue }}>{FRAME_WORDS.freeScreening}</span>
        )
      ) : null}
      {kind === "free" && dispatches !== undefined ? (
        <button
          type="button"
          data-free-dispatches=""
          aria-current={dispatches.open === true ? "page" : undefined}
          onClick={dispatches.onClick}
          style={{ ...reset, display: "inline-flex", alignItems: "center", alignSelf: "stretch", minHeight: TAP_MIN, padding: "0 16px", fontSize: 15, color: l.text, fontWeight: dispatches.open === true ? 600 : 400, borderBottom: `3px solid ${dispatches.open === true ? blue : "transparent"}` }}
        >
          {TEAM_LEAD_WORDS.dispatches}
        </button>
      ) : null}
      {nav !== undefined && nav.length > 0 ? (
        /* ON A PHONE THE LINKS SIT BEHIND ONE MENU BUTTON (the standard, 30 Dec 2026): the bar keeps the word mark and the sign-up on one line. */
        <details data-top-more="">
          <summary aria-label={FRAME_WORDS.navLabel} style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minWidth: TAP_MIN, minHeight: TAP_MIN, cursor: "pointer", listStyle: "none", color: l.text }}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3 5.5h14M3 10h14M3 14.5h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          </summary>
          <div data-top-more-list="" style={{ position: "absolute", top: "100%", left: 0, right: 0, display: "grid", padding: "8px 16px 12px", background: LOOK.colours.white, borderBottom: `1px solid ${line}`, boxShadow: LOOK.shadow, zIndex: 30 }}>
            {nav.map((n) => (
              <LinkOrButton key={n.id} link={n} style={{ display: "flex", alignItems: "center", minHeight: TAP_MIN, fontSize: 16, color: LOOK.colours.ink }} />
            ))}
            {/* On a phone the bar keeps one main button; Export and Sign in move here. */}
            {exportIt === undefined || onRecord !== true ? null : (
              <button type="button" data-more-export="" onClick={exportIt.onClick} disabled={exportIt.disabled === true} style={{ ...reset, display: "flex", alignItems: "center", minHeight: TAP_MIN, fontSize: 16, color: blue, opacity: exportIt.disabled === true ? 0.5 : 1 }}>
                {FREE_BAR_WORDS.export}
              </button>
            )}
            {signIn === undefined ? null : <LinkOrButton link={{ id: "sign-in-more", label: FRAME_WORDS.signIn, ...signIn }} style={{ display: "flex", alignItems: "center", minHeight: TAP_MIN, fontSize: 16, color: LOOK.colours.ink }} />}
          </div>
        </details>
      ) : null}
      {kind === "free" && nav !== undefined ? (
        <nav aria-label={FRAME_WORDS.navLabel} style={{ display: "flex", alignItems: "center", gap: 28, marginLeft: 16 }}>
          {nav.map((n) => (
            <LinkOrButton key={n.id} link={n} style={{ display: "inline-flex", alignItems: "center", minHeight: TAP_MIN, fontSize: 14, color: l.text }} />
          ))}
        </nav>
      ) : null}
      {kind === "public" && nav !== undefined ? (
        <nav aria-label={FRAME_WORDS.navLabel} style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {nav.map((n) => (
            <LinkOrButton
              key={n.id}
              link={n}
              current={n.id === open}
              style={{
                ...{ display: "inline-flex", alignItems: "center", minHeight: TAP_MIN, padding: "0 16px", fontSize: 14, color: l.text, borderRadius: 8 },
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
                  ...reset, display: "inline-flex", alignItems: "center", minHeight: TAP_MIN, padding: "0 16px", fontSize: 14,
                  color: isOpen ? "#FFFFFF" : l.quiet, fontWeight: isOpen ? 600 : 400, borderBottom: `3px solid ${isOpen ? LOOK.colours.underline : "transparent"}`,
                }}
              >
                {t.name}
              </button>
            );
          })}
        </nav>
      ) : null}
      <div data-bar-right="" style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 16, color: l.text }}>
        {right}
        {exportIt === undefined || onRecord !== true ? null : (
          <button type="button" data-free-export="" onClick={exportIt.onClick} disabled={exportIt.disabled === true} style={{ ...reset, display: "inline-flex", alignItems: "center", minHeight: TAP_MIN, padding: "0 16px", borderRadius: 8, border: `1px solid ${blue}`, color: blue, fontWeight: 600, fontSize: 14, opacity: exportIt.disabled === true ? 0.5 : 1 }}>
            {FREE_BAR_WORDS.export}
          </button>
        )}
        {signIn === undefined ? null : <span data-bar-sign-in=""><LinkOrButton link={{ id: "sign-in", label: FRAME_WORDS.signIn, ...signIn }} style={{ display: "inline-flex", alignItems: "center", minHeight: TAP_MIN, fontSize: 14, color: l.text }} /></span>}
        {save === undefined ? null : (
          <button
            type="button"
            data-save-and-sign-up=""
            onClick={save.onClick}
            disabled={save.disabled === true}
            style={{ ...reset, display: "inline-flex", alignItems: "center", minHeight: TAP_MIN, padding: "0 16px", borderRadius: 8, background: blue, color: "#FFFFFF", fontWeight: 600, fontSize: 14, opacity: save.disabled === true ? 0.5 : 1 }}
          >
            {onRecord === true ? FREE_BAR_WORDS.saveAndSignUp : FREE_BAR_WORDS.signUp}
          </button>
        )}
      </div>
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

/** ONE SECTION INSIDE A CARD (A 7.7): a small title, an optional action, and its content, with a line between sections. */
export interface CardSectionItem {
  id: string;
  title?: string;
  action?: ReactNode;
  children?: ReactNode;
}

export interface CenterFrameProps {
  /** The page's title (26 px, weight 600). */
  title: string;
  /** The one quiet line under it. */
  line?: string;
  /** The one white card's title. Null: no title row (a tool that carries its own title), unless there is an action. */
  cardTitle: string | null;
  /**
   * The card's one outlined action, at the right of its title row (Export, Save, See all). A tool that draws its own Save
   * and Export keeps them, and then this stays empty: never two Saves (rule 10).
   */
  action?: ReactNode;
  /** The card's content. */
  children?: ReactNode;
  /** The card's body has no padding of its own, for a tool drawn edge to edge (the map). */
  flush?: boolean;
  /** The card fills the height left on the screen, and its content fills the card (the map, B C10). */
  fill?: boolean;
  /** Sections inside the one card, after `children` (A 7.7: Manage's organization page). Each has a small title and its own action. */
  sections?: readonly CardSectionItem[];
  /** A notice above the card (`Notice`): saved, failed to carry, archived (A 7.8). */
  notice?: ReactNode;
}

/** One section inside a card. `CenterFrame` draws them from `sections`; a site may also put one in a card of its own. */
export function CardSection({ title, action, children, first = false }: Omit<CardSectionItem, "id"> & { first?: boolean }) {
  return (
    <section data-card-section="" aria-label={title} style={{ padding: "20px 24px", borderTop: first ? 0 : `1px solid ${line}` }}>
      {title === undefined && action === undefined ? null : (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 12 }}>
          {title === undefined ? <span /> : <h3 style={{ ...labelStyle, margin: 0, color: quiet }}>{title}</h3>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

/** THE NOTICE (A 7.8): one line above the card for a flash or a standing state. "ok" for saved, "fail" for failed to carry, "quiet" for archived. */
export function Notice({ tone = "quiet", children, onClose }: { tone?: "ok" | "fail" | "quiet"; children: ReactNode; onClose?: () => void }) {
  const edge = tone === "ok" ? "var(--state-approved, #1F9D6B)" : tone === "fail" ? "var(--state-warn, #D9534F)" : line;
  return (
    <div data-notice={tone} role={tone === "fail" ? "alert" : "status"} style={{ display: "flex", alignItems: "center", gap: 12, margin: "0 0 16px", padding: "10px 14px", fontSize: 14, color: ink, background: LOOK.colours.white, border: `1px solid ${edge}`, borderLeftWidth: 4, borderRadius: 8 }}>
      <span style={{ flex: 1 }}>{children}</span>
      {onClose === undefined ? null : (
        <button type="button" data-notice-close="" onClick={onClose} aria-label="Close" style={{ ...reset, minHeight: TAP_MIN, minWidth: TAP_MIN, textAlign: "center", color: quiet }}>
          ×
        </button>
      )}
    </div>
  );
}

/** THE CENTER'S FRAME: the page title, one quiet line, then one white card with a title row and one action (rule 3). */
export function CenterFrame({ title, line: quietLine, cardTitle, action, children, flush = false, fill = false, sections = [], notice }: CenterFrameProps) {
  const column: CSSProperties = fill ? { display: "flex", flexDirection: "column", minHeight: `calc(100vh - ${LOOK.barHeight}px - 48px)` } : {};
  return (
    <main data-center-frame="" {...(fill ? { "data-fill": "" } : {})} style={{ width: "100%", fontFamily: LOOK.fonts.sans, ...column }}>
      <h1 data-page-title="" style={{ margin: 0, fontSize: token("title", `${LOOK.titlePx}px`), fontWeight: LOOK.titleWeight, color: ink }}>{title}</h1>
      {quietLine === undefined ? null : <p data-page-line="" style={{ margin: "4px 0 16px", fontSize: 14, color: quiet }}>{quietLine}</p>}
      {notice === undefined ? null : <div data-frame-notice="">{notice}</div>}
      <section aria-label={cardTitle ?? title} data-card="" style={{ background: LOOK.colours.white, borderRadius: LOOK.cardRadius, boxShadow: LOOK.shadow, border: `1px solid ${line}`, overflow: fill ? "hidden" : undefined, ...(fill ? { flex: 1, display: "flex", flexDirection: "column" } : {}) }}>
        {cardTitle === null && action === undefined ? null : (
          <div data-card-title-row="" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "16px 24px", borderBottom: `1px solid ${line}` }}>
            {cardTitle === null ? <span /> : <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: ink }}>{cardTitle}</h2>}
            {action}
          </div>
        )}
        {children === undefined && sections.length > 0 ? null : <div data-card-body="" style={{ padding: flush ? 0 : 24, ...(fill ? { flex: 1, display: "flex", flexDirection: "column", minHeight: 0 } : {}) }}>{children}</div>}
        {sections.map((x, i) => (
          <CardSection key={x.id} first={i === 0 && children === undefined} {...(x.title === undefined ? {} : { title: x.title })} {...(x.action === undefined ? {} : { action: x.action })}>
            {x.children}
          </CardSection>
        ))}
      </section>
    </main>
  );
}

// ── One frame for every tool page (the console target of 12 Dec, change 4) ───────────────────────────────────────────

/**
 * THE TOOL PAGES, by the id the tool's package declares (`brings`), and the record (`RECORD_ITEM`): each page's title, its one quiet line
 * and its card's title. Core owns them, so no site writes a page title or a card of its own. The agents' names come from the crew list.
 */
const crewName = (id: string): string => CREW.find((s) => s.id === id)?.name ?? id;
/** The way back from an About page to a tool page, naming it: "Back to Map" (`backTo`, with the page's own title). */
export function backToPage(tool: keyof typeof TOOL_PAGE_WORDS): string {
  return backTo(TOOL_PAGE_WORDS[tool].title);
}

export const TOOL_PAGE_WORDS = {
  record: { title: "Project record", line: "The facts every agent reads.", card: "About the project" },
  "eligibility-check": { title: "Eligibility check", line: `${crewName("phoebe")} checks your project against each criterion as you talk.`, card: "Which funding pathways could count" },
  // "Map" on both sites, as the paid bar's tab names it (the walk of 15 Dec, waiting item 1).
  "basin-map": { title: "Map", line: `Drop a pin where the project is, and ${crewName("bridget")} find the basin.`, card: "Where the project is" },
  "carbon-calculator": { title: "Carbon credits calculator", line: `${crewName("calvin")}'s first estimate, starting from the project record.`, card: "Your estimate" },
  "water-benefits-calculator": { title: "Volumetric water benefits calculator", line: `${crewName("violet")}'s first estimate, starting from the project record.`, card: "Your estimate" },
} as const satisfies Record<string, { title: string; line: string; card: string }>;
export type ToolPageId = keyof typeof TOOL_PAGE_WORDS;
export const TOOL_PAGES = Object.keys(TOOL_PAGE_WORDS) as ToolPageId[];

/** True when an id names one of the tool pages core frames. */
export function isToolPage(id: string): id is ToolPageId {
  return (TOOL_PAGES as readonly string[]).includes(id);
}

export interface ToolPageProps {
  /** The tool's id, as its package declares it, or `"record"`. Its words are core's. */
  tool: ToolPageId;
  /** One outlined action at the right of the header (Export, Save, See all). Never two Saves (rule 10). */
  action?: ReactNode;
  /** The tool itself, from its package: the slot. */
  children?: ReactNode;
  /**
   * A title for the card in place of none, for a page whose card is the thing itself: the saved record's card is the project's name (picture 6).
   * Left out or null: no card title (the module frame of 29 Dec has none; the header carries the tool's name).
   */
  cardTitle?: string | null;
  /** A notice above the card (`Notice`). */
  notice?: ReactNode;
  /** One tab per tool, when the page has two (the frame's header). */
  tabs?: readonly FrameTab[];
  /** How many are answered, of how many (the frame's header). */
  progress?: { done: number; total: number };
  /** The tool has notes: the header shows the Show notes switch, and notes start hidden (`FrameNote`). */
  notes?: boolean;
  /** The bar under the tool: when the agent is done, and the button to the next one. */
  handOff?: FrameHandOff;
}

/**
 * ONE TOOL PAGE IN THE MODULE FRAME (the maintainer, 29 Dec 2026): the header (the tool's name, its tabs, how many are answered, the Show
 * notes switch, one action), the tool in one white card, and the hand-off bar. The site passes the tool's id and the tool; core writes the
 * title. An id core does not frame is an error.
 */
export function ToolPage({ tool, action, children, cardTitle, notice, tabs, progress, notes = false, handOff }: ToolPageProps) {
  if (!isToolPage(tool)) throw new Error(`ToolPage: "${String(tool)}" is not a tool page core frames.`);
  const [shown, setShown] = useState(false);
  const w = TOOL_PAGE_WORDS[tool];
  const fill = tool === "basin-map";
  const column: CSSProperties = fill ? { display: "flex", flexDirection: "column", minHeight: `calc(100vh - ${LOOK.barHeight}px - 48px)` } : {};
  const slot = notes ? <NotesProvider shown={shown}>{children}</NotesProvider> : children;
  return (
    <main data-tool-page={tool} data-center-frame="" {...(fill ? { "data-fill": "" } : {})} style={{ width: "100%", fontFamily: LOOK.fonts.sans, ...column }}>
      <div data-frame-head="" style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "8px 16px", marginBottom: 16 }}>
        <h1 data-page-title="" style={{ margin: 0, fontSize: token("title", `${LOOK.titlePx}px`), fontWeight: LOOK.titleWeight, color: ink }}>{w.title}</h1>
        {/* The tabs, the count and the switch move as one group: beside the title when they fit, all on the next line when not, so every
            tool's header wraps the same way (the builder's walk of 31 Dec, F4.67). */}
        <div data-frame-controls="" style={{ flex: "1 1 auto", display: "flex", alignItems: "center", flexWrap: "wrap", gap: "8px 16px" }}>
        {tabs === undefined || tabs.length < 2 ? null : <FrameTabs tabs={tabs} />}
        <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 16 }}>
          {progress === undefined ? null : <span data-frame-progress="" style={{ fontSize: 14, color: quiet }}>{MODULE_FRAME_WORDS.answered(progress.done, progress.total)}</span>}
          {notes ? <NotesSwitch shown={shown} onChange={setShown} /> : null}
          {action}
        </div>
        </div>
      </div>
      {notice === undefined ? null : <div data-frame-notice="">{notice}</div>}
      <section aria-label={cardTitle ?? w.title} data-card="" style={{ background: LOOK.colours.white, borderRadius: LOOK.cardRadius, boxShadow: LOOK.shadow, border: `1px solid ${line}`, overflow: fill ? "hidden" : undefined, ...(fill ? { flex: 1, display: "flex", flexDirection: "column" } : {}) }}>
        {cardTitle === undefined || cardTitle === null ? null : (
          <div data-card-title-row="" style={{ padding: "16px 24px", borderBottom: `1px solid ${line}` }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: ink }}>{cardTitle}</h2>
          </div>
        )}
        <div data-card-body="" style={{ padding: fill ? 0 : 24, ...(fill ? { flex: 1, display: "flex", flexDirection: "column", minHeight: 0 } : {}) }}>{slot}</div>
      </section>
      {handOff === undefined ? null : <HandOffBar handOff={handOff} />}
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
  /**
   * The right rail (`AgentPanel`), for any agent, the team lead included: he sits there beside the record form at both doors, and on the free
   * site he stays there once a project starts (`agentMap(...).teamLead`). Left out: no right column (open chat, where he is the hero).
   */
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

// ── The conversation: the carried hero chat, drawn once ─────────────────────────────────────────────────────────────

/**
 * THE CONVERSATION a site feeds the chat (the hook that holds it is `useConversation`): turns, the draft, pending, an error, the
 * reply so far, send and retry. Core draws what it returns and writes none of the agent's words.
 */
export type { Conversation } from "./heroChat/useConversation.js";
export { useConversation } from "./heroChat/useConversation.js";
export type { AgentHost, AgentTurn, Ask, AskMeta, Citation, Evidence, LineCitation, SplitCitation, Turn, TurnButton } from "./heroChat/evidence.js";
export type { FeedbackPick, HostSlots } from "./heroChat/hostSlots.js";

/** The one class every drawn chat sits inside: the stylesheet `@waterbots/core/heroChat.css` is written against it. */
const CHAT_CLASS = "wb-hero-chat";

/**
 * THE HAND-OFF BUTTON OUTSIDE A CHAT TURN (the walk of 15 Dec, waiting item 3): the same button a turn carries, in the next agent's colour, with
 * the agent's face before core's words. Draw it under the record form, at the foot of the team lead's chat, or anywhere a turn is not, from
 * `handOffFor` or `readyLine`. The site gives the agent's portrait (it holds the pictures) and what the tap does (open `handOff.place`).
 */
export function HandOffPart({ handOff, portrait, onOpen }: { handOff: HandOff; portrait: string; onOpen: () => void }) {
  const colour = agentColour(handOff.agent)?.hex ?? LOOK.colours.blue;
  const name = CREW.find((c) => c.id === handOff.agent)?.name ?? handOff.agent;
  return (
    <div className={CHAT_CLASS} data-handoff-part={handOff.agent} style={{ "--wb-handoff-part": colour } as CSSProperties}>
      <HandOffButton button={{ label: handOff.label, handoff: { token: "--wb-handoff-part", portrait, name }, go: onOpen }} />
    </div>
  );
}

// ── The agent panel (the right rail) ────────────────────────────────────────────────────────────────────────────────

/** The panel's inputs. **Together:** the agent's `host` and its `chat` (the conversation), and `composerId`, unique on the page. */
export interface AgentPanelProps {
  host: AgentHost;
  chat: Conversation;
  /** Unique per mounted chat, so two on one page keep valid label ids. */
  composerId: string;
  /** Who is about to speak here first, writing a hand-off line; the typing box waits for them. */
  waitingFor?: AgentHost;
  /** The way to the agent's other tabs: shows "About [name]" beside the name. Left out: no link. */
  onAbout?: () => void;
  /** What happens when a person picks a faint thumb under an answer (or takes the pick back). Core draws the thumbs; left out, none are drawn. */
  onFeedback?: HostSlots["onFeedback"];
  /** Called when a person opens a citation's pop-up, so the host can fetch the passage or the plain English. Left out: nothing is called. */
  onCitationOpen?: HostSlots["onCitationOpen"];
}

/**
 * THE AGENT PANEL, for the right rail: the same chat as the team lead's, as the open site draws it: the agent's face and name once
 * in the header, then the conversation's messages the rail's full width, the typing box at the bottom and the beta line under it.
 * It fills the rail, and the rail grows on a wide screen, so a message uses the rail's full width.
 */
export function AgentPanel({ host, chat, composerId, waitingFor, onAbout, onFeedback, onCitationOpen }: AgentPanelProps) {
  return (
    <ScreenMore.Provider value={onAbout ?? null}>
      <HostSlotsContext.Provider value={{ ...(onFeedback === undefined ? {} : { onFeedback }), ...(onCitationOpen === undefined ? {} : { onCitationOpen }) }}>
      {/* The panel never grows past its box, so its head is never pushed under the bar (the walk of 14 Dec, waiting item 12). */}
      <section data-agent-panel="" aria-label={host.name} className={CHAT_CLASS} style={{ display: "flex", flexDirection: "column", height: "100%", maxHeight: "100%", minHeight: 0, overflow: "hidden", background: LOOK.colours.white, fontFamily: LOOK.fonts.sans }}>
        <ScreenChat host={host} chat={chat} composerId={composerId} {...(waitingFor === undefined ? {} : { waitingFor })} />
      </section>
      </HostSlotsContext.Provider>
    </ScreenMore.Provider>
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
          ...reset, display: "flex", alignItems: "center", gap: 10, width: "100%", boxSizing: "border-box", padding: "10px 12px", background: LOOK.colours.white,
          border: `1px solid ${line}`, borderRadius: 10, fontFamily: LOOK.fonts.sans,
        }}
      >
        <AgentTile colour={colour} picture={picture} size={24} />
        <span style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0, flex: 1 }}>
          <span style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", columnGap: 8 }}>
            <span data-dispatch-from="" style={{ fontSize: 14, fontWeight: 600, color: ink }}>{name}</span>
            <span data-dispatch-project="" style={{ fontSize: 14, color: quiet }}>{project}</span>
          </span>
          <span data-dispatch-message="" style={{ fontSize: 14, lineHeight: 1.45, color: ink, overflowWrap: "anywhere" }}>{message}</span>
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
    <ul data-dispatches="" style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8, width: "100%" }}>
      {shown.map((d, i) => <Dispatch key={d.id ?? i} {...d} />)}
    </ul>
  );
}

// ── The team lead's hero chat ───────────────────────────────────────────────────────────────────────────────────────

/**
 * The hero chat's inputs. **Together:** the team lead's `host` and the `chat` (the conversation: his first message is the model's, and
 * core writes none of it), `composerId`, and the `dispatches` that follow his note about them. There is no slot for a bar, a
 * banner or a count above his greeting, and no site builds its own chat for him.
 */
export interface HeroChatProps {
  host: AgentHost;
  chat: Conversation;
  /** Unique per mounted chat, so two on one page keep valid label ids. */
  composerId: string;
  /** Who is about to speak here first, writing a hand-off line; the typing box waits for them. */
  waitingFor?: AgentHost;
  /** The dispatches, filed under his note about them. The frame drops a repeat. Left out or empty: no note and none. */
  dispatches?: readonly DispatchItem[];
  /** A row the host supplies under the typing box (the lobby’s own buttons). The console passes nothing. */
  underBox?: ReactNode;
  /** The words of his note about the dispatches. Default `FRAME_WORDS.dispatchesNote`. */
  dispatchesNote?: string;
  /** The way to his other tabs: shows "About [name]" beside the name. Left out: no link. */
  onAbout?: () => void;
  /** What happens when a person picks a faint thumb under an answer (or takes the pick back). Core draws the thumbs; left out, none are drawn. */
  onFeedback?: HostSlots["onFeedback"];
  /** Called when a person opens a citation's pop-up, so the host can fetch the passage or the plain English. Left out: nothing is called. */
  onCitationOpen?: HostSlots["onCitationOpen"];
  /**
   * "Pick up where I left off" under his newest message (the walk of 15 Dec, finding 7): what it does. Core draws the chip with its words, and
   * works out where it goes (`pickUp(record, map)`); the site opens that page. Left out: no chip.
   */
  pickUp?: { onClick: () => void } | null;
  /** A notice over the chat (`Notice`), such as a message after sign-in. The site passes it; core draws it, the same on both sites. */
  notice?: ReactNode;
}

/**
 * THE TEAM LEAD'S HERO CHAT (rulings section 12), the one both sites use as it is, and the same one on the front page and the
 * free screening: the open site's own chat, carried whole (`heroChat/`): his face and name once in the header, his first message
 * as his own, the bubbles, the answer chips, the thinking line, the typing box and the beta line under it. His note about the
 * dispatches comes right under his first message, in the same format, and the dispatches are filed under that note. It draws
 * inside the center's one measure; it sets no width of its own.
 */
export function HeroChat({ host, chat, composerId, waitingFor, dispatches, dispatchesNote = FRAME_WORDS.dispatchesNote, onAbout, underBox, onFeedback, onCitationOpen, pickUp, notice }: HeroChatProps) {
  const chip =
    pickUp === undefined || pickUp === null ? undefined : (
      <button type="button" data-pick-up="" onClick={pickUp.onClick} className="wb-chip" style={{ ...reset, display: "inline-flex", alignItems: "center", padding: "0 12px", margin: "0 0 10px 32px", borderRadius: 8, border: `1px solid ${line}`, background: LOOK.colours.white, color: LOOK.colours.ink, fontSize: 14 }}>
        {TEAM_LEAD_WORDS.pickUp}
      </button>
    );
  const shown = dispatches === undefined ? [] : dedupeDispatches(dispatches);
  const filed = shown.length === 0 ? undefined : (
    <>
      <HostBubble host={host} turn={{ role: "agent", text: dispatchesNote, evidence: [] }} />
      <div data-dispatches-row="" style={{ margin: "0 0 10px 32px", maxWidth: "82%" }}>
        <DispatchList items={shown} />
      </div>
    </>
  );
  return (
    <ScreenMore.Provider value={onAbout ?? null}>
      <HostSlotsContext.Provider value={{ ...(onFeedback === undefined ? {} : { onFeedback }), ...(onCitationOpen === undefined ? {} : { onCitationOpen }) }}>
      {/* The chat scrolls in its own space (the walk of 15 Dec, finding 2): the section never grows past its box, and only the messages scroll.
          The site gives the box its height (the center's own). */}
      <section data-hero="" aria-label={host.name} className={CHAT_CLASS} style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", maxHeight: "100%", minHeight: 0, overflow: "hidden", fontFamily: LOOK.fonts.sans }}>
        {notice === undefined || notice === null ? null : <div data-hero-notice="" style={{ width: "100%", maxWidth: SCREEN_COLUMN, margin: "16px auto 0", padding: "0 16px", boxSizing: "border-box" }}>{notice}</div>}
        <ScreenChat host={host} chat={chat} composerId={composerId} teamLead {...(waitingFor === undefined ? {} : { waitingFor })} {...(filed === undefined ? {} : { afterFirst: filed })} {...(chip === undefined ? {} : { afterLast: chip })} {...(underBox === undefined ? {} : { underBox })} />
      </section>
      </HostSlotsContext.Provider>
    </ScreenMore.Provider>
  );
}
