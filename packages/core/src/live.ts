/**
 * WHICH AGENTS ARE LIVE, AT EACH DOOR: one source, read by both sites (the maintainer, 28 Nov 2026). Neither site
 * keeps a switch of its own. A site shows an agent's chat or screen at a door only where this list says it is live
 * there, and a hand-off goes only to a live agent.
 *
 * The doors are the crew list's three: the free site, the paid site and the Agent Commons. Phoebe and Bridget are live
 * on both sites (the maintainer, 28 Nov). Wellington, Calvin and Violet are live on both sites as they are today. In
 * the Agent Commons, the agents whose packages work there are live (shared console page, rule 15: each agent opens
 * there). Wellington's seat does not appear in the Commons (crew list). Bridget's package runs on the two sites only,
 * which differs from the crew list (F1.11, for the maintainer), so she is not live there until that is ruled.
 *
 * An agent with no package (a seat the crew list holds for later) is live nowhere: it is "coming" (agent rule 16).
 */
import type { Door } from "./places.js";
import { AGENTS, type AgentId } from "./record.js";

/** The doors this list rules: the crew list's three. */
export const LIVE_DOORS = ["free-site", "paid-site", "agent-commons"] as const satisfies readonly Door[];
export type LiveDoor = (typeof LIVE_DOORS)[number];

export const AGENT_LIVE: Readonly<Record<AgentId, Readonly<Record<LiveDoor, boolean>>>> = {
  wellington: { "free-site": true, "paid-site": true, "agent-commons": false },
  phoebe: { "free-site": true, "paid-site": true, "agent-commons": true },
  bridget: { "free-site": true, "paid-site": true, "agent-commons": false },
  calvin: { "free-site": true, "paid-site": true, "agent-commons": true },
  violet: { "free-site": true, "paid-site": true, "agent-commons": true },
};

const isAgent = (id: string): id is AgentId => (AGENTS as readonly string[]).includes(id);
const isLiveDoor = (door: string): door is LiveDoor => (LIVE_DOORS as readonly string[]).includes(door);

/** True when the agent is live at the door. Any seat with no package, or a door this list does not rule, is false. */
export function isLive(id: string, door: string): boolean {
  return isAgent(id) && isLiveDoor(door) && AGENT_LIVE[id][door];
}

/** The agents live at a door, in the crew list's order. */
export function liveAgents(door: LiveDoor): AgentId[] {
  return AGENTS.filter((id) => AGENT_LIVE[id][door]);
}
