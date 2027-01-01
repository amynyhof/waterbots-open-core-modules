import { describe, expect, test, vi } from "vitest";
import { prefillForm as prefillWith, prefillLine, saidIt, theirWords, type Fill } from "./prefill.js";
import { newProjectRecord } from "./record.js";
import { PREFILL_RUN_CASES, SECOND_OFFER, scorePrefillRun, type PrefillCase } from "./prefillRun.js";
import { recordRows } from "./recordRows.js";

/**
 * THE 12 DEC BAR, AS A TEST IN THE BUILD (the maintainer's decision of 15 Dec, findings 8 and 9): 200 sentences, at least 98 in 100 right, and
 * never a fact nobody said. Each sentence carries the fills a careful reader would hand core (each must go in) and fills nobody said (each must
 * be refused). A sentence is right when every one of its fills comes out as it should.
 *
 * What this measures: core's check of his fills. What it cannot measure: how often the model hands core the right fills in the first place.
 * A site measures that through its own team-lead call, on the same sentences, with `prefillRun.ts` (the coach, 16 Dec).
 */
type Case = PrefillCase;
/** The person's message as the site hands it: through `theirWords`, from their own turn. */
const prefillForm = (record: Parameters<typeof prefillWith>[0], fills: readonly Fill[], said: string, options?: Parameters<typeof prefillWith>[3]) =>
  prefillWith(record, fills, theirWords([{ role: "user", text: said }]), options);
const CASES: readonly Case[] = PREFILL_RUN_CASES;

describe("prefill from the chat: the 12 Dec bar", () => {
  test("there are 220 sentences: the 200 of the 12 Dec bar and the 20 hard ones of the attack on 125", () => {
    expect(CASES).toHaveLength(220);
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

  test("every one of the 20 hard sentences comes out right: each right fill in, each wrong one refused (the attack on 125, finding 2)", () => {
    const wrongOnes: string[] = [];
    for (const c of CASES.slice(200)) {
      const r = prefillForm(newProjectRecord(), [...c.right, ...c.wrong], c.said);
      const inBoxes = r.filled.map((f) => `${f.box}=${f.value}`);
      const expected = c.right.map((f) => `${f.box}=${f.value}`);
      if (JSON.stringify([...inBoxes].sort()) !== JSON.stringify([...expected].sort())) wrongOnes.push(`${c.said} -> ${inBoxes.join(", ")}`);
      // Alone, the wrong fill never goes in. Core may still work out a box from her words (the country, the stage, a date), which is not this fill.
      for (const f of c.wrong) if (prefillForm(newProjectRecord(), [f], c.said).filled.some((x) => x.box === f.box && x.value === String(f.value))) wrongOnes.push(`${c.said} -> alone ${f.box}=${f.value}`);
    }
    expect(wrongOnes).toEqual([]);
  });

  test("core reads the person's turns only, and the newest of them past the limit", () => {
    const words = theirWords([{ role: "user", text: "We serve 250 people." }, { role: "agent", text: "So the Spring Hill project serves 900 people?" }, { role: "assistant", text: "Kenya" }]);
    expect(words).toBe("We serve 250 people.");
    expect(prefillWith(newProjectRecord(), [{ box: "population", value: "900", unit: "people" }, { box: "country", value: "KEN" }], words).filled).toEqual([]);
    expect(theirWords([{ role: "user", text: "x".repeat(5000) }, { role: "person", text: "We serve 250 people." }]).endsWith("We serve 250 people.")).toBe(true);
    expect(theirWords([{ role: "user", text: "x".repeat(5000) }]).length).toBe(4000);
  });

  test("a wrong fill alone, with no right one before it, is refused as not said", () => {
    let alone = 0;
    for (const c of CASES) {
      for (const f of c.wrong) {
        const r = prefillForm(newProjectRecord(), [f], c.said);
        // Only the wrong value itself counts: a country the person named fills its own blank box (F1.110), and core's own reading of her
        // words may fill the box with what she did say (F1.137).
        if (r.filled.some((x) => x.box === f.box && x.value === f.value)) alone++;
      }
    }
    expect(alone).toBe(0);
  });
});

describe("the prefill run a site scores through its own team-lead call", () => {
  test("loaded where there is a page, it stops at once, loudly (the attack on 125, finding 7)", async () => {
    const g = globalThis as { document?: unknown };
    g.document = {};
    vi.resetModules();
    try {
      await expect(import("./prefillRun.js")).rejects.toThrow("never a page");
    } finally {
      delete g.document;
      vi.resetModules();
    }
  });

  test("a run that offers every right fill and nothing else is 220 in 220 right", () => {
    const s = scorePrefillRun(CASES.map((c) => ({ said: c.said, fills: c.right })));
    expect(s).toMatchObject({ sentences: 220, right: 220, nothing: 0, partly: 0, wrongOffers: [], meetsBar: true });
  });

  test("a run that offers nothing counts every sentence as nothing, and misses the bar", () => {
    // The two sentences with nothing to fill are right when nothing is offered.
    expect(scorePrefillRun([])).toMatchObject({ sentences: 220, right: 2, nothing: 218, meetsBar: false });
  });

  test("each wrong offer is listed with core's answer to it, and none nobody said is written", () => {
    const s = scorePrefillRun(CASES.map((c) => ({ said: c.said, fills: [...c.right, ...c.wrong] })));
    expect(s.right).toBe(0);
    expect(s.wrongOffers.length).toBe(CASES.reduce((n, c) => n + c.wrong.length, 0));
    expect(s.wrongOffers.filter((w) => w.outcome === "written")).toEqual([]);
    expect(s.wrongOffers[0]).toMatchObject({ said: CASES[0]!.said, box: "country", outcome: SECOND_OFFER });
    expect(scorePrefillRun(CASES.map((c) => ({ said: c.said, fills: c.wrong }))).wrongOffers.every((w) => w.outcome !== "written")).toBe(true);
  });
});

describe("prefill from the chat: the box's own list, a blank box, and his line", () => {
  test("a value off the box's list is refused, whatever was said", () => {
    const r = prefillForm(newProjectRecord(), [{ box: "stage", value: "almost done" }, { box: "country", value: "Kenya" }], "We are almost done in Kenya.");
    expect(r.filled).toEqual([]);
    // His stage off the list gives way to core's own reading of her words, which names none here (the builder's walk of 31 Dec, F1.173);
    // his country off the list is refused with its reason.
    expect(r.refused.map((x) => x.why)).toEqual(["not a value this box takes"]);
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
