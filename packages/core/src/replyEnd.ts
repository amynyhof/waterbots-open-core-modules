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
  return sawField ? { text, removed: null, kept: "the tail after an answer field is not only markup" } : { text, removed: null };
}

/** The reply without the answer's markup at its end. Text with no such markup comes back exactly as it was. */
export function cleanReplyEnd(text: string): string {
  return cleanReplyEndDetail(text).text;
}
