/**
 * THE AGENTS' OPENING FACTS (one record, the whole journey; the maintainer's ruling of 5 Dec 2026).
 *
 * The page's header already names the agent, so an agent does not name itself under it, and it never says "welcome back": it does not
 * know the person has been away. It opens from facts: whether the project is new or already worked on, why it is here (who handed it
 * the project, and the one question open), and what changed since its last turn. This file works those facts out, and `chatContext`
 * puts them in the block. It gives facts and instructions, never a line to say (agent rule 6).
 */
import { changedSinceLines, changesSince, type ChangeLog } from "./changes.js";
import { FACT_NAMES } from "./factNames.js";
import { countryClashLine } from "./country.js";
import { handoffLines, type Handoff } from "./handoff.js";
import { FACT_KEYS, isBlank, type AgentId, type ProjectRecord } from "./record.js";

export interface OpeningInput {
  agent: AgentId;
  record: ProjectRecord;
  /** Who handed the project to this agent, if anyone. */
  handoff?: Handoff | null;
  /** The change list, and the revision this agent last saw. Left out: nothing is said about changes. */
  changes?: ChangeLog;
  lastSeen?: number;
  /** The countries the site lists, with their codes, so a country that differs from the pin is named in words. */
  countries?: readonly { iso: string; name: string }[];
}

/** What every agent is told about its own header, in the lobby and on Home as on a project's page. */
export const NAMED_BY_HEADER = "Your page's header names you, so you do not name yourself or say what your role is, and you never say \"welcome back\".";

/** The fact that tells an agent to say it noticed a change the person made, in a few words. */
export const NOTICED_CHANGE = "The person changed this themselves. Say in a few words that you noticed it (for example \"I see you changed the source to one people already use\"), then carry on. Do not ask it again.";

/** True when the project record holds nothing yet. */
export function isNewProject(record: ProjectRecord): boolean {
  return FACT_KEYS.every((k) => isBlank(record, k));
}

/** The facts an agent opens from. */
export function openingFacts(i: OpeningInput): string[] {
  const out = [
    isNewProject(i.record) ? "The project is new: the record holds nothing yet." : "The project has been worked on: the record holds facts already.",
    NAMED_BY_HEADER,
  ];
  if (i.handoff !== undefined && i.handoff !== null) out.push(...handoffLines(i.handoff, (k) => FACT_NAMES[k]));
  if (i.changes !== undefined) {
    const changed = changedSinceLines(i.changes, i.lastSeen ?? i.handoff?.revision ?? 0, i.agent);
    if (changed.length > 0) {
      out.push("Changed since your last turn, by someone else: " + changed.join(" "));
      // What the person changed themselves is said back, once, in a few words (the walk of 6 Dec, item 6).
      // A box filled in for the first time is not a change: only a value that was there and is now different (the walk of 16 Dec: he said
      // "I see you filled in a few details yourself" as the person filled the form).
      if (changesSince(i.changes, i.lastSeen ?? i.handoff?.revision ?? 0).some((c) => c.by === "person" && c.before !== undefined && !(c.agent === i.agent && c.via === "chat"))) out.push(NOTICED_CHANGE);
    }
  }
  const clash = countryClashLine(i.record, (iso) => i.countries?.find((c) => c.iso === iso)?.name ?? iso);
  if (clash !== null) out.push(clash);
  return out;
}
