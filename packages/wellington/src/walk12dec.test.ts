// The one-console sprint of 12 Dec 2026: Wellington writes no fact. He points to the field on the record form, and his hand-off button
// follows core's one rule. Every project here is made up.
import { describe, expect, test } from "vitest";
import { agentMap, joiningCalculators, ruleOn } from "@waterbots/core/agentMap";
import { addGivenFacts, newProjectRecord } from "@waterbots/core/record";
import { writeRecordRow } from "@waterbots/core/recordRows";
import { WELLINGTON_RESPONSE_SCHEMA, readWellingtonAnswer } from "./answer";
import { asksHomeUse, asksSourceSafe, mapBlock, mapNote, stepEndNote, stepEndRoute, type MapNote } from "./map";
import { checkWellingtonTurn } from "./turn";

// The team lead gathers these three before any hand-over (F1.120).
const basics = (r: ReturnType<typeof newProjectRecord>) => addGivenFacts(r, "wellington", { name: "A made-up project", does: "A made-up supply for the tests here", population: { served: 400, mode: "people" } } as never).record;

const note = (over: Partial<MapNote>): MapNote => ({ next: "call", agent: "phoebe", facts: [], called: ["phoebe"], closed: [], readings: [], transitioning: false, done: [], agents: ["phoebe"], uncovered: false, noWaterCalculator: false, steps: [], introduce: [], ...over });

describe("he writes no fact", () => {
  test("his answer carries no project fact, whatever the model returns", () => {
    const got = readWellingtonAnswer({ reply: "Thanks. Where does the water come from?", route: "none", abstained: false, asking: "waterSource", context: { waterSource: "new", homeUse: "yes" } }, { place: "free-site" });
    expect(got).not.toHaveProperty("context");
    expect(got?.asking).toBe("waterSource");
  });
  test("asking is a row of the record form, and none in the lobby", () => {
    expect(readWellingtonAnswer({ reply: "Which country?", route: "none", abstained: false, asking: "country" }, { place: "paid-site" })?.asking).toBe("country");
    expect(readWellingtonAnswer({ reply: "Which kind?", route: "none", abstained: false, asking: "kind" }, { place: "paid-site" })?.asking).toBeUndefined();
    expect(readWellingtonAnswer({ reply: "Hello there.", route: "none", abstained: false, asking: "name" }, { place: "lobby-chat" })?.asking).toBeUndefined();
  });
  test("his shape asks for a field, and holds no context and no heard words", () => {
    const props = WELLINGTON_RESPONSE_SCHEMA.properties as Record<string, unknown>;
    expect(Object.keys(props)).not.toContain("context");
    expect(Object.keys(props)).not.toContain("heard");
    expect(props.asking).toMatchObject({ enum: expect.arrayContaining(["waterSource", "treatment", "homeUse", "country"]) });
  });
  test("American spelling, in the reply and the chips", () => {
    const r = readWellingtonAnswer({ reply: "Our organisation can help; 20 liters a day.", answers: ["Our programme"], route: "none", abstained: false }, {});
    expect(r?.reply).toBe("Our organization can help; 20 liters a day.");
  });
});

describe("the hand-off rule: the button shows with his message, held back only while a fact the next agent needs is blank", () => {
  const ready = { reply: "That is all I need for now. Phoebe checks whether the project can count. Ready to meet Phoebe?", route: "eligibility", abstained: false };
  test("with the map calling Phoebe, it shows, even when the reply ends on a question", () => {
    const out = checkWellingtonTurn(ready, { place: "free-site", map: note({}) });
    expect(out.ok && out.answer.route).toBe("eligibility");
  });
  test("while the map still gathers a blank fact, it is held back, whatever his words", () => {
    const out = checkWellingtonTurn({ ...ready, reply: "Thank you. In the field I have outlined, pick whether people use the water." }, { place: "free-site", map: note({ next: "gather facts", facts: ["homeUse"], called: [], agents: [] }) });
    expect(out.ok && out.answer.route).toBe("none");
  });
  test("core's map says the same from the record: blank facts hold it, filled facts call Phoebe", () => {
    let record = basics(newProjectRecord());
    let map = agentMap({ place: "free-site", record, reads: ["vwba", "carbon"] });
    expect(map.handOn).toEqual({ show: false, to: null, waitingOn: ["waterSource", "treatment", "homeUse"] });
    expect(map.teamLead).toEqual({ seat: "right rail", center: "record form" });
    for (const [key, value] of [["waterSource", "new"], ["treatment", "none"], ["homeUse", "yes"]] as const) record = writeRecordRow(record, { key, value }).record;
    map = agentMap({ place: "free-site", record, reads: ["vwba", "carbon"] });
    expect(map.handOn).toEqual({ show: true, to: "phoebe", waitingOn: [] });
    expect(record.facts.type?.value).toBe("C-11");
  });
});

describe("the map has him point to the field", () => {
  test("a new project: he gathers the name, a decent description and people served first (F1.120)", () => {
    const r = newProjectRecord();
    const n = mapNote(r, agentMap({ place: "paid-site", record: r }))!;
    expect(n.facts.slice(0, 3)).toEqual(["name", "does", "population"]);
    expect(mapBlock(n, "paid-site")).toMatch(/write nothing yourself/);
  });
  test("with those in, the person fills in the source, the treatment and home use on the form", () => {
    const r = basics(newProjectRecord());
    const block = mapBlock(mapNote(r, agentMap({ place: "paid-site", record: r }))!, "paid-site");
    expect(block).toMatch(/gives where the water comes from and whether the project treats the water, and where and whether people use the water/);
    expect(block).toMatch(/write nothing yourself/);
  });
  test("after Phoebe, the source's safety is asked when it decides: he points to its field, and filling it brings Violet in", () => {
    const r = addGivenFacts(basics(newProjectRecord()), "wellington", { waterSource: "existing", treatment: "central", homeUse: "yes", technology: { label: "Community water supply", code: "CWS" } } as never).record;
    r.place.country = { value: "XKX", source: { by: "person" } } as never;
    const rd = (reading: string) => ({ reading, wouldChange: "" }) as never;
    r.pathways = { carbon: rd("unlikely"), vwba: rd("likely"), wqba: rd("unlikely"), "wash-ba": rd("unlikely") };
    r.agents = { phoebe: { done: true } } as never;
    r.ruling = ruleOn(r);
    const n = mapNote(r, agentMap({ place: "paid-site", record: r }))!;
    expect([n.next, n.facts]).toEqual(["gather facts", ["sourceSafe"]]);
    expect([asksSourceSafe(n), asksHomeUse(n), stepEndRoute("eligibility", n)]).toEqual([true, false, "none"]);
    expect(mapBlock(n, "paid-site")).toMatch(/asking "sourceSafe"/);
    expect(stepEndNote("eligibility", n)).toMatch(/asking "sourceSafe"/);
    const after = writeRecordRow(r, { key: "sourceSafe", value: "no" }, { saved: true }).record;
    after.ruling = ruleOn(after);
    expect(mapNote(after, agentMap({ place: "paid-site", record: after }))!.next).toBe("call");
    expect(joiningCalculators(agentMap({ place: "paid-site", record: after }).pathways)).toEqual(["violet"]);
  });
});
