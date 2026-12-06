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
 * perhaps the close of the call) after a finished sentence. A parameter of any other name, or words anywhere inside the tail, keeps the text.
 */

/** The answer's own field names, as a tail may begin with one. */
const FIELDS = ["handBack", "leftForNow", "answers"] as const;

const START = new RegExp(`"(?:${FIELDS.join("|")})"\\s*:`, "g");

/** True when the tail, with its opening brace put back, is one whole JSON object. A tail that stops short, or has anything after its end, is not. */
function isWholeObject(tail: string): boolean {
  try {
    const parsed: unknown = JSON.parse("{" + tail);
    return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed);
  } catch {
    return false;
  }
}

/** True when the text ends a sentence: a full stop, a question mark, an exclamation mark or an ellipsis, then any closing quote or bracket. */
function endsInProse(text: string): boolean {
  return /[.!?…]["'”’)\]]*$/.test(text);
}

/** The names of the answer's other fields, as an alternation. */
const NAMES = FIELDS.join("|");

/** Where one of our own tags can start a tail: the reply's closing tag, or an opening tag of one of the answer's other fields, in either form (`<answers>` or `<parameter name="answers">`). */
const TAG_START = new RegExp(`</(?:reply|parameter)\\s*>|<(?:${NAMES})\\s*>|<parameter\\s+name\\s*=\\s*["'](?:${NAMES})["']\\s*>`, "gi");

/** What may close a leaked tool call after its last field. */
const ENVELOPE_END = /^(?:<\/(?:invoke|function_calls|antml:invoke|antml:function_calls)\s*>\s*)+$/i;

/** True when the tail is whole tag markup: an optional closing tag of the reply, then whole elements of our own fields, an optional close of the tool call, and nothing else. */
function isWholeTagTail(tail: string): boolean {
  let rest = tail.replace(/\s*```\s*$/, "").trimStart();
  const lead = /^<\/(?:reply|parameter)\s*>\s*/i.exec(rest);
  if (lead !== null) rest = rest.slice(lead[0].length);
  let elements = 0;
  while (rest.length > 0) {
    // One element: `<answers>...</answers>` or `<parameter name="answers">...</parameter>`.
    const plain = new RegExp(`^<(${NAMES})\\s*>`, "i").exec(rest);
    const param = new RegExp(`^<parameter\\s+name\\s*=\\s*["'](${NAMES})["']\\s*>`, "i").exec(rest);
    const open = plain ?? param;
    if (open === null) return elements > 0 || lead !== null ? ENVELOPE_END.test(rest) : false;
    const closer = plain !== null ? `</${plain[1]}\\s*>` : "</parameter\\s*>";
    const after = rest.slice(open[0].length);
    const close = new RegExp(closer, "i").exec(after);
    if (close === null) return false;
    if (!isWholeBody((plain ?? param)![1]!, after.slice(0, close.index))) return false;
    rest = after.slice(close.index + close[0].length).trimStart();
    elements++;
  }
  return elements > 0 || lead !== null;
}

/**
 * A field's body must be what that field holds, whole. `handBack` is its one word. `answers` and `leftForNow` are a JSON array, or tags that open
 * and close in order with only words between them. Plain words, or JSON that stops short or has a stray word, are not a whole body, so the tail is kept.
 */
function isWholeBody(name: string, body: string): boolean {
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

export function cleanReplyEndDetail(text: string): ReplyEnd {
  START.lastIndex = 0;
  let found: RegExpExecArray | null;
  let sawField = false;
  while ((found = START.exec(text)) !== null) {
    sawField = true;
    // A code fence that closes the markup is part of it.
    if (!isWholeObject(text.slice(found.index).replace(/\s*```\s*$/, ""))) continue;
    const end = cutPoint(text, found.index);
    const kept = text.slice(0, end).trimEnd();
    if (!endsInProse(kept)) continue;
    return { text: kept, removed: text.slice(kept.length) };
  }
  TAG_START.lastIndex = 0;
  while ((found = TAG_START.exec(text)) !== null) {
    sawField = true;
    if (!isWholeTagTail(text.slice(found.index))) continue;
    const kept = text.slice(0, found.index).trimEnd();
    if (!endsInProse(kept)) continue;
    return { text: kept, removed: text.slice(kept.length) };
  }
  return sawField ? { text, removed: null, kept: "the tail after an answer field is not only markup" } : { text, removed: null };
}

/** The reply without the answer's markup at its end. Text with no such markup comes back exactly as it was. */
export function cleanReplyEnd(text: string): string {
  return cleanReplyEndDetail(text).text;
}
