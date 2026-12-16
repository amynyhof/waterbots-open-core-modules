/**
 * THE WAY BACK TO THE TEAM LEAD, AND WHAT HE SAYS ON EACH LANDING (the walk of 15 Dec, findings 6, 7 and 7b; the maintainer's rulings):
 *
 * - **Dispatches on the free site.** The free top bar has a "Dispatches" link in the same spot as the paid bar's Dispatches tab. It opens his
 *   full chat with the next step and core's cards of what is waiting, worked out from the record (`dispatchesView`). Core owns the link and
 *   where it goes: the free bar draws it from `TopBar`'s `dispatches`.
 * - **A fresh message on every landing**, the Project record included (`landingNote`): the first visit to a place gets his turn with a note on
 *   what the place is for and the one thing to do there; a second visit gets one short line, not a repeat.
 * - **"Pick up where I left off"** under his newest message (`pickUp`): core works out where it goes, from the map.
 * - **His short lines while the form is filled** (`formReaction`), with no model call: the box he asked about, new boxes, and the record ready.
 *   He stays quiet for a box he did not ask about.
 */
import { partFinished, stepOf, type AgentMap } from "./agentMap.js";
import { CONSOLE_STEPS, stepNumber } from "./consoleWords.js";
import { DESK_PLACES, crewName, handOffFor, readyLine, type HandOff } from "./consoleCalls.js";
import { landingDispatches, type LandingDispatch } from "./landing.js";
import { factsOfRow, recordRows, RECORD_ROW_WORDS, type RecordRowKey } from "./recordRows.js";
import { asksFor } from "./facts.js";
import type { AgentId, ProjectRecord } from "./record.js";

export { TEAM_LEAD_WORDS } from "./teamLeadWords.js";
import { TEAM_LEAD_WORDS } from "./teamLeadWords.js";

const lower = (s: string): string => (s.length > 1 && s[1] === s[1]!.toLowerCase() ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const list = (xs: readonly string[]): string => (xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/**
 * HIS OPENING AT THE TOP OF THE NEXT AGENT'S PANEL (the walk of 15 Dec, finding 20), with no model call: the second of his two short hand-off
 * messages. The first is his close at the end of the step, in the chat he joined. This one names the step and the agent, and nothing of the
 * agent's job: the agent says who it is, once, in its own first message right under it. Null when no hand-off is due.
 */
export function handOffOpening(record: ProjectRecord, map: AgentMap): { agent: AgentId; text: string } | null {
  const handOff = handOffFor(record, map);
  if (handOff === null) return null;
  const step = stepOf(map, handOff.agent);
  const name = step === null ? undefined : CONSOLE_STEPS.find((s) => s.toLowerCase() === step.id);
  return { agent: handOff.agent, text: TEAM_LEAD_WORDS.opening(name === undefined ? null : `Step ${stepNumber(name)}: ${name}`, crewName(handOff.agent)) };
}

/** What his full chat shows when the free site's Dispatches link is opened: the next step's button and the cards of what is waiting. */
export interface DispatchesView {
  /** The next step's button, or null when no agent is next. */
  handOff: HandOff | null;
  /** What is waiting, in the journey's order: each agent the map calls whose part is not finished. */
  waiting: LandingDispatch[];
}

/** The free site's Dispatches: his chat with the next step and the cards, from the record and the site's map. The paid site uses `landingDispatches`. */
export function dispatchesView(record: ProjectRecord, map: AgentMap): DispatchesView {
  return { handOff: handOffFor(record, map), waiting: landingDispatches(record, map) };
}

/** The places a person lands on, where he gives a message. "record" is the Project record (the form or its saved page). */
export type LandingPlace = "dispatches" | "record" | "eligibility-check" | "basin-map" | "carbon-calculator" | "water-benefits-calculator" | "map";

const PLACE_WORDS: Record<LandingPlace, string> = {
  dispatches: "his Dispatches, where the next step and what is waiting are",
  record: "the Project record, where the project's facts are kept",
  "eligibility-check": "the eligibility check",
  "basin-map": "the Map, where the project's basin is pinned",
  map: "the Map, where the project's basin is pinned",
  "carbon-calculator": "the carbon credits calculator",
  "water-benefits-calculator": "the volumetric water benefits calculator",
};

/**
 * HIS NOTE FOR A LANDING (findings 7 and 7b): facts for his turn, never a line to say. `visits` counts this place's visits in this session,
 * this one included. On the Project record he asks for the blank boxes he needs.
 */
export function landingNote(place: LandingPlace, visits: number, record: ProjectRecord, map: AgentMap): string {
  const where = PLACE_WORDS[place];
  if (visits > 1) return `The person is back on ${where}. Say one short line only: where they are and the next step. Do not introduce the page again, and do not repeat what you said here before.`;
  const blanks = place === "record" ? recordRows(record, { map }).filter((r) => !r.optional && r.shown === null).map((r) => lower(r.label)) : [];
  const ask = blanks.length > 0 ? ` The boxes still blank that you need: ${list(blanks)}. Point to the first one only.` : "";
  return `The person has just landed on ${where}. In one or two short sentences, say what it is for and the one thing to do here.${ask} Never restate a result another agent just gave.`;
}

/** Where "Pick up where I left off" goes: the next step's page, or the Project record while set-up facts are blank. */
export interface PickUp {
  label: string;
  /** The page it opens. */
  place: (typeof DESK_PLACES)[AgentId];
  /** The agent whose page that is. */
  agent: AgentId;
}

/** THE CHIP UNDER HIS NEWEST MESSAGE (finding 7). Null when nothing is left to pick up: every called agent's part is finished. */
export function pickUp(record: ProjectRecord, map: AgentMap): PickUp | null {
  const next = map.next;
  if (next.step === "gather facts") return { label: TEAM_LEAD_WORDS.pickUp, place: DESK_PLACES.wellington, agent: "wellington" };
  if (next.step === "call" && !partFinished(record, next.agent)) return { label: TEAM_LEAD_WORDS.pickUp, place: DESK_PLACES[next.agent], agent: next.agent };
  return null;
}

/**
 * HIS SHORT LINE WHEN THE FORM CHANGES (finding 7b), with no model call. `asked` is the row he last asked about (his answer's `asking`, as a
 * row). `mapOf` gives the site's map for a record (`agentMap({ place, record })`), so the record before and after are each read with their own. He answers the box he asked about with one short line and points to the next blank he needs; he says why when new boxes appear; he
 * speaks when the record is ready (`readyLine`); he stays quiet for a box he did not ask about. Null when he stays quiet.
 */
export function formReaction(before: ProjectRecord, after: ProjectRecord, asked: RecordRowKey | null, mapOf: (record: ProjectRecord) => AgentMap, options: { saved?: boolean } = {}): string | null {
  const map = mapOf(after);
  const ready = readyLine(after, map, { ...(options.saved === undefined ? {} : { saved: options.saved }), before: handOffFor(before, mapOf(before)) });
  if (ready !== null) return ready.line;
  const rowsBefore = recordRows(before, { map: mapOf(before) });
  const rowsAfter = recordRows(after, { map });
  const had = new Set(rowsBefore.map((r) => r.key));
  const fresh = rowsAfter.filter((r) => !had.has(r.key) && !r.optional);
  if (fresh.length > 0) {
    // Who needs them: the agent the fact table says asks for the first one's fact, else the eligibility agent, whose check they decide.
    const facts = factsOfRow(fresh[0]!.key);
    const asker = asksFor(after, map).now.find((a) => facts.includes(a.fact))?.asker;
    return TEAM_LEAD_WORDS.newBoxes(fresh.map((r) => r.label), crewName(asker === undefined || asker === "wellington" ? "phoebe" : asker));
  }
  if (asked === null) return null;
  const then = rowsBefore.find((r) => r.key === asked);
  const now = rowsAfter.find((r) => r.key === asked);
  if (now === undefined || now.shown === null || then?.shown === now.shown) return null;
  const nextBlank = rowsAfter.find((r) => !r.optional && r.shown === null && r.key !== asked);
  return nextBlank === undefined ? TEAM_LEAD_WORDS.gotIt(RECORD_ROW_WORDS[asked].label) : `${TEAM_LEAD_WORDS.gotIt(RECORD_ROW_WORDS[asked].label)} ${TEAM_LEAD_WORDS.next(nextBlank.label)}`;
}
