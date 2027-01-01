// The screen entry: `@waterbots/calvin/screen`. Added by this repo, not part of the seed.
//
// It passes on what a site needs to mount Calvin's screens, and nothing else. Re-exports only; this file computes
// nothing. The build bundles it into `dist/screen.js`, so it loads under any module rules, beside the agent: the two
// share one copy of the engine and its data, in `dist/chunks/` (2026-11-26). React and
// `@waterbots/core` stay outside the bundle: the site installs them, and there is only ever one copy of each.
//
// What a site mounts:
// - `useCalculatorState`: the state hook. Every number on the screens comes from the engine through it.
// - `CalculatorWork`: the one centre screen (the equations, the ex-ante sliders when on, and the report tab), with the
//   host's own header, Save and Export after the work. A tool is the centre, never a rail slot (the console's second pass).
// - `ReportView`: the report on its own, with `ReportHeading` and `ReportRow` for a site's own sections.
// - `calvinReportPart`: his part of core's one report (`ScreeningReport`), for a site's screening report.
// - `VersionTabs`: the V1.0 / V2.0 tabs.
//
// Two stylesheets go with it: `@waterbots/calvin/styles.css` (the report's print rules; every site imports it) and
// `@waterbots/core/base.css` (the design tokens and the classes the screens use; only a site without the WaterBots
// design system of its own imports it). `scripts/check-screen-entry.mjs` mounts both views from the packed files.
// The built types are checked the way a site's bundler reads them, in that same check.
export { useCalculatorState } from "./modules/calvin/screen/useCalculatorState.js";
export type { CalculatorOptions, CalculatorState } from "./modules/calvin/screen/useCalculatorState.js";
export { default as CalculatorWork } from "./modules/calvin/screen/CalculatorWork.js";
export { default as ReportView, ReportHeading, ReportRow } from "./modules/calvin/screen/ReportView.js";
export type { ReportSlots } from "./modules/calvin/screen/ReportView.js";
export { calvinReportPart, calvinRecordRows, SourceText, type CalvinReportProps } from "./modules/calvin/screen/ReportView.js";
// The documents his report numbers, so a site's own rows (its crediting period) can point to the same list (rule 47):
// `<SourceRef id={GS_V2.id} at="§3.3.1" />` inside a slot.
export { ALL_CALVIN_SOURCES, CALVIN_SOURCE_OF, CDM_TOOL33, DAF_TOOL, FNRB_TOOL, GS_V1, GS_V2, MOFUSS_2024, UN_HH, UN_WPP, calvinSources } from "./modules/calvin/screen/reportSources.js";
export { default as VersionTabs } from "./modules/calvin/screen/VersionTabs.js";
// The module frame's count of his performance values given (the maintainer's boards of 31 Dec 2026), for a site's `ToolPage` `progress`.
export { calvinProgress } from "./modules/calvin/screen/content.js";
export { calvinAgentNoteLines } from "./modules/calvin/agent/exportNotes.js";
// His seal pack, written from his inputs (`onInputsChange`), for the free site's seal (B C8).
export { calvinPack, calvinPackInputs, type CalvinCarried } from "./modules/calvin/screen/sealPack.js";
export type { CalcState, CalvinProject } from "./modules/calvin/screen/state.js";
export type { SavedAnalysis } from "./modules/calvin/screen/analysis.js";
// A site's own country tables, passed to `useCalculatorState` as `options.tables` (V13).
export type { SiteTable, SiteTables, SiteTableValue } from "./modules/calvin/engine.js";
