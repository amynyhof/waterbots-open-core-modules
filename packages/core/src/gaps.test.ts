import { describe, expect, test } from "vitest";
import { writeByPerson } from "./changes";
import { RECORD_PARTS } from "./facts";
import { addGivenFacts, newProjectRecord, type ProjectRecord } from "./record";
import { OLDER_SEAL_SHAPES, SEAL_LIMITS, SEAL_SHAPE, readSeal, sealedLines, writeSeal } from "./seal";

/** The two sites' gaps in core 0.8.0 (the paid site's F10.2 and F10.3). */

describe("a fact's source after the person edits it (F10.2)", () => {
  function fromScreening(): ProjectRecord {
    return addGivenFacts(newProjectRecord(), "wellington", { population: { served: 400, mode: "people", householdSize: 5 } }, { via: "site intake" }).record;
  }
  test("a count that came from the screening says the person gave it once they change a part", () => {
    const a = fromScreening();
    expect(a.facts.population?.source.note).toContain("screening");
    const w = writeByPerson(a, "calvin", { population: { served: 650 } }, { via: "record page", saved: true, by: "owner" });
    expect(w.record.facts.population?.value).toEqual({ served: 650, mode: "people", householdSize: 5 });
    expect(w.record.facts.population?.source.by).toBe("person");
    expect(w.record.facts.population?.source.note).not.toContain("screening");
    expect(w.record.facts.population?.source.note).toContain("population.served");
    expect(w.record.facts.population?.source.note).toContain("the Project Record page");
  });
  test("a part the person changed in a tool or a chat says where", () => {
    const a = fromScreening();
    expect(writeByPerson(a, "calvin", { population: { householdSize: 6 } }, { via: "tool" }).record.facts.population?.source.note).toContain("the tool");
    expect(writeByPerson(a, "calvin", { population: { mode: "households" } }, { via: "chat" }).record.facts.population?.source.note).toContain("calvin's chat");
  });
  test("a refused edit leaves the first source as it was", () => {
    const a = fromScreening();
    const w = writeByPerson(a, "calvin", { population: { served: -5 } }, { via: "tool" });
    expect(w.record.facts.population?.value.served).toBe(400);
    expect(w.record.facts.population?.source).toEqual(a.facts.population?.source);
  });
  test("a part filled in where nothing was keeps the one source and adds a line, as before", () => {
    const a = addGivenFacts(newProjectRecord(), "wellington", { population: { served: 400 } }, { via: "site intake" }).record;
    const b = addGivenFacts(a, "calvin", { population: { mode: "people" } }).record;
    expect(b.facts.population?.source.note.startsWith("carried over from the screening")).toBe(true);
  });
});

describe("what a seal carries has a home in the record (F10.3)", () => {
  const base = () => addGivenFacts(newProjectRecord(), "wellington", { does: "A borehole", type: "C-19", stage: "building" }).record;
  const packs = [
    { key: "carbon", name: "Carbon", status: "incomplete" as const, workedExample: false, answers: { fuel: "wood", stoves: "120" } },
    { key: "water", name: "Water", status: "complete" as const, workedExample: true, answers: {} },
  ];
  test("the packs' answers are on the record, and an agent reads them as lines", () => {
    const read = readSeal(JSON.parse(JSON.stringify(writeSeal({ record: base(), sealedAt: "t", packs }))));
    if (!read.ok) throw new Error(read.why);
    expect(read.record.packs).toEqual(packs);
    expect(read.packs).toEqual(packs);
    const lines = sealedLines(read.record);
    expect(lines).toHaveLength(2);
    expect(lines[0]).toContain("Carbon calculator");
    expect(lines[0]).toContain("fuel: wood");
    expect(lines[0]).toContain("incomplete");
    expect(lines[1]).toContain("a worked example");
    expect(lines[1]).toContain("none typed");
  });
  test("a seal with no packs leaves the record with none, and no lines", () => {
    const read = readSeal(JSON.parse(JSON.stringify(writeSeal({ record: base(), sealedAt: "t" }))));
    if (!read.ok) throw new Error(read.why);
    expect(read.record.packs).toBeUndefined();
    expect(sealedLines(read.record)).toEqual([]);
  });
  test("a figure or a long answer in a pack is not carried to the record either", () => {
    const sealed = JSON.parse(JSON.stringify(writeSeal({ record: base(), sealedAt: "t", packs })));
    sealed.packs[0].answers.stoves = 120;
    const read = readSeal(sealed);
    if (!read.ok) throw new Error(read.why);
    expect(read.record.packs?.[0]?.answers).toEqual({ fuel: "wood" });
  });
  test("the packs go round again: a record that holds them seals them without the site handing them in", () => {
    const first = readSeal(JSON.parse(JSON.stringify(writeSeal({ record: base(), sealedAt: "t", packs }))));
    if (!first.ok) throw new Error(first.why);
    const again = writeSeal({ record: first.record, sealedAt: "later" });
    expect(again.packs).toEqual(packs);
    expect(writeSeal({ record: first.record, sealedAt: "later", packs: [] }).packs).toEqual([]);
  });
  const older = () => ({
    shape: OLDER_SEAL_SHAPES[0],
    sealedAt: "2026-12-05T17:20:00.000Z",
    record: { does: { value: "A borehole", source: "typed" }, type: { value: "C-19", source: "chat" } },
    kindTicket: { waterSource: "new", treatment: "central", rules: 1 },
    worksheet: [{ number: 1, state: "not-yet", routeForward: "Test the water." }, { number: 2, state: "met" }, { number: 3, state: "odd" }],
    packs: [],
  });
  test("an older seal's rows stay older rows on the record: three states, never one of core's seven, and an agent reads them", () => {
    const read = readSeal(older());
    if (!read.ok) throw new Error(read.why);
    expect(read.record.olderRows).toEqual([
      { number: 1, state: "not-yet", routeForward: "Test the water." },
      { number: 2, state: "met" },
      { number: 3, state: "unchecked" },
    ]);
    expect(read.olderRows).toEqual(read.record.olderRows);
    // No guessed state: the record's own worksheet is left empty.
    expect(read.record.eligibility).toBeUndefined();
    const lines = sealedLines(read.record);
    expect(lines[0]).toBe("Older worksheet row 1: not-yet; the way forward it gave: “Test the water.”.");
    expect(lines[1]).toBe("Older worksheet row 2: met.");
  });
  test("a current seal carries no older rows when the record has none", () => {
    const read = readSeal(JSON.parse(JSON.stringify(writeSeal({ record: base(), sealedAt: "t" }))));
    if (!read.ok) throw new Error(read.why);
    expect(read.record.olderRows).toBeUndefined();
    expect(writeSeal({ record: base(), sealedAt: "t" }).olderRows).toBeUndefined();
    expect(SEAL_SHAPE).toBe(read.shape);
  });
  test("a person who crosses twice keeps the older rows and the packs: they are written back and read again as they were", () => {
    const first = readSeal(older());
    if (!first.ok) throw new Error(first.why);
    const sealed = JSON.parse(JSON.stringify(writeSeal({ record: first.record, sealedAt: "later" })));
    expect(sealed.olderRows).toEqual(first.record.olderRows);
    const second = readSeal(sealed);
    if (!second.ok) throw new Error(second.why);
    expect(second.older).toBe(false);
    expect(second.record.olderRows).toEqual(first.record.olderRows);
    expect(second.olderRows).toEqual(first.record.olderRows);
    // Still no guessed state.
    expect(second.record.eligibility).toBeUndefined();
    expect(sealedLines(second.record)).toEqual(sealedLines(first.record));
    const withPacks = readSeal(JSON.parse(JSON.stringify(writeSeal({ record: first.record, sealedAt: "t", packs }))));
    if (!withPacks.ok) throw new Error(withPacks.why);
    const third = readSeal(JSON.parse(JSON.stringify(writeSeal({ record: withPacks.record, sealedAt: "u" }))));
    if (!third.ok) throw new Error(third.why);
    expect(third.record.packs).toEqual(packs);
    expect(third.record.olderRows).toEqual(first.record.olderRows);
  });
  test("the older rows are under the same refusals: a key the shape does not know, too many rows, a long way forward", () => {
    const first = readSeal(older());
    if (!first.ok) throw new Error(first.why);
    const good = () => JSON.parse(JSON.stringify(writeSeal({ record: first.record, sealedAt: "t" })));
    const strayKey = good();
    strayKey.olderRows[0].extra = "x";
    expect(readSeal(strayKey)).toMatchObject({ ok: false, why: "unknown key" });
    const tooMany = good();
    tooMany.olderRows = Array.from({ length: SEAL_LIMITS.worksheetRows + 1 }, (_, i) => ({ number: i, state: "met" }));
    expect(readSeal(tooMany)).toMatchObject({ ok: false, why: "over a limit" });
    const long = good();
    long.olderRows[0].routeForward = "x".repeat(SEAL_LIMITS.routeForward + 1);
    expect(readSeal(long)).toMatchObject({ ok: false, why: "over a limit" });
    // The writer keeps to the caps, so what it writes is always read.
    const big = { ...first.record, olderRows: Array.from({ length: 500 }, (_, i) => ({ number: i, state: "met" as const, routeForward: "y".repeat(2000) })) };
    const written = JSON.parse(JSON.stringify(writeSeal({ record: big, sealedAt: "t" })));
    expect(written.olderRows).toHaveLength(SEAL_LIMITS.worksheetRows);
    expect(readSeal(written).ok).toBe(true);
  });
  test("the record's parts table names both homes", () => {
    const homes = RECORD_PARTS.map((p) => p.home);
    expect(homes).toContain("packs");
    expect(homes).toContain("olderRows");
  });
});
