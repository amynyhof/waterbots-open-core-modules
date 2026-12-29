/**
 * THE MAINTAINER'S WALK OF 29 DEC 2026 (sprint 1, walk line 2): a count with no unit is not an answer yet (F1.156); her words for the
 * treatment question (F1.157); no "You" or "From a chat" beside a box (F1.158, tested in secondHalf).
 */
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";

import { newProjectRecord, type ProjectRecord } from "./record.js";
import { recordRows, writeRecordRow, type RowChange } from "./recordRows.js";
import { formReactionAsks } from "./teamLead.js";
import { agentMap, recordBasicsNeeded } from "./agentMap.js";
import { bareCount, PREFILL_WORDS, prefillForm, prefillLine, theirWords, unitAnswered } from "./prefill.js";

const mapOf = (record: ProjectRecord) => agentMap({ place: "free-site", record });

function withRow(r: ProjectRecord, key: RowChange["key"], value: string, unit?: "people" | "households"): ProjectRecord {
  return writeRecordRow(r, { key, value, ...(unit === undefined ? {} : { unit }) }).record;
}

describe("people served waits for its unit (F1.156)", () => {
  test("a count alone keeps him on the box and asks people or households", () => {
    const before = withRow(newProjectRecord(), "name", "Test");
    const after = withRow(before, "population", "1300");
    const said = formReactionAsks(before, after, "population", mapOf);
    expect(said).toEqual({ line: "Is 1,300 a number of people, or of households?", asks: "population" });
  });
  test("once the unit is picked he moves on", () => {
    const before = withRow(withRow(newProjectRecord(), "name", "Test"), "population", "1300");
    const after = withRow(before, "population", "1300", "people");
    const said = formReactionAsks(before, after, "population", mapOf);
    expect(said?.asks).not.toBe("population");
    expect(said?.line).toMatch(/^Thanks, people served is in\./);
  });
});

test("her words for the treatment question (F1.157)", () => {
  expect(recordRows(newProjectRecord()).find((r) => r.key === "treatment")?.label).toBe("Where the project treats the water");
});

describe("the builder's walks of the 0.12.16 preview (F1.163 to F1.165)", () => {
  test("a bare count answered to his question about people served is the count (F1.163)", () => {
    const said = theirWords([{ role: "user", text: "We're building a borehole in Uganda." }, { role: "user", text: "1300" }]);
    const r = prefillForm(newProjectRecord(), [], said, { answer: { box: "population", text: "1300" } });
    expect(r.record.facts.population?.value.served).toBe(1300);
    expect(r.record.facts.population?.value.mode).toBeUndefined();
    expect(bareCount("about 1,300.")).toBe(1300);
    expect(bareCount("1300 people, I think")).toBeNull();
    expect(bareCount("not 600")).toBeNull();
    // Not his question about people served: a bare number is not a count.
    expect(prefillForm(newProjectRecord(), [], said, { answer: { box: "name", text: "1300" } }).record.facts.population).toBeUndefined();
  });
  test("a count with no unit is not ready for the hand-over (F1.164)", () => {
    const named = withRow(withRow(newProjectRecord(), "name", "Test"), "does", "A new borehole for a village in Uganda that families drink from");
    expect(recordBasicsNeeded(withRow(named, "population", "1300"))).toContain("population");
    expect(recordBasicsNeeded(withRow(named, "population", "1300", "people"))).not.toContain("population");
  });
  test("one full stop at the end of his fill line (F1.165)", () => {
    expect(PREFILL_WORDS.filled(["Description: near Abuja."])).toBe("Filled in on the record: Description: near Abuja.");
  });
});

test("his answer goes after any turn added while it was on its way, so the fill line is kept (F1.162)", () => {
  const src = readFileSync(new URL("./heroChat/useConversation.ts", import.meta.url), "utf8");
  expect(src).toContain("const next = [...turnsRef.current, answer];");
  expect(src).not.toContain("const next = [...history, answer];");
});

describe("the builder's walks of the 0.12.17 preview (F1.167, F1.168)", () => {
  test("a one-word unit answered to his question about people served is the unit (F1.167)", () => {
    const counted = withRow(newProjectRecord(), "population", "1300");
    const said = theirWords([{ role: "user", text: "1300" }, { role: "user", text: "households" }]);
    const r = prefillForm(counted, [], said, { answer: { box: "population", text: "households" } });
    expect(r.record.facts.population?.value).toMatchObject({ served: 1300, mode: "households" });
    expect(prefillLine(r)).toBe("Filled in on the record: People served: 1,300 households.");
    expect(unitAnswered("People.")).toBe("people");
    expect(unitAnswered("they're households")).toBe("households");
    expect(unitAnswered("people who live there")).toBeNull();
    // He asked something else (F1.169): a bare unit, with a count held and no unit, is still the unit.
    expect(prefillForm(counted, [], said, { answer: { box: "does", text: "households" } }).record.facts.population?.value.mode).toBe("households");
    // With no count held, the word is not a unit.
    expect(prefillForm(newProjectRecord(), [], said, { answer: { box: "does", text: "households" } }).record.facts.population).toBeUndefined();
  });
  test('"the water won\'t be treated" is not treated (F1.168)', () => {
    const said = theirWords([{ role: "user", text: "We're putting in a new borehole. The water won't be treated and families will drink it." }]);
    expect(prefillForm(newProjectRecord(), [], said).record.facts.treatment?.value).toBe("none");
  });
});
