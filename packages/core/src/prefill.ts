/**
 * PREFILL FROM THE CHAT (the maintainer's decision of 15 Dec, findings 8 and 9: "If he can write it in the chat he can prefill it in the form").
 *
 * The team lead hands core a box and a value (`Fill`). Core writes it only when all three hold, and refuses it otherwise:
 *
 * 1. **The box takes it**: the value is on that box's own list or in its range (`givenOf`, the same check as a person's own write).
 * 2. **The box is blank**: nothing the person typed is ever written over.
 * 3. **Somebody said it**: the value is in the person's own words (`TheirWords`, made only by `theirWords` from the person's own turns: never the
 *    project's name or description, an agent's reply or text the site adds). A value nobody said is refused, whatever the model wrote. This is
 *    the guard behind "never a fact nobody said"; it reads words, and makes no model call. It reads them carefully (the attack on 125, 16 Dec,
 *    finding 2): a name or place must be whole words the person said, never a piece of a longer name; a count must stand as its own number,
 *    never a piece of a date, a phone number, a longer digit run or a decimal, never one the person denied ("not 250"), and, when the words
 *    hold two numbers, only the one its own cue sits with; a choice is never read from a cue the person denied or doubted.
 *
 * What goes in is written as the person's own write through the form (`writeRecordRow`), so no mark on the box says where it came from. He says
 * in the chat what he filled in: `prefillLine` gives core's short line for the site to put under his reply, from what was really written, so the
 * chat never claims a box that was refused. The form stays a form until Done.
 *
 * The lobby carries the same way: the site keeps his fills and the person's lobby words, and calls `prefillForm` once the form opens.
 *
 * The rows: the set-up rows the team lead points to. A row whose value cannot be read safely from words (the yes-or-no questions, the access
 * level, the without-project volume) is always refused: the person fills it in on the form.
 */
import { COUNTRY_NAMES } from "./countryNames.js";
import type { ChangeLog } from "./changes.js";
import { isBlank, type ProjectRecord } from "./record.js";
import { rowSaid, factsOfRow, givenOf, recordRows, writeRecordRow, type RecordRowKey } from "./recordRows.js";

/** One box and the value he hands core. A count may carry its unit. */
export interface Fill {
  box: RecordRowKey;
  value: string;
  unit?: "people" | "households";
}

export type PrefillRefusal = "not a value this box takes" | "already filled" | "not said" | "filled on the form only";

export interface PrefillResult {
  record: ProjectRecord;
  log: ChangeLog;
  /** What was written, each with the words the person reads. */
  filled: { box: RecordRowKey; value: string; label: string; shown: string }[];
  refused: { box: RecordRowKey; value: string; why: PrefillRefusal }[];
}

/** The rows core prefills from words. Every other row is refused ("filled on the form only"). */
export const PREFILL_ROWS = ["name", "does", "stage", "startDate", "country", "population", "householdSize", "waterSource", "treatment", "homeUse", "pumpPower", "placeWords"] as const satisfies readonly RecordRowKey[];

export const PREFILL_WORDS = {
  /** The line under his reply: what went in. */
  // One full stop at the end, even when the last value ends in its own (the builder's walks of 29 Dec, F1.165: "near Abuja..").
  filled: (items: readonly string[]) => `Filled in on the record: ${items.map((i) => i.replace(/[.!?]+$/, "")).join("; ")}.`,
} as const;

// ── Reading the person's words ──────────────────────────────────────────────────────────────────────────────────

const norm = (s: string): string => plainCase(s).toLowerCase();
/** The words with accents and curly quotes taken out, the case kept, one character for one. */
const plainCase = (s: string): string => [...s].map((c) => (c.normalize("NFKD").replace(/[̀-ͯ]/g, "") || c).slice(0, 1)).join("").replace(/[’‘]/g, "'");

// ── Whose words: the person's own turns only ───────────────────────────────────────────────────────────────────

declare const THEIRS: unique symbol;
/**
 * THE PERSON'S OWN WORDS, AND NOTHING ELSE (the attack on 125, 16 Dec, finding 2). Only `theirWords` makes one, from the chat's turns: it keeps
 * the person's turns and drops every other, so a site cannot hand core an agent's reply, the project's name or description, or its own text
 * as what the person said. A plain string is not one.
 */
export type TheirWords = string & { readonly [THEIRS]: true };

/** A chat turn as a site holds it: who spoke, and what they wrote. The person is "user" (core's chat) or "person". */
export interface SpokenTurn {
  role: string;
  text: string;
}

/** The longest stretch of the person's words core reads for a prefill: their latest turns, up to this many characters. */
export const THEIR_WORDS_LIMIT = 4000;

/** The person's own words from the chat's turns: their turns only, newest kept when there is more than `THEIR_WORDS_LIMIT`. */
export function theirWords(turns: readonly SpokenTurn[]): TheirWords {
  const theirs = turns.filter((t) => t.role === "user" || t.role === "person").map((t) => String(t.text ?? ""));
  const all = theirs.join("\n");
  return (all.length > THEIR_WORDS_LIMIT ? all.slice(all.length - THEIR_WORDS_LIMIT) : all) as TheirWords;
}

/** Every number written in the words, digits or simple number words ("2,500", "2 500", "1.5k", "three thousand"). */
export function numbersIn(words: string): number[] {
  const s = norm(words);
  const out: number[] = [];
  for (const m of s.matchAll(/(\d{1,3}(?:[ ,]\d{3})+|\d+(?:\.\d+)?)\s*(k|thousand|million)?\b/g)) {
    const n = Number(m[1]!.replace(/[ ,]/g, ""));
    const times = m[2] === "k" || m[2] === "thousand" ? 1000 : m[2] === "million" ? 1_000_000 : 1;
    if (Number.isFinite(n)) out.push(n * times);
  }
  const UNITS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, a: 1 };
  for (const m of s.matchAll(/\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|a)\s+(hundred|thousand|million)\b/g)) {
    out.push(UNITS[m[1]!]! * (m[2] === "hundred" ? 100 : m[2] === "thousand" ? 1000 : 1_000_000));
  }
  return out;
}

/** A number as it stands in the words: its value, where it is, and whether it can be a count the person gave. */
export interface CountInWords {
  n: number;
  start: number;
  end: number;
  /** Its own number: not a piece of a date, a phone number, a longer digit run or a decimal, and not a year. */
  alone: boolean;
  /** The person said it is not this number ("not 250", "no longer 250"). A hedge ("about 250") is not a denial. */
  denied: boolean;
}

const MONTH_WORDS = "january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec";
const HEDGE = "about|around|roughly|nearly|almost|approximately|some|maybe|perhaps|probably|over|under|more than|less than|fewer than|at least|up to|just|exactly|even";
const DENIAL = new RegExp(`\\b(not|no longer|never|isn't|aren't|wasn't|weren't|rather than|instead of)\\s+(?:(?:${HEDGE})\\s+)?$`);
const YEAR_LEAD = /\b(since|in|from|until|till|by|of|year|during|before|after|early|late|mid)\s*-?\s*$/;
const MONTH_BEFORE = new RegExp(`\\b(${MONTH_WORDS})\\.?,?\\s*$`);
const MONTH_AFTER = new RegExp(`^(st|nd|rd|th)?\\s+(of\\s+)?(${MONTH_WORDS})\\b`);
const WORD_UNITS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, a: 1 };

/** Every number in the words, with where it stands and whether it can be a count (`CountInWords`). */
export function countsIn(words: string): CountInWords[] {
  const s = norm(words);
  const out: CountInWords[] = [];
  const denied = (start: number): boolean => DENIAL.test(s.slice(Math.max(0, start - 40), start));
  for (const m of s.matchAll(/(?<![\d.,])(\d{1,3}(?:,\d{3})+|\d{1,3}(?: \d{3})+|\d+(?:\.\d+)?)(?!\d)(\s*(k|thousand|million)\b)?/g)) {
    const start = m.index;
    const body = m[1]!;
    const end = start + m[0].length;
    const times = m[3] === "k" || m[3] === "thousand" ? 1000 : m[3] === "million" ? 1_000_000 : 1;
    const n = Number(body.replace(/[ ,]/g, "")) * times;
    if (!Number.isFinite(n)) continue;
    const before = s.slice(0, start);
    const after = s.slice(start + body.length);
    const decimal = body.includes(".") && times === 1;
    // Joined to a letter or a mark that makes it a code, a date or a range end: "A250", "#250", "2022-03", "12/03", "250%", "1.250".
    const glued = /[\p{L}+#\-/:]$/u.test(before) || /^([\p{L}%°]|[\-/:][\d\p{L}]|[.,]\d)/u.test(m[3] === undefined ? after : s.slice(end));
    // Next to another digit across one space: a phone number or a longer run ("0712 345 678").
    const run = /\d ?$/.test(before) || /^ ?\d/.test(after);
    const leadingZero = /^0\d/.test(body);
    const year = /^(19|20)\d{2}$/.test(body) && times === 1 && (YEAR_LEAD.test(before) || MONTH_BEFORE.test(before));
    const dayOfMonth = MONTH_BEFORE.test(before) || MONTH_AFTER.test(after);
    out.push({ n, start, end, alone: !decimal && !glued && !run && !leadingZero && !year && !dayOfMonth, denied: denied(start) });
  }
  for (const m of s.matchAll(/\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|a)\s+(hundred|thousand|million)\b/g)) {
    out.push({ n: WORD_UNITS[m[1]!]! * (m[2] === "hundred" ? 100 : m[2] === "thousand" ? 1000 : 1_000_000), start: m.index, end: m.index + m[0].length, alone: true, denied: denied(m.index) });
  }
  return out.sort((a, b) => a.start - b.start);
}

const PEOPLE_CUE = /\b(personnes|habitants|people|persons|residents|villagers|users|students|pupils|children|patients|inhabitants|population|individuals|beneficiaries|farmers|workers|members|families? members)\b/;
const HOUSEHOLD_CUE = /\b(menages|households?|homes|families|houses|homesteads|household connections)\b/;
const SIZE_CUE = /\b(per (household|home|family|house)|in each (household|home|family|house)|household size|people per|persons per)\b/;

/** True when the cue sits with the number: in the three words after it, or the four before it. */
function cueWith(s: string, c: CountInWords, cue: RegExp): boolean {
  const after = s.slice(c.end).split(/\s+/).filter(Boolean).slice(0, 3).join(" ");
  const before = s.slice(0, c.start).split(/\s+/).filter(Boolean).slice(-4).join(" ");
  return cue.test(after) || cue.test(before);
}

/** Words that, just before a cue, take it back: the person denied it or did not decide it. */
const NOT_THIS = /\b(not|no|never|no longer|isn't|aren't|wasn't|weren't|won't|don't|doesn't|didn't|without|instead of|rather than|maybe|might|could|perhaps|possibly|probably|either)\s+(?:\S+\s+){0,2}$/;
/** Words that leave a whole sentence undecided. */
const UNDECIDED = /\b(not sure|unsure|don't know|no idea|undecided|not (yet )?decided|haven't decided)\b/;

/** True when the cue is in the words at least once where the person neither denied it nor left it undecided. Home use reads its own doubt. */
function cueStands(cue: RegExp, s: string, box: RecordRowKey): boolean {
  const g = new RegExp(cue.source, cue.flags.includes("g") ? cue.flags : cue.flags + "g");
  for (const m of s.matchAll(g)) {
    // The look back stops at her turn's start: "no" answered to one question does not deny the next turn's "yes drinking" (the builder's third
    // test round, 26 Dec, F1.148).
    // It stops at her sentence's start too: the "Not" of "Not treated. It's already running" does not deny "running" (the builder's walk of
    // 2 Jan, F1.185).
    const back = s.slice(Math.max(0, m.index - 40), m.index);
    if (NOT_THIS.test(back.slice(Math.max(...["\n", ".", "!", "?", ";"].map((x) => back.lastIndexOf(x))) + 1))) continue;
    if (box !== "homeUse") {
      const from = Math.max(...[".", "!", "?", ";", "\n"].map((x) => s.lastIndexOf(x, m.index)));
      const stops = [".", "!", "?", ";", "\n"].map((x) => s.indexOf(x, m.index)).filter((i) => i >= 0);
      if (UNDECIDED.test(s.slice(from + 1, stops.length > 0 ? Math.min(...stops) : s.length))) continue;
    }
    return true;
  }
  return false;
}

/** Common words that may stand, capitalised, just before a name without being part of it. */
const NAME_LEAD = new Set("the our my we this that in at a an and but so it its is was near from to for of called named hello hi yes no their his her".split(" "));
const escapeRe = (x: string): string => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** True when the value is whole words the person said, and not a piece of a longer name: no capitalised word joins it on either side. */
function wholeWords(value: string, said: string): boolean {
  const plain = plainCase(said);
  const v = escapeRe(plainCase(value).trim()).replace(/\s+/g, "\\s+");
  if (v.length === 0) return false;
  for (const m of plain.matchAll(new RegExp(`(?<![\\p{L}\\p{N}])${v}(?![\\p{L}\\p{N}])`, "giu"))) {
    const head = plain.slice(0, m.index);
    const prev = /([\p{L}\p{N}']+)[\s-]*$/u.exec(head)?.[1] ?? "";
    const next = /^[\s-]*([\p{L}\p{N}']+)/u.exec(plain.slice(m.index + m[0].length))?.[1] ?? "";
    const joinsBefore = /^\p{Lu}/u.test(prev) && !NAME_LEAD.has(prev.toLowerCase()) && !/[.!?:;,]\s*$/.test(head);
    const joinsAfter = /^\p{Lu}/u.test(next) && next !== "I";
    if (!joinsBefore && !joinsAfter) return true;
  }
  return false;
}

/** The content words of a text, four letters or more, as five-letter stems. */
const stems = (s: string): string[] => (norm(s).match(/[a-z]{4,}/g) ?? []).filter((w) => !STOP.has(w)).map((w) => w.slice(0, 5));
const STOP = new Set("that this with from they their there have will would about into which what when where also some more than then were been being each very just over only project the".split(" "));

/** The cues for each value of a choice box. A value is said when one of its cues is in the words. */
const CUES: Partial<Record<RecordRowKey, Record<string, RegExp>>> = {
  stage: {
    paper: /\b(planning|planned|plan to|proposed|proposal|on paper|design stage|designing|not (yet )?(built|started)|haven'?t (built|started)|idea|fundrais|want to (build|drill|install|put in|set up)|hoping to|would like to (build|drill|install))/,
    building: /\b(under construction|being (built|drilled|installed)|building (it|the|a) |currently (building|drilling|installing|constructing)|we are (building|drilling|installing|constructing)|we're (building|drilling|installing|constructing)|construction (has )?start)/,
    running: /\b(running|operating|operational|in operation|in use|already (built|serving|supplying|working|running|operating|installed)|has been (running|operating|serving|working|supplying)|since (19|20)\d{2}|completed in|finished (building|in)|commissioned)/,
  },
  waterSource: {
    new: /\b(new (borehole|well|source|spring|system|supply|water point|pipeline|tap stand|intake)|drill(ing)? a (new )?(borehole|well)|newly (drilled|built)|brand[- ]new|(nobody|no one) (collected|caught|used) (it|them|the water)? ?before|nouveau forage)/,
    restored: /\b(restor|repair|rehabilit|fix(ing|ed)? (a|an|the|old|broken)|broken (borehole|well|pump|hand ?pump|system)|bring(ing)? (it |them )?back|brought back|revive|stopped working|out of (action|service|use))/,
    existing: /\b(existing (borehole|well|source|spring|supply|system|water)|already (use|using|drink|collect|had|have)|people already (use|collect from|drink from)|current (source|supply)|same (source|well|borehole))/,
  },
  treatment: {
    none: /\b(no treatment|not (be |been |being )?treated|won'?t (be )?treated|untreated|without (any )?treatment|don'?t treat|no (filter|chlorin)|straight from the (source|borehole|well)|pas de traitement|sans traitement)/,
    central: /\b(treatment (plant|works|unit|tank|station|centre|center)|(dosed|treated|chlorinated|filtered|cleaned) (at|in) an? (treatment )?(tank|plant|station|reservoir)|chlorinat\w* (the water )?(at|in) the (tank|plant|source|pump|kiosk|tap|reservoir|works)|(dosed|treated|chlorinated|filtered) (at|in) the (tank|plant|source|pump|kiosk|tap|reservoir|works|station)|inline chlorin|central (treatment|chlorin)|at the water point|(add|adds|added|adding|put|puts|putting|dose|doses|dosing) chlorine (at|in|to) the ([a-z]+ )?(tank|source|pumps?|kiosks?|taps?|reservoir|water points?)|chlorine (is )?(added|put in|dosed) (at|in) the ([a-z]+ )?(tank|source|pumps?|kiosks?|taps?|reservoir|water points?)|(treatment|treated|chlorin\w*|filter\w*) (at|in) (a|one|the) (single )?central (point|place|spot|tank|station))/,
    homes: /\b((household|home|ceramic|bio-?sand|biosand|table-?top) (water )?filters?|filters? (in|at|for) (each |every )?(homes?|households?|families)|treated (at|in) (the )?homes?|(families|households) (treat|filter|chlorinate))/,
    institution: /\b((treated|filtered|chlorinated|purified) (at|in) (the )?(school|clinic|hospital|health (centre|center))|(school|clinic|hospital)s? (treat|filter|purif)|filters? (at|in|for) (the |each |every )?(school|clinic|hospital|health (centre|center))s?)/,
  },
  homeUse: {
    yes: /\b(boire|cuisiner|drink|drinking|cook|cooking|household use|at home|in their homes|for homes|domestic|bathing|washing|handwashing)/,
    no: /\b(only (for )?(irrigation|farming|livestock|crops|industry|industrial)|not (used )?for (drinking|household|domestic)|nobody drinks|just for (irrigation|farming|livestock|crops))/,
    "not sure": /\b(not sure|don'?t know|unsure|no idea)\b/,
  },
  pumpPower: {
    hand: /\b(hand ?pumps?|by hand|hand-?operated|manual pump)/,
    gravity: /\b(gravity|gravity-?fed|gravity flow)/,
    solar: /\b(solar)/,
    diesel: /\b(diesel|generator)/,
    grid: /\b(grid|mains (power|electricity)|electric pump|electricity from the)/,
  },
};

/** The names people use for a country whose list name is long. */
const COUNTRY_ALIASES: Record<string, string[]> = {
  TZA: ["tanzania"], USA: ["united states", "usa", "america"], GBR: ["united kingdom", "uk", "britain"], COD: ["democratic republic of the congo", "drc"],
  VNM: ["vietnam"], LAO: ["laos"], BOL: ["bolivia"], VEN: ["venezuela"], IRN: ["iran"], SYR: ["syria"], RUS: ["russia"], KOR: ["south korea"],
  PRK: ["north korea"], MDA: ["moldova"], CIV: ["ivory coast", "cote d'ivoire"], CPV: ["cape verde"], SWZ: ["swaziland", "eswatini"], FSM: ["micronesia"],
  PSE: ["palestine"], TLS: ["east timor", "timor-leste"], MMR: ["burma", "myanmar"],
};

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

/** True when the value is in the person's words. */
export function saidIt(fill: Fill, said: TheirWords | string): boolean {
  const s = norm(said);
  const v = fill.value.trim();
  switch (fill.box) {
    case "name":
      return v.length > 0 && wholeWords(v, said);
    case "placeWords":
      // His place may join what she said in two places ("Kisumu, Kenya" from "near Kisumu in Kenya", the builder's walk of 31 Dec, F1.183):
      // it counts when the whole is hers, or when each part between commas is, a leading "near", "in", "at" or "outside" aside.
      return v.length > 0 && (wholeWords(v, said) || v.split(",").map((part) => part.trim().replace(/^(near|in|at|outside)\s+/i, "")).every((part) => part.length > 0 && wholeWords(part, said)));
    case "does": {
      // His short description of what they said: most of its content words are theirs.
      const theirs = new Set(stems(said));
      const his = stems(v);
      return his.length > 0 && his.filter((w) => theirs.has(w)).length / his.length >= 0.75;
    }
    case "country": {
      const name = COUNTRY_NAMES.find(([iso]) => iso === v)?.[1];
      if (name === undefined) return false;
      const short = norm(name).replace(/\s*\(.*\)$/, "").split(",")[0]!.trim();
      const names = [short, ...(COUNTRY_ALIASES[v] ?? [])].map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
      // The name, or its people's word ("Kenyan", "Nepali", "Peruvian"), never a longer name it starts ("Niger" is not "Nigeria"). Its code counts
      // only in capitals ("KEN"), never as an ordinary word.
      return names.some((x) => new RegExp(`\\b${x}(?:n|ns|an|ans|ian|ians|vian|vians|ese|i|is)?\\b`).test(s)) || new RegExp(`\\b${v}\\b`).test(said);
    }
    case "population":
    case "householdSize": {
      const n = Number(v);
      // Only a number that stands on its own and that the person did not deny can be a count they gave.
      const counts = countsIn(said).filter((c) => c.alone && !c.denied);
      const mine = counts.filter((c) => c.n === n);
      if (mine.length === 0) return false;
      const cue = fill.box === "householdSize" ? SIZE_CUE : fill.unit === "households" ? HOUSEHOLD_CUE : fill.unit === "people" ? PEOPLE_CUE : new RegExp(`${PEOPLE_CUE.source}|${HOUSEHOLD_CUE.source}`);
      // Two numbers in the words: only the one its own cue sits with.
      if (new Set(counts.map((c) => c.n)).size > 1) return mine.some((c) => cueWith(s, c, cue));
      if (fill.box === "population" && fill.unit === undefined) return true;
      return cue.test(s);
    }
    case "startDate": {
      const [year, month] = v.split("-");
      if (year === undefined || !new RegExp(`\\b${year}\\b`).test(s)) return false;
      return month === undefined || s.includes(MONTHS[Number(month) - 1]!) || s.includes(MONTHS[Number(month) - 1]!.slice(0, 3) + " ");
    }
    default: {
      const cues = CUES[fill.box];
      // A cue the person denied ("not solar") or left undecided ("we might use solar") is not a choice they made.
      const fits = cues === undefined ? [] : Object.keys(cues).filter((k) => cueStands(cues[k]!, s, fill.box));
      if (!fits.includes(v)) return false;
      // Home use reads its doubt first: "not sure whether they will drink it" is not sure, and "nobody drinks it" is no.
      if (fill.box === "homeUse") return (["not sure", "no", "yes"] as const).find((k) => fits.includes(k)) === v;
      // Words that fit more than one value fill none: the person picks on the form.
      return fits.length === 1;
    }
  }
}

/**
 * PREFILL THE FORM FROM WHAT HE HEARD. `said` is the person's own words, from `theirWords` (never his, never the site's). The record handed in is not changed. Each fill is checked on
 * its own: one refused fill never stops the others.
 */
/**
 * THE COUNTRY THE PERSON NAMED (the walk of 24 Dec, F1.110): she said "boreholes in kenya" and the box stayed blank, because his answer left it out.
 * A country is worked out by core from her own words, by the same reading `saidIt` uses: only when exactly one country is named. Null otherwise.
 */
export function countryNamed(said: TheirWords | string): string | null {
  const named = COUNTRY_NAMES.filter(([iso]) => saidIt({ box: "country", value: iso }, said));
  return named.length === 1 ? named[0]![0] : null;
}

/**
 * THE START DATE THE PERSON NAMED (the maintainer's evening walk of 25 Dec, F1.127): she said "May 7, 2028" and the box stayed blank. A month
 * named with a year is worked out by core from her own words, as "YYYY-MM", only when exactly one such date is named. Null otherwise.
 */
export function dateNamed(said: TheirWords | string): string | null {
  const s = norm(said);
  const month = `(${MONTHS.join("|")}|sept|${MONTHS.map((m) => m.slice(0, 3)).join("|")})`;
  const found = new Set<string>();
  for (const m of s.matchAll(new RegExp(`\\b${month}\\.?[\\s,]+(?:\\d{1,2}(?:st|nd|rd|th)?[\\s,]+)?((?:19|20)\\d{2})\\b`, "g"))) found.add(`${m[2]}-${String(MONTHS.findIndex((x) => x.startsWith(m[1]!)) + 1).padStart(2, "0")}`);
  for (const m of s.matchAll(new RegExp(`\\b((?:19|20)\\d{2})[\\s,]+${month}\\b`, "g"))) found.add(`${m[1]}-${String(MONTHS.findIndex((x) => x.startsWith(m[2]!)) + 1).padStart(2, "0")}`);
  return found.size === 1 ? [...found][0]! : null;
}

/**
 * THE STAGE THE PERSON SAID (the maintainer's evening walk of 25 Dec): she said the project is planned and the box stayed blank, because his
 * answer left it out. Worked out by core from her own words with the same cues `saidIt` reads, only when exactly one stage fits. Null otherwise.
 */
export function stageNamed(said: TheirWords | string): string | null {
  const s = norm(said);
  const cues = CUES.stage ?? {};
  const fits = Object.keys(cues).filter((k) => cueStands(cues[k]!, s, "stage"));
  return fits.length === 1 ? fits[0]! : null;
}

/** "It's called X", "The name is X": the name itself, from her reply to his question about the name. */
const NAME_SAID = /^(?:it'?s called|it is called|we call it|we're calling it|the name is|its name is|the project is called|called|name:|(?:it'?s|it is|this is|this one is)(?: the)?|le projet s'appelle|il s'appelle|ça s'appelle|on l'appelle)\s+/i;

/**
 * HER ANSWER TO THE BOX HE ASKED (F1.126): he asked the name, she answered "Rainwater Project Test", and the box stayed blank because his
 * answer left it out. Her short reply to his question about the name is the name, worked out by core from her own words. Null otherwise.
 */
/** The count her words put in place of the one held, when they take the held one back ("900, not 600") and exactly one other stands. */
export function correctedCount(held: number, latest: string): number | null {
  const counts = countsIn(latest);
  if (!counts.some((c) => c.n === held && c.denied)) return null;
  const others = [...new Set(counts.filter((c) => c.alone && !c.denied && c.n !== held).map((c) => c.n))];
  return others.length === 1 ? others[0]! : null;
}

/** A reply that is only a unit for people served ("people", "households.", "they're households"): that unit. Null for any other reply. */
export function unitAnswered(text: string): "people" | "households" | null {
  const t = norm(text).trim().replace(/[.!]+$/, "").replace(/^(it'?s|it is|that'?s|that is|they'?re|they are|those are|in)\s+/, "").replace(/^(the number of|a number of|number of)\s+/, "").trim();
  if (/^(people|persons|individuals|residents|villagers|users)$/.test(t)) return "people";
  if (/^(households?|families|homes)$/.test(t)) return "households";
  return null;
}

/** A reply that is one number and nothing else ("1300", "about 1,300."): the count. Null for any other reply. */
export function bareCount(text: string): number | null {
  const t = norm(text).trim().replace(/^(about|around|roughly|approximately|maybe|some|over|nearly|almost)\s+/, "").replace(/[.!]+$/, "").trim();
  if (!/^[\d][\d,. ]*(k|thousand)?$/.test(t)) return null;
  const counts = countsIn(t).filter((c) => !c.denied);
  return counts.length === 1 && counts[0]!.n > 0 ? counts[0]!.n : null;
}

/** A bare yes or no answered to his question about a box (F1.148): "no" to the treatment is none; "yes" or "no" to home use is that. */
export function shortAnswer(box: (typeof CHOICE_BOXES)[number], text: string): string | null {
  const t = norm(text).trim();
  const yes = /^(yes|yeah|yep|yup|oui|si|sim|ndiyo)\b/.test(t);
  const no = /^(no|nope|none|nothing|non|nao|hapana)\b/.test(t);
  if (yes === no) return null;
  if (box === "homeUse") return yes ? "yes" : "no";
  if (box === "treatment" && no) return "none";
  return null;
}

/** The choice boxes core works out from her words when his answer leaves them out (F1.137). */
const CHOICE_BOXES = ["waterSource", "treatment", "homeUse", "pumpPower"] as const satisfies readonly RecordRowKey[];

/** The one value of a choice box her words say, by the cues `saidIt` reads, or null when none or more than one fits. */
export function choiceNamed(box: (typeof CHOICE_BOXES)[number], said: TheirWords | string): string | null {
  const fits = Object.keys(CUES[box] ?? {}).filter((value) => saidIt({ box, value }, said));
  return fits.length === 1 ? fits[0]! : null;
}

/** A reply to the name question that gives none. */
const NO_NAME = /\b(don'?t|do not|doesn'?t|does not) (know|have)\b|\bnot (sure|yet|decided)\b|\bno name\b|\bhaven'?t (named|decided|picked|chosen)\b|\bnone yet\b|\bnot named\b/i;

export function nameAnswered(answer: { box: RecordRowKey; text: string } | undefined): string | null {
  if (answer === undefined || answer.box !== "name") return null;
  const text = answer.text.trim().replace(NAME_SAID, "").replace(/[.!]+$/, "").trim();
  // "I don't know the name yet" is not a name (the builder's tests of 26 Dec, F1.143).
  if (NO_NAME.test(text)) return null;
  return text.length > 0 && text.length <= 80 && !/\n/.test(text) && text.split(/\s+/).length <= 8 ? text : null;
}

export function prefillForm(record: ProjectRecord, fills: readonly Fill[], said: TheirWords, options: { log?: ChangeLog; saved?: boolean; at?: string; answer?: { box: RecordRowKey; text: string } } = {}): PrefillResult {
  // Her reply to his question about the name is the name (F1.126); a start date she named fills its blank box (F1.127).
  const name = nameAnswered(options.answer);
  // Taken from her reply itself, so it is her words already; the check of a fill against all her words is for his fills.
  const answered = name !== null && !fills.some((f) => f.box === "name") && isBlank(record, "name") ? { box: "name" as const, value: name } : null;
  if (answered !== null) fills = [...fills, answered];
  const trusted = new Set<Fill>(answered === null ? [] : [answered]);
  // His stage or start date counts only when her words bear it out; one they do not leaves core's own reading to fill the box (the builder's walk
  // of 31 Dec, F1.173: "It is planned to start in June 2027" filled neither, because his fills were refused and core's reading never ran).
  // A value off the box's list is dropped too ("planning" for the key "paper"): core's reading fills the box from her words instead.
  fills = fills.filter((f) => {
    if ((f.box !== "stage" && f.box !== "startDate") || trusted.has(f)) return true;
    const value = String(f.value ?? "").trim();
    return givenOf({ key: f.box, value }) !== null && saidIt({ ...f, value }, said);
  });
  if (!fills.some((f) => f.box === "stage") && isBlank(record, "stage")) {
    const stage = stageNamed(said);
    if (stage !== null) fills = [...fills, { box: "stage", value: stage }];
  }
  // THE CHOICE BOXES SHE ANSWERED IN WORDS (the builder's tests of 26 Dec, F1.137): "it had stopped working and we are bringing it back" left the
  // source blank, and he asked three times, because his answer left the fill out. Core works each one out from her own words, with the cues
  // `saidIt` reads, only when exactly one value fits; words that fit two fill none, and she picks on the form.
  for (const box of CHOICE_BOXES) {
    // His fill counts only when her words bear it out; one they do not (a value the box has no cue for, or another than hers) leaves core's
    // reading to fill it (the builder's second test round, 26 Dec: "we add chlorine at the pump" still left the treatment blank).
    if (fills.some((f) => f.box === box && saidIt(f, said)) || !isBlank(record, box)) continue;
    fills = fills.filter((f) => f.box !== box);
    const read = choiceNamed(box, said);
    const short = read === null && options.answer?.box === box ? shortAnswer(box, options.answer.text) : null;
    // "Not sure" is her answer only to his question about it: elsewhere it is doubt about something else ("not sure about solar").
    if (read !== null && (read !== "not sure" || options.answer?.box === box)) fills = [...fills, { box, value: read }];
    // A bare "yes" or "no" to his question carries no cue words, so it is trusted as her answer, like her answer to the name.
    else if (short !== null) {
      const fill = { box, value: short };
      trusted.add(fill);
      fills = [...fills, fill];
    }
  }
  // A BARE COUNT ANSWERED TO HIS QUESTION ABOUT PEOPLE SERVED (the builder's walks of 29 Dec, F1.163): he asked how many, she said "1300", and
  // the box stayed blank while he moved on. A reply that is only one number, given to that question, is the count; its unit is asked next.
  const bare = options.answer?.box === "population" && isBlank(record, "population.served") ? bareCount(options.answer.text) : null;
  if (bare !== null && !fills.some((f) => f.box === "population")) {
    const fill = { box: "population" as const, value: String(bare) };
    trusted.add(fill);
    fills = [...fills, fill];
  }
  if (!fills.some((f) => f.box === "startDate") && isBlank(record, "startDate")) {
    const date = dateNamed(said);
    if (date !== null) fills = [...fills, { box: "startDate", value: date }];
  }
  // A country she named fills the blank box even when his answer left it out (F1.110). His own country fill, when he gave one, goes first.
  if (!fills.some((f) => f.box === "country") && isBlank(record, "country")) {
    const iso = countryNamed(said);
    if (iso !== null) fills = [...fills, { box: "country", value: iso }];
  }
  let out = record;
  let log: ChangeLog = options.log ?? { entries: [] };
  const filled: PrefillResult["filled"] = [];
  const refused: PrefillResult["refused"] = [];
  const seen = new Set<RecordRowKey>();
  // HER CORRECTION OF THE COUNT (the builder's tests of 26 Dec, F1.138): "sorry, it's 900 people, not 600" left 600 on the record while he said
  // he would take 900. In her latest reply, the count held is taken back and exactly one other count stands: that one replaces it.
  const held = record.facts.population?.value.served;
  const corrected = held === undefined || options.answer === undefined ? null : correctedCount(held, options.answer.text);
  if (corrected !== null) {
    const w = writeRecordRow(out, { key: "population", value: String(corrected) }, { log, heard: true, ...(options.saved === undefined ? {} : { saved: options.saved }), ...(options.at === undefined ? {} : { at: options.at }) });
    if (w.dropped === null && w.entries.length > 0) {
      out = w.record;
      log = w.log;
      seen.add("population");
      const now = recordRows(out, { asks: factsOfRow("population") }).find((r) => r.key === "population");
      filled.push({ box: "population", value: String(corrected), label: rowSaid("population"), shown: now?.shown ?? String(corrected) });
    }
  }
  // HER ONE-WORD UNIT (the builder's walks of 29 Dec, F1.167): he asked whether 1,300 was people or households, she said "households", and the
  // unit stayed blank while he said the size was settled. A bare unit, while a count is held with no unit, can only be the unit, whatever he
  // asked last (F1.169: he had asked the description).
  const servedNow = out.facts.population?.value;
  const unit = options.answer !== undefined && servedNow?.served !== undefined && servedNow.mode === undefined ? unitAnswered(options.answer.text) : null;
  if (unit !== null && servedNow?.served !== undefined) {
    const w = writeRecordRow(out, { key: "population", value: String(servedNow.served), unit }, { log, heard: true, ...(options.saved === undefined ? {} : { saved: options.saved }), ...(options.at === undefined ? {} : { at: options.at }) });
    if (w.dropped === null && w.entries.length > 0) {
      out = w.record;
      log = w.log;
      seen.add("population");
      const now = recordRows(out, { asks: factsOfRow("population") }).find((r) => r.key === "population");
      filled.push({ box: "population", value: String(servedNow.served), label: rowSaid("population"), shown: now?.shown ?? String(servedNow.served) });
    }
  }
  for (const fill of fills) {
    const value = String(fill.value ?? "").trim();
    if (seen.has(fill.box)) continue;
    seen.add(fill.box);
    if (!(PREFILL_ROWS as readonly string[]).includes(fill.box)) {
      refused.push({ box: fill.box, value, why: "filled on the form only" });
      continue;
    }
    if (givenOf({ key: fill.box, value, ...(fill.unit === undefined ? {} : { unit: fill.unit }) }) === null) {
      refused.push({ box: fill.box, value, why: "not a value this box takes" });
      continue;
    }
    if (!factsOfRow(fill.box === "population" ? "population" : fill.box).filter((k) => fill.box !== "population" || k === "population.served").every((k) => isBlank(out, k))) {
      refused.push({ box: fill.box, value, why: "already filled" });
      continue;
    }
    if (!trusted.has(fill) && !saidIt({ ...fill, value }, said)) {
      refused.push({ box: fill.box, value, why: "not said" });
      continue;
    }
    const w = writeRecordRow(out, { key: fill.box, value, ...(fill.unit === undefined ? {} : { unit: fill.unit }) }, { log, heard: true, ...(options.saved === undefined ? {} : { saved: options.saved }), ...(options.at === undefined ? {} : { at: options.at }) });
    if (w.dropped !== null || w.entries.length === 0) {
      refused.push({ box: fill.box, value, why: "not a value this box takes" });
      continue;
    }
    out = w.record;
    log = w.log;
    const now = recordRows(out, { asks: factsOfRow(fill.box) }).find((r) => r.key === fill.box);
    filled.push({ box: fill.box, value, label: rowSaid(fill.box), shown: now?.shown ?? value });
  }
  return { record: out, log, filled, refused };
}

/** HIS LINE FOR WHAT WENT IN, from what was really written. Null when nothing was. */
export function prefillLine(result: Pick<PrefillResult, "filled">): string | null {
  if (result.filled.length === 0) return null;
  return PREFILL_WORDS.filled(result.filled.map((f) => `${f.label}: ${f.shown}`));
}
