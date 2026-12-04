/**
 * THE NEW LOOK'S NUMBERS AND COLOURS, one copy (the new look of 3 Dec, rules 1 to 6). The shared top bar, the left rail,
 * the agent head and the center frame read it, and both sites may read it for their own pieces, so no number is typed
 * twice. The sizes and colours are the maintainer's rules; the few the rules do not give (the thin lines, the soft shadow,
 * the pale text) are the coach's, noted beside them.
 *
 * The values are the defaults of CSS variables (`--wb-*`), so a site can set its own tokens and nothing here needs a rebuild.
 */
export const LOOK = {
  /** The top bar is this tall, in pixels, on every screen (rule 1). */
  barHeight: 66,
  /** The left rail's width (rule 3). */
  leftRail: 316,
  /** The right rail's width, where an agent belongs (rule 3). */
  rightRail: 352,
  /** The page's corner radius for the one white card (rule 3). */
  cardRadius: 14,
  /** The small spaced labels (DM Mono, capitals) are this many pixels (rule 6, as ruled 12 on 3 Dec). The one exception to the 14 px rule: every other word is 14 or more. */
  labelPx: 12,
  /** The page title's size and weight (rule 3). */
  titlePx: 26,
  titleWeight: 600,
  colours: {
    /** The one accent: links, the open item and main buttons (rule 6), and the free screening's bar (rule 1). */
    blue: "#2B5BFF",
    /** The signed-in bar (rule 1). */
    navy: "#0F1B3D",
    /** The open tab's thin underline on the navy bar (rule 1). */
    underline: "#9DB6FF",
    /** The left rail (rule 3). */
    rail: "#FBFBFE",
    /** The center's background (rule 3). */
    page: "#F5F4FA",
    white: "#FFFFFF",
    /** The coach's: the thin lines on the rail's edge, the card's title row and the bar's under-edge. */
    line: "#E6E7F0",
    /** The coach's: the body ink, and the quiet ink (4.5:1 on the rail) for a later phase and a note. */
    ink: "#14212B",
    quiet: "#5E6B86",
    pale: "#657280",
  },
  fonts: {
    sans: 'var(--font-sans, "DM Sans", system-ui, sans-serif)',
    mono: 'var(--font-mono, "DM Mono", ui-monospace, monospace)',
  },
  /** The coach's: the card's soft shadow. */
  shadow: "0 1px 2px rgba(15, 27, 61, 0.05), 0 4px 16px rgba(15, 27, 61, 0.04)",
} as const;

/** A CSS variable `--wb-<name>`, with this look's value as its default. `base.css` sets every one of them. */
export const token = (name: string, fallback: string): string => `var(${"--wb-" + name}, ${fallback})`;

/** The small spaced label's style (DM Mono, 12 px, wide spacing, capitals; rule 6). */
export const labelStyle = {
  fontFamily: LOOK.fonts.mono, fontSize: LOOK.labelPx, letterSpacing: "0.14em", textTransform: "uppercase", fontWeight: 500,
} as const;
