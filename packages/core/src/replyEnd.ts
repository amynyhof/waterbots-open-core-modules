/**
 * ONE MARKUP CLEANUP, FOR BOTH SITES (one record, the whole journey; the maintainer's ruling of 5 Dec 2026).
 *
 * A model sometimes writes the end of its own answer markup into the reply text: after its last sentence comes the rest of the JSON
 * (`", "handBack": "none", "leftForNow": [], "answers": [...]}`). Each site had its own copy of a repair; core holds the one. Core calls no
 * model (the sites make the call), so this is a pure function the site's adapter calls where it reads the model's reply, before the
 * length and reading checks (`reply.ts`).
 *
 * THE RULE: it works on the END of the text only.
 * - It looks for the first place where one of the answer's own fields starts (`ANSWER_FIELDS`, `chat.ts`): `"handBack":`, `"leftForNow":`
 *   or `"answers":`, written the way JSON writes a key.
 * - It removes from there to the end only when two things hold. First, the tail is a COMPLETE JSON object: the tail, with the opening
 *   brace the model's own string left behind put back, parses whole, as an object. A tail that stops short, or has a stray word, a
 *   missing bracket or anything after the closing brace, does not parse. Second, the text before the cut ends a sentence (a full stop,
 *   a question mark, an exclamation mark or an ellipsis, with any closing quote or bracket), so a cut never lands in the middle of prose.
 * - If either fails, the text is left exactly as it was, and `kept` says why, so a site can log the case.
 * - What comes before the cut is never changed, except that the quote and the comma that closed the model's own string, and a code
 *   fence that opened the markup, go with the tail, and the space left at the end is trimmed.
 * It never cuts a sentence, a number, or a quote the model wrote as prose: prose that merely contains a quote, a bracket or a brace
 * has no answer field after it written as a key.
 *
 * THE SAME RULE FOR THE TAG FORM. A model sometimes writes the answer as tags instead: the reply's closing tag and then the fields, each in
 * its own tag (`</reply><answers>[...]</answers>`). It works the same way, on the end only, from the first of `</reply>`, `<handBack>`,
 * `<leftForNow>` or `<answers>`: the tail is cut only when it is COMPLETE, that is, an optional `</reply>` and then whole elements of
 * our own fields, each opened and closed, with nothing but space between them and nothing after the last. A tail that stops short, an
 * opening tag that is never closed, a stray word, or any other tag leaves the text as it was, and `kept` says so. The text before it must
 * end a sentence too. A person's own prose that names a tag ("close it with </reply>.") is kept: the tag is followed by words.
 *
 * THE LEAKED TOOL-CALL FORM, the same way. When the model's tool call leaks into the text, each field is a parameter
 * (`</parameter><parameter name="answers">[...]</parameter>`, then perhaps `</invoke>`). It is cleaned like the tag form: from the first
 * `</parameter>` or `<parameter name="...">` of one of our own fields, only a tail that is whole (parameters that open and close, then
 * perhaps the close of the call) after a finished sentence. A parameter named for something that is not one of the answer's fields, or
 * words anywhere inside a tail that are not a field's own value, keeps the text.
 *
 * THREE MORE CASES (the paid site's pull request 392, and the walk of 6 Dec).
 * 1. THE LAST ELEMENT MAY BE LEFT OPEN. The leak `Grants help.</reply>\n<parameter name="answers">["More"]` has no closing tag. It is cut
 *    when that last body is whole by itself (an array that parses, or the one word of `handBack`), nothing is after it but perhaps the
 *    close of the call, and the text before it ends a sentence.
 * 2. A LEAKED FIELD WITH ANOTHER NAME. A parameter named for one of the answer's other fields (`PARAM_ONLY`: `place`, `route` and so on)
 *    is part of a whole tail when its body is one JSON value, or one short plain value on one line with no tag, brace or bracket in it.
 *    Only the names on that closed list count, and only in the parameter form: any other name keeps the text.
 * 3. THE CHIPS ARE NOT LOST. What was cut may hold the answers. `answers` on the result gives the chips the tail carried, as strings, and
 *    `cleanReplyAndChips` joins them to the chips the model gave in its own field, then checks them as `readChips` does, so a cut never
 *    costs the visitor their buttons.
 */
import { readChips } from "./chips.js";

/** The answer's own field names, as a tail may begin with one. */
const FIELDS = ["handBack", "leftForNow", "answers"] as const;

/** The names of the answer's other fields that may leak as a parameter: its route, its context and what it heard. A closed list. */
const PARAM_ONLY = [
  "place", "does", "name", "type", "stage", "served", "homeUse", "waterSource", "treatment", "sourceSafe", "country", "route", "context",
  "asking", "heard", "abstained", "abstentionTopic", "openProject",
] as const;

const START = new RegExp(`"(?:${FIELDS.join("|")})"\\s*:`, "g");

/** The tail, with its opening brace put back, as one whole JSON object, or null. A tail that stops short, or has anything after its end, is not one. */
function objectOf(tail: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse("{" + tail);
    return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** True when the text ends a sentence: a full stop, a question mark, an exclamation mark or an ellipsis, then any closing quote or bracket. */
function endsInProse(text: string): boolean {
  return /[.!?…]["'”’)\]]*$/.test(text);
}

/** The names of the answer's fields, as an alternation. */
const NAMES = FIELDS.join("|");
/** The names a leaked parameter may carry: the answer's fields, and the closed list of its other fields. */
const PARAM_NAMES = `${NAMES}|${PARAM_ONLY.join("|")}`;

/** Where one of our own tags can start a tail: the reply's closing tag, or an opening tag of one of the answer's other fields, in either form (`<answers>` or `<parameter name="answers">`). */
const TAG_START = new RegExp(`</(?:reply|parameter)\\s*>|<(?:${NAMES})\\s*>|<parameter\\s+name\\s*=\\s*["'](?:${PARAM_NAMES})["']\\s*>`, "gi");

/** What may close a leaked tool call after its last field. */
const ENVELOPE_END = /^(?:<\/(?:invoke|function_calls|antml:invoke|antml:function_calls)\s*>\s*)+$/i;
const ENVELOPE_TAIL = /\s*(?:<\/(?:invoke|function_calls|antml:invoke|antml:function_calls)\s*>\s*)+$/i;

/** The chips in an `answers` body, as strings, when the body is a JSON array. Other items are left out. */
function chipsIn(body: string): string[] | undefined {
  try {
    const parsed: unknown = JSON.parse(body);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : undefined;
  } catch {
    return undefined;
  }
}

/** The chips an answers field of an object holds. */
function chipsOfObject(o: Record<string, unknown>): string[] | undefined {
  return Array.isArray(o.answers) ? o.answers.filter((x): x is string => typeof x === "string") : undefined;
}

interface TagTail {
  whole: boolean;
  /** The chips an `answers` element carried, as strings. */
  answers?: string[];
}

/** The opening of one element at the start of the text: its field name, the pattern of its own closing tag, and how long the opening is. */
interface Opening {
  name: string;
  closer: string;
  length: number;
}

/** The TAG FORM opening, `<answers>`: only the answer's three own fields (`NAMES`) open this way, and the element closes with `</answers>`. */
function openTag(rest: string): Opening | null {
  const m = new RegExp(`^<(${NAMES})\\s*>`, "i").exec(rest);
  return m === null ? null : { name: m[1]!, closer: `</${m[1]}\\s*>`, length: m[0].length };
}

/** The PARAMETER FORM opening, `<parameter name="answers">`: a field of the answer or one on the closed `PARAM_ONLY` list, closing with `</parameter>`. */
function openParameter(rest: string): Opening | null {
  const m = new RegExp(`^<parameter\\s+name\\s*=\\s*["'](${PARAM_NAMES})["']\\s*>`, "i").exec(rest);
  return m === null ? null : { name: m[1]!, closer: "</parameter\\s*>", length: m[0].length };
}

/**
 * THE LAST ELEMENT LEFT OPEN: whole only when it is the one element of the tail, its body (before any close of the call) parses as JSON, is
 * not `handBack`, and is whole for its field. A word cut short never parses, so it is never taken for a whole value.
 */
function lastElementLeftOpen(name: string, after: string): TagTail {
  const body = after.replace(ENVELOPE_TAIL, "").trim();
  const json = (() => { try { JSON.parse(body); return true; } catch { return false; } })();
  if (!json || /^handBack$/i.test(name) || !isWholeBody(name, body)) return { whole: false };
  const chips = /^answers$/i.test(name) ? chipsIn(body) : undefined;
  return { whole: true, ...(chips === undefined ? {} : { answers: chips }) };
}

/** True when the tail is whole tag markup: an optional closing tag of the reply, then whole elements of our own fields, an optional close of the tool call, and nothing else. */
function readTagTail(tail: string): TagTail {
  let rest = tail.replace(/\s*```\s*$/, "").trimStart();
  const lead = /^<\/(?:reply|parameter)\s*>\s*/i.exec(rest);
  if (lead !== null) rest = rest.slice(lead[0].length);
  let elements = 0;
  let answers: string[] | undefined;
  const done = (): TagTail => ({ whole: true, ...(answers === undefined ? {} : { answers }) });
  while (rest.length > 0) {
    const open = openTag(rest) ?? openParameter(rest);
    if (open === null) return elements > 0 || lead !== null ? (ENVELOPE_END.test(rest) ? done() : { whole: false }) : { whole: false };
    const name = open.name;
    const after = rest.slice(open.length);
    const close = new RegExp(open.closer, "i").exec(after);
    if (close === null) return elements > 0 ? { whole: false } : lastElementLeftOpen(name, after);
    const body = after.slice(0, close.index);
    if (!isWholeBody(name, body)) return { whole: false };
    if (/^answers$/i.test(name)) answers = chipsIn(body.trim()) ?? answers;
    rest = after.slice(close.index + close[0].length).trimStart();
    elements++;
  }
  return elements > 0 || lead !== null ? done() : { whole: false };
}

/** One value of one of the answer's other fields: a JSON value, or a short plain value on one line with no tag, brace or bracket in it. */
function isWholeOtherBody(body: string): boolean {
  const b = body.trim();
  if (b === "") return false;
  try {
    JSON.parse(b);
    return true;
  } catch {
    // Not JSON: a short plain value, such as a place's words.
  }
  return b.length <= 120 && !/[\n\r<>{}[\]]/.test(b);
}

/**
 * A field's body must be what that field holds, whole. `handBack` is its one word. `answers` and `leftForNow` are a JSON array, or tags that open
 * and close in order with only words between them. Plain words, or JSON that stops short or has a stray word, are not a whole body, so the tail is kept.
 * A field on the closed list of the answer's other fields (`PARAM_ONLY`) holds one value (`isWholeOtherBody`).
 */
function isWholeBody(name: string, body: string): boolean {
  if ((PARAM_ONLY as readonly string[]).includes(name)) return isWholeOtherBody(body);
  if (/^handBack$/i.test(name)) return /^\s*"?(?:none|wellington)"?\s*$/i.test(body);
  try {
    return Array.isArray(JSON.parse(body));
  } catch {
    // Not JSON: it may be tags.
  }
  const stack: string[] = [];
  let tags = 0;
  for (const m of body.matchAll(/<(\/?)([A-Za-z][\w-]*)\s*>|[<>[\]{}"]/g)) {
    if (m[2] === undefined) return false;
    tags++;
    if (m[1] === "") stack.push(m[2].toLowerCase());
    else if (stack.pop() !== m[2].toLowerCase()) return false;
  }
  return tags > 0 && stack.length === 0;
}

/** What the cleanup did. */
export interface ReplyEnd {
  /** The reply, without the markup at its end. */
  text: string;
  /** What was taken off the end, or null when nothing was. */
  removed: string | null;
  /** The chips the removed tail carried, as strings, left as the model wrote them. Left out when it carried none. */
  answers?: string[];
  /** Set when an answer field was found and the tail after it held more than markup: the text was left as it was. A site may log it. */
  kept?: "the tail after an answer field is not only markup";
}

/** Backs the cut up over the quote and comma that closed the model's string, the brace and the fence that opened the markup. */
function cutPoint(text: string, at: number): number {
  let end = at;
  const behind = (re: RegExp): boolean => {
    const m = re.exec(text.slice(0, end));
    if (m === null) return false;
    end -= m[0].length;
    return true;
  };
  behind(/,\s*$/);
  behind(/\{\s*$/);
  // The reply's own string closes with a quote just before the comma.
  behind(/"\s*$/);
  behind(/```(?:json)?\s*$/i);
  return end;
}

/** What one form found: whether it saw one of our fields at all, and the cleaned reply when it cut a whole tail. */
interface FormResult {
  sawField: boolean;
  cut?: ReplyEnd;
}

/**
 * THE JSON FORM: from a `"handBack":`, `"leftForNow":` or `"answers":` key, the tail (less a closing code fence) must parse as one whole
 * object with its opening brace put back, and the text before it must end a sentence.
 */
function cutJsonForm(text: string): FormResult {
  START.lastIndex = 0;
  let found: RegExpExecArray | null;
  let sawField = false;
  while ((found = START.exec(text)) !== null) {
    sawField = true;
    const object = objectOf(text.slice(found.index).replace(/\s*```\s*$/, ""));
    if (object === null) continue;
    const kept = text.slice(0, cutPoint(text, found.index)).trimEnd();
    if (!endsInProse(kept)) continue;
    const answers = chipsOfObject(object);
    return { sawField, cut: { text: kept, removed: text.slice(kept.length), ...(answers === undefined ? {} : { answers }) } };
  }
  return { sawField };
}

/**
 * THE TAG AND PARAMETER FORMS: from a closing `</reply>`, an opening of one of our own fields, or a `</parameter>`, the tail must be whole
 * elements (`readTagTail`: each opened and closed, the last one may be left open) with nothing after, and the text before it must end a sentence.
 */
function cutTagForm(text: string): FormResult {
  TAG_START.lastIndex = 0;
  let found: RegExpExecArray | null;
  let sawField = false;
  while ((found = TAG_START.exec(text)) !== null) {
    sawField = true;
    const tail = readTagTail(text.slice(found.index));
    if (!tail.whole) continue;
    const kept = text.slice(0, found.index).trimEnd();
    if (!endsInProse(kept)) continue;
    return { sawField, cut: { text: kept, removed: text.slice(kept.length), ...(tail.answers === undefined ? {} : { answers: tail.answers }) } };
  }
  return { sawField };
}

export function cleanReplyEndDetail(text: string): ReplyEnd {
  const json = cutJsonForm(text);
  if (json.cut !== undefined) return json.cut;
  const tags = cutTagForm(text);
  if (tags.cut !== undefined) return tags.cut;
  return json.sawField || tags.sawField ? { text, removed: null, kept: "the tail after an answer field is not only markup" } : { text, removed: null };
}

/** The reply without the answer's markup at its end. Text with no such markup comes back exactly as it was. */
export function cleanReplyEnd(text: string): string {
  return cleanReplyEndDetail(text).text;
}

/** The reply and the chips of an answer, after the cleanup. */
export interface CleanedReply extends ReplyEnd {
  /** The chips to show: the model's own `answers` field when it gave some that hold, otherwise the chips the cut tail carried, checked by `readChips`. */
  chips: string[];
}

/**
 * Cleans the reply and keeps the chips: the model's own `answers` field first, and when that gives none that hold, the chips the cut tail
 * carried. Both are checked by `readChips` against the cleaned reply, so a chip never puts a fact in the person's mouth. Call it where the
 * site reads the model's reply, in place of `cleanReplyEnd` and `readChips` together.
 */
export function cleanReplyAndChips(reply: string, answers: unknown): CleanedReply {
  const end = cleanReplyEndDetail(reply);
  const own = readChips(answers, end.text);
  return { ...end, chips: own.length > 0 ? own : readChips(end.answers, end.text) };
}
