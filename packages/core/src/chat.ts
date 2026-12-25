/**
 * A CALCULATOR AGENT'S CHAT (J5). What Calvin's chat and Violet's chat share, so they behave the same on both sites.
 *
 * The chat opens first: the agent checks the project record, asks only for what is missing, one question at a time, and
 * fills its calculator as the visitor answers.
 *
 * THE RULE (the maintainer, 2026-11-24): an agent asks for project facts only. A method value stays at its cited
 * default and is called "default". An anticipated value stays at its cited start and is called "assumed". The agent
 * says so, and changes one only if the visitor asks.
 *
 * This file gives facts and instructions, never lines to say: each agent finds its own words (agent rule 6). It does
 * no sums, and calls no model. The site makes the call, with its own key and its own limits.
 */
import { ANSWERS_SCHEMA } from "./chips.js";
import { doorFactLines, hasProjectRecord, type DoorFacts, type Place } from "./places.js";
import { REPLY_LIMIT, type ReplyLength } from "./reply.js";
import type { GatheredFact, PartState, TaskWaits } from "./agentMap.js";
import { CREW } from "./crew.js";
import { FACT_NAMES } from "./factNames.js";
import type { AgentId } from "./record.js";

/** One thing an agent asks for. Always a project fact, or a monitored figure once the project runs. */
export interface Ask {
  key: string;
  /** What is asked for. */
  about: string;
  /** What it is for (agent rule 11). */
  why: string;
  /** Where it usually comes from (agent rule 11). */
  from: string;
  /** True when no figure can show without it. Otherwise it may be left blank, and the figure still shows. */
  needed: boolean;
}

/** A value an agent does not ask for. It is said, and changed only if the visitor asks. */
export interface Kept {
  key: string;
  label: string;
  /** What the agent calls it. */
  called: "default" | "assumed";
  /** The value as the screen shows it. */
  shown: string;
  /** Where it comes from. */
  source: string;
}

/** The settings a chat runs on. Each agent's are in its `config.yaml` too, and a test keeps the two the same. */
export interface ChatSettings {
  model: string;
  effort: "low" | "medium" | "high";
  /** The most the model may write for one answer, its own thinking included. It is not the length of the reply. */
  maxOutputTokens: number;
  /** How long the reply itself may be (`reply.ts` counts it). */
  reply: ReplyLength;
}

export const CHAT_REPLY: ReplyLength = REPLY_LIMIT;

/** The turn the site sends when it opens the chat, so the agent speaks first. No visitor typed it, and none sees it. */
export function openedTurn(agentName: string): string {
  return `(The visitor opened ${agentName}'s chat.)`;
}

/** The still-open asks: those not answered and not left for now. The first one is the one question. */
export function openAsks(asks: readonly Ask[], leftForNow: readonly string[] = []): Ask[] {
  return asks.filter((a) => !leftForNow.includes(a.key));
}

/** True when the agent's part is done: nothing it needs is blank, and its figure shows. */
export function partIsDone(asks: readonly Ask[], figureShows: boolean): boolean {
  return figureShows && !asks.some((a) => a.needed);
}

/** What an agent does when its part is done, at each place. Instructions, not lines to say. */
export function whenDone(place: Place, saved = false): string {
  switch (place) {
    case "free-site":
      return "Give the figure and what it rests on. Wellington comes next: say he will join this chat with the next step, and set handBack to \"wellington\". Leave that step for him to name.";
    case "paid-site":
      return saved
        ? "Give the figure and what it rests on. Their changes are kept when they press Save. Wellington comes next: he is on call in Dispatches, or by typing @wellington. Set handBack to \"wellington\"."
        : "Give the figure and what it rests on. It is kept only if they save. Wellington comes next: say he will join this chat with the next step, and set handBack to \"wellington\". Leave that step for him to name.";
    case "agent-commons":
      return "Give the figure and what it rests on. Wellington is not here, so hand back to no one and leave handBack \"none\".";
    case "mcp":
      return "There is no chat here. Your tool gives the figure, its sources and what was left blank or assumed, and the visitor's own AI says it. Hand back to no one.";
    case "lobby-chat":
      return "You are not called here.";
  }
}

/** What the place gives an agent (agent rule 21). */
function placeLine(place: Place): string {
  switch (place) {
    case "free-site":
      return "You are at the Free site. The project record is below.";
    case "paid-site":
      return "You are at the Paid site. The project record is below.";
    case "agent-commons":
      return "You are in the Agent Commons.";
    case "mcp":
      return "You are at MCP.";
    case "lobby-chat":
      return "You are not called in the lobby chat.";
  }
}

export interface ChatContextInput {
  place: Place;
  /** Paid site: the project is saved. */
  saved?: boolean;
  /** This is the opening turn: the agent speaks first. */
  opened?: boolean;
  /** Introduce yourself (the Agent Commons). On the sites Wellington has already done it (agent rule 17). */
  introduce?: boolean;
  /** The visitor has talked with this agent before in this visit. Left out: this is the agent's first turn with them. */
  talkedBefore?: boolean;
  /**
   * The facts the agent opens from (`openingFacts`, `opening.ts`): new or worked on, why it is here, and what changed since its last turn.
   * On a site, where the header names the agent, they take the place of any self-introduction.
   */
  opening?: readonly string[];
  /** The door's plain facts, from the site (`places.ts`). Its own values replace the package's in "Values you do not ask for". */
  door?: DoorFacts;
  /** What the record already holds, as lines. Left out where there is no record. */
  known?: readonly string[];
  /** The open asks, in order (`openAsks`). */
  asks: readonly Ask[];
  kept: readonly Kept[];
  /** True when the figure shows. */
  figureShows: boolean;
  /**
   * Where this agent's part stands, from the record (`partState`, core's one answer; the walk of 15 Dec, findings 34 and 35). On the opening turn
   * a finished or partly filled part opens from facts: what the tool holds and what is next, never an offer to begin again.
   */
  part?: PartState;
  /** Set while this agent's task waits on the record or on another agent's part (`taskWaits`): it says what it does and starts nothing. */
  waits?: TaskWaits | null;
  /** Messages for numbers the visitor gave that were refused since the last turn. */
  refused?: readonly string[];
  /** What the agent can see of its screen. */
  screen: string;
}

/** The values an agent does not ask for, with the site's own value in place of the package's wherever the site passes one. */
export function siteKept(kept: readonly Kept[], door?: DoorFacts): Kept[] {
  const own = new Map((door?.siteValues ?? []).map((v) => [v.key, v]));
  return kept.map((k) => {
    const v = own.get(k.key);
    return v === undefined ? k : { ...k, label: v.label, shown: v.shown, source: `this site's own value: ${v.source}` };
  });
}

/** The block a site adds after the agent's instructions, worked out fresh for each turn. */
export function chatContext(c: ChatContextInput): string {
  const [next, ...later] = c.asks;
  const lines: string[] = ["# This turn", "", placeLine(c.place), ...doorFactLines(c.place, c.door)];
  if (c.opened) {
    lines.push(
      c.introduce
        ? "The visitor has just opened your chat, and has not met you. Speak first."
        : c.talkedBefore === true
          ? "The visitor has just opened your chat again: you have talked before in this visit. Speak first, from what you see on their record."
          : "The visitor has just opened your chat. They have met you, or Wellington has just told them who you are, and this is your first turn with them: you have not talked before. Speak first, from what you see on their record.",
    );
  }
  if (c.opened) {
    const how = [...(c.place === "free-site" || c.place === "paid-site" ? firstMessageFacts(c.introduce === true) : []), ...partOpening(c.part), ...(c.opening ?? [])];
    if (how.length > 0) lines.push("", "## How you open", ...how.map((o) => `- ${o}`));
  }
  if (hasProjectRecord(c.place)) {
    lines.push("", "## Already on the project record", ...(c.known && c.known.length > 0 ? c.known.map((k) => `- ${k}`) : ["- Nothing yet."]));
  }
  if (c.refused !== undefined && c.refused.length > 0) {
    lines.push("", "## Refused since the last turn. Not filled in.", ...c.refused.map((r) => `- ${r}`), "Say what the range is first.");
  }
  const waits = c.waits ?? null;
  lines.push("", "## What to ask");
  if (waits !== null) lines.push("Nothing now: your task waits (below).");
  else if (next === undefined) lines.push("Nothing is missing.");
  else {
    lines.push(
      `The one thing to ask now: ${next.about} (its key: "${next.key}").`,
      `It is for: ${next.why}. It usually comes from: ${next.from}.`,
      next.needed ? "No figure can show without it." : "It may be left blank, and the figure still shows.",
    );
    if (later.length > 0) lines.push(`Later, in this order: ${later.map((a) => a.about).join("; ")}.`);
  }
  const kept = siteKept(c.kept, c.door);
  if (kept.length > 0) {
    lines.push(
      "",
      "## Values you do not ask for",
      "Each one keeps its value. Say that it is a default or assumed, and change it only if the visitor asks.",
      ...kept.map((k) => `- ${k.label}: ${k.shown}, called "${k.called}" (${k.source}).`),
    );
  }
  if (waits === null && partIsDone(c.asks, c.figureShows)) lines.push("", "## Your part is done", whenDone(c.place, c.saved));
  lines.push("", "## Your screen", c.screen);
  if (waits !== null) lines.push("", waitingBlock(waits).replace(/^# /, "## "));
  return lines.join("\n");
}

// ── The answer ───────────────────────────────────────────────────────────────────────────────────────────────────

/**
 * THE TWO THINGS A PROJECT CAN EARN, BY THEIR NAMES (the walk of 15 Dec, finding 3). Every agent's turn on a site carries it, the team lead's
 * included.
 */
export const EXACT_NAMES_FACT = 'Say "carbon credits" and "volumetric water benefits" by those names, never "the carbon side" or "the water side".';

/**
 * WHO THE AGENT IS, SAID ONCE (agent rule 17; the maintainer's ruling of 16 Dec). At a hand-off the team lead introduces the next agent in one
 * sentence, only when the person has not met it, so nothing is said twice. Core's map already knows who has been met (`introduce` on each
 * call): a site adds an agent to `met` once his hand-off has introduced it, and passes the call's `introduce` here.
 */
export const SAY_WHO_FACT = "The person has not met you: say who you are and what you help with on this project, in one sentence. Your name is in the header; never say it again in this chat.";
/** The agent was introduced by the team lead, or the person has met it before. */
export const INTRODUCED_FACT = "The person has already met you, or Wellington has just told them who you are: do not say who you are again. Start with where your part stands, then your first question.";

/**
 * HOW AN AGENT'S FIRST MESSAGE IS MADE, ON A SITE (the walk of 15 Dec, findings 15, 23, 28 and 29). Facts, never lines to say. Who the agent is
 * comes first, from `firstMessageFacts`. Short replies, one question at a time and a term explained the first time are rules 1 and 2, which reach
 * every agent from one file: they are not said again here.
 */
export const FIRST_MESSAGE_FACTS: readonly string[] = [
  "Do not repeat back what the person already gave: it is on their record, and they can see it.",
  "If your figure shows, say it is based on the details given so far.",
  "Ask for the one thing that would make it better, and say why in a few words.",
  'Name the thing you mean ("the next question", "the liters each person uses"), never "the next one".',
  EXACT_NAMES_FACT,
];

/**
 * PLAIN WORDS (the maintainer's walk of 18 Dec, F1.85: "They are so inarticulate"). Facts every agent is given about how it speaks, never a
 * line to say. Her own examples: "my part" is "my role"; "might suit it" is "might suit your project"; "strengthen the case" is "make your
 * project stronger for certain funding pathways".
 */
export const PLAIN_WORDS_FACTS: readonly string[] = [
  'Call a job, yours or a colleague\'s, a "role" or "work", never a "part": "my role", "her work starts once…".',
  'Say "your project" for the person\'s project, never "it", "this" or "the case".',
  'Name the real thing: funding pathways, carbon credits, the water a project gives people. Never a vague phrase such as "strengthen the case" or "might suit it".',
];

/** An agent's first message on a site: who it is, said only when the person has not met it, then the facts above. */
export function firstMessageFacts(introduce: boolean): string[] {
  return [introduce ? SAY_WHO_FACT : INTRODUCED_FACT, ...FIRST_MESSAGE_FACTS, ...PLAIN_WORDS_FACTS];
}


/**
 * THE OPENING OF A PART ALREADY FINISHED OR STARTED (the walk of 15 Dec, findings 34 and 35): facts, never lines to say. Empty for a part not
 * started, which opens as it always has.
 */
export function partOpening(part: PartState | undefined): string[] {
  if (part === "finished") {
    return [
      "Your part on this project is already finished, and your tool holds its values: they are on the record and on your screen.",
      "Say in two or three sentences where things stand and what is next. Never offer to begin again, and never ask for a value your tool already holds.",
    ];
  }
  if (part === "partly filled") {
    return [
      "Your part on this project is already started, and your tool holds some values: they are on the record and on your screen.",
      "Say in a sentence what is already there, then ask for the next value that is missing. Never offer to begin again, and never ask for a value your tool already holds.",
    ];
  }
  return [];
}

/**
 * AN AGENT OPENED BEFORE ITS TASK IS READY (the maintainer, 18 Dec 2026): the facts it is told on every turn while the task waits, never a
 * line to say. It says what it does and answers general questions, with patience; it starts nothing, asks for none of its task's facts and
 * sets nothing; the team lead is the host, and he gathers what is missing. Core's one answer to whether it waits is `taskWaits`.
 */
export function waitingFacts(waits: TaskWaits): string[] {
  const agent = (a: AgentId): string => CREW.find((c) => c.id === a)?.faces[0] ?? a;
  const fact = (f: GatheredFact): string => FACT_NAMES[f === "population" ? "population.served" : f];
  return [
    waits.on === "facts"
      ? `Your work on this project cannot start yet: the project record still needs ${waits.facts.map(fact).join(", ")}.`
      : `Your work on this project cannot start yet: ${agent(waits.agent)}'s work comes first.`,
    "Do not start your task. Ask for none of its facts, offer no chip that begins it, and set nothing on your tool or on the record.",
    "You are not assigned to this project yet. You may say what you do and what the person will get from it, and answer general questions about it, in natural language and with patience.",
    "The person may look around your tool, and you may offer to show how you work in the meantime.",
    "If the person tells you a fact about their project, thank them, say it goes on the Project record, and that Wellington will help them add it there. Do not use it to start your work.",
    waits.on === "facts"
      ? "Wellington is the host, and he gathers what is missing on the Project record. Say in one sentence that your work starts once the record has it, and that he is here to help with that. Do not ask for those facts yourself."
      : `Wellington is the host. Say in one sentence that your work starts after ${agent(waits.agent)}'s, and that he is here to show the way.`,
    ...PLAIN_WORDS_FACTS,
  ];
}

/** The same facts as a block for the turn. It goes last, so it stands over an opening that would invite the person to begin. */
export function waitingBlock(waits: TaskWaits): string {
  return ["# Your task waits", "", ...waitingFacts(waits).map((f) => `- ${f}`), "- This stands over anything above that tells you to invite the person to begin, or to ask for a value."].join("\n");
}

/** The fields every calculator agent's answer holds beside its own facts and values. */
export const ANSWER_FIELDS = {
  reply: { type: "string", description: "What you say. Plain prose: no headings, no lists." },
  handBack: { type: "string", enum: ["none", "wellington"], description: "\"wellington\" when your part is done and the place has him; \"none\" otherwise." },
  leftForNow: { type: "array", items: { type: "string" }, description: "The keys of asks the visitor said to leave for now." },
  /** The chips under the reply (rule 43), as every other agent's answer carries them. Read with core's `readChips`. */
  answers: ANSWERS_SCHEMA,
} as const;

/** Reads the keys left for now: only ones this agent asks for. */
export function readLeft(value: unknown, keys: readonly string[]): string[] {
  return Array.isArray(value) ? [...new Set(value.filter((v): v is string => typeof v === "string" && keys.includes(v)))] : [];
}
