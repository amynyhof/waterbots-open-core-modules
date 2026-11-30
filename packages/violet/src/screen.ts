// The screen entry: `@waterbots/violet/screen`. Needs React. A site mounts Violet's D-3 screen from here.
export { default as D3Screen, followRecord, missingPopulationFacts, recordPopulation, seedD3Input, type D3ScreenProps } from "./screen/D3Screen.js";
export { SCREEN_WORDS } from "./screen/D3Screen.js";
export { useD3State, type D3State, type D3StateOptions } from "./screen/useD3State.js";
export { default as D3Report, REPORT_WORDS, type D3ReportProps } from "./screen/D3Report.js";
// Her part of core's one report (`ScreeningReport`), for a site's screening report.
export { SourceLine, VWBA_SOURCE, unitWords, violetReportPart, type VioletReportProps } from "./screen/D3Report.js";
export { violetAgentNoteLines } from "./exportNotes.js";
