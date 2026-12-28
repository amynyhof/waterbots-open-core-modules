// F1.153 (the second chat's sprint 3 walk of the paid site, 28 Dec): on a project that crossed, Wellington never said a pathway looked
// unlikely, because the ticket carried her ruling and not her reason. The seal now carries her readings, and the paid site's map tells it.
import { describe, expect, test } from "vitest";
import { agentMap, ruleOn } from "./agentMap";
import { addGivenFacts, newProjectRecord, type PathwayReading, type ProjectRecord } from "./record";
import { readSeal, writeSeal } from "./seal";

const read = (reading: PathwayReading["reading"], reason: string): PathwayReading => ({ reading, reason, wouldChange: "made up: what would change it", source: { by: "phoebe", note: "made up for a test" } });

/** A made-up project she read as likely on carbon and unlikely on the water benefit, with her ruling saved. */
function ruled(): ProjectRecord {
  const base = addGivenFacts(newProjectRecord(), "wellington", { name: "Made-up Well", does: "A made-up borehole for a test village", waterSource: "new", treatment: "none", homeUse: "yes" }).record;
  const record: ProjectRecord = { ...base, pathways: { carbon: read("likely", "made up: carbon reason"), vwba: read("unlikely", "made up: no water benefit here") }, agents: { phoebe: { done: true } } };
  return { ...record, ruling: ruleOn(record) };
}

describe("her readings cross with their reasons (F1.153)", () => {
  test("the seal carries each reading, reason and what would change it, and reads them back as hers", () => {
    const sealed = writeSeal({ record: ruled(), sealedAt: "t" });
    expect(sealed.readings?.vwba).toEqual({ reading: "unlikely", reason: "made up: no water benefit here", wouldChange: "made up: what would change it" });
    const back = readSeal(JSON.parse(JSON.stringify(sealed)));
    if (!back.ok) throw new Error(back.why);
    expect(back.record.pathways.vwba).toMatchObject({ reading: "unlikely", reason: "made up: no water benefit here", source: { by: "phoebe" } });
  });
  test("on the paid site the map tells the visitor the pathway that looks unlikely, with her reason", () => {
    const back = readSeal(JSON.parse(JSON.stringify(writeSeal({ record: ruled(), sealedAt: "t" }))));
    if (!back.ok) throw new Error(back.why);
    const map = agentMap({ place: "paid-site", record: back.record, reads: ["carbon", "vwba"] });
    expect(map.tellVisitor).toEqual([expect.objectContaining({ pathway: "vwba", reason: "made up: no water benefit here" })]);
  });
  test("a reading that is not one of hers, or a reason that is not text, is left out; a long reason is clipped", () => {
    const sealed = writeSeal({ record: ruled(), sealedAt: "t" }) as unknown as Record<string, unknown>;
    const bad = { ...sealed, readings: { carbon: { reading: "certain", reason: "x", wouldChange: "y" }, vwba: { reading: "unlikely", reason: 7, wouldChange: "y" } } };
    const back = readSeal(JSON.parse(JSON.stringify(bad)));
    if (!back.ok) throw new Error(back.why);
    expect(back.record.pathways).toEqual({});
    const long = { ...sealed, readings: { vwba: { reading: "unlikely", reason: "r".repeat(5000), wouldChange: "y" } } };
    const clipped = readSeal(JSON.parse(JSON.stringify(long)));
    if (!clipped.ok) throw new Error(clipped.why);
    expect(clipped.record.pathways.vwba?.reason.length).toBeLessThanOrEqual(200);
  });
  test("a seal with an unknown key under a reading is refused, as any unknown key is", () => {
    const sealed = writeSeal({ record: ruled(), sealedAt: "t" }) as unknown as Record<string, unknown>;
    const stray = { ...sealed, readings: { vwba: { reading: "unlikely", reason: "x", wouldChange: "y", score: 3 } } };
    expect(readSeal(JSON.parse(JSON.stringify(stray))).ok).toBe(false);
  });
});
