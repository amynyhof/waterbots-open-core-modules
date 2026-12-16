/**
 * THE PREFILL RUN, FOR A SITE TO RUN THROUGH ITS OWN TEAM-LEAD CALL (the 12 Dec bar; the coach's decision of 16 Dec). The same 200 sentences as
 * core's own test of its check. Each carries the fills a careful reader would hand core (`right`) and fills nobody said (`wrong`). Core's test
 * measures core's check; this measures the team lead himself: a site sends each `said` as the person's message through its own team-lead call,
 * keeps the `fill` of his answer, and hands the pairs to `scorePrefillRun`. Nothing here calls a model.
 */
import { prefillForm, type Fill } from "./prefill.js";
import { newProjectRecord } from "./record.js";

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

/** The 200 sentences: ten ways to say a project, each over twenty places. */
export const PREFILL_RUN_CASES: readonly PrefillCase[] = TEMPLATES.flatMap((t) => PLACES.map((p, i) => t(p, i)));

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
      score.nothing++;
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
      const result = prefillForm(newProjectRecord(), order, c.said);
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
