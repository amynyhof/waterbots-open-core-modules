/**
 * THE LANDING AFTER SIGN-UP (the console target of 12 Dec, change 7; picture 8): the person lands on the project's Dispatches, with the team
 * lead in the center, his welcome, and what is waiting. One function makes the waiting list from the record and the map, so both sites show
 * the same dispatches for the same project. The site adds each dispatch's picture and what its Open does.
 */
import { partFinished, type AgentMap } from "./agentMap.js";
import { LANDING_WORDS, projectName } from "./consoleWords.js";
import type { AgentId, ProjectRecord } from "./record.js";

/** One waiting dispatch, as core gives it: who, the project, and what needs to happen. */
export interface LandingDispatch {
  agent: AgentId;
  project: string;
  message: string;
}

/** The order of the journey, for the dispatches. */
const ORDER: readonly Exclude<AgentId, "wellington">[] = ["phoebe", "bridget", "calvin", "violet"];

/**
 * What is waiting on a saved project: one dispatch for each agent the map calls whose part is not finished (`partFinished`), in the journey's
 * order. The partners agent's part is finished once the project has its pin. Nothing waits for an agent the map does not call. `map` is the saved project's map,
 * `agentMap({ place: "paid-site", record, saved: true })`: a person lands there after sign-up from either door, so both sites pass the same.
 */
export function landingDispatches(record: ProjectRecord, map: AgentMap): LandingDispatch[] {
  const project = projectName(record.facts.name);
  return ORDER.filter((agent) => {
    const call = map.agents.find((c) => c.agent === agent);
    // One answer to "is this part finished", from the record itself (`partFinished`; the walk of 15 Dec, finding 34).
    return call?.called === true && !partFinished(record, agent);
  }).map((agent) => ({ agent, project, message: LANDING_WORDS.waiting[agent] }));
}

/** The team lead's first message on the landing, and his note above the dispatches. */
export function landingWelcome(person?: string): string {
  return LANDING_WORDS.welcome(person);
}
