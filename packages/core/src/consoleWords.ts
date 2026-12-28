/**
 * THE CONSOLE'S WORDS: one copy, which both sites show (shared console page, family 4). A site never types its own.
 * The maintainer may change any of them; until then they are today's words:
 *
 * - The six steps are the six phases of the crew list (`roster.yaml`), in the journey's order. The first three are
 *   the shared page's own (24 Nov): Eligibility with Phoebe, Partners with Bridget, Quantify with the calculator agents.
 * - The beta note is one short line under the typing box (rule 27): in beta, and it can get things wrong. The status
 *   sheet's "What WaterBots covers today" is its own sentence, for the menu or an About page.
 * - The export words follow rule 13: one name for the button, and a line that says to choose "Save as PDF". On a small
 *   or built-in screen, where Export opens the report in its own tab (rule 22), the line says that instead.
 */
import type { NotCalled } from "./agentMap.js";
import type { DoorFacts } from "./places.js";
import { NO_CALCULATOR_YET } from "./projectKinds.js";
import type { ExportMode, ExportOutcome } from "./print.js";

/** The six steps of the journey, in order. */
export const CONSOLE_STEPS = ["Eligibility", "Partners", "Quantify", "Plan", "Monitor", "Communicate"] as const;
export type ConsoleStep = (typeof CONSOLE_STEPS)[number];

/** The hand-off button's two verbs (the maintainer, 28 Nov). */
export const HANDOFF_WORDS = {
  /** During a screening, before Save: the visitor meets the agent. */
  meet: "Meet",
  /** On a saved project: a saved project introduces nobody (agent rule 17), so the button opens the agent's desk. */
  open: "Open",
} as const;

/** A step's number on the step bar, which shows all six steps (rule 30): Eligibility is 1, Partners 2, Quantify 3. */
export function stepNumber(step: ConsoleStep): number {
  return CONSOLE_STEPS.indexOf(step) + 1;
}

/** The hand-off button's verb: "Open" on a saved project, "Meet" during a screening or with no door's facts. */
function handoffVerb(door?: Pick<DoorFacts, "savedProject"> | null): string {
  return door?.savedProject === true ? HANDOFF_WORDS.open : HANDOFF_WORDS.meet;
}

/**
 * A hand-off button's words (rules 28 and 30; the maintainer, 28 Nov): the step, its number on the step bar, and the
 * next agent. The button always opens the next agent. There are no scripted words for an agent that cannot start yet:
 * the agent itself asks for what it needs, and Wellington can step in (the maintainer, 29 Nov). During a screening, before Save, it is "Step 2: Partners. Meet Bridget". On a saved project it is
 * "Step 2: Partners. Open Bridget" (Bridget only, ruled 26 Dec 2026). There is no "of 3": the step bar shows six steps, and the number is the
 * step's place among them (`stepNumber`). The door's facts choose the verb (`savedProject`); with none given, it is a
 * screening.
 */
export function handoffLabel(step: ConsoleStep, agentName: string, door?: Pick<DoorFacts, "savedProject"> | null): string {
  return `Step ${stepNumber(step)}: ${step}. ${handoffVerb(door)} ${agentName}`;
}

/**
 * The one short, small grey line under the typing box, at every width (rule 27, which replaces rule 3). Nothing sits
 * above the typing box, and no agent's own note goes around it.
 */
export const BETA_NOTE = "WaterBots is in beta and can get things wrong.";

/**
 * What WaterBots covers today, from the status sheet (rule 27): for the menu or an About page, never at the typing box.
 * Until 0.6.3 it was the second half of `BETA_NOTE`.
 */
export const SCOPE_NOTE =
  "We are currently focused on carbon crediting and volumetric water benefits for safe water supply, with more impact funding pathways for more project types planned in the near future.";

/** The export's words (rules 13 and 22). */
export const EXPORT_WORDS = {
  /** The one name of every Export button, on both sites. */
  button: "Export report (PDF)",
  /** The line beside it, where Export opens the print window. */
  hint: 'Your browser opens a print window. Choose "Save as PDF" there.',
  /** When no print window opened, and the report opened in its own tab. */
  inTab: 'No print window opened, so the report is open in its own tab. Use your browser\'s print or share menu there, and choose "Save as PDF".',
  /** When no print window opened and the tab could not open either. */
  failed: "No print window opened, and the report could not open in its own tab. Your browser may be blocking new tabs. Allow them for this site, or open the site in a full browser, and try again.",
  /** The line beside the button on a small or built-in screen, where Export opens the report in its own tab (rule 22). */
  hintTab: 'The report opens in its own tab. Print it from there, and choose "Save as PDF".',
  /** On a small or built-in screen, when the report opened in its own tab. */
  openedTab: 'The report is open in its own tab. Use your browser\'s print or share menu there, and choose "Save as PDF".',
  /** On a small or built-in screen, when the tab could not open. */
  failedTab: "The report could not open in its own tab. Your browser may be blocking new tabs. Allow them for this site, or open the site in a full browser, and try again.",
} as const;

/** The line beside the Export button, for the mode the export uses (`exportMode` in `print.ts`). */
export function exportHint(mode: ExportMode): string {
  return mode === "tab" ? EXPORT_WORDS.hintTab : EXPORT_WORDS.hint;
}

/** What the screen says after an export, for its mode and outcome, or null when there is nothing to say. */
export function exportOutcomeLine(mode: ExportMode, outcome: ExportOutcome | null): string | null {
  if (outcome === "in-tab") return mode === "tab" ? EXPORT_WORDS.openedTab : EXPORT_WORDS.inTab;
  if (outcome === "failed") return mode === "tab" ? EXPORT_WORDS.failedTab : EXPORT_WORDS.failed;
  return null;
}

/** The chip that keeps the visitor talking with the agent they are with (rule 4). */
export const KEEP_CHATTING = "Keep chatting";

/**
 * THE UNSAVED-WORK WARNING (rule 12; the maintainer, 28 Nov): the paid site's words, word for word, so both sites say
 * the same thing. They name what the work is on and say what happens while a save is still running. The line beside a
 * Save button is core's `saveNotice` (`saveOutcome.ts`), already in the same words.
 */
export const UNSAVED_WORDS = {
  /** The leave warning's two buttons, in every case. "Stay" is the safe one, and has the focus. */
  stay: "Stay on this page",
  leave: "Leave anyway",
  /** What the work is on when the screen names nothing. */
  noWhat: "this page",
  /** The three cases of the leave warning. `what` is what the work is on (`workOn`). */
  unsaved: {
    title: "You have unsaved changes",
    body: (what: string) => `Your changes to ${what} have not been saved yet. If you leave now, they will be lost.`,
  },
  saving: {
    title: "A save is still running",
    body: (what: string) => `Your save to ${what} is still running. It will finish either way, but if you leave now, you will not be told whether it worked.`,
  },
  both: {
    title: "You have work in progress",
    body: (what: string) =>
      `Some changes to ${what} are not saved yet, and another save is still running. If you leave now, the unsaved changes will be lost, and you will not be told whether the running save worked.`,
  },
} as const;

/** The words on the Save buttons and chips (the paid site's, 28 Nov). */
export const SAVE_WORDS = {
  /** A Save button, and the same button while its save runs. */
  save: "Save",
  saving: "Saving…",
  /** A checklist's resting label, or a badge's, when there is nothing to save. */
  saved: "Saved",
  /** The small status chip, in lower case. */
  chip: { unsaved: "unsaved", saving: "saving…", failed: "save failed" },
  /** Under an agent's newest reply, for facts given in chat and not yet saved; a Save button goes beside it. */
  notSavedYet: (facts: readonly string[]) => `Not saved yet: ${facts.join(", ")}.`,
} as const;

/**
 * What the work is on, as the warning names it: "the calculator"; "the project record and the calculator"; "a, b and
 * c" (no comma before "and"). With nothing given, "this page".
 */
export function workOn(whats: readonly string[]): string {
  const w = whats.map((s) => s.trim()).filter((s) => s !== "");
  if (w.length === 0) return UNSAVED_WORDS.noWhat;
  if (w.length === 1) return w[0]!;
  return `${w.slice(0, -1).join(", ")} and ${w.at(-1)!}`;
}

/** The leave warning: a title, a body and the two buttons. Null when nothing is unsaved and nothing is saving. */
export function leaveWarning(state: { unsaved: boolean; saving: boolean; on?: readonly string[] }): { title: string; body: string; stay: string; leave: string } | null {
  const kind = state.unsaved && state.saving ? UNSAVED_WORDS.both : state.unsaved ? UNSAVED_WORDS.unsaved : state.saving ? UNSAVED_WORDS.saving : null;
  if (kind === null) return null;
  return { title: kind.title, body: kind.body(workOn(state.on ?? [])), stay: UNSAVED_WORDS.stay, leave: UNSAVED_WORDS.leave };
}

/**
 * The warning before unsaved work is lost, as one line, where a screen names nothing: the paid site's words for this
 * page. A site that can say what the work is on shows `leaveWarning` instead.
 */
export const UNSAVED_WARNING = UNSAVED_WORDS.unsaved.body(UNSAVED_WORDS.noWhat);

/**
 * THE JOURNEY'S WORDS (shared console page of 2 Dec, B3 to B6 and B15; the maintainer checks them live). One copy, which
 * both sites show. The page's own words for the left rail, the phase bar and the shelves.
 */
export const JOURNEY_WORDS = {
  /** The way back to all the person's projects (B4), above the project's name in the rail. */
  home: "Home",
  /** The project record's one place in the rail, under the project's name (B5): one word for both sites. A project has no settings of its own. */
  projectRecord: "Project record",
  /** The project's own front page, above the record in the rail: the team lead's chat with what is waiting under it (the walk of 19 Dec, F4.27). */
  projectHome: "Project home",
  /** The heading above the phases the free site does not open yet (B15; one heading, the walk of 19 Dec, F4.25). */
  afterSignUp: "After sign-up",
  /** A shelf with nothing in it yet (B13): never made-up items. */
  notOpenYet: "coming soon",
  /** Where a project has no saved ruling yet (the eligibility agent's check has not ended): no pathway and no method, so Quantify and the record's pathways say so. */
  eligibilityFirst: "The eligibility check comes first.",
  /** The line that opens her check, under that sentence. */
  openEligibility: "Open the eligibility check",
  /** The plain flag's words: a fact her ruling rests on has changed since she ruled. The ruling stands until her check runs again. */
  rulingChanged: "The facts changed since this ruling.",
  /** Where an item opens, for a screen reader (the item's shelf). */
  opensIn: { workspace: "Opens in the Workspace", library: "Opens in the Library" },
  /** The small outlined tag in the rail head that names the level (new look, rule 4). */
  levels: { home: "HOME", project: "PROJECT", manage: "MANAGE" },
  /** A later phase's one note on the paid site: the agent who is coming for it, from the crew list (the console target of 12 Dec, change 3). */
  coming: (agentName: string) => `${agentName}, coming soon`,
  /** For a screen reader, beside a phase that is not yet due. Pale means "not yet due", never "locked". */
  notYetDue: "Not yet due",
  /** The rail label for the journey. */
  railLabel: "The project's journey",
  /** A phase's state, in words (B6a). */
  phaseStates: { "nothing-yet": "Nothing yet", "in-progress": "In progress", due: "Items due" },
  /** An item's state, from the open list in `journey.ts`. A state this list does not know shows as it is written. */
  itemStates: { "not started": "Not started", "in progress": "In progress", submitted: "Submitted", archived: "Archived" },
} as const;

/**
 * THE FRAME'S WORDS (the new look of 3 Dec, rules 1 and 5): the word mark and the small labels the shared top bar and the
 * agent head show. The sites pass their own links and buttons; these are only what core itself draws.
 */
export const FRAME_WORDS = {
  /** The word mark: the name, then the suffix in the accent colour. */
  brand: { name: "WaterBots", suffix: ".AI" },
  /** The small label beside the word mark on the free screening's bar. */
  freeScreening: "Free screening",
  /** The link at the right of an agent's head. */
  about: "About",
  /** The team lead's note about the dispatches, under his first message and above them (the maintainer, 4 Dec). */
  dispatchesNote: "These are waiting for you.",
  /** The free bar's own two controls (the console target of 12 Dec, change 1). The site passes what each does. */
  signIn: "Sign in",
  saveAndSignUp: "Save and sign up",
  /** The place to open on a dispatch (new look, rule 8). */
  open: "Open",
  /** A dispatch's accessible name: what it opens, the project, what it says, and the agent it is from. The visible "Open" leads it. */
  dispatchName: (open: string, project: string, message: string, from: string) => `${open} ${project}: ${message} (from ${from})`,
  /** The label of the top bar's project tabs, for a screen reader. */
  tabsLabel: "Project tabs",
  /** The label of the top bar's links, for a screen reader. */
  navLabel: "Main menu",
} as const;


/**
 * THE WORDS OF A CITATION AND OF AN ANSWER'S FEEDBACK (the maintainer, 5 Dec). In an answer a citation is one small "ref"; the one
 * pop-up it opens holds everything else. A state the pop-up cannot fill says so in plain words and never shows stand-in words
 * that look like content.
 */
export const CITATION_WORDS = {
  /** The one small link beside the line a citation supports. With more than one in an answer it reads "ref 1", "ref 2". */
  ref: "ref",
  close: "Close",
  /** Where the source is: its document, version, section and page. */
  where: "Where it comes from",
  /** The link to the publisher's page, inside the pop-up. */
  openSource: "Open the source",
  plain: "In plain English",
  plainMaking: "Making the plain-English version…",
  plainFailed: "The plain-English version could not be made.",
  passage: "The passage",
  passageMaking: "Finding the passage…",
  passageNone: "The passage is not available here.",
  /** Where the rule rests on a table or a set of figures: read it at the source, not from a summary. */
  dataTable: "This rule rests on a data table. Read it at the source rather than from a summary.",
} as const;

/** The faint thumbs under an agent's answer, for a screen reader. Core draws no words beside them. */
export const FEEDBACK_WORDS = {
  group: "Was this answer helpful?",
  up: "This answer helped",
  down: "This answer did not help",
} as const;

// ── One set of words for every empty state, and the rule for a project with no name (the console target of 12 Dec, change 9) ──

/**
 * EVERY EMPTY STATE, IN ONE PLACE. A site never writes its own sentence for an empty place: it shows the one here. Each says what is
 * missing and what fills it, in plain words.
 */
export const EMPTY_WORDS = {
  /** Quantify, or a calculator list, before her check has called anyone. */
  noCalculators: "No calculators called yet. Phoebe's check decides who joins.",
  /** The dispatches, when nothing is waiting. */
  noDispatches: "Nothing is waiting for you right now.",
  /** Home, before the person has a project. */
  noProjects: "No projects yet. Start one, and Wellington will help you set it up.",
  /** The map, before the person drops a pin. */
  noPin: "No pin yet. Drop a pin on the map to find the basin.",
  /** The report, before the screening has anything to report. */
  noReport: "No report yet. It is made from the screening as the steps are done.",
  /** A shelf, or a phase, with nothing real in it yet: never made-up items (B13). The same words as `JOURNEY_WORDS.notOpenYet`. */
  comingSoon: JOURNEY_WORDS.notOpenYet,
  /** A fact on the saved record that nobody has given yet. */
  notGiven: "Not given yet",
  /** The record form's type row, before the facts it is worked out from are given. */
  typeWaits: "Fills in once the facts above are given",
  /** The type, when every fact it is worked out from is given and the project is not a safe water supply (the coach's call of 13 Dec). */
  typeNotWorkedOut: "Not worked out yet. Today's funding pathways cover safe water supply.",
  // The paid site's own screens (A 7.5).
  /** Manage, for a person in no organization. */
  noOrganization: "You are not in an organization yet. Ask its owner to invite you, or start one.",
  /** An agent's feedback list, before anyone has left any. */
  noFeedback: "No feedback yet.",
  /** The agent runs list, before any run is recorded. */
  noAgentRuns: "No agent runs recorded yet.",
  /** A document or a value the project does not hold yet. */
  notHeld: "Not held yet.",
  /** Home's active list, when every project is archived. */
  noActiveProjects: "No active projects. Start one, or open an archived one.",
  /** A page address that is not part of this project. */
  pageNotOnProject: "That page is not on this project.",
  /** The registrar and librarian's chat, which is not built yet. */
  keeperChatNotBuilt: "Reggie's chat is not built yet. The Library's documents are here to read.",
  /**
   * THE RIGHT RAIL BESIDE A CALCULATOR NOBODY HAS CALLED (the free site's walk of 14 Dec): in place of the agent's chat, never a blank rail.
   * Where the map gives the reason, `notCalledLine` goes under it.
   */
  railNotCalled: (agentName: string) => `${agentName} has not been called to this project yet. Phoebe's check decides who joins.`,
  /** The map's readout, and the record, before a basin is found. */
  noBasin: "No basin recorded yet. Drop a pin on the map to find it.",
  // The free site's own (B C9).
  /** A calculator with no calculator for this kind of project. */
  noCalculatorYet: NO_CALCULATOR_YET,
  /** An agent's About page, for an agent with no Knowledge Pack. */
  noKnowledgePack: (agentName: string) => `${agentName} carries no Knowledge Pack. ${agentName} works from the project record and the methods it names.`,
  /** A document or a name box with nothing typed. */
  untitled: "Untitled",
  /** The project name box, empty. */
  typeAName: "Type a name",
  /** Export, when the browser opened no print window. */
  noPrintWindow: "Your browser did not open a print window. Allow pop-ups for this site, then press Export again.",
} as const;

/** THE MAP'S FOUR READOUT LINES (B C9): the pin, the basin, its water stress and the country, each with its empty words. */
export const MAP_READOUT_WORDS = {
  pin: { label: "Pin", empty: "No pin yet" },
  basin: { label: "Basin", empty: "Found once the pin is down" },
  stress: { label: "Water stress", empty: "Read from the basin" },
  country: { label: "Country", empty: "Worked out from the pin" },
} as const;

/** THE MAP WHILE IT LOADS, AND WHEN IT COULD NOT (round 3, item 11). */
export const MAP_LOAD_WORDS = {
  loading: "Loading the map…",
  failed: "The map could not load. Check your connection, then try again.",
  tryAgain: "Try again",
  /**
   * THE MAP'S THREE STATUS LINES (the walk of 14 Dec, waiting item 6), in core's words for both sites, in place of "Loading detailed basins…",
   * "Detailed basins unavailable" and "Water stress data unavailable".
   */
  detailLoading: "Loading the smaller basins…",
  detailFailed: "The smaller basins could not load. The larger basins still work.",
  stressFailed: "The water stress reading could not load. Your pin still finds the basin.",
} as const;

/** THE LINE UNDER EACH OF TWO PAGES' TITLES (round 3, item 11). The titles are the free bar's link words. */
export const PAGE_WORDS = {
  registerInterest: {
    title: "Register your interest",
    line: "Tell us about your organization and your projects, and we will be in touch when WaterBots opens to more teams.",
  },
  supporters: {
    title: "Supporters",
    line: "The organizations that support WaterBots, and the work they make possible.",
  },
} as const;

/** ABOVE A CALCULATOR OPENED WITH ITS INPUTS FROM THE SCREENING (round 3, item 8: `calvinPackInputs`, `violetPackInputs`). */
export const CARRIED_INPUTS_WORDS = {
  line: "Some inputs here were carried from your free screening. Change any of them here.",
} as const;

/** The link back from a page to the tool the person was using (round 3, item 11), when the page it goes back to has no name. */
export const BACK_TO_TOOL = "Back to the tool" as const;

/**
 * THE WAY BACK FROM AN ABOUT PAGE, NAMING THE PAGE IT GOES BACK TO (the free site's walk of 14 Dec): "Back to Map". Pass the page's
 * own title (`backToPage` in `ConsoleFrame` does it from a tool page's id). With no title, `BACK_TO_TOOL`.
 */
export function backTo(pageTitle: string | null | undefined): string {
  const t = typeof pageTitle === "string" ? pageTitle.trim() : "";
  return t === "" ? BACK_TO_TOOL : `Back to ${t}`;
}

/**
 * THE LINE BESIDE THE HAND-OFF BUTTON WHEN THE RECORD FIRST HAS WHAT THE NEXT AGENT NEEDS (round 3, item 4). Core's words, shown outside a
 * turn: no model is called for it.
 */
export const HANDOFF_READY_WORDS = {
  // A step two names share would take "need" (the walk of 16 Dec); the Partners step names Bridget only since 26 Dec 2026.
  line: (agentName: string) => `The record now has what ${agentName} ${agentName.includes(" & ") ? "need" : "needs"} to start.`,
} as const;

/** A CALCULATOR THAT IS CLOSED (B C9): it was shown, and now the map does not call it. */
export const CLOSED_CALCULATOR_WORDS = {
  why: "Why",
  wouldChange: "What would change it",
  /** Under "What would change it". */
  reopen: "If one of those answers changes, the calculator opens again with what you typed.",
  /** The line for a calculator the map does not call, with the reason. */
  because: (reason: string) => reason,
  /** A calculator not built for this site. */
  notHere: (agentName: string) => `${agentName} is part of WaterBots, but it does not open there yet.`,
} as const;

/** THE CALCULATORS' NAMES (A 7.4), for the rail's deliverables and a dispatch. The same names as the tool pages' titles. */
export const CALCULATOR_NAMES = {
  calvin: "Carbon credits calculator",
  violet: "Volumetric water benefits calculator",
} as const;

/** A READING'S WORDS (A 7.4): one set for her three readings, wherever a reading shows. */
export const READING_WORDS = {
  likely: "Likely",
  "more to learn": "More to learn",
  unlikely: "Unlikely",
} as const;

/** A METHOD'S WORDS (A 7.4): its short name, for a list or a dispatch. The method's full line is `METHODS[].what`. */
export const METHOD_WORDS = {
  "carbon-v2.0": "Carbon method V2.0",
  "carbon-v1.0": "Carbon method V1.0 (legacy)",
  "carbon-transition": "Transition from V1.0 to V2.0",
  "vwba-d3": "VWBA 2.0, D-3 Volume Provided",
} as const;

/**
 * THE NAME OF A PROJECT WITH NO NAME (one rule, the console target of 12 Dec, change 9): "Unnamed project", wherever a name is shown (the
 * rail's head, a dispatch, a card, a report). In a sentence, where the name would follow other words, it is "your project".
 */
export const NO_NAME = "Unnamed project" as const;

/** A project's name as every screen shows it: the name the person gave, trimmed, or `NO_NAME`. */
export function projectName(name: string | null | undefined): string {
  const n = typeof name === "string" ? name.trim() : "";
  return n === "" ? NO_NAME : n;
}

/** A project's name inside a sentence ("Create your account to open …"): the name the person gave, or "your project". */
export function projectNameInSentence(name: string | null | undefined): string {
  const n = typeof name === "string" ? name.trim() : "";
  return n === "" ? "your project" : n;
}

// ── An agent the map does not call, in words (the sites' console-prep of 8 Dec: "should be shared") ──────────────────────────────

/**
 * WHY AN AGENT IS NOT CALLED, AS A VISITOR READS IT: one sentence for each of the map's reasons (`NotCalled`), so both sites say the same
 * thing beside an agent who is not working on the project. A calculator that does not count this kind of project gives the one sentence its
 * own desk shows (`NO_CALCULATOR_YET`).
 */
export function notCalledLine(because: NotCalled, agentName: string): string {
  switch (because) {
    case "not at this place":
      return `${agentName} does not work on this site yet.`;
    case "waiting for the agent before":
      return `${agentName} joins when the step before is done.`;
    case "waiting for basic facts":
      return `${agentName} joins once the project record has its basic facts.`;
    case "every pathway has a reading":
      return `${agentName} has finished.`;
    case "no pathway in play yet":
    case "pathway not in play yet":
      return `${agentName} joins once Phoebe reads a funding pathway as likely or more to learn.`;
    case "pathway unlikely":
      return `${agentName} is not called, because the pathway reads unlikely. You can still read about ${agentName} in the Agent Commons.`;
    case "no pathway forward":
      return "No funding pathway goes forward for now.";
    case "not covered yet":
    case "not set up yet":
    case "another kind of project":
      return NO_CALCULATOR_YET;
  }
}

/** THE DOCUMENT PAGE'S WORDS (`DocumentPage`, the console target of 12 Dec, change 8). */
export const DOCUMENT_WORDS = {
  version: (n: number) => `Version ${n}`,
  draft: (filled: number, fields: number) => `Draft · ${filled} of ${fields} fields filled`,
  page: (page: number, pages: number) => `Page ${page} of ${pages}`,
} as const;

/** THE LANDING AFTER SIGN-UP (`landing.ts`, picture 8): the team lead's welcome, and what each agent's waiting dispatch says. */
export const LANDING_WORDS = {
  welcome: (person?: string) => `${person === undefined || person.trim() === "" ? "Welcome." : `Welcome, ${person.trim()}.`} Your project is saved, with everything from your screening.`,
  waiting: {
    phoebe: "Finish the eligibility check, so the team knows which funding pathways could count.",
    bridget: "Drop a pin on the map so I can find your basin.",
    calvin: "Set how you expect the project to perform.",
    violet: "Tell me how the water will be counted each year.",
  },
} as const;

/** THE SAVE AND SIGN-UP CARD (`SignUpCard`, picture 7). */
export const SIGN_UP_WORDS = {
  saved: "Your project is saved.",
  open: (name: string | undefined) => `Create your account to open ${projectNameInSentence(name)}.`,
  name: "Your name",
  namePlaceholder: "First and last name",
  email: "Your email",
  emailPlaceholder: "name@organization.org",
  create: "Create my account",
  /** A person who already has an account (A 7.15). */
  haveAccount: {
    open: (name: string | undefined) => `You already have an account. Sign in to carry ${projectNameInSentence(name)} into it.`,
    button: "Sign in and carry it in",
  },
  /** A person who already has an account and an organization, or was invited to one by email (A 7.15; A's risk 8). */
  inOrganization: {
    open: (name: string | undefined, organization: string) => `You are a member of ${organization}. Carry ${projectNameInSentence(name)} into it.`,
    button: "Carry it in",
  },
} as const;

/** THE FREE TOP BAR'S WORDS (the coach's call of 13 Dec). The links are the site's to point; these are their words. */
export const FREE_BAR_WORDS = {
  links: { consulting: "Consulting", openSource: "Open Source", agentCommons: "Agent Commons", registerInterest: "Register your interest" },
  /** The button, before anything is on the record. */
  signUp: "Sign up",
  /** The button, once something is on the record. */
  saveAndSignUp: "Save and sign up",
  /** Shown once something is on the record. */
  export: "Export",
} as const;

/** THE TEAM LEAD'S ABOUT PAGE AND RAIL PANEL (A 7.14, B C6): the words of the "About [agent]" page, which core frames for every agent. */
export const ABOUT_WORDS = {
  title: (agentName: string) => `About ${agentName}`,
  tabs: { about: "About", knowledgePack: "Knowledge pack", credentials: "Credentials" },
  helpsWith: "Helps with",
  phase: "Phase",
  allPhases: "Every phase",
  knowledgePack: "Knowledge pack",
  credentials: "Credentials",
  noCredentials: (agentName: string) => `${agentName} holds no credentials of its own. Its work rests on the sources it cites.`,
} as const;
