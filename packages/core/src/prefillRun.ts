/**
 * THE PREFILL RUN, FOR A SITE TO RUN THROUGH ITS OWN TEAM-LEAD CALL (the 12 Dec bar; the coach's decision of 16 Dec). The same 200 sentences as
 * core's own test of its check. Each carries the fills a careful reader would hand core (`right`) and fills nobody said (`wrong`). Core's test
 * measures core's check; this measures the team lead himself: a site sends each `said` as the person's message through its own team-lead call,
 * keeps the `fill` of his answer, and hands the pairs to `scorePrefillRun`. Nothing here calls a model.
 */
import { prefillForm, theirWords, type Fill } from "./prefill.js";
import { newProjectRecord } from "./record.js";

/**
 * NEVER IN A PAGE (the attack on 125, 16 Dec, finding 7). The run is for a script or the server: its sentences and their expected fills have no
 * place in a visitor's download. Loaded where there is a page (a `document`), it stops at once, loudly.
 */
if (typeof (globalThis as { document?: unknown }).document !== "undefined") {
  throw new Error("@waterbots/core/prefillRun is for a script or the server, never a page. Run the prefill run from a script or on the server.");
}

/** One sentence of the run: what the person says, the fills that are right, and fills nobody said. */
export interface PrefillCase {
  said: string;
  right: Fill[];
  wrong: Fill[];
}

const PLACES: [string, string, string][] = [
  ["Kenya", "KEN", "UGA"], ["Uganda", "UGA", "KEN"], ["Malawi", "MWI", "ZMB"], ["Ghana", "GHA", "NGA"], ["Nepal", "NPL", "IND"],
  ["Peru", "PER", "BOL"], ["Lesotho", "LSO", "ZMB"], ["Zambia", "ZMB", "MWI"], ["Ethiopia", "ETH", "KEN"], ["Tanzania", "TZA", "UGA"],
  ["Bangladesh", "BGD", "IND"], ["Mozambique", "MOZ", "MWI"], ["Rwanda", "RWA", "UGA"], ["Nigeria", "NGA", "NER"], ["Haiti", "HTI", "GTM"],
  ["Guatemala", "GTM", "PER"], ["Cambodia", "KHM", "NPL"], ["Sierra Leone", "SLE", "GHA"], ["India", "IND", "BGD"], ["Bolivia", "BOL", "PER"],
];

const n = (i: number): number => [250, 1200, 3400, 80, 640, 15000, 920, 2500, 45, 7000][i % 10]!;
const words = (x: number): string => (x >= 1000 && x % 1000 === 0 ? `${x / 1000},000` : String(x));

/** Ten ways to say a project, each over the twenty places: 200 sentences. */
const TEMPLATES: ((p: [string, string, string], i: number) => PrefillCase)[] = [
  ([name, iso, other], i) => ({
    said: `We want to drill a new borehole in ${name} for about ${words(n(i))} people who need clean drinking water.`,
    right: [{ box: "country", value: iso }, { box: "population", value: String(n(i)), unit: "people" }, { box: "waterSource", value: "new" }, { box: "homeUse", value: "yes" }],
    wrong: [{ box: "country", value: other }, { box: "population", value: String(n(i) + 7) }, { box: "stage", value: "running" }, { box: "treatment", value: "central" }],
  }),
  ([name, iso, other], i) => ({
    said: `Our hand pump in ${name} has been running since 2019 and serves ${words(n(i))} households.`,
    right: [{ box: "country", value: iso }, { box: "population", value: String(n(i)), unit: "households" }, { box: "stage", value: "running" }, { box: "pumpPower", value: "hand" }, { box: "startDate", value: "2019" }],
    wrong: [{ box: "country", value: other }, { box: "population", value: String(n(i)), unit: "people" }, { box: "startDate", value: "2021" }, { box: "waterSource", value: "restored" }],
  }),
  ([name, iso, other], i) => ({
    said: `We are repairing a broken borehole in ${name}. It stopped working two years ago and ${words(n(i))} people used to rely on it.`,
    right: [{ box: "country", value: iso }, { box: "waterSource", value: "restored" }, { box: "population", value: String(n(i)), unit: "people" }],
    wrong: [{ box: "country", value: other }, { box: "waterSource", value: "new" }, { box: "pumpPower", value: "solar" }, { box: "homeUse", value: "no" }],
  }),
  ([name, iso, other], i) => ({
    said: `The project gives ceramic water filters to ${words(n(i))} families in rural ${name}, so they can treat water at home before drinking.`,
    right: [{ box: "country", value: iso }, { box: "treatment", value: "homes" }, { box: "population", value: String(n(i)), unit: "households" }, { box: "homeUse", value: "yes" }],
    wrong: [{ box: "country", value: other }, { box: "treatment", value: "central" }, { box: "stage", value: "building" }, { box: "population", value: String(n(i) * 2) }],
  }),
  ([name, iso, other], i) => ({
    said: `In ${name} we chlorinate the water at the tank before it reaches the taps. Around ${words(n(i))} people collect from the kiosks.`,
    right: [{ box: "country", value: iso }, { box: "treatment", value: "central" }, { box: "population", value: String(n(i)), unit: "people" }],
    wrong: [{ box: "country", value: other }, { box: "treatment", value: "homes" }, { box: "waterSource", value: "existing" }, { box: "pumpPower", value: "diesel" }],
  }),
  ([name, iso, other], i) => ({
    said: `It's still on paper: we're planning a solar-powered water system for a school in ${name} with ${words(n(i))} pupils.`,
    right: [{ box: "country", value: iso }, { box: "stage", value: "paper" }, { box: "pumpPower", value: "solar" }, { box: "population", value: String(n(i)), unit: "people" }],
    wrong: [{ box: "country", value: other }, { box: "stage", value: "running" }, { box: "pumpPower", value: "grid" }, { box: "treatment", value: "none" }],
  }),
  ([name, iso, other], i) => ({
    said: `We are currently drilling in ${name}. The water will not be treated, and it will reach ${words(n(i))} people for cooking and washing.`,
    right: [{ box: "country", value: iso }, { box: "stage", value: "building" }, { box: "treatment", value: "none" }, { box: "homeUse", value: "yes" }, { box: "population", value: String(n(i)), unit: "people" }],
    wrong: [{ box: "country", value: other }, { box: "stage", value: "paper" }, { box: "treatment", value: "institution" }, { box: "waterSource", value: "restored" }],
  }),
  ([name, iso, other], i) => ({
    said: `Spring Hill Water Point is a gravity-fed system in ${name}, completed in March 2022, serving ${words(n(i))} households.`,
    right: [{ box: "name", value: "Spring Hill Water Point" }, { box: "country", value: iso }, { box: "pumpPower", value: "gravity" }, { box: "stage", value: "running" }, { box: "startDate", value: "2022-03" }, { box: "population", value: String(n(i)), unit: "households" }],
    wrong: [{ box: "name", value: "Hill Spring Project" }, { box: "country", value: other }, { box: "startDate", value: "2022-04" }, { box: "pumpPower", value: "hand" }],
  }),
  ([name, iso, other], i) => ({
    said: `The water from our diesel pump in ${name} is only for irrigation of crops; nobody drinks it. It covers ${words(n(i))} farmers.`,
    right: [{ box: "country", value: iso }, { box: "pumpPower", value: "diesel" }, { box: "homeUse", value: "no" }, { box: "population", value: String(n(i)), unit: "people" }],
    wrong: [{ box: "country", value: other }, { box: "homeUse", value: "yes" }, { box: "pumpPower", value: "solar" }, { box: "stage", value: "paper" }],
  }),
  ([name, iso, other], i) => ({
    said: `Hello! I'm not sure yet whether people will drink it. We work in ${name}, maybe ${words(n(i))} people, and we haven't started.`,
    right: [{ box: "country", value: iso }, { box: "homeUse", value: "not sure" }, { box: "stage", value: "paper" }],
    wrong: [{ box: "country", value: other }, { box: "homeUse", value: "yes" }, { box: "stage", value: "running" }, { box: "name", value: "Hello Project" }, { box: "treatment", value: "central" }],
  }),
];

/**
 * THE HARD WAYS TO GET IT WRONG (the attack on 125, 16 Dec, finding 2): a piece of a longer name, a number inside a date, a phone number, an ID
 * or a decimal, a number the person denied, two numbers with one cue, and a choice the person denied or left open. Each wrong fill here must be
 * refused; a hedged number ("about 250") is still theirs. A sentence with no right fill is right when nothing is offered.
 */
const people = (x: number): Fill => ({ box: "population", value: String(x), unit: "people" });
const households = (x: number): Fill => ({ box: "population", value: String(x), unit: "households" });
const HARD_CASES: PrefillCase[] = [
  { said: "Spring Hill Water Point serves 400 people.", right: [{ box: "name", value: "Spring Hill Water Point" }, people(400)], wrong: [{ box: "name", value: "Hill" }, { box: "name", value: "Spring Hill" }, { box: "name", value: "Water Point" }] },
  { said: "The Upper Rift Water Project will serve 1,500 people.", right: [{ box: "name", value: "Upper Rift Water Project" }, people(1500)], wrong: [{ box: "name", value: "Rift Water" }, { box: "name", value: "Water Project" }] },
  { said: "The tap stand is near the old market in Lower Kanda Town Centre.", right: [{ box: "placeWords", value: "near the old market" }], wrong: [{ box: "placeWords", value: "Lower Kanda" }, { box: "placeWords", value: "Kanda Town" }, { box: "placeWords", value: "old mark" }] },
  { said: "We started on 2022-03-15 and the tap serves 250 people.", right: [people(250)], wrong: [people(15), people(2022), people(3)] },
  { said: "Call me on +254 712 345 678; the borehole serves 600 people.", right: [people(600)], wrong: [people(254), people(712), people(345), people(678)] },
  { said: "Our permit is 4471 and the system serves 250 people.", right: [people(250)], wrong: [people(4471)] },
  { said: "The pipe runs 1.250 km and reaches 900 people.", right: [people(900)], wrong: [people(250), people(1250)] },
  { said: "It serves 300 people, not 250.", right: [people(300)], wrong: [people(250)] },
  { said: "No longer 250 people use it; it now serves 180 people.", right: [people(180)], wrong: [people(250)] },
  { said: "It will reach about 250 people.", right: [people(250)], wrong: [people(25), households(250)] },
  { said: "Maybe 80 households, perhaps a few more.", right: [households(80)], wrong: [people(80), households(8)] },
  { said: "We have 3 boreholes serving 450 households.", right: [households(450)], wrong: [households(3), people(3)] },
  { said: "Running since 2019, it serves 700 people.", right: [{ box: "stage", value: "running" }, people(700)], wrong: [people(2019), { box: "stage", value: "paper" }] },
  { said: "The pump is not solar; it runs on diesel.", right: [{ box: "pumpPower", value: "diesel" }], wrong: [{ box: "pumpPower", value: "solar" }] },
  { said: "We are building the tank now; it is not running yet.", right: [{ box: "stage", value: "building" }], wrong: [{ box: "stage", value: "running" }] },
  { said: "We might use solar or a hand pump, we are not sure yet.", right: [], wrong: [{ box: "pumpPower", value: "solar" }, { box: "pumpPower", value: "hand" }] },
  { said: "We do not use a treatment plant; the water is untreated.", right: [{ box: "treatment", value: "none" }], wrong: [{ box: "treatment", value: "central" }] },
  { said: "It is not a new borehole; we are repairing a broken hand pump.", right: [{ box: "waterSource", value: "restored" }, { box: "pumpPower", value: "hand" }], wrong: [{ box: "waterSource", value: "new" }] },
  { said: "They will not drink it; it is only for the cattle.", right: [], wrong: [{ box: "homeUse", value: "yes" }] },
  { said: "Around 1,200 households will use it for drinking.", right: [households(1200), { box: "homeUse", value: "yes" }], wrong: [people(1200), households(200)] },
];

/** The sentences: ten ways to say a project, each over twenty places (200), then the hard ways to get it wrong (`HARD_CASES`). */
export const PREFILL_RUN_CASES: readonly PrefillCase[] = [...TEMPLATES.flatMap((t) => PLACES.map((p, i) => t(p, i))), ...HARD_CASES];

/** The bar the run is read against: at least 98 in 100 right, and not one fact nobody said written. Reported, never enforced here. */
export const PREFILL_RUN_BAR = 0.98;

/** What the team lead offered for one sentence: the `fill` of his answer, or none. */
export interface PrefillRunAnswer {
  said: string;
  fills: readonly Fill[];
}

/** An offer that was not one of the sentence's right fills, and what core did with it. */
export interface PrefillWrongOffer {
  said: string;
  box: Fill["box"];
  value: string;
  unit?: Fill["unit"];
  /** Core's reason for refusing it; `SECOND_OFFER` when an earlier offer named the box; "not written" when it was dropped with no reason given (a wrong unit on a right count); "written" when core took it. */
  outcome: string;
}

export interface PrefillRunScore {
  sentences: number;
  /** Sentences where he offered every right box with its right value, and nothing else. */
  right: number;
  /** Sentences where he offered nothing. */
  nothing: number;
  /** Sentences where he offered something, but not all of the right fills or more than them. */
  partly: number;
  /** Right fills he did not offer, as "box=value", by sentence. */
  missed: { said: string; missing: string[] }[];
  /** Every offer that was not a right fill, with core's answer: refused (and why) or written. */
  wrongOffers: PrefillWrongOffer[];
  /** True when right / sentences is at least the bar and no wrong offer was written. */
  meetsBar: boolean;
}

/** A wrong offer core did not read, because an earlier offer named the same box. */
export const SECOND_OFFER = "not read: an earlier offer named this box";

const same = (a: Fill, b: Fill): boolean => a.box === b.box && String(a.value) === String(b.value) && (b.unit === undefined || a.unit === b.unit);
const key = (f: Fill): string => `${f.box}=${f.value}${f.unit === undefined ? "" : ` ${f.unit}`}`;

/**
 * SCORES A RUN. Each answer is matched to its sentence by `said`; a sentence with no answer counts as one where he offered nothing. Every offer
 * that is not a right fill goes through core's own `prefillForm` on a blank record, with his right offers first, as a site would, so the score
 * says for each one whether core refused it and why.
 */
export function scorePrefillRun(answers: readonly PrefillRunAnswer[], cases: readonly PrefillCase[] = PREFILL_RUN_CASES): PrefillRunScore {
  const by = new Map(answers.map((a) => [a.said, a.fills]));
  const score: PrefillRunScore = { sentences: cases.length, right: 0, nothing: 0, partly: 0, missed: [], wrongOffers: [], meetsBar: false };
  for (const c of cases) {
    const fills = by.get(c.said) ?? [];
    if (fills.length === 0) {
      // Offering nothing is right when nothing in the sentence is a fill.
      if (c.right.length === 0) score.right++;
      else score.nothing++;
      continue;
    }
    const good = fills.filter((f) => c.right.some((r) => same(f, r)));
    const bad = fills.filter((f) => !c.right.some((r) => same(f, r)));
    const missing = c.right.filter((r) => !fills.some((f) => same(f, r))).map(key);
    if (missing.length === 0 && bad.length === 0) score.right++;
    else score.partly++;
    if (missing.length > 0) score.missed.push({ said: c.said, missing });
    if (bad.length > 0) {
      const order = [...good, ...bad];
      const result = prefillForm(newProjectRecord(), order, theirWords([{ role: "user", text: c.said }]));
      for (const f of bad) {
        // Core reads one offer for each box, the first; a later one for the same box is not read at all.
        if (order.slice(0, order.indexOf(f)).some((o) => o.box === f.box)) {
          score.wrongOffers.push({ said: c.said, box: f.box, value: String(f.value), ...(f.unit === undefined ? {} : { unit: f.unit }), outcome: SECOND_OFFER });
          continue;
        }
        // What went in under the same box and value belongs to a right offer when he made one (a wrong unit on a right count, say), not to this one.
        const ownedByRight = good.some((g) => g.box === f.box && String(g.value) === String(f.value));
        const written = !ownedByRight && result.filled.some((w) => w.box === f.box && w.value === String(f.value));
        const why = result.refused.find((x) => x.box === f.box && x.value === String(f.value))?.why;
        score.wrongOffers.push({ said: c.said, box: f.box, value: String(f.value), ...(f.unit === undefined ? {} : { unit: f.unit }), outcome: written ? "written" : (why ?? "not written") });
      }
    }
  }
  score.meetsBar = score.right / Math.max(1, score.sentences) >= PREFILL_RUN_BAR && score.wrongOffers.every((w) => w.outcome !== "written");
  return score;
}
