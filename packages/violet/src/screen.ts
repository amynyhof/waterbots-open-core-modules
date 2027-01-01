// The screen entry: `@waterbots/violet/screen`. Needs React. A site mounts Violet's D-3 screen from here.
export { default as D3Screen, followRecord, missingPopulationFacts, recordPopulation, seedD3Input, type D3ScreenProps } from "./screen/D3Screen.js";
export { SCREEN_WORDS, violetProgress } from "./screen/D3Screen.js";
export { useD3State, type D3State, type D3StateOptions } from "./screen/useD3State.js";
export { default as D3Report, REPORT_WORDS, type D3ReportProps } from "./screen/D3Report.js";
// Her part of core's one report (`ScreeningReport`), for a site's screening report.
export { SourceLine, VWBA_SOURCE, unitWords, violetReportPart, type VioletReportProps } from "./screen/D3Report.js";
// Her own words and number style, which her screen and her report part read; no site holds its own copy.
export { D3_OPTION_WORDS, D3_VIEW_WORDS, d3Shown } from "./screen/words.js";
export { violetAgentNoteLines } from "./exportNotes.js";
// Her seal pack, written from her inputs (her screen's `onChange`), for the free site's seal (B C8).
export { violetPack, violetPackInputs, type VioletCarried } from "./sealPack.js";
