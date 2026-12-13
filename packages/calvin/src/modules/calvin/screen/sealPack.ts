import { sealPack } from "@waterbots/core/sealPack";
import type { SealPack } from "@waterbots/core/seal";
import { CALCULATOR_NAMES } from "@waterbots/core/consoleWords";
import type { CalcState } from "./state";

/**
 * CALVIN'S SEAL PACK (B C8): his inputs as the person set them, as short texts, for the free site's seal. Complete once the four project facts
 * he needs are given (the method, the country, people or households, and how many). The site gets his inputs from `onInputsChange`.
 */
export function calvinPack(inputs: CalcState): SealPack {
  const complete = inputs.method !== null && inputs.countryIso !== null && inputs.populationMode !== null && inputs.populationCount !== null;
  return sealPack("calvin", CALCULATOR_NAMES.calvin, inputs as unknown as Record<string, unknown>, { complete, leaveOut: ["slidersTyped"] });
}
