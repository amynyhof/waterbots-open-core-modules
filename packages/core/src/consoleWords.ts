/**
 * THE CONSOLE'S WORDS: one copy, which both sites show (shared console page, family 4). A site never types its own.
 * The maintainer may change any of them; until then they are today's words:
 *
 * - The six steps are the six phases of the crew list (`roster.yaml`), in the journey's order. The first three are
 *   the shared page's own (24 Nov): Eligibility with Phoebe, Partners with Bridget, Quantify with the calculator agents.
 * - The beta note is the status sheet's "What WaterBots covers today", with the words of rule 3 (in beta, and it can
 *   get things wrong). The exact words wait on the maintainer.
 * - The export words follow rule 13: one name for the button, and a line that says to choose "Save as PDF". On a small
 *   or built-in screen, where Export opens the report in its own tab (rule 22), the line says that instead.
 */
import type { DoorFacts } from "./places.js";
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

/**
 * A hand-off button's words (shared page of 24 Nov, item 8; the maintainer, 28 Nov): the step, its number among the
 * steps the map calls, and the next agent. During a screening, before Save, it is "Step 2 of 3: Partners. Meet
 * Bridget". On a saved project it is "Step 2 of 3: Partners. Open Bridget". The door's facts choose
 * (`savedProject`); with none given, it is a screening.
 */
export function handoffLabel(step: ConsoleStep, number: number, of: number, agentName: string, door?: Pick<DoorFacts, "savedProject"> | null): string {
  const verb = door?.savedProject === true ? HANDOFF_WORDS.open : HANDOFF_WORDS.meet;
  return `Step ${number} of ${of}: ${step}. ${verb} ${agentName}`;
}

/** The note just above the typing box on every screen (rule 3). */
export const BETA_NOTE =
  "WaterBots is in beta and can get things wrong. We are currently focused on carbon crediting and water benefits for safe water supply, with more impact funding pathways for more project types planned in the near future.";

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
