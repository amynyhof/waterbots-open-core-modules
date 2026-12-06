/**
 * THE WORDS THAT SAY A FACT (the walk of 6 Dec 2026, item 1 and item 2).
 *
 * A project fact is blank until the person gives it, and an agent's `heard` words only prove the person said SOMETHING, not that what
 * they said means the value the agent filled. The paid preview showed it: "community hand pumps" was handed in as the words for "the
 * source is new", and the guard kept it, because the words really were in the person's message.
 *
 * So for the facts whose answer is a choice from a short list, the person's words must also SAY that choice: the source (new, brought
 * back, or one people already use), where the water is treated, and whether people use it at home. The check reads words and calls no
 * model. It is deliberately plain, and it errs on the side of blank: words that fit two answers, or none, give nothing, and the agent
 * asks. A fact left blank costs one question. A fact filled wrongly puts a guess in the person's mouth.
 *
 * It applies to every agent, because `checkAnswerFacts` (`factGuard.ts`) uses it for every fact it checks.
 */

/** Folds words for matching: no case, no accents, no marks between words. Apostrophes go, so "isn't" is "isnt". */
function fold(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[‘’']/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

type Says = Record<string, RegExp>;

/** The source: what the person must have said for each answer. */
const SOURCE: Says = {
  new: /\b(?:new|build|building|built|drill|drilled|drilling|dig|digging|dug|install|installed|installing|construct\w*|sink|sinking|put in)\b/,
  restored: /\b(?:restor\w*|rehabilit\w*|repair\w*|fix|fixed|fixing|renovat\w*|revive\w*|brought back|bring it back|back into use|stopped|broken|not working|no longer works?|out of (?:action|use|order))\b/,
  existing: /\b(?:existing|already|in use|currently|presently|still|now use|use it now|people use|have used|has been used|for years|always used)\b/,
};

/** Where the water is treated. "more than one" is worked out from the others. */
const TREATMENT: Says = {
  none: /^none$|\b(?:no treatment|untreated|not treated|without treatment|no chlorin\w*|not treat\w*|isnt treated|doesnt treat|no filter\w*)\b/,
  // Dosing where people collect the water, around the community, is treatment at the collection places: it sits with the central choice.
  central: /\b(?:central|one point|single point|treatment plant|treatment works|water works|waterworks|dosing|dosed|dispensers?|collection points?|point of collection|where (?:people|they|we|everyone) collect\w*|at the (?:pumps?|taps?|kiosks?|standpipes?))\b/,
  homes: /\b(?:(?:in|at|inside) (?:the |each |every |their |peoples )?(?:homes?|houses?|households?)|household (?:filters?|treatment|water treatment)|point of use|each home|every home|boil\w*|biosand|ceramic filters?)\b/,
  institution: /\b(?:schools?|clinics?|hospitals?|prisons?|camps?|institutions?|health cent\w*)\b/,
};

const MORE_THAN_ONE = /\b(?:more than one|several places|both|as well as)\b/;

/** Whether people use the water at home. */
const HOME_NO = /\b(?:not|never|isnt|arent|dont|doesnt|wont|no one|nobody|none)\b(?:\s+\w+){0,4}\s+(?:at|in|for|inside)\s+(?:the\s+|their\s+)?(?:homes?|houses?|households?|home use)\b/;
const HOME_YES = /\b(?:used|use|uses|using|drink|drinks|drunk|drinking|cook|cooks|cooking|wash|washes|washing|piped|pipes?|piping)\b(?:\s+\w+){0,4}\s+(?:at|in|to|into|inside)\s+(?:the\s+|their\s+)?(?:homes?|houses?|households?)\b/;
const NOT_SURE = /\b(?:not sure|unsure|not certain|dont know|do not know|no idea|no clue|cant say|cannot say)\b/;

const matching = (says: Says, words: string): string[] => Object.keys(says).filter((k) => says[k]!.test(words));

/**
 * True when these words of the person say this value of this fact. Facts that are not a choice from a short list have no check here:
 * they come back true, and `factGuard.ts` asks for their words as before.
 */
export function wordsSay(key: string, value: string | boolean, words: string): boolean {
  const w = fold(words);
  if (w === "" || typeof value !== "string") return true;
  if (key === "waterSource") {
    const said = matching(SOURCE, w);
    return said.length === 1 && said[0] === value;
  }
  if (key === "treatment") {
    const said = matching(TREATMENT, w);
    const where = said.filter((k) => k !== "none");
    if (value === "more than one") return where.length >= 2 || (where.length >= 1 && MORE_THAN_ONE.test(w));
    if (said.includes("none") && where.length > 0) return false;
    return said.length === 1 && said[0] === value;
  }
  if (key === "homeUse") {
    if (value === "not sure") return NOT_SURE.test(w);
    const no = HOME_NO.test(w) || /^(?:no|nope|not really|they dont|people dont|it isnt)\b/.test(w);
    const yes = (HOME_YES.test(w) || /^(?:yes|yeah|yep|yup|they do|people do|it is)\b/.test(w)) && !no;
    return value === "no" ? no : yes;
  }
  return true;
}

/** True when this fact's words are checked against its value. */
export function hasWordsCheck(key: string): boolean {
  return key === "waterSource" || key === "treatment" || key === "homeUse";
}
