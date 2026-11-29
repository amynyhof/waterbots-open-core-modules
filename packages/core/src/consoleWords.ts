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
import type { AgentMap, GatheredFact } from "./agentMap.js";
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
 * next agent. During a screening, before Save, it is "Step 2: Partners. Meet Bridget & Ally". On a saved project it is
 * "Step 2: Partners. Open Bridget & Ally". There is no "of 3": the step bar shows six steps, and the number is the
 * step's place among them (`stepNumber`). The door's facts choose the verb (`savedProject`); with none given, it is a
 * screening.
 *
 * The older form, `handoffLabel(step, number, of, agentName, door?)`, still builds and gives the same words: the number
 * and the count it is handed are left out, so the step number always matches the step bar.
 */
export function handoffLabel(step: ConsoleStep, agentName: string, door?: Pick<DoorFacts, "savedProject"> | null): string;
/** @deprecated The number and the count are left out (rule 30). Use `handoffLabel(step, agentName, door?)`. */
export function handoffLabel(step: ConsoleStep, number: number, of: number, agentName: string, door?: Pick<DoorFacts, "savedProject"> | null): string;
export function handoffLabel(
  step: ConsoleStep,
  second: string | number,
  third?: number | Pick<DoorFacts, "savedProject"> | null,
  fourth?: string,
  fifth?: Pick<DoorFacts, "savedProject"> | null,
): string {
  const older = typeof second === "number";
  const agentName = older ? (fourth ?? "") : second;
  const door = older ? fifth : (third as Pick<DoorFacts, "savedProject"> | null | undefined);
  return `Step ${stepNumber(step)}: ${step}. ${handoffVerb(door)} ${agentName}`;
}

/**
 * The facts an agent may wait for, in plain words (rule 28), read after "once we know". Each is a fact the agent map
 * gathers (`GatheredFact`).
 */
export const WAITING_FACT_WORDS: Readonly<Record<GatheredFact, string>> = {
  waterSource: "where the water comes from",
  treatment: "whether the water is treated, and where",
  country: "which country the project is in",
  technology: "what technology the project uses",
  homeUse: "whether people use the water at home",
};

/** The facts the map is waiting for, from its next step, or none when it is not waiting for a fact. */
export function waitingFacts(map: Pick<AgentMap, "next">): readonly GatheredFact[] {
  return map.next.step === "gather facts" ? map.next.facts : [];
}

/**
 * The hand-off's words when the next agent cannot start yet (rule 28): the step, its number on the step bar, and the
 * fact that is missing, in plain words, never only "Go to Project Record". For example, "Step 2: Partners. Bridget &
 * Ally can start once we know which country the project is in." Two facts or more are joined with "and". With no fact
 * given, it says the agent cannot start yet. The words wait on the maintainer.
 */
export function handoffWaitingLabel(step: ConsoleStep, agentName: string, missing: readonly GatheredFact[]): string {
  const words = [...new Set(missing)].map((f) => WAITING_FACT_WORDS[f]);
  const head = `Step ${stepNumber(step)}: ${step}. ${agentName}`;
  if (words.length === 0) return `${head} cannot start yet.`;
  const list = words.length === 1 ? words[0] : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
  return `${head} can start once we know ${list}.`;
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
  "We are currently focused on carbon crediting and water benefits for safe water supply, with more impact funding pathways for more project types planned in the near future.";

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
