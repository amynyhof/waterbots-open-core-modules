"use client";

import type { CSSProperties, ReactNode } from "react";
import { KEEPER_COLOUR, agentColour, agentTint } from "./agentColours.js";
import { safeHref } from "./links.js";
import { BETA_NOTE, FRAME_WORDS } from "./consoleWords.js";
import { CREW } from "./crew.js";
import { PROJECT_TABS, type ProjectTab } from "./journey.js";
import { LOOK, labelStyle, token } from "./look.js";
import type { AgentId } from "./record.js";
import { TAP_MIN } from "./tap.js";

/**
 * THE CONSOLE'S SHARED FRAME, drawn once for both sites (the new look of 3 Dec, rules 1, 3, 5 and 8): the top bar in its
 * three kinds, the agent's tile and slim head, the center's frame, the team lead's hero and the dispatch chip. They take the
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
 * THE LIBRARY'S KEEPER, as `AgentHead`, `HeroFrame` and `DispatchChip` take him (`look={KEEPER_LOOK}`): the registrar and the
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
    <main data-center-frame="" style={{ boxSizing: "border-box", flex: 1, minWidth: 0, padding: "24px 32px", background: token("page", LOOK.colours.page), fontFamily: LOOK.fonts.sans }}>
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

// ── The team lead's hero, and the dispatch chip (rule 8) ────────────────────────────────────────────────────────────

/**
 * The chip's inputs. **Together:** the agent it comes from (`agent` or `look`, see `AgentChoice`) and its `picture`; then
 * `project`, `sentence` and `onOpen` (all three needed); `openLabel` is optional.
 */
export type DispatchChipProps = AgentChoice & {
  picture?: ReactNode;
  /** The project it is about, by name. */
  project: string;
  /** One sentence. The site's real dispatch; core ships no sample chip. */
  sentence: string;
  /** Opens the project at the right spot. */
  onOpen: () => void;
  /** The place to open's words. Default "Open". */
  openLabel?: string;
};

/**
 * THE DISPATCH CHIP: the face and color of the agent it comes from, the project's name, one sentence, and a place to open
 * (rule 8). A chip exists only for a real thing from a real, installed agent: the site makes a chip for each real
 * dispatch and none for an agent that is not built.
 */
export function DispatchChip({ agent, look, picture, project, sentence, onOpen, openLabel = FRAME_WORDS.open }: DispatchChipProps) {
  const { name, colour } = resolveAgent("DispatchChip", { agent, look });
  // One control, not two: the whole chip is the button, so a click anywhere opens the item, and a keyboard or a screen reader
  // finds one control. "Open" is a word inside it, kept for the eye.
  return (
    <li data-chip="" data-agent={agent ?? ""} style={{ listStyle: "none", display: "inline-flex", maxWidth: 380 }}>
      <button
        type="button"
        data-chip-button=""
        onClick={onOpen}
        style={{
          ...reset, display: "inline-flex", alignItems: "center", gap: 10, minHeight: TAP_MIN, padding: "6px 14px 6px 8px", background: LOOK.colours.white,
          border: `1px solid ${line}`, borderRadius: 999, boxShadow: LOOK.shadow, fontFamily: LOOK.fonts.sans,
        }}
      >
        <AgentTile colour={colour} picture={picture} size={28} />
        <span style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
          <span data-chip-project="" style={{ fontSize: 14, fontWeight: 600, color: ink }}>{project}</span>
          <span data-chip-sentence="" style={{ fontSize: 14, color: quiet }}>{sentence}</span>
        </span>
        <span data-chip-from="" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>{name}</span>
        <span data-chip-open="" style={{ fontSize: 14, color: blue, fontWeight: 500, whiteSpace: "nowrap" }}>
          {openLabel} <span aria-hidden="true">›</span>
        </span>
      </button>
    </li>
  );
}

/**
 * THE BETA NOTE: the one short grey line under a typing box, centred under it (the walk of 4 Dec). Core draws it under the
 * hero's typing box; a site puts it under the right rail's typing box too, so it is centred the same everywhere.
 */
export function BetaNote() {
  return <p data-beta-note="" style={{ margin: "8px 0 0", fontSize: 14, color: quiet, textAlign: "center" }}>{BETA_NOTE}</p>;
}

/**
 * The hero's inputs. **Together:** the agent who is the hero (`agent` or `look`, see `AgentChoice`; the team lead) and his
 * `picture`; then `welcome` (needed, in his own words), `chips` (the row of `DispatchChip`s) and `typing` (the site's input; with
 * it the beta note shows under it). Leave `chips` and `typing` out where there are none.
 */
export type HeroFrameProps = AgentChoice & {
  picture?: ReactNode;
  /** His welcome, in his own words. The site passes what he said; core writes none. */
  welcome: ReactNode;
  /** The row of chips: `DispatchChip`s the site made from real dispatches. Left out: no row. */
  chips?: ReactNode;
  /** The optional typing box (the site's own input). With it, the beta note shows under it. Left out on Home. */
  typing?: ReactNode;
};

/**
 * THE HERO FRAME (rule 8): when the team lead is the agent, he is drawn in the center and the screen has no right rail.
 * Top to bottom: his tile and welcome, then the row of chips, then the typing box, which sits at the bottom centre of the
 * screen with the beta note centred under it (the walk of 4 Dec).
 */
export function HeroFrame({ agent, look, picture, welcome, chips, typing }: HeroFrameProps) {
  const { name, role, colour } = resolveAgent("HeroFrame", { agent, look });
  return (
    <main data-hero="" style={{ boxSizing: "border-box", flex: 1, minWidth: 0, minHeight: "100%", display: "flex", flexDirection: "column", padding: "32px 40px 0", background: token("page", LOOK.colours.page), fontFamily: LOOK.fonts.sans }}>
      <div style={{ maxWidth: 760, width: "100%", margin: "0 auto", flex: 1 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <AgentTile colour={colour} picture={picture} size={56} />
          <span style={{ display: "flex", flexDirection: "column" }}>
            <span data-agent-name="" style={{ fontSize: 18, fontWeight: 600, color: ink }}>{name}</span>
            <span data-agent-role="" style={{ fontSize: 14, color: quiet }}>{role}</span>
          </span>
        </div>
        <div data-welcome="" style={{ margin: "16px 0", padding: "18px 22px", fontSize: 18, lineHeight: 1.5, color: ink, background: agentTint(colour), borderRadius: 14 }}>{welcome}</div>
        {chips === undefined ? null : <ul data-chips="" style={{ display: "flex", flexWrap: "wrap", gap: 10, margin: "0 0 20px", padding: 0 }}>{chips}</ul>}
      </div>
      {typing === undefined ? null : (
        <div data-typing="" style={{ position: "sticky", bottom: 0, maxWidth: 760, width: "100%", margin: "0 auto", padding: "12px 0 16px", background: token("page", LOOK.colours.page) }}>
          {typing}
          <BetaNote />
        </div>
      )}
    </main>
  );
}
