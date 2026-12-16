import { describe, expect, test } from "vitest";
import { prefillForm, prefillLine, saidIt, type Fill } from "./prefill.js";
import { newProjectRecord } from "./record.js";
import { recordRows } from "./recordRows.js";

/**
 * THE 12 DEC BAR, AS A TEST IN THE BUILD (the maintainer's decision of 15 Dec, findings 8 and 9): 200 sentences, at least 98 in 100 right, and
 * never a fact nobody said. Each sentence carries the fills a careful reader would hand core (each must go in) and fills nobody said (each must
 * be refused). A sentence is right when every one of its fills comes out as it should.
 *
 * What this measures: core's check of his fills. What it cannot measure: how often the model hands core the right fills in the first place.
 * That needs a live run of the team lead on the same sentences, on the maintainer's word.
 */
interface Case {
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
const TEMPLATES: ((p: [string, string, string], i: number) => Case)[] = [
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

const CASES: Case[] = TEMPLATES.flatMap((t) => PLACES.map((p, i) => t(p, i)));

describe("prefill from the chat: the 12 Dec bar", () => {
  test("there are 200 sentences", () => {
    expect(CASES).toHaveLength(200);
  });

  test("at least 98 in 100 are right, and not one fact nobody said goes in", () => {
    let right = 0;
    const nobodySaid: string[] = [];
    const missed: string[] = [];
    for (const c of CASES) {
      const r = prefillForm(newProjectRecord(), [...c.right, ...c.wrong], c.said);
      const inBoxes = new Set(r.filled.map((f) => `${f.box}=${f.value}`));
      const ok = c.right.every((f) => inBoxes.has(`${f.box}=${f.value}`)) && c.wrong.every((f) => !inBoxes.has(`${f.box}=${f.value}`) || c.right.some((g) => g.box === f.box && g.value === f.value));
      // A wrong fill that names the same box as a right one is refused because the box is full: the right one went in first.
      for (const f of c.wrong) if (inBoxes.has(`${f.box}=${f.value}`) && !c.right.some((g) => g.box === f.box && g.value === f.value)) nobodySaid.push(`${c.said} -> ${f.box}=${f.value}`);
      for (const f of c.right) if (!inBoxes.has(`${f.box}=${f.value}`)) missed.push(`${c.said} -> ${f.box}=${f.value}`);
      if (ok) right++;
    }
    expect(nobodySaid).toEqual([]);
    expect(right / CASES.length, missed.join("\n")).toBeGreaterThanOrEqual(0.98);
  });

  test("a wrong fill alone, with no right one before it, is refused as not said", () => {
    let alone = 0;
    for (const c of CASES) {
      for (const f of c.wrong) {
        const r = prefillForm(newProjectRecord(), [f], c.said);
        if (r.filled.length > 0) alone++;
      }
    }
    expect(alone).toBe(0);
  });
});

describe("prefill from the chat: the box's own list, a blank box, and his line", () => {
  test("a value off the box's list is refused, whatever was said", () => {
    const r = prefillForm(newProjectRecord(), [{ box: "stage", value: "almost done" }, { box: "country", value: "Kenya" }], "We are almost done in Kenya.");
    expect(r.filled).toEqual([]);
    expect(r.refused.map((x) => x.why)).toEqual(["not a value this box takes", "not a value this box takes"]);
  });

  test("nothing the person typed is written over", () => {
    const first = prefillForm(newProjectRecord(), [{ box: "country", value: "KEN" }], "Kenya");
    const again = prefillForm(first.record, [{ box: "country", value: "UGA" }], "Actually it is Uganda.");
    expect(again.refused[0]?.why).toBe("already filled");
  });

  test("a yes-or-no question is filled on the form only", () => {
    const r = prefillForm(newProjectRecord(), [{ box: "sourceSafe", value: "yes" }], "The water at the source is safe to drink.");
    expect(r.refused[0]?.why).toBe("filled on the form only");
  });

  test("what went in carries no mark of its own, and his line names only what was really written", () => {
    const r = prefillForm(newProjectRecord(), [{ box: "country", value: "KEN" }, { box: "stage", value: "running" }], "Our project in Kenya.");
    expect(prefillLine(r)).toBe("Filled in on the record: Country: Kenya.");
    expect(recordRows(r.record, { asks: ["country"] }).find((x) => x.key === "country")?.shown).toBe("Kenya");
  });

  test("Niger is not Nigeria, and a person called Ken is not Kenya", () => {
    expect(saidIt({ box: "country", value: "NER" }, "We work in Nigeria.")).toBe(false);
    expect(saidIt({ box: "country", value: "KEN" }, "Hi, I'm Ken from the water committee.")).toBe(false);
    expect(saidIt({ box: "country", value: "KEN" }, "Kenyan villages")).toBe(true);
  });
});
