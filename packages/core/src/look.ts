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
  barHeight: 56,
  /** The left rail's width (rule 3). */
  leftRail: 248,
  /**
   * ONE WIDTH RULE (the maintainer, 4 Dec; rulings section 12). The frame gives the three columns their widths, and no page or
   * site sets its own. The left rail is fixed. The right rail, where an agent belongs, is `rightRailMin` on a screen
   * `widthFrom` wide or less, grows in a straight line to `rightRailMax` at `widthTo`, and stays there. The center is what is
   * left, and its content has one measure, `measure`, for every page, centred in the center.
   */
  rightRailMin: 380,
  rightRailMax: 420,
  widthFrom: 1440,
  widthTo: 2560,
  measure: 880,
  /** The page's corner radius for the one white card (rule 3). */
  cardRadius: 12,
  /** The small spaced labels (DM Mono, capitals) are this many pixels (rule 6, as ruled 12 on 3 Dec). The one exception to the 14 px rule: every other word is 14 or more. */
  labelPx: 11,
  /** The page title's size and weight (rule 3). */
  titlePx: 24,
  titleWeight: 600,
  /**
   * THE STANDARD (the maintainer, 30 Dec 2026, the "Professional, the same on every screen" boards, from GitHub Primer, Atlassian, GitLab
   * and Material 3): 14 px for the interface (labels, buttons, the rail, boxes), 16 px for reading (chat, notes), 12 px at the smallest,
   * 16 px card titles, 20 px sections, a 24 px page title (22 on a phone). Every size on every screen is one of these.
   */
  type: { small: 12, ui: 14, read: 16, card: 16, section: 20, title: 24 },
  colours: {
    /** The one accent: links, the open item and main buttons (rule 6), and the free screening's bar (rule 1). */
    blue: "#2B5BFF",
    /** The signed-in bar (rule 1). */
    navy: "#0F1B3D",
    /** The open tab's thin underline on the navy bar (rule 1). */
    underline: "#9DB6FF",
    /** The left rail (rule 3). */
    rail: "#FBFBFE",
    /** The center's background: the faded blue of the approved pictures (the console target of 12 Dec, change 4). Every page sits on it, with white cards. */
    page: "#F3F6FC",
    /** The desk a document or a report lies on, a shade darker than the page (the console target of 12 Dec, change 8). */
    desk: "#EEF0F5",
    /** The dark blue of a document's header and headings (the console target of 12 Dec, change 8). A document has no blue band. */
    documentInk: "#1F2E6B",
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

/** The right rail's width on a screen `viewport` pixels wide: the number the CSS in `rightRailWidth` works out. */
export function rightRailPx(viewport: number): number {
  const { rightRailMin: lo, rightRailMax: hi, widthFrom, widthTo } = LOOK;
  return Math.round(Math.min(hi, Math.max(lo, lo + ((viewport - widthFrom) * (hi - lo)) / (widthTo - widthFrom))));
}

/** The same rule as a CSS length, for the `--wb-right-rail` token: it follows the screen's width with no script. */
export const rightRailWidth = `clamp(${LOOK.rightRailMin}px, calc(${LOOK.rightRailMin}px + (100vw - ${LOOK.widthFrom}px) * ${((LOOK.rightRailMax - LOOK.rightRailMin) / (LOOK.widthTo - LOOK.widthFrom)).toFixed(5)}), ${LOOK.rightRailMax}px)`;

/** What the center is on a screen `viewport` wide with a left rail and a right rail: its column, and the measure its content takes. */
export function centerPx(viewport: number): { column: number; content: number } {
  const column = viewport - LOOK.leftRail - rightRailPx(viewport);
  return { column, content: Math.min(column, LOOK.measure) };
}
