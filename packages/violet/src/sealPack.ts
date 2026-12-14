import { sealPack } from "@waterbots/core/sealPack";
import type { SealPack } from "@waterbots/core/seal";
import { CALCULATOR_NAMES } from "@waterbots/core/consoleWords";
import type { D3Input } from "./d3/types.js";

/**
 * VIOLET'S SEAL PACK (B C8): her inputs as the person set them, as short texts, for the free site's seal. Complete once the count served is
 * given. The site gets her inputs from her screen's `onChange`.
 */
export function violetPack(input: D3Input): SealPack {
  return sealPack("violet", CALCULATOR_NAMES.violet, input as unknown as Record<string, unknown>, { complete: input.population?.served !== undefined });
}

/** What her pack gives back: her own inputs, and the names of those carried from the screening. */
export interface VioletCarried {
  input: Partial<D3Input>;
  /** The inputs the pack filled in, by name ("option", "daysOfAccessPerYear"), so the site can say they came from the screening. */
  carried: string[];
}

const OPTIONS: readonly D3Input["option"][] = ["metered", "capacity", "beneficiaries"];
const NUMBERS = ["meteredM3PerYear", "flowM3PerHour", "operatingHoursPerYear", "daysOfAccessPerYear", "withoutProjectM3PerYear"] as const;

/**
 * HER PACK, READ BACK INTO HER INPUTS (round 3, item 8): the one call that turns her own seal pack into her own inputs, so a site opens her
 * calculator with them filled in (`useD3State`'s or `D3Screen`'s `carried`). Only inputs cross, never a figure: the pack holds none. The people
 * served and the access level are facts on the record, which crosses whole, so they are not read from the pack; the water before the project
 * is read only for a site that passes no record. A text that is not a value she takes is left out. The view is the site's.
 */
export function violetPackInputs(pack: SealPack | null | undefined): VioletCarried {
  const input: Partial<D3Input> = {};
  const carried: string[] = [];
  if (pack === null || pack === undefined || pack.key !== "violet") return { input, carried };
  const a = pack.answers;
  const number = (v: string | undefined): number | undefined => {
    if (v === undefined || v.trim() === "") return undefined;
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? n : undefined;
  };
  const option = OPTIONS.find((o) => o === a.option);
  if (option !== undefined) {
    input.option = option;
    carried.push("option");
  }
  for (const k of NUMBERS) {
    const n = number(a[k]);
    if (n !== undefined) {
      input[k] = n;
      carried.push(k);
    }
  }
  const litres = number(a["litresPerPersonPerDay.value"]);
  const source = a["litresPerPersonPerDay.source"]?.trim();
  if (litres !== undefined && source !== undefined && source !== "") {
    input.litresPerPersonPerDay = { value: litres, source };
    carried.push("litresPerPersonPerDay");
  }
  return { input, carried };
}
