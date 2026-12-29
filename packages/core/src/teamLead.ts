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
import { partFinished, type AgentMap } from "./agentMap.js";
import { DESK_PLACES, crewName, handOffFor, readyLine, type HandOff } from "./consoleCalls.js";
import { landingDispatches, type LandingDispatch } from "./landing.js";
import { factsOfRow, recordRows, rowSaid, type RecordRowKey } from "./recordRows.js";
import { asksFor } from "./facts.js";
import type { AgentId, ProjectRecord } from "./record.js";

export { TEAM_LEAD_WORDS } from "./teamLeadWords.js";
import { TEAM_LEAD_WORDS } from "./teamLeadWords.js";

const lower = (s: string): string => (s.length > 1 && s[1] === s[1]!.toLowerCase() ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const list = (xs: readonly string[]): string => (xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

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
 * this one included. On the Project record he asks for the blank boxes he needs, read with the site's map when it is given.
 */
export function landingNote(place: LandingPlace, visits: number, record: ProjectRecord, map?: AgentMap): string {
  const where = PLACE_WORDS[place];
  if (visits > 1) return `The person is back on ${where}. Say one short line only: where they are and the next step. Do not introduce the page again, and do not repeat what you said here before.`;
  const blanks = place === "record" ? recordRows(record, map === undefined ? {} : { map }).filter((r) => !r.optional && r.shown === null).map((r) => lower(rowSaid(r.key))) : [];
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
  return formReactionAsks(before, after, asked, mapOf, options)?.line ?? null;
}

/**
 * THE SAME LINE, WITH THE BOX IT NAMES (the maintainer's walk of 25 Dec, F1.113 and F1.114). When the line names a next box, that box is
 * the one he now asks: the site marks it, gives its chips (the dropdown's own words, `fieldChips`), and reacts when it is filled. Before,
 * the line named the treatment while he still "asked" the water source, so filling the treatment brought nothing, and it came with no chips.
 */
export function formReactionAsks(before: ProjectRecord, after: ProjectRecord, asked: RecordRowKey | null, mapOf: (record: ProjectRecord) => AgentMap, options: { saved?: boolean } = {}): { line: string; asks: RecordRowKey | null } | null {
  const map = mapOf(after);
  const ready = readyLine(after, map, { ...(options.saved === undefined ? {} : { saved: options.saved }), before: handOffFor(before, mapOf(before)) });
  if (ready !== null) return { line: ready.line, asks: null };
  const rowsBefore = recordRows(before, { map: mapOf(before) });
  const rowsAfter = recordRows(after, { map });
  const had = new Set(rowsBefore.map((r) => r.key));
  const fresh = rowsAfter.filter((r) => !had.has(r.key) && !r.optional);
  if (fresh.length > 0) {
    // Who needs them: the agent the fact table says asks for the first one's fact, else the eligibility agent, whose check they decide.
    const facts = factsOfRow(fresh[0]!.key);
    const asker = asksFor(after, map).now.find((a) => facts.includes(a.fact))?.asker;
    return { line: TEAM_LEAD_WORDS.newBoxes(fresh.map((r) => rowSaid(r.key)), crewName(asker === undefined || asker === "wellington" ? "phoebe" : asker)), asks: null };
  }
  // A BOX HE DID NOT ASK, FILLED BY THE PERSON (the maintainer's evening walk of 25 Dec, F1.131's rule for every agent): he still says he
  // sees it and asks the next thing, so the record never changes in silence.
  if (asked === null) asked = rowsAfter.find((r) => r.shown !== null && rowsBefore.find((b) => b.key === r.key)?.shown !== r.shown)?.key ?? null;
  if (asked === null) return null;
  const then = rowsBefore.find((r) => r.key === asked);
  const now = rowsAfter.find((r) => r.key === asked);
  if (now === undefined || now.shown === null || then?.shown === now.shown) return null;
  // A COUNT WITH NO UNIT IS NOT AN ANSWER YET (the maintainer's walk of 29 Dec, F1.156): she typed 1300 and he moved on before she
  // could pick people or households. He asks the unit and keeps the box.
  const served = after.facts.population?.value;
  if (asked === "population" && served?.served !== undefined && served.mode === undefined) return { line: TEAM_LEAD_WORDS.whichUnit(served.served), asks: "population" };
  // ONE NEXT STEP (the maintainer's ruling of 24 Dec, F1.102): once a colleague's step is ready, a blank box is never called "next".
  const handOff = handOffFor(after, map);
  if (handOff !== null) return { line: `${TEAM_LEAD_WORDS.gotIt(rowSaid(asked))} ${TEAM_LEAD_WORDS.stillReady(crewName(handOff.agent))}`, asks: null };
  // The next box is one the next step needs, when one is blank (the walk of 24 Dec, F1.111: he asked the name, which nothing waits on).
  const waiting = new Set<string>(map.handOn.waitingOn);
  const blanks = rowsAfter.filter((r) => !r.optional && r.shown === null && r.key !== asked);
  const nextBlank = blanks.find((r) => waiting.has(r.key)) ?? blanks[0];
  return nextBlank === undefined
    ? { line: TEAM_LEAD_WORDS.gotIt(rowSaid(asked)), asks: null }
    : { line: `${TEAM_LEAD_WORDS.gotIt(rowSaid(asked))} ${TEAM_LEAD_WORDS.next(nextBlank.key, rowSaid(nextBlank.key))}`, asks: nextBlank.key };
}
