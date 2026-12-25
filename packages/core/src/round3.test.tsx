// One console, round 3 (the walk of 14 Dec 2026, and what the two sites found in core). Every project and organization here is made up.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { agentMap } from "./agentMap";
import { askAnswered, handOffFor, landingFor, projectStarted, readyLine, recordFace, turnButtons, turnChips } from "./consoleCalls";
import { backToPage } from "./ConsoleFrame";
import { BACK_TO_TOOL, CARRIED_INPUTS_WORDS, EMPTY_WORDS, backTo, HANDOFF_READY_WORDS, MAP_LOAD_WORDS, PAGE_WORDS } from "./consoleWords";
import { RecordForm, RecordPage, dateDraft, dateYears, heldDatePicks, pickDate } from "./RecordForm";
import {
  RECORD_FORM_WORDS,
  TEAM_LEAD_ROWS,
  chipWrite,
  factsOfRow,
  fieldChips,
  filledLine,
  recordRows,
  rowOf,
  setupBlank,
  setupFinished,
  whoGave,
  writeRecordRow,
  type RowChange,
} from "./recordRows";
import { RECORD_ROW_KEYS } from "./recordRows";
import { emptyRecord, factText, newProjectRecord, type ProjectRecord } from "./record";

const noop = () => {};
const fill = (changes: readonly RowChange[], start: ProjectRecord = newProjectRecord()): ProjectRecord => changes.reduce((r, c) => writeRecordRow(r, c).record, start);
/** The walk's project, made up: a supply people already use, treated in the community. Filling the ninth box asks two more questions. */
const NINE: RowChange[] = [
  { key: "name", value: "A made-up hillside supply" },
  { key: "does", value: "Chlorine dosing at the community taps of a spring people already use." },
  { key: "stage", value: "running" },
  { key: "startDate", value: "2025-03" },
  { key: "country", value: "KEN" },
  { key: "population", value: "900", unit: "people" },
  { key: "waterSource", value: "existing" },
  { key: "treatment", value: "central" },
  { key: "homeUse", value: "yes" },
];

// The team lead gathers these three before any hand-over (F1.120).
const BASICS: RowChange[] = [NINE[0]!, NINE[1]!, NINE[5]!];

describe("item 1: the month of the start date is kept, in both orders", () => {
  test("March, then 2025: the month waits on the screen, and the year writes both", () => {
    const first = pickDate(dateDraft(""), "month", "03", "");
    expect(first).toEqual({ held: "|03", write: null });
    expect(pickDate(first.held, "year", "2025", "")).toEqual({ held: "2025|03", write: "2025-03" });
  });
  test("2025, then March, while the save of 2025 is still on its way: the month builds on the held year, not on the record as it was", () => {
    const first = pickDate(dateDraft(""), "year", "2025", "");
    expect(first.write).toBe("2025");
    // The record handed back is still the old one (no date): the screen holds "2025|".
    expect(pickDate(first.held, "month", "03", "")).toEqual({ held: "2025|03", write: "2025-03" });
  });
  test("the write keeps the month on the record, and the saved page reads March 2025", () => {
    const r = writeRecordRow(newProjectRecord(), { key: "startDate", value: "2025-03" }).record;
    expect(r.facts.startDate?.value).toBe("2025-03");
    expect(renderToStaticMarkup(<RecordPage record={r} />)).toContain("March 2025");
  });
  test("emptying the year empties a held date; a month alone never empties one", () => {
    expect(pickDate("2025|03", "year", "", "2025-03")).toEqual({ held: "|03", write: "" });
    expect(pickDate("|", "month", "07", "")).toEqual({ held: "|07", write: null });
  });
  test("two picks before the screen draws again keep both, in either order (the attack on 123)", () => {
    // Both picks see the same record, as they would before the screen draws again.
    const a = heldDatePicks();
    a.pick("month", "03", "");
    expect(a.pick("year", "2025", "")).toEqual({ held: "2025|03", write: "2025-03" });
    const b = heldDatePicks();
    b.pick("year", "2025", "");
    expect(b.pick("month", "03", "")).toEqual({ held: "2025|03", write: "2025-03" });
    b.forget();
    expect(b.held()).toBeUndefined();
    expect(b.pick("month", "05", "2025-03")).toEqual({ held: "2025|05", write: "2025-05" });
  });
  test("a stored year outside the years the form offers still shows as picked", () => {
    expect(dateYears("1950", 2026)).toContain("1950");
    expect(dateYears("1950", 2026)[0]).toBe("2036");
    expect(dateYears("", 2026)).toHaveLength(61);
    const r = writeRecordRow(newProjectRecord(), { key: "startDate", value: "1950-06" }).record;
    expect(renderToStaticMarkup(<RecordForm record={r} onChange={noop} />)).toMatch(/<option value="1950" selected="">1950<\/option>/);
  });
});

describe("item 2: the form stays until Done, and one call says whether the set-up is finished", () => {
  const nine = fill(NINE);
  test("filling the ninth box asks two more questions, and the set-up waits for them", () => {
    // The class shows beside the drinking-water type, but the set-up does not wait for it (no agent asks it yet).
    expect(recordRows(nine).map((r) => r.key)).toEqual([...NINE.map((c) => c.key), "sourceSafe", "publicPiped", "technologyClass"]);
    expect(setupBlank(nine)).toEqual(["sourceSafe", "publicPiped"]);
    expect(setupFinished(nine)).toBe(false);
    expect(filledLine(recordRows(nine))).toBe("9 of 11 filled");
  });
  test("the free site's map says the saved record, but the record stays the form until Done or a finished set-up", () => {
    const map = agentMap({ place: "free-site", record: nine });
    expect(map.teamLead.center).toBe("saved record");
    expect(recordFace(nine)).toBe("form");
    expect(landingFor(nine, map)).toEqual({ center: "record form", seat: "right rail" });
    expect(recordFace(nine, { done: true })).toBe("page");
    expect(landingFor(nine, map, { done: true }).center).toBe("saved record");
    const all = fill([{ key: "sourceSafe", value: "no" }, { key: "publicPiped", value: "no" }], nine);
    expect([setupFinished(all), recordFace(all)]).toEqual([true, "page"]);
  });
  test("core reads what it asks for from the map, so the form, the face, the landing and the set-up always agree (the attack on 123)", () => {
    const all = fill([{ key: "sourceSafe", value: "no" }, { key: "publicPiped", value: "no" }], nine);
    const map = agentMap({ place: "free-site", record: all });
    // The map's called agents need the class now, so every one of the four waits for it, and none needs a list from the site.
    expect(setupBlank(all, { map })).toEqual(["technologyClass"]);
    expect([setupFinished(all, { map }), recordFace(all, { map }), landingFor(all, map).center]).toEqual([false, "form", "record form"]);
    expect(renderToStaticMarkup(<RecordForm record={all} map={map} onChange={noop} onDone={noop} />)).toContain("1 box is still blank.");
    const done = fill([{ key: "technologyClass", value: "CWT" }], all);
    const after = agentMap({ place: "free-site", record: done });
    expect([setupFinished(done, { map: after }), recordFace(done, { map: after }), landingFor(done, after).center]).toEqual([true, "page", "saved record"]);
    // A caller with a list of its own may still override the map's.
    expect(setupFinished(all, { map, asks: [] })).toBe(true);
  });
  test("a fact core asks for now counts too", () => {
    const all = fill([{ key: "sourceSafe", value: "no" }, { key: "publicPiped", value: "no" }], nine);
    expect(setupBlank(all, { asks: ["accessLevel"] })).toEqual(["accessLevel"]);
  });
  test("the form draws Done in core's words, with how many boxes are still blank, and calls the site's onDone", () => {
    const html = renderToStaticMarkup(<RecordForm record={nine} onChange={noop} onDone={noop} />);
    expect(html).toMatch(new RegExp(`data-record-done=""[^>]*>${RECORD_FORM_WORDS.done}</button>`));
    expect(html).toContain("2 boxes are still blank.");
    expect(renderToStaticMarkup(<RecordForm record={nine} onChange={noop} />)).not.toContain("data-record-done");
    expect(renderToStaticMarkup(<RecordForm record={nine} onChange={noop} onDone={noop} readOnly />)).not.toContain("data-record-done");
  });
});

describe("item 3: a chip for a field with a fixed list is that field's own option, and writes through the form", () => {
  test("a row the team lead does not point to gives no chips, whatever its list (the attack on 123)", () => {
    expect(TEAM_LEAD_ROWS).not.toContain("type");
    expect(TEAM_LEAD_ROWS).not.toContain("technologyClass");
    expect(TEAM_LEAD_ROWS).not.toContain("basin");
    for (const k of ["type", "technologyClass", "basin"] as const) expect(fieldChips(k)).toEqual([]);
    expect(fieldChips("pumpPower").length).toBeGreaterThan(0);
  });
  test("the source's chips are its three options, in core's words, each with its field and value", () => {
    expect(fieldChips("waterSource")).toEqual([
      { field: "waterSource", value: "new", label: "A new source" },
      { field: "waterSource", value: "restored", label: "A source brought back after it had stopped" },
      { field: "waterSource", value: "existing", label: "A source people already use" },
    ]);
    expect(fieldChips("sourceSafe").map((c) => c.label)).toEqual(["Yes", "No"]);
  });
  test("a field with no fixed list, or one too long to tap through, has none", () => {
    for (const k of ["name", "does", "population", "startDate", "country", "type"] as const) expect(fieldChips(k), k).toEqual([]);
  });
  test("a picked chip is the person's own write on the record page, the same as the form's", () => {
    const r = newProjectRecord();
    const chip = fieldChips("waterSource")[1]!;
    const done = chipWrite(r, chip);
    const form = writeRecordRow(r, { key: "waterSource", value: "restored" });
    expect(done.record.facts.waterSource).toEqual(form.record.facts.waterSource);
    expect(done.record.facts.waterSource?.source.by).toBe("person");
    expect(done.entries.map((e) => [e.fact, e.via])).toEqual([["waterSource", "record page"]]);
  });
});

describe("item 4: the line and the hand-off when the record first has what the next agent needs", () => {
  test("core's line and the button, once, with no model call", () => {
    const r = fill([...BASICS, ...NINE.slice(6)]);
    const map = agentMap({ place: "free-site", record: r, reads: ["vwba", "carbon"] });
    const ready = readyLine(r, map);
    expect(ready).toEqual({ line: HANDOFF_READY_WORDS.line("Phoebe"), handOff: handOffFor(r, map) });
    expect(ready?.line).toBe("The record now has what Phoebe needs to start.");
    expect(readyLine(r, map, { before: ready!.handOff })).toBeNull();
    expect(readyLine(newProjectRecord(), agentMap({ place: "free-site", record: newProjectRecord() }))).toBeNull();
  });
});

describe("item 5: a turn that read the old record shows no chips for a question answered since", () => {
  test("home use asked, and the record says Yes by the time the chips are drawn: no chips, the hand-off alone", () => {
    const before = fill([...BASICS, ...NINE.slice(6, 8)]);
    const after = fill([{ key: "homeUse", value: "yes" }], before);
    const turn = { asking: "homeUse" as const };
    expect(turnChips(before, turn, ["Yes", "No"])).toEqual(["Yes", "No"]);
    expect(askAnswered(after, turn)).toBe(true);
    expect(turnChips(after, turn, ["Yes", "No"])).toEqual([]);
    expect(turnChips(after, { asks: "homeUse" }, fieldChips("homeUse"))).toEqual([]);
    const map = agentMap({ place: "free-site", record: after, reads: ["vwba", "carbon"] });
    expect(turnButtons(after, map, turn)?.kind).toBe("next");
  });
  test("a field chip goes once its own field is filled; a turn that asks nothing keeps its chips", () => {
    const r = fill([{ key: "waterSource", value: "new" }]);
    expect(turnChips(r, null, [...fieldChips("waterSource"), ...fieldChips("treatment")]).map((c) => c.field)).toEqual(["treatment", "treatment", "treatment", "treatment", "treatment"]);
    expect(turnChips(r, null, ["Tell me more"])).toEqual(["Tell me more"]);
  });
});

describe("item 7: the eight rows the paid site's old editor had", () => {
  test("none shows on a new project; each shows when core asks for it, or the record holds it", () => {
    const keys = (r: ProjectRecord, asks: Parameters<typeof recordRows>[1] = {}) => recordRows(r, asks).map((x) => x.key);
    const fresh = newProjectRecord();
    for (const k of ["householdSize", "pumpPower", "accessLevel", "withoutProjectM3PerYear", "technologyClass", "type", "placeWords", "basin"]) expect(keys(fresh)).not.toContain(k);
    expect(keys(fresh, { asks: ["accessLevel", "withoutProjectM3PerYear", "pumpPower", "placeWords"] })).toEqual([...NINE.map((c) => c.key).slice(0, 5), "placeWords", ...NINE.map((c) => c.key).slice(5), "pumpPower", "accessLevel", "withoutProjectM3PerYear"]);
    const held = fill([{ key: "pumpPower", value: "solar" }, { key: "withoutProjectM3PerYear", value: "0" }]);
    expect(keys(held)).toEqual(expect.arrayContaining(["pumpPower", "withoutProjectM3PerYear"]));
    expect(recordRows(held).find((r) => r.key === "withoutProjectM3PerYear")?.shown).toBe("0 m³ a year");
    expect(filledLine(recordRows(held))).toBe("0 of 9 filled");
  });
  test("the household size shows beside a count in households, and is the person's write; core never converts the count", () => {
    const r = fill([{ key: "population", value: "120", unit: "households" }]);
    expect(recordRows(r).map((x) => x.key)).toContain("householdSize");
    const sized = fill([{ key: "householdSize", value: "5" }], r);
    expect(sized.facts.population?.value).toEqual({ served: 120, mode: "households", householdSize: 5 });
    expect(recordRows(sized).find((x) => x.key === "population")?.shown).toBe("120 households");
    expect(whoGave(sized, "householdSize")?.mark).toBe("you");
  });
  test("the class beside a drinking-water type; the type picked on an older project, with nothing worked out below it", () => {
    const c19 = fill(NINE);
    expect(c19.facts.type?.value).toBe("C-19");
    expect(recordRows(c19).map((x) => x.key)).toContain("technologyClass");
    expect(fill([{ key: "technologyClass", value: "CWT" }], c19).facts.technologyClass?.value).toBe("CWT");
    const older: ProjectRecord = { ...emptyRecord(), facts: { rules: 0, type: { value: "C-11", source: { by: "person", note: "made up" } } } };
    expect(recordRows(older).map((x) => x.key)).toContain("type");
    const html = renderToStaticMarkup(<RecordForm record={older} onChange={noop} />);
    expect(html).not.toContain(RECORD_FORM_WORDS.workedOut);
    expect(fill([{ key: "type", value: "C-19" }], older).facts.type?.value).toBe("C-19");
  });
  test("the basin is only shown: it is pinned on the map, has no box, and the set-up never waits for it", () => {
    const r: ProjectRecord = { ...newProjectRecord(), place: { basin: { value: { id: 4021, level: 6, areaKm2: 10, stressLabel: "High" }, source: { by: "bridget", note: "made up" } } } };
    const row = recordRows(r).find((x) => x.key === "basin")!;
    expect([row.input.kind, row.shown, row.optional]).toEqual(["shown only", "Basin 4021 (level 6): High", true]);
    expect(writeRecordRow(r, { key: "basin", value: "anything" }).dropped).not.toBeNull();
    expect(renderToStaticMarkup(<RecordForm record={r} onChange={noop} />)).toContain("Basin 4021 (level 6): High");
  });
  test("a bad value is not kept, in each of the new boxes", () => {
    for (const c of [{ key: "householdSize", value: "-2" }, { key: "pumpPower", value: "wind" }, { key: "accessLevel", value: "some" }, { key: "withoutProjectM3PerYear", value: "lots" }] as const) {
      expect(writeRecordRow(newProjectRecord(), c).dropped, c.key).toEqual({ key: c.key, value: c.value });
    }
  });
});

describe("item 9: from a row back to its facts", () => {
  test("factsOfRow is the reverse of rowOf, for every row", () => {
    for (const key of RECORD_ROW_KEYS) for (const fact of factsOfRow(key)) expect(rowOf(fact), fact).toBe(key);
    expect(factsOfRow("population")).toEqual(["population.served", "population.mode"]);
    expect(factsOfRow("householdSize")).toEqual(["population.householdSize"]);
  });
});

describe("item 10: has the project started", () => {
  test("only once the person pressed Start screening, or the record holds a fact", () => {
    expect(projectStarted(newProjectRecord())).toBe(false);
    expect(projectStarted(newProjectRecord(), { startPressed: true })).toBe(true);
    const r = fill([{ key: "name", value: "A made-up well" }]);
    expect(factText(r, "name")).toBe("A made-up well");
    expect(projectStarted(r)).toBe(true);
  });
});

describe("item 11: the missing words", () => {
  test("the map's two lines, the two page lines and the way back are core's", () => {
    expect(MAP_LOAD_WORDS.loading).toBe("Loading the map…");
    expect(MAP_LOAD_WORDS.failed).toMatch(/^The map could not load\./);
    expect([PAGE_WORDS.registerInterest.title, PAGE_WORDS.supporters.title]).toEqual(["Register your interest", "Supporters"]);
    expect(BACK_TO_TOOL).toBe("Back to the tool");
    // The free site's walk of 14 Dec: the way back names the page, the same on both sites.
    expect(backToPage("basin-map")).toBe("Back to Map");
    expect(backTo("Eligibility check")).toBe("Back to Eligibility check");
    expect(backTo("  ")).toBe(BACK_TO_TOOL);
    expect(EMPTY_WORDS.railNotCalled("Calvin")).toBe("Calvin has not been called to this project yet. Phoebe's check decides who joins.");
    expect(CARRIED_INPUTS_WORDS.line).toMatch(/carried from your free screening/);
  });
});
