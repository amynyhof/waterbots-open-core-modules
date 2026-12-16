/**
 * WHERE AN AGENT IS WORKING: the four doors of agent rule 21, and the lobby chat, which is not a door.
 *
 * The host names the place and hands it to every agent beside the project record. A place is where the agent is
 * working, never a fact about the project, so it is not stored in the record.
 *
 * - Free site: the record is what Wellington and the other agents have gathered in this visit.
 * - Paid site: the record is the Project Record page.
 * - Agent Commons: no project record and no memory. The agent asks for each fact it needs.
 * - MCP: the user's own AI calls the agent's tool. No project record; the user confirms each fact.
 * - Lobby chat: Wellington's open chat on the paid site's front page. No record, and nothing is calculated. He
 *   answers questions from what he has sources for, and points the visitor to a door when that helps.
 * - Home: Wellington's chat on the paid site's signed-in Home. A person is signed in, no project is open and nothing is
 *   saved. He directs and answers only, writes no fact to any record, and the chat is tied to no project.
 */

/** The four doors (agent rule 21). */
export const DOORS = ["free-site", "paid-site", "agent-commons", "mcp"] as const;
export type Door = (typeof DOORS)[number];

/** The lobby chat. Not a door. */
export const LOBBY_CHAT = "lobby-chat" as const;

/** Every place a host can name: the four doors and the lobby chat. */
export type Place = Door | typeof LOBBY_CHAT;
export const PLACES: readonly Place[] = [...DOORS, LOBBY_CHAT];

/**
 * The signed-in Home. Not a door and not a `Place` the other agents are called at: only the team lead speaks here. A person is
 * signed in, no project is open and nothing is saved.
 */
export const HOME = "home" as const;

/** Where the team lead can speak: any `Place`, and Home. The other agents' places stay `Place`, so Home reaches none of them. */
export type TeamLeadPlace = Place | typeof HOME;
export const TEAM_LEAD_PLACES: readonly TeamLeadPlace[] = [...PLACES, HOME];

/** True for the four doors, false for the lobby chat. */
export function isDoor(place: Place): place is Door {
  return (DOORS as readonly string[]).includes(place);
}

/** True where the host keeps a project record: the two sites. */
export function hasProjectRecord(place: TeamLeadPlace): boolean {
  return place === "free-site" || place === "paid-site";
}

// ── What a door means, as facts (2026-11-26) ─────────────────────────────────────────────────────────────────────

/** A value the site passes, which the agent reads instead of the package's own. */
export interface SiteValue {
  /** The same key as the package's own value, such as "operationalDays". */
  key: string;
  label: string;
  /** The value as the screen shows it. */
  shown: string;
  /** Where the site's value comes from. */
  source: string;
}

/**
 * The plain facts of a door, which the site passes beside the place. The agent uses its own words for them: nothing here
 * is a line to say. Where a site passes none, the agent is told not to say what it does not know.
 */
export interface DoorFacts {
  /** The project is saved to the person's own account. */
  savedProject: boolean;
  /** When a change the person makes is kept: only when they press Save, at once, or not at all. */
  changesKept: "on save" | "at once" | "never";
  /** The site has a Project Record page the agent may point to. */
  recordPage: boolean;
  /** Values the site passes, which the agent reads instead of the package's own. */
  siteValues?: readonly SiteValue[];
  /**
   * WHICH OF THE AGENT'S TABS THE PERSON HAS OPEN (shared console page, rule 42; the coach, 29 Nov). The site passes it
   * on each turn, the same way on both sites. The agent is told this one fact, and that it may offer, in its own words,
   * to explain that tab or to keep chatting. No script.
   */
  openTab?: AgentTab;
}

/** An agent's tabs, in the order both sites show them (rule 1). */
export const AGENT_TABS = ["chat", "tool", "knowledge", "credentials"] as const;
export type AgentTab = (typeof AGENT_TABS)[number];

/** A tab's name, as the agent reads it. */
const TAB_WORDS: Record<AgentTab, string> = { chat: "Chat", tool: "Tool", knowledge: "Knowledge", credentials: "Credentials" };

/**
 * The one fact about the open tab, as an agent reads it, or null when the site has not said. The tool is named as its page is (`toolName`: "the
 * eligibility check", "the Map"), never "the Tool tab" (the walk of 15 Dec, waiting item 4); with no name given, "your tool".
 */
export function openTabLine(tab: AgentTab | undefined, toolName?: string): string | null {
  if (tab === undefined || !AGENT_TABS.includes(tab)) return null;
  if (tab === "chat") return "The person has your Chat tab open.";
  const what = tab === "tool" ? (toolName === undefined || toolName.trim() === "" ? "your tool" : toolName.trim()) : `your ${TAB_WORDS[tab]} page`;
  return `The person has ${what} open, with your chat beside it. You may offer, in your own words, to explain it or to keep chatting.`;
}

/** The facts the package knows itself: the two places with no project record and no save. */
export const DOOR_FACTS: Partial<Record<Place, DoorFacts>> = {
  "agent-commons": { savedProject: false, changesKept: "never", recordPage: false },
  mcp: { savedProject: false, changesKept: "never", recordPage: false },
};

/** A door's facts: the site's, or the package's own for a place with no record. Null when nobody has said. */
export function doorFacts(place: Place, given?: DoorFacts): DoorFacts | null {
  return given ?? DOOR_FACTS[place] ?? null;
}

/**
 * WHAT HOME MEANS, AS FACTS (the maintainer, 4 Dec: "He just directs and answers questions"). The package's own: a site passes none.
 * Facts and instructions, never lines to say.
 */
export const HOME_FACT_LINES: readonly string[] = [
  "The person is signed in and is on their Home. No project is open here.",
  "You direct and answer questions only. You gather no project facts here and return none: nothing you hear is written to any project.",
  "To act on a project, the person goes into that project. Send them there; do not act for them here.",
  "Nothing from this chat is kept after the visit, and this chat is tied to no project.",
  "A figure, a ruling on which funding pathways apply, and any answer about whether a project is eligible come only from the eligibility agent and the calculators inside the project. If you are asked for one, point there; never give one yourself.",
];

/** A door's facts as lines an agent reads: facts and instructions, never lines to say. */
export function doorFactLines(place: TeamLeadPlace, given?: DoorFacts): string[] {
  if (place === LOBBY_CHAT) return [];
  if (place === HOME) return [...HOME_FACT_LINES];
  const f = doorFacts(place, given);
  if (f === null) return ["The site has not said when a change is kept, or whether it has a Project Record page. Say neither."];
  const out = [
    f.savedProject ? "The project is saved to the person's own account." : "The project is not saved.",
    {
      "on save": "A change the person makes is kept only when they press Save. Until then it shows on the screen, and any figure shows before Save.",
      "at once": "A change the person makes is kept at once.",
      never: "Nothing here is kept after the visit.",
    }[f.changesKept],
    f.recordPage
      ? "This site has a Project Record page, where the person sees and changes the project's facts."
      : "This site has no Project Record page. Never point the person to one: they give each fact here.",
  ];
  const tab = openTabLine(f.openTab);
  if (tab !== null) out.push(tab);
  if (f.siteValues !== undefined && f.siteValues.length > 0) {
    out.push("This site passes its own values. Read these instead of the package's own:", ...f.siteValues.map((v) => `  - ${v.label}: ${v.shown} (${v.source}).`));
  }
  return out;
}

/** A door's facts as a block for a turn, under its own heading. Null in the lobby chat. On Home the heading says where he is. */
export function doorBlock(place: TeamLeadPlace, given?: DoorFacts, heading = "# This door"): string | null {
  const lines = doorFactLines(place, given);
  return lines.length === 0 ? null : [place === HOME ? "# Home" : heading, "", ...lines.map((l) => (l.startsWith("  - ") ? l : `- ${l}`))].join("\n");
}
