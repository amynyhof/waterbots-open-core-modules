/**
 * ONE OF BRIDGET'S TURNS: the turns no visitor typed, and the blocks she reads after her instructions. Carried from the
 * open site (`api/bridget.ts` and `api/_bridgetPin.ts`, commit 0f16957). The call to the model, its key, the daily limits,
 * the buttons and saving stay with each site.
 *
 * The order of a turn: her instructions first, the same bytes every time, so they can be cached; then the visit block;
 * then the record block, when there is a record; then, on the same question asked again, core's `FINISH_NOTE`.
 *
 * It calls no model.
 */
import { PERSON_TEXT_NOTE, personText } from "@waterbots/core/personText";
import { FINISH_NOTE } from "@waterbots/core/lookUp";
import { doorBlock, type DoorFacts, type Place } from "@waterbots/core/places";
import { knownKindFacts } from "@waterbots/core/projectKinds";
import { stageWords, typeWords } from "@waterbots/core/projectWords";
import type { Population, ProjectRecord } from "@waterbots/core/record";
import type { GpsOutcome, PinnedBasin } from "./pin.js";
import { PARTNERS_COMING_CHIP } from "./answer.js";
import { firstMessageFacts, partOpening, waitingBlock } from "@waterbots/core/chat";
import type { PartState, TaskWaits } from "@waterbots/core/agentMap";

/** The turn the site sends when it opens her chat. Never shown as a bubble; her instructions name it. */
export const OPENED_TURN = "(The visitor opened Partners.)";
/** The same, when Wellington's line shows above her first answer, so he has introduced her (agent rule 17). */
export const OPENED_INTRODUCED_TURN = "(The visitor opened Partners. Wellington has introduced you.)";
/** The turn the site sends when the visitor pins a basin. */
export const PINNED_TURN = "(The visitor pinned a basin.)";

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

/** What opened this turn, as the site says it. Exactly `true` counts. */
export interface TurnOpening {
  opened?: boolean;
  introduced?: boolean;
  pinned?: boolean;
}

/**
 * The chat as the model reads it, with the turn no visitor typed where one is needed, and the visitor's last words. Null
 * when there is nothing to answer.
 */
export function chatForTurn(chat: readonly ChatTurn[], opening: TurnOpening = {}): { chat: ChatTurn[]; lastWords: string; typed: boolean } | null {
  const out = chat.filter((t) => (t.role === "user" || t.role === "assistant") && typeof t.content === "string" && t.content.trim() !== "");
  const opened = opening.opened === true;
  const introduced = opened && opening.introduced === true;
  // Her first answer follows a turn the site never keeps as a bubble, so a chat that starts with her opens on it again.
  if (out[0]?.role === "assistant") out.unshift({ role: "user", content: OPENED_TURN });
  const typed = out[out.length - 1]?.role === "user";
  const lastWords = typed ? out[out.length - 1]!.content : "";
  if (opening.pinned === true && !typed) out.push({ role: "user", content: PINNED_TURN });
  else if (opened && out.length === 0) out.push({ role: "user", content: introduced ? OPENED_INTRODUCED_TURN : OPENED_TURN });
  if (out[out.length - 1]?.role !== "user") return null;
  return { chat: out, lastWords, typed };
}

/**
 * The visit block: where Wellington heard the project is, which device, what came of GPS numbers, and what is pinned.
 * `place` is the visitor's own words from the record.
 */
export function visitBlock(place: string, phone: boolean, pin: PinnedBasin | null, gps: GpsOutcome | null = null): string {
  const lines = ["# This visit", ""];
  lines.push(place ? `Where the project is, in the visitor's own words on the Project record: "${place}".` : "The Project record does not say where the project is yet.");
  lines.push(phone ? "The visitor is on a phone, so they tap." : "The visitor is on a computer, so they click.");
  if (gps === "found") lines.push("The visitor typed GPS numbers, and the console has pinned the basin they fall in.");
  if (gps === "outside") lines.push("The visitor typed GPS numbers, and they fall in no basin on this map. Say so, and ask them to check the numbers or pin it on the map.");
  if (gps === "failed") lines.push("The visitor typed GPS numbers, and the map could not be read just now, so no basin is pinned from them. Say so, and ask them to pin it on the map.");
  if (!pin) {
    lines.push("No basin is pinned yet.");
    return lines.join("\n");
  }
  const km2 = Math.round(pin.subAreaKm2).toLocaleString("en-GB");
  lines.push(
    `A basin is pinned. Its water stress reading is "${pin.stressLabel}". Its area, to give only if asked: ${km2} km².`,
    // These two lines describe the open site's map data. They go with the data at the map's own step.
    pin.level === 6
      ? "The reading is published: WRI Aqueduct 4.0’s own figure for this basin."
      : "The reading is derived: this site worked it out as the area-weighted majority of the smaller basins inside it, because WRI publishes no figure at this size. Zooming in to pin one of the smaller basins shows the published figure.",
    "Wellington joins this chat next with the next step. Do not name it yourself.",
  );
  return lines.join("\n");
}

/** The heading of the record block, the same one Phoebe reads. */
export const RECORD_HEADING = "What is already on the Project record";

/** "2,400 households": the count and the unit the visitor used, never converted. */
export function servedWords(p: Population): string | null {
  if (p.served === undefined || p.mode === undefined) return null;
  const unit = p.served === 1 ? (p.mode === "people" ? "person" : "household") : p.mode;
  return `${p.served.toLocaleString("en-US")} ${unit}`;
}

/**
 * The record block as she reads it: the facts on the shared record, the same record Phoebe reads, so she never asks for
 * what it holds. Null when the record holds none of them. Her one question stays the place. The words for a type and a
 * stage are core's one copy.
 */
export function bridgetRecordBlock(record: ProjectRecord): string | null {
  const { facts, place } = record;
  const lines: string[] = [];
  if (facts.does?.value) lines.push(`- What it does: ${personText(facts.does.value)}`);
  const type = facts.type ? typeWords(facts.type.value) : undefined;
  if (type) lines.push(`- What type: ${type.name} — ${type.plain}`);
  for (const line of knownKindFacts(facts)) lines.push(`- ${line}`);
  const stage = facts.stage ? stageWords(facts.stage.value) : undefined;
  if (stage) lines.push(`- Stage: ${stage.words} — ${stage.plain}`);
  const served = facts.population ? servedWords(facts.population.value) : null;
  if (served) lines.push(`- People served: ${served}, as the visitor said it`);
  if (place.words?.value) lines.push(`- Where it is: ${personText(place.words.value)}`);
  if (facts.name) lines.push(`- What it is called: ${personText(facts.name)}`);
  // The person's own words are data (the walk of 15 Dec, waiting item 15).
  if (facts.does?.value || place.words?.value || facts.name) lines.push(`- ${PERSON_TEXT_NOTE}`);
  if (place.basin !== undefined) lines.push("- The basin is already pinned on the map, so the project's place is known.");
  if (lines.length === 0) return null;
  return [`# ${RECORD_HEADING}`, "", "These are the visitor’s own words about their project, from the shared record. They are known, so never ask for them.", "", ...lines].join("\n");
}

/**
 * The blocks after her instructions, in order. `again` is true when the same question goes again (the look-up fix).
 * `door` is where she is, with the door's plain facts from the site (2026-11-26).
 */
export function turnBlocks(visit: string, record: string | null, again = false, door?: { place: Place; facts?: DoorFacts }, opening: { opened?: boolean; part?: PartState; introduced?: boolean; waits?: TaskWaits | null } = {}): string[] {
  const facts = door === undefined ? null : doorBlock(door.place, door.facts);
  const waits = opening.waits ?? null;
  // HER TASK WAITS (the maintainer, 18 Dec: how a free screening works): opened before her part, she says what she does and asks for no pin.
  // The waiting block goes last, so it stands over the opening's own facts.
  const open = opening.opened === true ? openingBlock(waits !== null ? undefined : opening.part, opening.introduced === true) : null;
  return [visit, ...(facts !== null ? [facts] : []), ...(record !== null ? [record] : []), ...(open !== null ? [open] : []), ...(waits !== null ? [waitingBlock(waits)] : []), ...(again ? [FINISH_NOTE] : [])];
}

/**
 * HER FIRST MESSAGE, FROM FACTS (the walk of 15 Dec, findings 19, 21, 34 and 35): who she is, in one sentence, only when nobody has introduced
 * her (`introduced`: Wellington's hand-off did, or the person has met her; the maintainer, 16 Dec, and rule 17); one short line
 * on what is coming in Partners, taken only from the status sheet and called coming; and, on a part already finished (the basin is pinned), where
 * things stand and what is next, never the pin asked again. `part` is core's `partState(record, "bridget")`.
 */
export function openingBlock(part?: PartState, introduced = false): string {
  return [
    "# How you open",
    "",
    ...firstMessageFacts(!introduced).map((f) => `- ${f}`),
    `- Add one short line on what is coming in Partners, taken only from the status sheet's "Coming" list, and call it coming. The chip "${PARTNERS_COMING_CHIP}" is added under your message; when it is tapped, answer from the same list.`,
    ...partOpening(part).map((f) => `- ${f}`),
    ...(part === "finished" ? ["- The basin is already pinned: never ask for the pin or the project's place again."] : []),
  ].join("\n");
}
