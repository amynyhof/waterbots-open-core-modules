// HER OWN WORDS FOR HER OPTIONS, HER VIEWS AND HER NUMBERS, in one place her screen and her report part both read, and
// exported so no site holds a package's own words (family 4, the open site's export of 30 Nov). No React.

import type { D3Option, D3View } from "../d3/types.js";

/** How the volume is worked out, as her screen and her report say it. */
export const D3_OPTION_WORDS: Record<D3Option, string> = {
  metered: "From meter readings",
  capacity: "From what the system can supply (motor pumps, treatment plants)",
  beneficiaries: "From the people served (handpumps, household systems)",
};

/** Her two views, as her screen and her report say them. */
export const D3_VIEW_WORDS: Record<D3View, string> = { "ex-ante": "Before the project runs", "ex-post": "After the project runs" };

/** Shows a number the engine returned, in her number style. Display only. A missing value is blank, with no label (0.5.1). */
export function d3Shown(v: number | string | null): string {
  if (v === null) return "";
  if (typeof v === "string") return v === "full" ? "full access" : v === "limited" ? "limited access" : v;
  return v.toLocaleString("en", { maximumFractionDigits: 2 });
}
