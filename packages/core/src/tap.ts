/**
 * THE TAP SIZE (shared console page, family 4, rules 8 and 20): everything a visitor taps is at least 44 by 44 pixels,
 * at every width. The same number is the `--wb-tap` token in `base.css` and in the report stylesheet, which the screens' own
 * stylesheets carry. A screen's rows, buttons, chips, boxes and tabs use it.
 */
export const TAP_MIN_PX = 36;

/** On a phone the tap size is larger: fingers need it (the maintainer, 30 Dec 2026, the standard: 36 on a computer, 44 on a phone). `base.css` sets it under `PHONE_WIDTH_PX`. */
export const TAP_PHONE_PX = 44;

/** The CSS for it, with the number as the fallback when no token is set. */
export const TAP_MIN = `var(--wb-tap, ${TAP_MIN_PX}px)`;

/**
 * THE TWO WIDTHS the console's rules turn on (shared console page, family 4, rule 19 and the second pass's O2), named
 * once beside the tap size so both sites read the same numbers. Under `PHONE_WIDTH_PX` is the phone layout. From
 * `THREE_COLUMNS_PX` up the page has three columns: the journey, the work and the agent. The same numbers are the
 * `--wb-width-phone` and `--wb-width-columns` tokens in `base.css` (a media query cannot read a token, so a stylesheet
 * writes the number; a test keeps them the same). `SMALL_SCREEN_PX` in `print.ts` is the first of them.
 */
export const PHONE_WIDTH_PX = 600;
export const THREE_COLUMNS_PX = 1280;
