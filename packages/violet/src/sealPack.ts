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
