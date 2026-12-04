// Package entry: `@waterbots/violet`. Violet, the volumetric water benefits agent, and the VWBA 2.0 D-n methods she
// hosts.
// Each D-n method has its own folder under `src/`. D-3, Volume Provided, is the first.
export const moduleName = "violet" as const;
// Its card for the Agent Commons (family 4): its own version and the places it works.
export { AGENT_CARD, VERSION } from "./card.js";
// What it brings to the console's rails (the new look, rule 9).
export { VIOLET_BRINGS } from "./brings.js";
/** Violet's colour, Orchid (ruling 2026-10-31). */
export const VIOLET_COLOUR = "#A457D4" as const;
/** The D-n methods Violet hosts. More join as they are built. */
export const D_METHODS = ["D-3"] as const;

export * from "./engine.js";
export * from "./doors.js";
export * from "./record.js";
export * from "./exportNotes.js";
export * from "./ranges.js";
export * from "./supply.js";
export * from "./agent/chat.js";
// Her own words and number style (no React).
export { D3_OPTION_WORDS, D3_VIEW_WORDS, d3Shown } from "./screen/words.js";
// Her chat reads the one calculator run (the maintainer, 29 Nov): the tools take no value the model typed.
export { D3_FACTS_RUN_TOOL, READ_D3_RUN_TOOL, VIOLET_TOOLS, computeD3Tool, d3Run, d3Sources, inputFromGiven, parseD3Input, readD3Run, recordD3Run, violetFactsTool, violetRecordTools, violetRunTools, violetToolsFor, type D3Run } from "./agent/tools.js";
