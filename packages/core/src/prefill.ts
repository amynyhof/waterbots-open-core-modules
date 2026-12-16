/**
 * PREFILL FROM THE CHAT (the maintainer's decision of 15 Dec, findings 8 and 9: "If he can write it in the chat he can prefill it in the form").
 *
 * The team lead hands core a box and a value (`Fill`). Core writes it only when all three hold, and refuses it otherwise:
 *
 * 1. **The box takes it**: the value is on that box's own list or in its range (`givenOf`, the same check as a person's own write).
 * 2. **The box is blank**: nothing the person typed is ever written over.
 * 3. **Somebody said it**: the value is in the person's own words (`said`: this turn's message, or what they told him in the lobby). A value
 *    nobody said is refused, whatever the model wrote. This is the guard behind "never a fact nobody said"; it reads words, and makes no model
 *    call.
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
import { RECORD_ROW_WORDS, factsOfRow, givenOf, recordRows, writeRecordRow, type RecordRowKey } from "./recordRows.js";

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
  filled: (items: readonly string[]) => `Filled in on the record: ${items.join("; ")}.`,
} as const;

// ── Reading the person's words ──────────────────────────────────────────────────────────────────────────────────

const norm = (s: string): string => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[’‘]/g, "'");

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
    new: /\b(new (borehole|well|source|spring|system|supply|water point|pipeline|tap stand|intake)|drill(ing)? a (new )?(borehole|well)|newly (drilled|built)|brand[- ]new)/,
    restored: /\b(restor|repair|rehabilit|fix(ing|ed)? (a|an|the|old|broken)|broken (borehole|well|pump|hand ?pump|system)|bring(ing)? (it |them )?back|brought back|revive|stopped working|out of (action|service|use))/,
    existing: /\b(existing (borehole|well|source|spring|supply|system|water)|already (use|using|drink|collect)|people already (use|collect from|drink from)|current (source|supply)|same (source|well|borehole))/,
  },
  treatment: {
    none: /\b(no treatment|not (be |been |being )?treated|untreated|without (any )?treatment|don'?t treat|no (filter|chlorin)|straight from the (source|borehole|well))/,
    central: /\b(treatment (plant|works|unit)|chlorinat\w* (the water )?(at|in) the (tank|plant|source|pump|kiosk|tap|reservoir|works)|(dosed|treated|chlorinated|filtered) (at|in) the (tank|plant|source|pump|kiosk|tap|reservoir|works|station)|inline chlorin|central (treatment|chlorin)|at the water point)/,
    homes: /\b((household|home|ceramic|bio-?sand|biosand|table-?top) (water )?filters?|filters? (in|at|for) (each |every )?(homes?|households?|families)|treated (at|in) (the )?homes?|(families|households) (treat|filter|chlorinate))/,
    institution: /\b((treated|filtered|chlorinated|purified) (at|in) (the )?(school|clinic|hospital|health (centre|center))|(school|clinic|hospital)s? (treat|filter|purif)|filters? (at|in|for) (the |each |every )?(school|clinic|hospital|health (centre|center))s?)/,
  },
  homeUse: {
    yes: /\b(drink|drinking|cook|cooking|household use|at home|in their homes|for homes|domestic|bathing|washing|handwashing)/,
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
export function saidIt(fill: Fill, said: string): boolean {
  const s = norm(said);
  const v = fill.value.trim();
  switch (fill.box) {
    case "name":
    case "placeWords":
      return v.length > 0 && s.includes(norm(v));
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
      if (!numbersIn(said).includes(n)) return false;
      if (fill.unit === "households") return /\b(households?|homes|families|houses|homesteads|household connections)\b/.test(s);
      if (fill.unit === "people") return /\b(people|persons|residents|villagers|users|students|pupils|children|patients|inhabitants|population|individuals|beneficiaries|farmers|workers|members|families? members)\b/.test(s);
      return true;
    }
    case "startDate": {
      const [year, month] = v.split("-");
      if (year === undefined || !new RegExp(`\\b${year}\\b`).test(s)) return false;
      return month === undefined || s.includes(MONTHS[Number(month) - 1]!) || s.includes(MONTHS[Number(month) - 1]!.slice(0, 3) + " ");
    }
    default: {
      const cues = CUES[fill.box];
      if (cues === undefined || !(cues[v]?.test(s) ?? false)) return false;
      const fits = Object.keys(cues).filter((k) => cues[k]!.test(s));
      // Home use reads its doubt first: "not sure whether they will drink it" is not sure, and "nobody drinks it" is no.
      if (fill.box === "homeUse") return (["not sure", "no", "yes"] as const).find((k) => fits.includes(k)) === v;
      // Words that fit more than one value fill none: the person picks on the form.
      return fits.length === 1;
    }
  }
}

/**
 * PREFILL THE FORM FROM WHAT HE HEARD. `said` is the person's own words (never his). The record handed in is not changed. Each fill is checked on
 * its own: one refused fill never stops the others.
 */
export function prefillForm(record: ProjectRecord, fills: readonly Fill[], said: string, options: { log?: ChangeLog; saved?: boolean; at?: string } = {}): PrefillResult {
  let out = record;
  let log: ChangeLog = options.log ?? { entries: [] };
  const filled: PrefillResult["filled"] = [];
  const refused: PrefillResult["refused"] = [];
  const seen = new Set<RecordRowKey>();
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
    if (!saidIt({ ...fill, value }, said)) {
      refused.push({ box: fill.box, value, why: "not said" });
      continue;
    }
    const w = writeRecordRow(out, { key: fill.box, value, ...(fill.unit === undefined ? {} : { unit: fill.unit }) }, { log, ...(options.saved === undefined ? {} : { saved: options.saved }), ...(options.at === undefined ? {} : { at: options.at }) });
    if (w.dropped !== null || w.entries.length === 0) {
      refused.push({ box: fill.box, value, why: "not a value this box takes" });
      continue;
    }
    out = w.record;
    log = w.log;
    const now = recordRows(out, { asks: factsOfRow(fill.box) }).find((r) => r.key === fill.box);
    filled.push({ box: fill.box, value, label: RECORD_ROW_WORDS[fill.box].label, shown: now?.shown ?? value });
  }
  return { record: out, log, filled, refused };
}

/** HIS LINE FOR WHAT WENT IN, from what was really written. Null when nothing was. */
export function prefillLine(result: Pick<PrefillResult, "filled">): string | null {
  if (result.filled.length === 0) return null;
  return PREFILL_WORDS.filled(result.filled.map((f) => `${f.label}: ${f.shown}`));
}
