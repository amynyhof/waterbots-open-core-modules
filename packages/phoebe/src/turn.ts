/**
 * ONE OF PHOEBE'S TURNS: what she is handed, in what order, and every check on her answer. Carried from the open site
 * (`api/phoebe.ts`, `api/_record.ts`, `api/_door.ts` and `src/lib/phoebeClient.ts`, commit 0f16957), as pure functions a
 * site calls around its own call to the model.
 *
 * A site does this on each turn:
 *   1. `phoebeTurn(...)` gives the blocks after her instructions, in order: the cards, the door, the record, the
 *      worksheet, the visit notes. On a further call for the same question, `again: true` adds core's `FINISH_NOTE`.
 *   2. It reads each answer with `readPhoebeAnswer`, then asks `phoebeNext` what comes next. A card set she names comes on
 *      the next pass, with `nextSets`. A reply that leaves the person waiting goes again under core's one limit (`afterReply`:
 *      one follow-up for one message), then what there is is shown. At most `MAX_PASSES` calls; it is one answer to the visitor.
 *   3. On the opened turn, `openedAnswer` drops every row, test and sort: the worksheet waits for message 2.
 * The site keeps the model call and its key, the limits, streaming, buttons, chips on screen and saving.
 *
 * Her output is checked, not trusted. It calls no model.
 */
import { PERSON_TEXT_NOTE, personText } from "@waterbots/core/personText";
import { PLAIN_WORDS_FACTS, partOpening, waitingBlock } from "@waterbots/core/chat";
import type { PartState, TaskWaits } from "@waterbots/core/agentMap";
import { readChips } from "@waterbots/core/chips";
import { doorBlock, type DoorFacts } from "@waterbots/core/places";
import { knownKindFacts } from "@waterbots/core/projectKinds";
import { classWords, stageWords, typeWords } from "@waterbots/core/projectWords";
import { BECAUSE_LIMIT, underTodaysRules, type ProjectRecord } from "@waterbots/core/record";
import { readHandBack, type HandBack } from "@waterbots/core/reply";
import { withoutSelfIntro } from "@waterbots/core/selfIntro";
import { americanSpelling } from "@waterbots/core/spelling";
import { readPhoebeGuardFields, readPhoebeLearned, type PhoebeKnown, type PhoebeLearned } from "./learned.js";
import { FINISH_NOTE, FOLLOW_UP_LIMIT, afterReply } from "@waterbots/core/lookUp";
import {
  HER_PACKS,
  PATHWAY_STATE_IDS,
  PATHWAY_STATE_LABEL,
  READINESS_LABEL,
  ROW_STATE_IDS,
  ROW_STATE_LABEL,
  TOOL_SECTIONS,
  pathwayStateOf,
  readinessOf,
  rowsFor,
  section,
  verdictRows,
  type RowContext,
} from "./generated/worksheet.generated.js";
import { worksheetToolKeys } from "./toolKeys.js";
import { CARD_SETS, MAX_PASSES, cardsBlock, setsFor, type CardSet, type PhoebeDoor } from "./instructions.js";
import { classFor } from "./reading.js";
import { applyStateOf, applyUpdates, contextFor, nothingLeftToAsk, pathwayName, type RowStateId, type PathwayStateId, type Sheet } from "./worksheet.js";

// ── Where she is ────────────────────────────────────────────────────────────────────────────────────────────────────

/** The block that says which door she is at, and what that door gives her. */
export function phoebeDoorBlock(door: PhoebeDoor): string {
  switch (door) {
    case "free-site":
      return "# Where you are\n\nYou are at the Free site door of rule 21. Wellington leads, and the project record is what this visit has gathered. You work at the screen level: you use your tools and keep no memory. When your part is done, or a question is not yours, Wellington joins the visitor in this chat with the next step.";
    case "agent-commons":
      return "# Where you are\n\nYou are at the Agent Commons door of rule 21. The visitor opened you alone. There is no project record, no Wellington and no other step here: ask for each fact you need yourself, and never send anyone to Wellington or to a step. What the visitor told you in this chat is all there is. Your hand-back field sends the visitor back to where they opened you.";
    case "paid-site":
      return "# Where you are\n\nYou are at the Paid site door of rule 21. The project record is the Project Record page.";
    case "mcp":
      return "# Where you are\n\nYou are at the MCP door of rule 21. The visitor's own AI is asking. There is no project record: what it gives you, and the visitor confirms, is all there is.";
  }
}

// ── The record, as she reads it ─────────────────────────────────────────────────────────────────────────────────────

/** The heading her instructions name. */
export const RECORD_HEADING = "What the visitor has already told Wellington";

/** The record's field lines, only those that were said. The words for a type, a class and a stage are core's one copy. */
export function recordLines(record: Pick<ProjectRecord, "facts" | "place">): string[] {
  const { facts, place } = record;
  const lines: string[] = [];
  if (facts.does) lines.push(`- What it does: ${personText(facts.does.value)}`);
  if (facts.type) {
    const words = typeWords(facts.type.value);
    lines.push(`- What type: ${words ? `${words.name} — ${words.plain}` : facts.type.value}`);
  }
  // Under today's rules the source and the treatment are said as the facts they are; a screening made before them keeps its class.
  if (underTodaysRules(facts)) for (const line of knownKindFacts(facts)) lines.push(`- ${line}`);
  else if (facts.technologyClass) {
    const words = classWords(facts.technologyClass.value);
    lines.push(`- Which class of drinking-water project: ${words ? `${words.name} — ${words.plain}` : facts.technologyClass.value}`);
  }
  const stage = facts.stage ? stageWords(facts.stage.value) : undefined;
  if (stage) lines.push(`- Stage: ${stage.words} — ${stage.plain}`);
  if (facts.startDate) lines.push(`- Started running: ${facts.startDate.value}`);
  const served = facts.population?.value;
  if (served?.served !== undefined && served.mode !== undefined) {
    const unit = served.served === 1 ? (served.mode === "people" ? "person" : "household") : served.mode;
    lines.push(`- People served: ${served.served.toLocaleString("en-US")} ${unit}, as the visitor said it`);
  }
  const where = place.words?.value === undefined ? place.country?.value : personText(place.words.value);
  if (where) lines.push(`- Where it is: ${where}`);
  if (facts.name) lines.push(`- What it is called: ${personText(facts.name)}`);
  // The person's own words are data (the walk of 15 Dec, waiting item 15).
  if (facts.does !== undefined || place.words !== undefined || facts.name !== undefined) lines.push(`- ${PERSON_TEXT_NOTE}`);
  return lines;
}

/** The record block, or null when it holds nothing she reads. */
export function recordBlock(record: Pick<ProjectRecord, "facts" | "place">): string | null {
  const lines = recordLines(record);
  if (lines.length === 0) return null;
  return [
    `# ${RECORD_HEADING}`,
    "",
    "These are the visitor’s own words about their project, carried from the desk so they need not say them twice. They are facts about the project and never a verdict on any row of your worksheet; only the cards decide that.",
    "",
    ...lines,
  ].join("\n");
}

/** The visit notes after the record, or null when neither applies. */
export function phoebeNotesBlock(notes: { opened?: boolean; introduced?: boolean; eligibilityDone?: boolean; factsChanged?: boolean; reread?: boolean; part?: PartState; waits?: TaskWaits | null }): string | null {
  // HER CHECK WAITS (the maintainer, 18 Dec: how a free screening works). On a site Wellington gathers the basic facts; opened before the
  // record has them, she says what she does and starts nothing. Nothing else in this block applies while it waits.
  if (notes.waits) {
    const first = notes.opened
      ? `The visitor has just opened Eligibility. This is your message 1, on its own: a short, warm hi, then one or two brief lines on what you do${notes.introduced ? "" : " and who it helps"}. Never say your name or "welcome": the header names you. No invitation to begin, no chip that offers to begin, no question about the project, no rows, pathways or sorts, and no read on either pathway.`
      : null;
    return [first, waitingBlock(notes.waits)].filter((b): b is string => b !== null).join("\n\n");
  }
  const extra: string[] = [];
  if (notes.reread && !notes.opened) extra.push(REREAD_NOTE);
  if (notes.factsChanged && !notes.opened) {
    extra.push(
      "A fact your readings rest on has changed since you worked them out, such as the source or the treatment. Each pathway's read is off the record. Work out every row and each pathway's read again from the facts as they stand.",
    );
  }
  // A CHECK ALREADY ENDED OR STARTED (the walk of 15 Dec, findings 34 and 35): she opens from facts, where things stand and what is next, and
  // never offers to begin again. Core's one answer, `partState(record, "phoebe")`.
  if (notes.opened && (notes.part === "finished" || notes.part === "partly filled")) {
    extra.push(
      [
        notes.part === "finished"
          ? "The visitor has just opened Eligibility, and your check of this project has already ended: your readings are on the worksheet beside you."
          : "The visitor has just opened Eligibility, and your check of this project is already started: some rows on the worksheet beside you have answers.",
        ...partOpening(notes.part),
        'This is your message 1. Never say your name or "welcome": the header names you. No invitation to begin, and no chip that offers to begin.',
      ].join(" "),
    );
  } else if (notes.opened) {
    extra.push(
      notes.introduced
        ? 'The visitor has just opened Eligibility, and Wellington introduced you in this chat. Do not repeat him, and do not say again who you are or what you do. This is your message 1, on its own: a short, warm hi first, then a warm line with some personality and an invitation to begin. Never say your name, your step or "welcome". It comes before every other rule: no question about the project, no rows, pathways or sorts, no "in beta", and no read on either pathway.'
        : 'The visitor has just opened Eligibility. This is your message 1, on its own: a short, warm hi first, then a warm line with some personality, one brief line on what you will do, then an invitation to begin. Never say your name or your role, and never "welcome": the header names you. It comes before every other rule: no question about the project, no rows, pathways or sorts, no "in beta", and no read on either pathway.',
    );
  }
  if (notes.eligibilityDone) {
    extra.push(
      'Every row you ask on this site has a verdict for this visit. Close with your verdict only: for each pathway, the read at the end of its part of "What the worksheet shows", in its own word (likely, unlikely, or more to learn, naming what a Fixable row needs), and why. Never call a pathway likely when its read is not. Then say Wellington will join with the next step, and set handBack to "wellington". Do not list or mention anything done later, and name no one who works on a later step. Never send them back to him.',
    );
  }
  // Plain words (F1.85), on every turn she has notes for.
  if (extra.length) extra.push(PLAIN_WORDS_FACTS.join(" "));
  return extra.length ? extra.join("\n\n") : null;
}

/** The line the model reads on the opened turn, where the visitor typed nothing. Never shown as theirs. */
export const OPENED_TURN = "(The visitor opened Eligibility.)";

// ── The worksheet, as she reads it ──────────────────────────────────────────────────────────────────────────────────

/** The heading her instructions name. */
export const WORKSHEET_HEADING = "What the worksheet shows";

/** The worksheet block: each pack's pathway, its rows with what each state carries, and the read those rows give. */
export function worksheetBlock(sheet: Sheet, gsClass: string): string {
  const parts: string[] = [
    `# ${WORKSHEET_HEADING}`,
    "",
    "Your eligibility worksheet as it stands for this visit. Every verdict below is one you set earlier in this conversation, from what the visitor told you; a row not listed has not been looked at. Ask in the order of questions in your rules, do not ask again for what a Met row already settled, and when the visitor asks where a row stands, read it from here. The read at the end of each pathway is worked out from these rows, and it is what the screen shows — never say a different one.",
  ];
  for (const pack of HER_PACKS) {
    const found = section(pack);
    if (!found) continue;
    const context = contextFor(sheet, pack, gsClass);
    const held = sheet.rows[pack] ?? {};
    const states = Object.fromEntries(Object.entries(held).map(([id, row]) => [id, row.state]));
    parts.push("", `## ${pathwayName(pack)} — ${PATHWAY_STATE_LABEL[pathwayStateOf(pack, states, context)]}`, "");
    for (const row of rowsFor(pack, context).filter((r) => r.asked === "eligibility")) {
      const status = held[row.id];
      if (!status) {
        parts.push(`- ${row.id}: ${ROW_STATE_LABEL.unchecked}.`);
        continue;
      }
      const label = ROW_STATE_LABEL[status.state] ?? PATHWAY_STATE_LABEL[status.state] ?? status.state;
      const carried = status.because ? ` — ${status.because}` : "";
      const routes = status.routes?.length ? ` — route${status.routes.length > 1 ? "s" : ""} ${status.routes.join(", ")}` : "";
      parts.push(`- ${row.id}: ${label}${carried}${routes}.`);
    }
    for (const word of sheet.sorts[pack] ?? []) {
      const isVersion = found.versionFlags.some((entry) => entry.id === word);
      parts.push(`- ${isVersion ? "Version" : "Which kind of project"}: ${word}.`);
    }
    parts.push("", `The read from these rows: **${READINESS_LABEL[readinessOf(pack, states, context)]}**.`);
  }
  parts.push("", `To mark a row for the visitor, set focus to its tool key, "wb-row-<pack>-<id>", on every question about a criterion, carbon rows included. The packs here: ${HER_PACKS.join(", ")}.`);
  return parts.join("\n");
}

// ── The cards for this turn ─────────────────────────────────────────────────────────────────────────────────────────

/** Each pack's pathway state, and how many rows she asks there still have no verdict. */
export function pathwaysOf(sheet: Sheet, gsClass: string): { pack: string; state: string; open: number }[] {
  return HER_PACKS.map((pack) => {
    const context = contextFor(sheet, pack, gsClass);
    const held = sheet.rows[pack] ?? {};
    const states = Object.fromEntries(Object.entries(held).map(([id, row]) => [id, row.state]));
    const open = verdictRows(pack, context).filter((row) => (states[row.id] ?? "unchecked") === "unchecked").length;
    return { pack, state: pathwayStateOf(pack, states, context), open };
  });
}

/** True when every row she asks on a pathway is Met: one of the two doors to the considerations. */
export function allMet(sheet: Sheet, gsClass: string): boolean {
  return HER_PACKS.some((pack) => {
    const rows = verdictRows(pack, contextFor(sheet, pack, gsClass));
    return rows.length > 0 && rows.every((row) => sheet.rows[pack]?.[row.id]?.state === "met");
  });
}

// ── One turn ────────────────────────────────────────────────────────────────────────────────────────────────────────

export interface PhoebeTurnInput {
  door: PhoebeDoor;
  /** The shared record. None in the Agent Commons or at MCP. Its `agents` say when a fact her readings rest on changed. */
  record?: (Pick<ProjectRecord, "facts" | "place"> & Partial<Pick<ProjectRecord, "agents">>) | null;
  /** The door's plain facts, from the site. */
  doorFacts?: DoorFacts;
  /** Her worksheet as it stands. */
  sheet: Sheet;
  /** Sets the visit has already been given. */
  loaded?: readonly string[];
  /** The visitor has just opened her chat. */
  opened?: boolean;
  /** Wellington's line shows above her first answer. */
  introduced?: boolean;
  /** Every row she asks has a verdict for this visit. */
  eligibilityDone?: boolean;
  /** Where her part stands, from core's one call: `partState(record, "phoebe")`. Her first message opens from it. */
  part?: PartState;
  /** Set while her check waits on the record (core's `taskWaits(map, "phoebe")`): she says what she does and starts nothing. A site holds her answer with `waitingAnswer`. */
  waits?: TaskWaits | null;
  /** A further call for the same question. */
  again?: boolean;
  /** A further call because her own changes ended her check (`closesOnStaleRead`): the sheet passed is the one with them applied. */
  reread?: boolean;
  /** The sets for a further call (`nextSets`). Left out, the turn's own. */
  sets?: readonly CardSet[];
}

export interface PhoebeTurn {
  /** The card sets this call has. A site keeps them, and sends them back as `loaded` on the next ask. */
  sets: CardSet[];
  /** The blocks after her instructions, in order. The first is the cards: a site may cache it on its own. */
  blocks: string[];
  /** Each pack's pathway, for `nextSets`. */
  pathways: { pack: string; state: string; open: number }[];
}

/** What she is handed on one call, after her instructions. */
export function phoebeTurn(input: PhoebeTurnInput): PhoebeTurn {
  const record = input.record ?? null;
  const gsClass = record ? classFor(record) : "";
  const pathways = pathwaysOf(input.sheet, gsClass);
  const sets =
    input.sets !== undefined
      ? [...input.sets]
      : setsFor({ pathways, loaded: input.loaded ?? [], allMet: allMet(input.sheet, gsClass), running: record?.facts.stage?.value === "running" });
  const opened = input.opened === true;
  const notes = phoebeNotesBlock({ opened, introduced: opened && input.introduced === true, eligibilityDone: input.eligibilityDone === true, factsChanged: record?.agents?.phoebe?.factsChanged === true, reread: input.reread === true, ...(input.part === undefined ? {} : { part: input.part }), ...(input.waits ? { waits: input.waits } : {}) });
  const recordText = record ? recordBlock(record) : null;
  // Not on her first turn: the sheet is empty then, and it pulls against message 1.
  const sheetText = !opened && Object.keys(input.sheet.rows).length + Object.keys(input.sheet.sorts).length > 0 ? worksheetBlock(input.sheet, gsClass) : null;
  const blocks = [cardsBlock(sets), phoebeDoorBlock(input.door), doorBlock(input.door, input.doorFacts, "# This door's facts"), recordText, sheetText, notes, input.again ? FINISH_NOTE : null].filter((b): b is string => b !== null);
  return { sets, blocks, pathways };
}

// ── Her answer, checked ─────────────────────────────────────────────────────────────────────────────────────────────

export interface PhoebeAnswer {
  reply: string;
  /** Chips that answer the question the reply ends with. */
  answers: string[];
  /** Card tokens, `section:set/id`. A site renders each one's citation with `citationFor`. */
  cited: string[];
  rows: { pack: string; id: string; state: string; because?: string; routes?: string[] }[];
  pathways: { pack: string; id: string; state: string; because?: string }[];
  sorts: { pack: string; value: string }[];
  needCards: "none" | CardSet;
  /**
   * The row her question is about, as its tool key, when it is one the worksheet really has (`worksheetToolKeys`, core's `readFocus`). Carbon rows count like any
   * other. Left out when she named none, or one that is not a row: nothing moves then. A site passes it to `EligibilityWorksheet` as `focusKey`.
   */
  focus?: string;
  /**
   * What the visitor stated or confirmed to her, held to their own words (core's guard): the stage, and the source, the treatment and whether the source
   * water is safe. A site puts it on the record with `addPhoebeFacts`, so what any agent hears is in the one record. Left out when nothing was kept.
   */
  context?: PhoebeLearned;
  /** The key of the one fact this reply asks for. The site passes it back as `asked` on the next turn. */
  asking?: string;
  handBack: HandBack;
  showTool: boolean;
  learnMore: string;
  abstained: boolean;
  abstentionTopic?: string;
  /**
   * SET WHEN HER CLOSING WAS WRITTEN ON A STALE READ (Grok's attack on 117): her own verdicts this answer end her check, so the read she
   * closed on is no longer the one on the worksheet. Her reply, chips, citations and "Learn more" are withheld (empty): there is nothing to
   * show. The value is the worksheet with her verdicts applied. The site saves her verdicts as usual and asks her once more for the same
   * message, with this sheet and `reread: true`; that answer is the one shown. Never set on a call made with `reread: true`.
   */
  askAgain?: Sheet;
}

/** What the site knows of the call when it reads her answer, so core can tell a stale closing (`closesOnStaleRead`). */
export interface PhoebeCall {
  /** The worksheet as it stood before this answer: the one passed to `phoebeTurn`. */
  sheet?: Sheet;
  /** Her rows' class, `classFor(record)`. */
  gsClass?: string;
  /** This call was the one further call (`askAgain`). Its answer is final, whatever it changes. */
  reread?: boolean;
  /** The visitor has just opened her chat: message 1 sets nothing (`openedAnswer`), so it is never stale. */
  opened?: boolean;
}

/** The longest "Learn more about …" topic shown; longer is dropped, not cut. */
export const MAX_LEARN_MORE_CHARS = 48;

const TOKEN = /^([a-z][a-z0-9-]*):([a-z]+)\/([A-Za-z0-9-]+)$/;
const CARD_SET_WORDS = ["applies", "eligibility", "feasibility", "routes"];
const SECTION_IDS = TOOL_SECTIONS.map((s) => s.sectionId);
const CARRIES_A_SENTENCE = ["met", "fixable", "unknown", "blocked"];

const field = (o: Record<string, unknown>, key: string): string => (typeof o[key] === "string" ? (o[key] as string) : "");
const objects = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.filter((v): v is Record<string, unknown> => typeof v === "object" && v !== null) : []);

/** The card set an answer asks for, or "none". */
export function needsOf(value: unknown): CardSet | "none" {
  const asked = typeof value === "object" && value !== null ? (value as Record<string, unknown>).needCards : undefined;
  return (CARD_SETS as readonly unknown[]).includes(asked) ? (asked as CardSet) : "none";
}

/**
 * Her answer, held to the tool files. Null when the reply is missing or empty. A row that does not exist in that pack, a
 * state off the list, a Fixable row with no route from its own list, a Blocked row whose card says it can be fixed, a
 * state with no sentence, or a sentence over the limit: each is dropped whole. Every path her reply closes is saved: a
 * test that does not apply, or a Blocked row where the card allows one.
 */
export function readPhoebeAnswer(value: unknown, known: PhoebeKnown & PhoebeCall = {}): PhoebeAnswer | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  if (typeof v.reply !== "string" || v.reply.trim() === "") return null;

  const cited: string[] = [];
  for (const raw of Array.isArray(v.cited) ? v.cited : []) {
    if (typeof raw !== "string") continue;
    const token = raw.trim();
    const match = token.match(TOKEN);
    if (!match || !SECTION_IDS.includes(match[1] ?? "") || !CARD_SET_WORDS.includes(match[2] ?? "")) continue;
    if (!cited.includes(token)) cited.push(token);
  }

  const rows: PhoebeAnswer["rows"] = [];
  // A "does this apply" row written as a criterion (the walks of 11 Dec): "Met" is "Applies", "Not met" is "Does not apply" (`applyStateOf`).
  const applyRows: PhoebeAnswer["pathways"] = [];
  for (const u of objects(v.rows)) {
    const pack = field(u, "pack");
    const id = field(u, "id");
    const state = field(u, "state");
    const row = section(pack)?.rows.find((r) => r.id === id);
    if (!row) continue;
    if (row.takes.of === "pathway-state") {
      const as = applyStateOf(state);
      const because = field(u, "because").trim();
      if (as === null || as === "unchecked" || (as === "does-not-apply" && because === "") || because.length > BECAUSE_LIMIT) continue;
      applyRows.push({ pack, id, state: as, ...(because ? { because } : {}) });
      continue;
    }
    if (!(ROW_STATE_IDS as readonly string[]).includes(state) || state === "unchecked") continue;
    const because = field(u, "because").trim();
    const routes = Array.isArray(u.routes) ? u.routes.filter((r): r is string => typeof r === "string" && row.routes.includes(r)) : [];
    if (state === "fixable" && routes.length === 0) continue;
    if (state === "blocked" && row.fixable === "yes") continue;
    if (CARRIES_A_SENTENCE.includes(state) && because === "") continue;
    if (because.length > BECAUSE_LIMIT) continue;
    rows.push({ pack, id, state, ...(because ? { because } : {}), ...(routes.length ? { routes } : {}) });
  }

  // Her own pathway answers come after, so where she wrote both, the pathway answer is the one kept.
  const pathways: PhoebeAnswer["pathways"] = [...applyRows];
  for (const u of objects(v.pathways)) {
    const pack = field(u, "pack");
    const id = field(u, "id");
    const state = applyStateOf(field(u, "state")) ?? "";
    const row = section(pack)?.rows.find((r) => r.id === id);
    if (!row || row.takes.of !== "pathway-state") continue;
    if (!(PATHWAY_STATE_IDS as readonly string[]).includes(state) || state === "unchecked") continue;
    const because = field(u, "because").trim();
    // A pathway that does not apply says why: that sentence is all a visitor gets from it.
    if (state === "does-not-apply" && because === "") continue;
    if (because.length > BECAUSE_LIMIT) continue;
    const already = pathways.findIndex((p) => p.pack === pack && p.id === id);
    if (already >= 0) pathways.splice(already, 1);
    pathways.push({ pack, id, state, ...(because ? { because } : {}) });
  }

  // A word that sorts the rows is one of that pack's own. "all" is refused: an absent key already says it.
  const sorts: PhoebeAnswer["sorts"] = [];
  for (const u of objects(v.sorts)) {
    const pack = field(u, "pack");
    const word = field(u, "value");
    const found = section(pack);
    if (!found || word === "all") continue;
    if (!found.appliesTo.some((e) => e.id === word) && !found.versionFlags.some((e) => e.id === word)) continue;
    sorts.push({ pack, value: word });
  }

  // Saying it is saving it (14 Nov 2026): every path the reply closes is saved on the worksheet the same turn.
  for (const u of objects(v.closes)) {
    const pack = field(u, "pack");
    const id = field(u, "id");
    const because = field(u, "because").trim();
    const row = section(pack)?.rows.find((r) => r.id === id);
    if (!row || because === "" || because.length > BECAUSE_LIMIT) continue;
    if (row.takes.of === "pathway-state") {
      const at = pathways.findIndex((p) => p.pack === pack && p.id === id);
      const saved = { pack, id, state: "does-not-apply", because };
      if (at >= 0) pathways[at] = saved;
      else pathways.push(saved);
    } else if (row.fixable !== "yes") {
      const at = rows.findIndex((r) => r.pack === pack && r.id === id);
      const saved = { pack, id, state: "blocked", because };
      if (at >= 0) rows[at] = saved;
      else rows.push(saved);
    }
    // A row whose card says it can always be fixed is never Blocked, and is not saved.
  }

  const guard = readPhoebeGuardFields(v);
  const context = readPhoebeLearned(v.context, known, guard.asking, guard.heard);
  const abstained = v.abstained === true;
  const topic = field(v, "abstentionTopic").trim();
  const learnRaw = field(v, "learnMore").trim().replace(/[.?!]+$/, "");
  // Under a header that already names her: no name, no role and no "welcome" (7 Dec). American spelling in every word she writes.
  const reply = americanSpelling(withoutStockOpener(withoutSelfIntro(v.reply.trim(), "Phoebe", { keepHello: true })));
  const read: PhoebeAnswer = {
    reply,
    answers: readChips(v.answers, reply).map(americanSpelling),
    cited,
    rows: rows.map((r) => (r.because === undefined ? r : { ...r, because: americanSpelling(r.because) })),
    pathways: pathways.map((p) => (p.because === undefined ? p : { ...p, because: americanSpelling(p.because) })),
    sorts,
    ...(context !== undefined ? { context } : {}),
    ...(guard.asking !== undefined ? { asking: guard.asking } : {}),
    needCards: needsOf(v),
    ...(typeof v.focus === "string" && worksheetToolKeys().includes(v.focus.trim()) ? { focus: v.focus.trim() } : {}),
    handBack: readHandBack(v.handBack),
    showTool: v.showTool === true,
    learnMore: learnRaw.length <= MAX_LEARN_MORE_CHARS && !/[\n\r]/.test(learnRaw) ? americanSpelling(learnRaw) : "",
    abstained,
    ...(abstained && topic ? { abstentionTopic: americanSpelling(topic) } : {}),
  };
  return known.sheet === undefined || known.opened === true ? read : withheldIfStale(read, known.sheet, known.gsClass ?? "", known.reread === true);
}

/** Her answer with its closing withheld and `askAgain` set, when it closes on a stale read; otherwise as it is. */
export function withheldIfStale(answer: PhoebeAnswer, sheet: Sheet, gsClass: string, reread: boolean): PhoebeAnswer {
  if (!closesOnStaleRead(sheet, answer, gsClass, reread)) return answer;
  return { ...answer, reply: "", answers: [], cited: [], learnMore: "", showTool: false, askAgain: sheetAfter(sheet, answer) };
}

// ── Her closing follows the read as it stands after her own changes (the free preview's walk of 10 Dec) ──────────

/** The note on the further call: her changes are on the worksheet, and the read she closes with is the one shown there now. */
export const REREAD_NOTE =
  "# Your changes are on the worksheet\n\nThe verdicts you just set are now on the worksheet below, and the read at the end of each pathway is worked out from them. Answer the visitor's same message again, in full. Where you close, say each pathway's read exactly as it stands below: never a read from before these changes.";

/** Her answer's verdicts applied to the sheet: the worksheet as it stands after her own changes this turn. */
export function sheetAfter(sheet: Sheet, answer: Pick<PhoebeAnswer, "rows" | "pathways" | "sorts">): Sheet {
  return applyUpdates(sheet, {
    rows: answer.rows.map((r) => ({ pack: r.pack, id: r.id, state: r.state as RowStateId, ...(r.because ? { because: r.because } : {}), ...(r.routes ? { routes: r.routes } : {}) })),
    pathways: answer.pathways.map((p) => ({ pack: p.pack, id: p.id, state: p.state as PathwayStateId, ...(p.because ? { because: p.because } : {}) })),
    sorts: answer.sorts,
  });
}

/** Each pack's read as it stands after her own changes this turn, in the words the worksheet block uses. */
export function readsAfter(sheet: Sheet, answer: Pick<PhoebeAnswer, "rows" | "pathways" | "sorts">, gsClass: string): { pack: string; read: string }[] {
  const after = sheetAfter(sheet, answer);
  return HER_PACKS.map((pack) => {
    const states = Object.fromEntries(Object.entries(after.rows[pack] ?? {}).map(([id, row]) => [id, row.state]));
    return { pack, read: READINESS_LABEL[readinessOf(pack, states, contextFor(after, pack, gsClass))] ?? "" };
  });
}

/**
 * TRUE WHEN HER CLOSING WAS WRITTEN ON A READ HER OWN CHANGES HAVE MOVED ON FROM. Her worksheet block is the sheet as it stood before this
 * turn; a verdict she sets in the same answer that ends her check changes the read under her, and her closing words follow the old one. So
 * when her answer changes any verdict and her check is over after it (or she hands back), the site applies her changes and asks her once
 * more with `reread: true`, `eligibilityDone` and the new sheet: that answer is the one shown. ONCE ONLY, AND CORE KEEPS IT: on a call made
 * with `reread: true` this is always false, even when the model changes a row again, so the further call never asks for another.
 */
export function closesOnStaleRead(sheet: Sheet, answer: Pick<PhoebeAnswer, "rows" | "pathways" | "sorts" | "handBack">, gsClass: string, reread = false): boolean {
  if (reread) return false;
  const after = sheetAfter(sheet, answer);
  const changed = [...answer.rows, ...answer.pathways].some((u) => sheet.rows[u.pack]?.[u.id]?.state !== after.rows[u.pack]?.[u.id]?.state) || HER_PACKS.some((pack) => JSON.stringify(sheet.sorts[pack] ?? []) !== JSON.stringify(after.sorts[pack] ?? []));
  return changed && (nothingLeftToAsk(after, gsClass) || answer.handBack === "wellington");
}

/** The one scripted line she opened replies with (the walk of 8 Dec): taken off the start when words are left after it. Said later, or in her own words, it stays. */
const STOCK_OPENER = /^\s*I(?:['’]ll| will)? fill (?:in )?the eligibility check (?:in the middle of the screen )?as (?:we|you) talk[.,]\s*/i;

function withoutStockOpener(reply: string): string {
  const rest = reply.replace(STOCK_OPENER, "");
  return rest === reply || rest.trim() === "" ? reply : rest.charAt(0).toUpperCase() + rest.slice(1);
}

/**
 * Message 1 sets nothing: on the opened turn every row, test, sort and fact she returns is dropped. `asking` is kept (the walks of 11 Dec):
 * it sets nothing, and it is how a site ties the next message to her question. When she opens by asking what powers the pump, a tapped
 * "Solar" arrives with `asked: "pumpPower"` and is kept (`chosenIn`); without it, the tap could not be tied to her question.
 */
/** What a site does after one of her answers: send it, fetch the card set she named, ask once more, or say there is nothing to show. */
export type PhoebeNext = { next: "send"; reply: string } | { next: "cards"; set: CardSet } | { next: "again" } | { next: "nothing to show" };

/**
 * AFTER ONE OF HER ANSWERS (the attack on 125, 16 Dec, finding 3). `pass` is this call's number for the person's message; `followUps` is how
 * many follow-up calls it has had for a reply that left the person waiting. A card set she names comes on the next pass, up to `MAX_PASSES`:
 * fetching her cards is not a follow-up for a waiting reply. A waiting reply goes again only under core's one limit (`FOLLOW_UP_LIMIT`, one), and
 * never past `MAX_PASSES`; after that, what there is is shown without the promise, or nothing when nothing is left. A hand-back is sent.
 */
export function phoebeNext(answer: Pick<PhoebeAnswer, "reply" | "needCards" | "handBack">, call: { pass: number; followUps: number }): PhoebeNext {
  if (answer.needCards !== "none" && call.pass < MAX_PASSES) return { next: "cards", set: answer.needCards };
  if (answer.handBack !== "none") return { next: "send", reply: answer.reply };
  return afterReply(answer.reply, call.pass < MAX_PASSES ? call.followUps : FOLLOW_UP_LIMIT);
}

/** While her check waits she sets nothing, on any turn: her words and her chips are kept, and every row, sort, fact and question is dropped. */
export function waitingAnswer(answer: PhoebeAnswer): PhoebeAnswer {
  const { asking: _asking, ...held } = openedAnswer(answer);
  return held;
}

export function openedAnswer(answer: PhoebeAnswer): PhoebeAnswer {
  // ONLY WHAT THE OPENING TURN MAY KEEP (Grok's attack on 119): her words, her chips and the question she asks. Every other field is set to
  // its empty value here, so a field added to her answer later is dropped on this turn unless it is named.
  return {
    reply: answer.reply,
    answers: answer.answers,
    ...(answer.asking !== undefined ? { asking: answer.asking } : {}),
    cited: [],
    rows: [],
    pathways: [],
    sorts: [],
    needCards: "none",
    handBack: "none",
    showTool: false,
    learnMore: "",
    abstained: false,
  };
}

/** The class her rows are sorted by, from the record, for a site that draws her worksheet. */
export function rowContext(sheet: Sheet, pack: string, record: Pick<ProjectRecord, "facts"> | null): RowContext {
  return contextFor(sheet, pack, record ? classFor(record) : "");
}

