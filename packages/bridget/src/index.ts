/**
 * @waterbots/bridget: Bridget, who looks after the basin map. Her instructions, the shape of her answer, the checks on it,
 * the checks on the pin, and reading GPS numbers. Her map is her tool under Partners (`BRIDGET_BRINGS`); the map screen and its data stay with each site. The call to the model,
 * its key, the daily limits, the buttons, the map screen and saving stay with each site.
 */
export const moduleName = "bridget" as const;
// Her card for the Agent Commons (family 4): her own version and the places she works.
export { AGENT_CARD, VERSION } from "./card.js";

export { BRIDGET_BRINGS } from "./brings.js";
export * from "./answer.js";
export * from "./gps.js";
export * from "./instructions.js";
export * from "./pin.js";
export * from "./place.js";
export * from "./turn.js";
