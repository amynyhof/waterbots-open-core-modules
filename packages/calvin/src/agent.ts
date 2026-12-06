// The agent entry: `@waterbots/calvin/agent`. Added by this repo, not part of the seed.
//
// What a host needs to run Calvin as an agent, at any of the four doors, with no React: his tools, the way he reads
// and writes the shared project record, his two choices in the Agent Commons, and what he can see of his screen.
// Re-exports only; this file computes nothing. The build bundles it into `dist/agent.js`, beside the screen: the two
// share one copy of the engine and its data, in `dist/chunks/` (2026-11-26).
// `@waterbots/core` stays outside the bundle: the site installs it, and there is only ever one copy.
// His chat reads the one calculator run (the maintainer, 29 Nov): the tools take no value the model typed.
export { FACTS_RUN_TOOL, GS4GG_CALCULATOR_VERSION, GS4GG_CARBON_TOOLS, READ_RUN_TOOL, calvinFactsTool, calvinRecordTools, calvinRunTools, calvinToolsFor, projectFromGiven, readRun } from "./modules/calvin/agent/tools.js";
// Which of the carbon method's two ways a project runs: CWS is Method 1, HWT is Method 2, anything else none. One copy: a site imports it from here.
export { technologyToMethod } from "./modules/calvin/screen/method.js";
export { calculatorRun, projectRun, screenSeed, type CalculatorRun, type ScreenSeedOptions } from "./modules/calvin/screen/run.js";
export {
  CALVIN_NEEDS,
  addCalvinFacts,
  addCalvinResults,
  calvinGivenFacts,
  calvinNeeds,
  calvinProjectFromRecord,
  calvinRecordProblems,
} from "./modules/calvin/agent/record.js";
export { CALVIN_COMMONS_CHOICES, commonsChoiceFacts, showsCommonsChoices } from "./modules/calvin/agent/commons.js";
export type { CommonsChoice, CommonsChoiceId } from "./modules/calvin/agent/commons.js";
export {
  CALVIN_ANSWER_SCHEMA,
  CALVIN_ANSWER_VALUES,
  CALVIN_ASK_KEYS,
  CALVIN_CHAT,
  CALVIN_OPENED,
  calvinAsks,
  calvinChatContext,
  calvinKept,
  calvinKnown,
  fillCalvin,
  guardCalvinReply,
  readCalvinAnswer,
  setCalvinDone,
} from "./modules/calvin/agent/chat.js";
export type { CalvinAnswer, CalvinAnswerValue, CalvinFill, CalvinGuardInput, CalvinReply, CalvinTurn, GuardedCalvinReply } from "./modules/calvin/agent/chat.js";
export { calculatorPageContext } from "./modules/calvin/agent/pageContext.js";
export { calvinAgentNoteLines, calvinNoteFacts, calvinNoteText, calvinToolFacts } from "./modules/calvin/agent/exportNotes.js";
export type { CalvinNoteView } from "./modules/calvin/agent/exportNotes.js";
export type { PageContextInput } from "./modules/calvin/agent/pageContext.js";
export type { CalvinProject } from "./modules/calvin/screen/state.js";
export type { SavedAnalysis } from "./modules/calvin/screen/analysis.js";
