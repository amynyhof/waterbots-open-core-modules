/**
 * THE WORDS THAT SAY A FACT (the walk of 6 Dec 2026, item 1 and item 2).
 *
 * A project fact is blank until the person gives it, and an agent's `heard` words only prove the person said SOMETHING, not that what
 * they said means the value the agent filled. The paid preview showed it: "community hand pumps" was handed in as the words for "the
 * source is new", and the guard kept it, because the words really were in the person's message.
 *
 * So for the facts whose answer is a choice from a short list, the person's words must also SAY that choice: the source (new, brought
 * back, or one people already use), where the water is treated, whether people use it for household needs, wherever they collect it, and
 * whether the water at the source is safe. The check reads words and calls no model. It is deliberately plain, and it errs on the side of
 * blank. A fact left blank costs one question. A fact filled wrongly puts a guess in the person's mouth.
 *
 * What it holds, fact by fact:
 * - The source, the treatment, home use and the source's safety: nothing from a sentence that reports what someone or something else said
 *   (`saysOtherwise`), and nothing from words that fit two answers or none.
 * - The treatment: a plan is not a fact, except as the answer to a question that asked where the water is treated.
 * - Home use: no "yes" where the message denies drinking, cooking or that use anywhere in it.
 * - The source: not "one people already use" where the message says the use has stopped; not "brought back" where the sentence says the water
 *   point never stopped or was not repaired.
 * - What powers the pump: words or a chip that name exactly one power, and deny none.
 * - The source's safety: nothing from a sentence about the water after it is treated, whether it says safe or not safe.
 * - The source and the start date: a new source, or a repair of one that had stopped, may be a plan (the maintainer, 11 Dec), because the
 *   project is the building or the repair; a start date must have happened.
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

/**
 * THE ONE QUESTION RULE (Grok's attack on 119): a sentence that ends in "?", or opens like a question ("Did…", "Has…", "Was…", "Have…", "Is…"),
 * with or without its "?". A question says no fact. Every reader here, and the guard's `onlyQuestions`, uses this one.
 */
const QUESTION_START = /^\s*["“‘'(]*\s*(?:did|does|do|has|have|had|was|were|is|are|can|could|would|should)\b/i;
export function isQuestion(sentence: string): boolean {
  const t = sentence.trim();
  return /\?["”’)]*\s*$/.test(t) || QUESTION_START.test(t);
}

/**
 * Words that make a NEW SOURCE: drilling, or a new or built source (a well, borehole or spring) within a word or two. "Installed", "put in"
 * and a bare "new" are not enough: filters, dosers or pumps are put in at a source that is already there ("we installed filters at the pumps").
 */
const SOURCE_NOUN = String.raw`(?:wells?|boreholes?|bore holes?|tube ?wells?|springs?|sources?|water points?|water supply|water supplies)`;
/** Up to two words between a creating word and the source, none of them a place word ("built chlorinators at the spring" is not a new spring). */
const SOURCE_GAP = String.raw`(?:(?!at\b|on\b|in\b|by\b|to\b|for\b|with\b|from\b|near\b|next\b)\w+ ){0,2}`;
const NEW_SOURCE = new RegExp(
  String.raw`\b(?:drill\w*|new ${SOURCE_GAP}${SOURCE_NOUN}|(?:build|building|built|dig|digging|dug|sink|sinking|sunk|construct\w*) ${SOURCE_GAP}${SOURCE_NOUN})\b|^(?:a )?new(?: one)?$`,
);

/** The source: what the person must have said for each answer. */
const SOURCE: Says = {
  new: NEW_SOURCE,
  restored: /\b(?:restor\w*|rehabilit\w*|repair\w*|fix|fixed|fixing|renovat\w*|revive\w*|brought back|bring it back|back into use|stopped|broke|broken|not working|no longer works?|out of (?:action|use|order))\b/,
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

/**
 * WHAT POWERS THE PUMP (the walks of 11 Dec, item 3): the person's words, or the chip they chose, must name the one power. "Solar" says solar;
 * "a hand pump" says hand. Words that name two, or none, or deny one ("not solar"), fill nothing, and the agent asks.
 */
const PUMP_POWER: Says = {
  hand: /\b(?:hand|by hand|manual\w*|hand ?pumps?|hand ?operated|handpumps?)\b/,
  gravity: /\b(?:gravity|gravity fed|gravity flow)\b/,
  solar: /\b(?:solar|sun|sunlight|photovoltaic|pv)\b/,
  diesel: /\b(?:diesel|generators?|gensets?|petrol|gasoline|fuel)\b/,
  grid: /\b(?:grid|mains|national (?:power|electricity)|utility (?:power|electricity)|power company|electricity company)\b/,
};
const POWER_DENIED = /\b(?:not|no|never|isnt|arent|wasnt|without|instead of|rather than|dont|doesnt)\b/;

/**
 * The one value an answer states for a fact asked about, or null. For a fact whose answer is a word from a short list (what powers the
 * pump): the person's last message, or the chip they tapped, names exactly one, plainly. It calls no model. A site's agent may leave the fact
 * out of its answer; this keeps it all the same, when the question was asked and the answer says it.
 */
export function chosenIn(key: "pumpPower", message: string): string | null {
  const says = { pumpPower: PUMP_POWER }[key];
  if (isQuestion(message) || NOT_SURE.test(fold(message)) || reported(message)) return null;
  const w = fold(message);
  if (w === "" || POWER_DENIED.test(w)) return null;
  const said = matching(says, w);
  return said.length === 1 ? said[0]! : null;
}

/**
 * Whether people use the water for drinking, cooking or other household needs, wherever they collect it (VWBA 2.0, D-3, p.45: "either in
 * households or outside (e.g., public areas)", the maintainer, 6 Dec). Words about the HOME alone ("not used at home") say neither: water
 * collected at a pump is used all the same, so they fill nothing and the agent asks which. "No" is not used for those needs at all.
 */
const NOT_AT_HOME = /\b(?:not|never|isnt|arent|dont|doesnt|wont|no one|nobody|none)\b(?:\s+\w+){0,4}\s+(?:at|in|into|to|for|inside)\s+(?:the\s+|their\s+|peoples\s+)?(?:homes?|houses?|households?|home use)\b/g;
const HOME_NO = /\b(?:no one|nobody|not used|isnt used|arent used|never used|unused|no use|not for (?:drinking|cooking|household|anything)|dont use it|doesnt use it|not being used)\b/;
const HOME_YES = /\b(?:drink\w*|cook\w*|wash\w*|bath\w*|clean\w*|household needs|domestic|collect\w*|fetch\w*|used|use|uses|using)\b/;
/** A negative that denies a negative ("it is not true that nobody uses it"): it says neither, so the agent asks. */
const DOUBLE_NEGATIVE = new RegExp(
  String.raw`\b(?:not|isnt|arent|never|dont|doesnt)\b(?:\s+\w+){0,3}\s+(?:no one|nobody|unused|not used|never used)\b|\b(?:no one|nobody)\b(?:\s+\w+){0,2}\s+(?:doesnt|dont|isnt|never|not)\b`,
);
const NOT_SURE = /\b(?:not sure|unsure|not certain|dont know|do not know|no idea|no clue|cant say|cannot say)\b/;

/**
 * Whether the water at the source is safe to drink (the walk of 7 Dec, item 1). "The water isn't safe at the source" says NO. "The water is
 * clean and safe to drink" says YES. Words that do not plainly say it, or say it both ways ("it isn't safe, so we make it safe"), fill
 * nothing, and the agent asks. Words that are a question say neither.
 */
const UNSAFE_PHRASE = String.raw`\b(?:isnt|arent|wasnt|not|never|hardly|far from|no)\b(?:\s+\w+){0,2}\s+(?:safe|clean|drinkable|potable|fit|good)\b|\b(?:unsafe|unclean|undrinkable|impure|contaminat\w*|polluted|dirty|unfit|infected)\b`;
const SAFE_WORD = /\b(?:safe|clean|drinkable|potable|pure)\b/;
/**
 * A YES needs words that place the safety AT THE SOURCE (Grok's attack on 113, 7 Dec): "safe to drink" alone may be about the water after it is
 * treated or delivered, and that is not the source. When the person is answering a question that asked about the source, the question placed it
 * and a plain "yes" is enough (`asked`). Words about treated or delivered water never fill it.
 */
const AT_SOURCE = /\b(?:at the source|source water|water at the source|the source (?:is|water|itself)|from the source|before (?:any )?treatment|before (?:we|they|it is|its) (?:treat|chlorinat|dos)\w*|straight from|direct(?:ly)? from|(?:the|our|this) (?:well|borehole|bore hole|spring|river|stream|pond)(?: water)? (?:is|water|itself)|raw water|untreated water|as it comes out)\b/;
const AFTER_TREATMENT = /\b(?:after (?:any |the |our |we )?(?:treat|chlorin|dos|boil|filter)\w*|once (?:it is |its |it has been |we |they )?(?:treat|chlorin|dos|boil|filter)\w*|when (?:it is |its |we |they )?(?:treat|chlorin|dos|boil|filter)\w*|we make it safe|made safe|make it safe|treated water|delivered|at the tap|at the kiosk|after it is|chlorinated|boiled|filtered)\b/;
function sourceSafeSays(value: boolean, raw: string, w: string, asked: boolean): boolean {
  if (isQuestion(raw)) return false;
  const unsafe = new RegExp(UNSAFE_PHRASE).test(w);
  const safe = SAFE_WORD.test(w.replace(new RegExp(UNSAFE_PHRASE, "g"), " "));
  if (unsafe && safe) return false;
  // Words about treated or delivered water are not about the source, whether they say safe or not safe.
  if (AFTER_TREATMENT.test(w)) return false;
  if (!value) return unsafe;
  if (!safe || unsafe) return false;
  return asked || AT_SOURCE.test(w);
}

/** A sentence that speaks of the water after it is treated, wherever in the sentence the words stand. */
const AFTER_PHRASE = /\b(?:after|once|when|following|post)\b(?:\s+(?:any|the|our|we|they|it|is|its|has|have|had|been|being|water|of))*\s+(?:treat|chlorin|dos|boil|filter|disinfect)\w*|\btreated water\b/;
/** Someone or something else is the one saying it: a report, a neighbor, an office. "We found" and "I think" are the person's own. */
const REPORTED = /\b(?:said|saying|told|tells|reports?|reported|reportedly|according to|claim\w*|heard|stated|wrote|writes|written|announced|quot\w+|rumou?r\w*|apparently|allegedly|supposedly)\b|(?<!\b(?:we|i) )\b(?:says|found|shows|showed|suggests|believes|thinks)\b/;
/** A quotation of three words or more. */
const QUOTATION = /["“][^"”\n]*\S\s+\S+\s+\S[^"”\n]*["”]/;
/** Drinking, cooking or the use itself is denied. "Not safe to drink" is about safety, and "not at home" is read by the home-use check. */
const USE_DENIED = /\b(?:not|never)\s+(?:used\s+)?(?:for|to)\s+(?:\w+\s+)?(?:drink|cook|household|domestic)\w*|\bnot (?:drinking|cooking)\b|\b(?:dont|doesnt|never|cannot|cant|wont|nobody|no one|none of them)\b(?:\s+\w+){0,3}?\s+(?:drinks?|cooks?|drinking|cooking)\b|\b(?:only|just) (?:used )?for (?:the |their |our )?(?:livestock|animals|cattle|irrigation|farm\w*|fields|crops|gardens|construction)\b/;
/** What follows "but" and takes the use back: "but not for that", "but we do not use it". */
const TAKEN_BACK = /^(?=.*\b(?:not|never|no|dont|doesnt|isnt|arent|nobody|none)\b)(?!.*\b(?:safe|clean|fit|home|house\w*)\b).*\b(?:drink\w*|cook\w*|for that|any ?more|any longer|use (?:it|them|that|the water|the pumps?|the wells?)|used)\b/;

/** The use has stopped, so the source is not one in use: "although not anymore". */
const USE_STOPPED = /\b(?:not any ?more|no longer|not any longer|nobody uses|no one uses)\b/;

const sentencesOf = (message: string): string[] => message.split(/(?<=[.!?])\s+|\n+/).filter((s) => s.trim() !== "");
const reported = (sentence: string): boolean => REPORTED.test(fold(sentence)) || QUOTATION.test(sentence);
const useDenied = (message: string): boolean =>
  sentencesOf(message).some((s) => USE_DENIED.test(fold(s)) || s.split(/\b(?:but|however|though|although|except|yet)\b/i).slice(1).some((after) => TAKEN_BACK.test(fold(after))));

/**
 * THE REST OF THE MESSAGE CAN UNDO THE WORDS (an attack on pull request 115, 8 Dec). The words copied for a fact may be only part of what the person
 * wrote: "The report said" or "After treatment," stands outside them. So the whole sentence they come from is read too, and for home use the
 * whole message. `asked`: the message answers a question about this fact, so an answer put as a plan is still their answer.
 */
export function saysOtherwise(key: string, value: string | boolean, words: string, message: string, asked = false): boolean {
  if (key !== "waterSource" && key !== "treatment" && key !== "homeUse" && key !== "sourceSafe" && key !== "pumpPower") return false;
  if (key === "homeUse" && value === "yes" && useDenied(message)) return true;
  if (key === "waterSource" && value === "existing" && USE_STOPPED.test(fold(message))) return true;
  const w = fold(words);
  const all = sentencesOf(message);
  const holding = all.filter((s) => ` ${fold(s)} `.includes(` ${w} `));
  const from = holding.length > 0 ? holding : all;
  return from.every((sentence) => {
    if (reported(sentence) || isQuestion(sentence)) return true;
    // A clause that says the water point never stopped, or was not repaired, undoes a "brought back" (the walks of 11 Dec; Grok's attack on 119).
    if (key === "waterSource" && value === "restored") return restoredUndone(sentence);
    if (key === "sourceSafe") return AFTER_PHRASE.test(fold(sentence));
    if (key !== "treatment" || asked) return false;
    const treating = clausesOf(sentence).map(fold).filter((c) => TREATS.test(c));
    return (treating.length > 0 ? treating : [fold(sentence)]).every((c) => PLANNED.test(c));
  });
}

/** Words that say a start that happened, or a project that runs. */
const STARTED = /\b(?:started|began|begun|opened|launched|commissioned|running|operating|operational|working|in use|since|has run|have run|went live|installed|built)\b/;
/** Words of a plan, a hope or a wish: a start that has not happened. */
const PLANNED = /\b(?:hope|hopes|hoping|plan|plans|planned|planning|will|would|going to|gonna|expect\w*|aim\w*|intend\w*|want\w*|wish\w*|propos\w*|schedul\w*|due|soon|next year|upcoming|to start|to begin|to open|should start|might|may start|if)\b/;

const matching = (says: Says, words: string): string[] => Object.keys(says).filter((k) => says[k]!.test(words));

/**
 * True when these words of the person say this value of this fact. Facts that are not a choice from a short list have no check here:
 * they come back true, and `factGuard.ts` asks for their words as before.
 */
export function wordsSay(key: string, value: string | boolean, words: string, options: { asked?: boolean } = {}): boolean {
  const w = fold(words);
  if (key === "sourceSafe" && typeof value === "boolean") return w !== "" && sourceSafeSays(value, words, w, options.asked === true);
  if (w === "" || typeof value !== "string") return true;
  // A start date: the year it gives must be in the words ("early 2023" says 2023). A year the person never said is never filled.
  // And the words must say the start HAPPENED: a planned or hoped-for year ("we hope to start in 2025") fills nothing, so neither the date nor the stage.
  if (key === "startDate") return new RegExp(String.raw`(?:^| )${value.slice(0, 4)}(?: |$)`).test(w) && STARTED.test(w) && !PLANNED.test(w);
  if (key === "pumpPower") {
    const said = matching(PUMP_POWER, w);
    return !POWER_DENIED.test(w) && said.length === 1 && said[0] === value;
  }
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
    // Strip the "not at home" phrases FIRST, then test what is left: "they drink it, but not at home" keeps "drink" and says yes, and a bare "not at home" leaves nothing and says neither.
    const rest = w.replace(NOT_AT_HOME, " ").replace(/\s+/g, " ").trim();
    if (DOUBLE_NEGATIVE.test(rest)) return false;
    const no = HOME_NO.test(rest) || /^(?:no|nope|not really|they dont|people dont|it isnt)\b/.test(rest);
    const yes = (HOME_YES.test(rest) || /^(?:yes|yeah|yep|yup|they do|people do|it is)\b/.test(rest)) && !no;
    return value === "no" ? no : yes;
  }
  return true;
}

/** True when this fact's words are checked against its value. */
export function hasWordsCheck(key: string): boolean {
  return key === "waterSource" || key === "treatment" || key === "homeUse" || key === "sourceSafe" || key === "startDate" || key === "pumpPower";
}

// ── What the person's own words say, read by core (the free preview's walk of 8 Dec) ─────────────────────────────────

/**
 * An agent may leave out a fact the person plainly stated, or copy too few of their words for it, and then the record never gets it: "community hand
 * pumps in Kenya that people already use, the water is not safe at the source, and chlorine is added where people collect it" left the record with no
 * source, no treatment, no safety and no use. So core also reads the person's message itself. It is stricter than the check above: each fact needs
 * a clause that says it outright, in a message about water. It reads only four facts, and gives nothing for a question, a hedge, a reported or
 * quoted sentence, or two different answers. A plan gives no treatment, no existing source and no use (a new source may be a plan). A "not"
 * gives nothing, except where it is the answer itself: the water is not safe, or is not treated. It calls no model.
 */
export interface SaidFact {
  key: "waterSource" | "treatment" | "sourceSafe" | "homeUse";
  value: string | boolean;
  /** The clause of the person's message that says it. */
  words: string;
}

const WATER_NOUN = /\b(?:hand ?pumps?|pumps?|wells?|boreholes?|bore holes?|tube ?wells?|springs?|taps?|standpipes?|kiosks?|water points?|water sources?|water supply|water supplies|rivers?|ponds?|streams?)\b/;
/** A hedge: a wish to think something over is not a plan ("we thought about repairing it"); "we plan to" and "we will" are plans (Grok's attack on 119). */
const HEDGED = /\b(?:if|maybe|perhaps|might|whether|not sure|unsure|dont know|do not know|no idea|thought about|thinking about|think about|considered|considering|consider|talked about|talking about|looked into|looking into|look into)\b/;
const NEGATED = /\b(?:no|not|never|dont|doesnt|isnt|arent|without|nobody|no one|none)\b/;
const IN_USE = /\b(?:existing|already (?:use|uses|used|using|rely|drink|collect|fetch)\w*|(?:people|they|families|households|villagers|residents|we|everyone|the community) (?:already )?(?:use|uses|using|rely on|relies on)|in use|currently us\w*)\b/;
/** A source brought back: the work is on the water point itself, or the water point is said to have stopped. "Repairing the road to the well" is neither. */
const POINT = "(?:hand ?pumps?|pumps?|wells?|boreholes?|bore holes?|tube ?wells?|springs?|taps?|standpipes?|kiosks?|water points?|water sources?|water supply|water supplies)";
const BROUGHT_BACK = new RegExp(
  [
    "\\b(?:restor\\w*|rehabilitat\\w*|repair\\w*|bring\\w* back|brought back)(?:\\s+(?:the|our|these|those|some|\\d+|broken|old)){0,3}\\s+" + POINT + "\\b",
    "\\b" + POINT + "(?:\\s+\\w+){0,3}\\s+(?:stopped working|broke down|broken|no longer works?)\\b",
    "\\bbroken " + POINT + "\\b",
  ].join("|"),
);
/** A "not" about the breaking or the repair itself. */
const NOT_SO = /\b(?:not|never|isnt|wasnt|hasnt|havent|wont|dont|didnt|doesnt)(?:\s+\w+){0,2}\s+(?:broken|broke|stopped|restor\w*|repair\w*|rehabilitat\w*|fix\w*|brought back|bring\w* back)\b/;
/**
 * THE WORK AND THE STOPPING IN ONE SENTENCE (the walks of 11 Dec, item 1). "We repaired an old handpump borehole in the village that had stopped
 * working two years ago" is a restored source, but the clause rule above missed it: "an" stood between the work and the water point, and the
 * stopping was too far from it. So a whole sentence also says it when it names work that brings a water point back (repaired, fixed,
 * rehabilitated, restored, brought back) on the water point itself, AND says that it had stopped, broken or was not working. The work must
 * reach the water point with no place word between ("repaired the road to the well" does not). A PLANNED REPAIR IS KEPT (the maintainer,
 * 11 Dec): "we plan to repair the old borehole that had stopped working" is a planned rehabilitation project, the same as a planned new
 * source is "new". It keeps nothing from a hedge, a question or a "not" about the work or the stopping; a reported or quoted sentence is
 * refused after, as for every source.
 */
const BACK_WORK = String.raw`(?:restor\w*|rehabilitat\w*|repair\w*|fix|fixed|fixing|revived?|reviving)`;
const NO_PLACE_GAP = String.raw`(?:(?!to\b|at\b|on\b|near\b|by\b|beside\b|next\b|around\b|leading\b|for\b|from\b|of\b)\w+ ){0,4}`;
const WORK_ON_POINT = new RegExp(
  String.raw`\b${BACK_WORK} ${NO_PLACE_GAP}${POINT}\b|\b(?:brought|bring\w*) ${NO_PLACE_GAP}${POINT}(?: \w+){0,2} back\b|\b${POINT}(?: \w+){0,3} (?:was |were |is |are )?(?:restored|rehabilitated|repaired|fixed|brought back)\b`,
);
const HAD_STOPPED = /\b(?:stopped|broke|broken|not working|no longer work\w*|out of (?:action|use|order)|failed|fell into disuse|disused|abandoned)\b/;
function restoredSentence(sentence: string): boolean {
  const w = fold(sentence);
  return WORK_ON_POINT.test(w) && HAD_STOPPED.test(w) && !HEDGED.test(w) && !restoredUndone(sentence);
}

/** A clause about ANOTHER water point ("the spring at the other site never stopped") says nothing about the one repaired (Grok's attack on 119, item 4). */
const OTHER_POINT = /\b(?:other|another|different|second|neighbou?ring)\b/;
/** A "not" or "never" anywhere between the work and the stopping, in one clause. The "not" of "not working" is the stopping itself. */
const NEGATED_BETWEEN = new RegExp(
  String.raw`\b(?:${BACK_WORK}|brought|bring\w*)\b(.*?)\b(?:stopped|broke|broken|failed|out of (?:action|use|order)|no longer work\w*|not working)\b`,
);
const NEGATION = /\b(?:not|never|isnt|wasnt|hasnt|hadnt|havent|didnt|doesnt|dont|wont)\b/;
/**
 * WHAT UNDOES "BROUGHT BACK" in a sentence, clause by clause: a "not" about the work or the stopping (`NOT_SO`) in a clause that is not about
 * another water point, a "not" anywhere between the work and the stopping, or a hedge.
 */
function restoredUndone(sentence: string): boolean {
  const clauses = sentence.split(/[,;:]|\bbut\b|\bso\b|\bthough\b|\balthough\b|\bwhile\b/i).map(fold).filter((c) => c !== "");
  return clauses.some((w) => {
    const between = NEGATED_BETWEEN.exec(w);
    return (NOT_SO.test(w) && !OTHER_POINT.test(w)) || (between !== null && NEGATION.test(between[1] ?? "")) || HEDGED.test(w);
  });
}
/** Treatment that has ended is not the project's treatment. */
const ENDED = /\b(?:stopped|used to|no longer|gave up)\b/;
/** A wish or a check about the safety says nothing about what it is. */
const SAFETY_UNSETTLED = /\b(?:check\w*|test\w*|make|making|ensure|keep|want\w*|need\w*|will|would|should|hope\w*)\b/;
const TREATS = /\b(?:chlorin\w*|filter\w*|treat\w*|disinfect\w*|dos(?:e|ed|es|ing)|dispensers?|uv)\b/;
/** Drinking, cooking or household needs, said outright: "people drink it", "used for cooking". */
const HOUSEHOLD_USE = /\b(?:people|they|families|households|villagers|residents|everyone|children|women)(?:\s+\w+){0,4}\s+(?:drink|drinks|cook with|cooks with)\b|\b(?:use|uses|used)(?:\s+\w+){0,2}\s+for (?:drinking|cooking|household)\b/;
/** A community's own water point that people use ("community hand pumps that people already use"). A river or a pond someone uses says nothing about drinking. */
const COMMUNITY_POINT = /\b(?:community|village|household|public) (?:hand ?pumps?|pumps?|wells?|boreholes?|taps?|standpipes?|kiosks?|water points?)\b/;

function clausesOf(message: string): string[] {
  return message
    .split(/(?<=[.!?])\s+|\n+/)
    .filter((s) => !isQuestion(s))
    .flatMap((s) => s.split(/[,;:]|\bbut\b|\bso\b|\band\b(?=\s+(?:we|they|chlorine|the water|it)\b)/i))
    .map((c) => c.trim())
    .filter((c) => c !== "");
}

/** The facts one message of the person states outright. A fact its clauses state two ways is left out. */
export function saidIn(message: string): SaidFact[] {
  if (/^\s*\(The visitor\b[^)]*\)\s*$/.test(message)) return [];
  const aboutWater = /\bwater\b/.test(fold(message)) || WATER_NOUN.test(fold(message));
  const found = new Map<SaidFact["key"], SaidFact[]>();
  const add = (key: SaidFact["key"], value: string | boolean, words: string): void => {
    found.set(key, [...(found.get(key) ?? []), { key, value, words }]);
  };
  for (const clause of clausesOf(message)) {
    const w = fold(clause);
    if (w === "" || HEDGED.test(w)) continue;
    if (WATER_NOUN.test(w)) {
      const sources: string[] = [];
      if (BROUGHT_BACK.test(w) && !NOT_SO.test(w)) sources.push("restored");
      if (!NEGATED.test(w) && NEW_SOURCE.test(w) && !/\b(?:existing|already)\b/.test(w)) sources.push("new");
      if (!NEGATED.test(w) && !PLANNED.test(w) && IN_USE.test(w) && sources.length === 0) sources.push("existing");
      if (sources.length === 1) add("waterSource", sources[0]!, clause);
    }
    if (TREATS.test(w) || TREATMENT.none!.test(w)) {
      if (TREATMENT.none!.test(w)) {
        if (/\b(?:no treatment|not treated|isnt treated|without treatment|not treat|doesnt treat|no chlorin\w*|no filter\w*)\b/.test(w)) add("treatment", "none", clause);
      } else if (!NEGATED.test(w) && !ENDED.test(w) && !PLANNED.test(w) && aboutWater) {
        const where = matching(TREATMENT, w);
        if (where.length === 1) add("treatment", where[0]!, clause);
      }
    }
    if (aboutWater && AT_SOURCE.test(w) && !SAFETY_UNSETTLED.test(w)) {
      for (const value of [true, false]) if (sourceSafeSays(value, clause, w, false)) add("sourceSafe", value, clause);
    }
    if (aboutWater && !NEGATED.test(w) && !PLANNED.test(w) && (HOUSEHOLD_USE.test(w) || (COMMUNITY_POINT.test(w) && IN_USE.test(w)))) add("homeUse", "yes", clause);
  }
  // A whole sentence that names the work on the water point and says it had stopped (the walks of 11 Dec).
  for (const sentence of sentencesOf(message)) {
    if (!isQuestion(sentence) && restoredSentence(sentence)) add("waterSource", "restored", sentence.trim());
  }
  return [...found.values()].flatMap((said) => {
    const first = said[0]!;
    return said.every((f) => f.value === first.value) && wordsSay(first.key, first.value, first.words) && !saysOtherwise(first.key, first.value, first.words, message) ? [first] : [];
  });
}
