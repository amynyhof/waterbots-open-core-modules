/**
 * WELLINGTON'S ANSWER, CHECKED RATHER THAN TRUSTED. Carried from the open site (`api/_wellingtonAnswer.ts` and the browser's
 * second check, commit 0f16957), with the closed lists from core.
 *
 * A route is a field, never read out of prose. A site acts on the fields and never on his words.
 *
 * HE WRITES NO FACT (the one-console sprint, 12 Dec 2026; `docs/who-writes-each-fact.md`). He hosts, explains, and points to the field:
 * the person fills in the record form (`@waterbots/core/RecordForm`), and core writes it. His answer carries no project fact, and nothing
 * in it is read out of a sentence. It names the one field he is asking about (`asking`, a row of the form), and the site outlines it.
 */
import { ANSWERS_SCHEMA, readChips } from "@waterbots/core/chips";
import { TEAM_LEAD_ROWS, fieldChips, type FieldChip, type RecordRowKey } from "@waterbots/core/recordRows";
import type { TeamLeadPlace } from "@waterbots/core/places";
import { americanSpelling } from "@waterbots/core/spelling";
import { KEEP_CHATTING } from "@waterbots/core/consoleWords";
import { PREFILL_ROWS, type Fill } from "@waterbots/core/prefill";

/** His fills, as far as their shape goes: a box core prefills, a value as text, and a unit only on the count. Core checks the rest. */
function readFills(value: unknown): Fill[] {
  if (!Array.isArray(value)) return [];
  const out: Fill[] = [];
  for (const f of value.slice(0, 12)) {
    if (typeof f !== "object" || f === null) continue;
    const { box, value: v, unit } = f as Record<string, unknown>;
    if (typeof box !== "string" || !(PREFILL_ROWS as readonly string[]).includes(box)) continue;
    if (typeof v !== "string" && typeof v !== "number") continue;
    out.push({ box: box as Fill["box"], value: String(v), ...(box === "population" && (unit === "people" || unit === "households") ? { unit } : {}) });
  }
  return out;
}

/** No "Keep chatting" in the lobby: chatting is all the lobby does (the maintainer's walk of 24 Dec, F1.109). Elsewhere his chips are as he gave them. */
function withoutKeepChatting<T>(chips: T[], lobby: boolean): T[] {
  if (!lobby) return chips;
  return chips.filter((c) => !(typeof c === "string" && c.trim().toLowerCase() === KEEP_CHATTING.toLowerCase()));
}

/** Where he sends the visitor this turn. "quantification" is Calvin, "water" is Violet, "map" is Bridget. */
export const ROUTES = ["none", "eligibility", "quantification", "water", "map", "paid"] as const;
export type Route = (typeof ROUTES)[number];

/**
 * THE ROWS HE MAY POINT TO: core's `TEAM_LEAD_ROWS`, every row of the form but three. He never names a type or a class (core works the type
 * out, and Phoebe asks the class), and the basin has no box (it is pinned on the map). A row outside it gives no field chips (`fieldChips`).
 */
export const HIS_ROWS: readonly RecordRowKey[] = TEAM_LEAD_ROWS;

export interface WellingtonAnswer {
  reply: string;
  /** The one field of the record form this reply asks the person to fill in. The site outlines it (`RecordForm`'s `asking`). */
  asking?: RecordRowKey;
  /** Chips that answer the question the reply ends with (core's `readChips`). Empty whenever he asks about a field (`asking`). */
  answers: string[];
  /**
   * THE FIELD'S OWN CHIPS (round 3, item 3; the form ruling's point 7): when he asks about a field with a fixed list, its options in core's
   * words, each carrying the field and the value. A picked chip is the person's write through the form (core's `chipWrite`), never chat.
   * Left out when he asks about no field, or about one with no fixed list (a name, a number): then no chip that looks like an answer shows.
   */
  fieldChips?: FieldChip[];
  route: Route;
  abstained: boolean;
  abstentionTopic?: string;
  /**
   * PREFILL (the maintainer's decision of 15 Dec, findings 8 and 9): the boxes and values he heard in the person's own words this turn. The site
   * hands them to core's `prefillForm` with the person's words, and core writes or refuses each one; core's `prefillLine` says what went in.
   * Left out when he heard none. In the lobby there is no form yet: the site keeps the person's lobby words and his fills, and hands them
   * to `prefillForm` when the form opens, so the description and the country they gave reach it the same way.
   */
  fill?: Fill[];
  /**
   * Home only: the id of the one project of the person's, from the list the site gave, that he points them to. Never an id that was
   * not in the list. Left out when he points at none.
   */
  openProject?: string;
}

/** Where he is speaking, and what the site listed. */
export interface Known {
  /** Where he is speaking. In the lobby chat and on Home there is no record: no field to point to, and the route is "none". */
  place?: TeamLeadPlace;
  /** On Home: the ids of the projects the site listed. A project he points to must be one of them. */
  projectIds?: readonly string[];
}

/**
 * His own name and role under a header that already names him (the walk of 6 Dec, item 5): "I'm Wellington, the Team Lead, and our team
 * matches..." becomes "Our team matches...". Only a start of the reply is taken off, and only when words are left after it. The header
 * names him in the lobby, on Home and at every door, so this holds everywhere.
 */
export function withoutSelfIntro(reply: string): string {
  const intro = /^\s*(?:(?:hi|hello|hey)[\s,!.]*)?(?:i['’]m|i am|this is|my name is)\s+wellington\b[^,.!?]*(?:,\s*(?:the\s+)?team\s+lead\b)?[,;]?\s*(?:and\s+|[.!]\s*)?/i;
  const rest = reply.replace(intro, "").trimStart();
  if (rest === "" || rest === reply.trimStart()) return reply;
  return rest.charAt(0).toUpperCase() + rest.slice(1);
}

/** True for an answer chip that repeats one of the two buttons the lobby shows, "Start screening" and "Sign up". */
export function repeatsLobbyButton(chip: string): boolean {
  return /^(?:the\s+)?(?:free\s+)?(?:start\s+)?(?:screening|sign\s*-?\s*up)$/i.test(chip.trim()) || /\b(?:start|begin|do|try|take|go\s+(?:for|with)|sign|register|create)\b[^.?!]{0,25}\b(?:screening|sign\s*-?\s*up|me\s+up|an?\s+account)\b/i.test(chip);
}

/** His answer, checked. Null when it holds no reply. */
export function readWellingtonAnswer(value: unknown, known: Known = {}): WellingtonAnswer | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  if (typeof v.reply !== "string" || v.reply.trim() === "") return null;
  const lobby = known.place === "lobby-chat";
  // HOME: he directs and answers only. His answer here has no field he asks about and no route.
  if (known.place === "home") return readHomeAnswer(v, v.reply, known.projectIds ?? []);

  // An unknown route is "none", never an invented destination. The lobby chat has no desk to send anyone to, and on the
  // paid site the visitor is there already.
  let route: Route = ROUTES.find((r) => r === v.route) ?? "none";
  if (lobby || (known.place === "paid-site" && route === "paid")) route = "none";

  const abstained = v.abstained === true;
  const topic = typeof v.abstentionTopic === "string" ? v.abstentionTopic.trim() : "";
  // The field he points to: one of the form's rows, and none in the lobby, where there is no form.
  const asking = lobby ? undefined : HIS_ROWS.find((k) => k === v.asking);
  const reply = americanSpelling(withoutSelfIntro(v.reply.trim()));
  // In the lobby the site draws "Start screening" and "Sign up": no answer chip says the same.
  const given: unknown = lobby && Array.isArray(v.answers) ? v.answers.filter((c) => typeof c !== "string" || !repeatsLobbyButton(c)) : v.answers;
  // A question about a field is answered on the field: its own options as chips, or none. His own chips never stand in for them.
  const own = asking === undefined ? [] : fieldChips(asking);
  const fills = readFills(v.fill);
  return {
    reply,
    ...(asking !== undefined ? { asking } : {}),
    // In the lobby no answer chip says "Keep chatting" (F1.109); the site draws "Start screening" and "Sign up".
    answers: asking === undefined ? withoutKeepChatting(readChips(given, reply).map(americanSpelling), lobby) : [],
    ...(own.length > 0 ? { fieldChips: own } : {}),
    ...(fills.length > 0 ? { fill: fills } : {}),
    route,
    abstained,
    ...(abstained && topic ? { abstentionTopic: topic } : {}),
  };
}

/** His answer on Home: the reply, the chips, the one project he points to, and whether he abstained. Nothing else is read. */
function readHomeAnswer(v: Record<string, unknown>, reply: string, projectIds: readonly string[]): WellingtonAnswer {
  const abstained = v.abstained === true;
  const topic = typeof v.abstentionTopic === "string" ? v.abstentionTopic.trim() : "";
  const open = typeof v.openProject === "string" && projectIds.includes(v.openProject) ? v.openProject : undefined;
  const said = americanSpelling(withoutSelfIntro(reply.trim()));
  return {
    reply: said,
    answers: readChips(v.answers, said).map(americanSpelling),
    route: "none",
    abstained,
    ...(abstained && topic ? { abstentionTopic: topic } : {}),
    ...(open !== undefined ? { openProject: open } : {}),
  };
}

/**
 * The shape he returns on Home: no field he asks about and no route, because no project is open. `openProject` may only be one of the
 * ids the site listed.
 */
export function wellingtonHomeResponseSchema(projectIds: readonly string[]): Record<string, unknown> {
  return {
    type: "object" as const,
    properties: {
      reply: { type: "string", description: "Wellington's message. Prose only — no headings, no citation text, no markers." },
      answers: ANSWERS_SCHEMA,
      ...(projectIds.length === 0
        ? {}
        : { openProject: { type: "string", enum: [...projectIds], description: "The id of the one project in the person's list that you point them to, or leave this out." } }),
      abstained: { type: "boolean", description: "True only when the question falls outside every lane." },
      abstentionTopic: { type: "string", description: "A few words naming what was asked about, when abstaining." },
    },
    required: ["reply", "answers", "abstained"],
    additionalProperties: false,
  };
}

/** The shape he returns at a place: the Home shape on Home, his usual one elsewhere. */
export function wellingtonResponseSchema(place: TeamLeadPlace, projectIds: readonly string[] = []): Record<string, unknown> {
  return place === "home" ? wellingtonHomeResponseSchema(projectIds) : WELLINGTON_RESPONSE_SCHEMA;
}

/** The shape he returns. */
export const WELLINGTON_RESPONSE_SCHEMA = {
  type: "object" as const,
  properties: {
    reply: { type: "string", description: "Wellington's message. Prose only — no headings, no citation text, no markers." },
    answers: ANSWERS_SCHEMA,
    route: {
      type: "string",
      enum: [...ROUTES],
      description: 'Where the visitor is being sent this turn, or "none". "quantification" is Calvin, carbon; "water" is Violet, volumetric water benefits; "map" is Bridget.',
    },
    asking: {
      type: "string",
      enum: [...HIS_ROWS],
      description: "The one field of the project record form you are asking the person to fill in, when you ask for one; leave it out otherwise. When you set it, the field's own choices are shown as chips, so your answers are not shown.",
    },
    fill: {
      type: "array",
      description: "The boxes of the record form the person has just told you in their own words, each with its value: a country as its three-letter code, a count as digits with its unit, a choice as its listed value, and a town, district or region they name as `placeWords`, in their words (F1.183). Only what they said, never a guess. Core checks each one and fills in only those it takes, and the site then tells the person what went in. So never ask the person to fill in a box you send here, and never set `asking` to one: ask for the next blank box. Leave it out when they told you none.",
      items: {
        type: "object",
        properties: {
          box: { type: "string", enum: [...PREFILL_ROWS] },
          value: { type: "string" },
          unit: { type: "string", enum: ["people", "households"] },
        },
        required: ["box", "value"],
        additionalProperties: false,
      },
    },
    abstained: { type: "boolean", description: "True only when the question falls outside every lane." },
    abstentionTopic: { type: "string", description: "A few words naming what was asked about, when abstaining." },
  },
  required: ["reply", "answers", "route", "abstained"],
  additionalProperties: false,
};
