/**
 * THE AGENTS' COLOURS: one list, read by every screen core ships and by both sites (shared console page, family 4,
 * rule 7). Each agent has one name, one role word and one colour, the same everywhere.
 *
 * Calvin is Reef and Violet is Orchid (the maintainer). Wellington is Tide, Phoebe is Anemone and Bridget is Surf
 * (the maintainer, 28 Nov), as both sites give them today. Where an agent's name is set:
 * - Wellington's and Phoebe's names are set in their colour (Tide is 5.19:1 on white, Anemone 5.40:1).
 * - Bridget's Surf is 2.04:1 on white and fails the contrast test as text, so it draws only her ring, keyline and wash,
 *   and her name is set in the ink colour.
 * - Phoebe's portrait has a second colour, Anemone Light, for its antenna only. It is never text (3.47:1).
 * - Calvin's and Violet's names are not ruled here.
 *
 * A screen sets `--agent` from this list on its own root (`agentStyle`), so the colour is right on both sites, with or
 * without `@waterbots/core/base.css`.
 */
import type { AgentId } from "./record.js";

export interface AgentColour {
  /** The colour's name, as the maintainer named it. */
  name: string;
  /** Its value, as a six-digit hex colour. */
  hex: `#${string}`;
  /** Where the agent's name is set: in this colour, or in the ink colour because this one fails the contrast test as text. */
  nameIn?: "colour" | "ink";
  /** A second colour with one use only, never text: Phoebe's portrait antenna. */
  accent?: { name: string; hex: `#${string}`; use: string };
}

export const AGENT_COLOURS: Readonly<Record<AgentId, AgentColour | null>> = {
  wellington: { name: "Tide", hex: "#2B5BFF", nameIn: "colour" },
  phoebe: { name: "Anemone", hex: "#A04E7E", nameIn: "colour", accent: { name: "Anemone Light", hex: "#C36E9F", use: "her portrait's antenna only" } },
  bridget: { name: "Surf", hex: "#14C8D9", nameIn: "ink" },
  calvin: { name: "Reef", hex: "#0E8A94" },
  violet: { name: "Orchid", hex: "#A457D4" },
};

/** The agent's colour, or null while the maintainer has not ruled it (the site's current colour stands). */
export function agentColour(id: AgentId): AgentColour | null {
  return AGENT_COLOURS[id];
}

/**
 * The style that sets `--agent` to the agent's colour, for the root of that agent's screen. Empty while the colour is
 * not ruled, so the site's own `--agent` stands. A React screen passes it as its root's `style`.
 */
export function agentStyle(id: AgentId): Readonly<Record<string, string>> {
  const c = AGENT_COLOURS[id];
  return c === null ? {} : { "--agent": c.hex };
}

// ── The new look's pieces of colour (rule 5): the tile, the line, the bubble ────────────────────────────────────────

/**
 * An agent's SOFT TINT: the colour at a low strength over white. It sits behind the agent's picture (the tile) and fills
 * the agent's chat bubbles. A tint is drawn by the browser (`color-mix`), so no site types its own. The person's own
 * bubbles are not tinted: they are bright blue with white words (`PERSON_BUBBLE`).
 */
export function agentTint(hex: string, strength: number = 12): string {
  return `color-mix(in oklab, ${hex} ${strength}%, #ffffff)`;
}

/** The person's own chat bubble (rule 5): bright blue with white words. */
export const PERSON_BUBBLE = { background: "#2B5BFF", color: "#FFFFFF" } as const;

/**
 * The Library's keeper is plum, #5848A8, from the brand design system (the maintainer, 3 Dec, new look section 11). He is the
 * registrar and the librarian, he sits in the right rail beside every Library document whichever package brought it, and
 * he is not built: core ships no chat for him. `KEEPER_LOOK` (`ConsoleFrame`) gives `AgentHead` his name, role and colour.
 */
export const KEEPER_COLOUR: AgentColour = { name: "Plum", hex: "#5848A8", nameIn: "colour" };
