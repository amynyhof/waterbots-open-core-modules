import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { agentMap, partState, ruleOn, type AgentMap } from "./agentMap";
import { chatContext, partOpening, EXACT_NAMES_FACT, FIRST_MESSAGE_FACTS, INTRODUCED_FACT, SAY_WHO_FACT } from "./chat";
import { TopBar } from "./ConsoleFrame";
import { handOffFor, readyLine } from "./consoleCalls";
import { householdDefaultLine, householdSizeDefault, householdSizeRow } from "./householdSize";
import { landingDispatches } from "./landing";
import { screeningLibraryDocument, LIBRARY_REPORT_WORDS } from "./libraryReport";
import { newProjectRecord, type AgentId, type ProjectRecord } from "./record";
import { recordRows, writeRecordRow, type RowChange } from "./recordRows";
import { readSeal, writeSeal } from "./seal";
import { dispatchesView, formReaction, landingNote, pickUp, TEAM_LEAD_WORDS } from "./teamLead";
import { withBasics } from "../test-helpers/basics";

const fill = (changes: readonly RowChange[], start: ProjectRecord = withBasics(newProjectRecord())): ProjectRecord => changes.reduce((r, c) => writeRecordRow(r, c).record, start);
const FILLED: RowChange[] = [
  { key: "name", value: "A made-up village supply" },
  { key: "does", value: "A new borehole with chlorine added at the tap stand." },
  { key: "stage", value: "building" },
  { key: "startDate", value: "2027-03" },
  { key: "country", value: "ZMB" },
  { key: "population", value: "600", unit: "people" },
  { key: "waterSource", value: "new" },
  { key: "treatment", value: "central" },
  { key: "homeUse", value: "yes" },
];
const reading = { reading: "likely", reason: "made up", wouldChange: "made up", source: { by: "phoebe", note: "made up" } } as const;

/** A record after a full screening on the free site: the facts, her ruling, the pin, and each agent's part finished. */
function screened(): ProjectRecord {
  const r = fill(FILLED);
  r.pathways = { carbon: reading, vwba: reading, "wash-ba": reading, wqba: reading };
  r.ruling = ruleOn(r);
  r.place.basin = { value: { id: 1, level: 6, areaKm2: 1, stressLabel: "made up" }, source: { by: "bridget", note: "made up" } } as never;
  r.agents = {
    phoebe: { done: true },
    bridget: { done: true },
    calvin: { done: true, estimate: { figure: 99, unit: "tCO2e a year", method: "carbon-v2.0", engineVersion: "0" } },
    violet: { done: true },
  } as never;
  return r;
}
/** The calculators' packs a free site hands its seal: each calculator's own, still open, so only its done mark can make it finished. */
const PACKS = [
  { key: "calvin", name: "Made-up carbon pack", status: "incomplete", workedExample: false, answers: {} },
  { key: "violet", name: "Made-up water pack", status: "incomplete", workedExample: false, answers: {} },
] as const;
const sealOf = (r: ProjectRecord): Record<string, unknown> =>
  JSON.parse(JSON.stringify(writeSeal({ record: r, packs: structuredClone(PACKS) as never, sealedAt: "2026-12-15T10:00:00.000Z", release: "made-up release" })));
const crossed = (r: ProjectRecord): ProjectRecord => {
  const read = readSeal(sealOf(r));
  if (!read.ok) throw new Error(read.why);
  return read.record;
};
const paid = (r: ProjectRecord): AgentMap => agentMap({ place: "paid-site", record: r, saved: true });

describe("1b: one answer to whether an agent's part is finished (findings 34 and 35)", () => {
  test("a full screening crosses finished: no waiting dispatch, no hand-off to begin again, nothing to pick up", () => {
    const r = crossed(screened());
    for (const a of ["phoebe", "bridget", "calvin", "violet"] as const) expect(partState(r, a), a).toBe("finished");
    expect(landingDispatches(r, paid(r))).toEqual([]);
    expect(handOffFor(r, paid(r), null, { saved: true })).toBeNull();
    expect(readyLine(r, paid(r), { saved: true })).toBeNull();
    expect(pickUp(r, paid(r))).toBeNull();
    expect(dispatchesView(r, paid(r))).toEqual({ handOff: null, waiting: [] });
  });

  test("before this round the seal carried no finished part, so the paid site offered Phoebe, Calvin and Violet again", () => {
    const seal = JSON.parse(JSON.stringify(writeSeal({ record: screened(), sealedAt: "2026-12-15T10:00:00.000Z" })));
    expect(seal.finished).toEqual((["phoebe", "bridget", "calvin", "violet"] as const).map((agent) => ({ agent, job: "screening" })));
    delete seal.finished;
    const read = readSeal(seal);
    if (!read.ok) throw new Error(read.why);
    // Her saved ruling and the pin still carry their parts; the calculators' figures do not, and the seal now says so.
    expect(landingDispatches(read.record, paid(read.record)).map((d) => d.agent)).toEqual(["calvin", "violet"]);
  });

  test("a seal that claims every job finished with no ruling behind it: each claim is dropped, and the seal still reads", () => {
    const seal = sealOf(fill(FILLED));
    seal.finished = (["phoebe", "bridget", "calvin", "violet"] as const).map((agent) => ({ agent, job: "screening" }));
    const read = readSeal(seal);
    if (!read.ok) throw new Error(read.why);
    // No ruling: her part, and the calculators no ruling calls, are not finished. The place is set (its country), so the partners' claim stands.
    expect(read.droppedFinished.map((d) => d.agent)).toEqual(["phoebe", "calvin", "violet"]);
    for (const a of ["phoebe", "calvin", "violet"] as const) expect(partState(read.record, a), a).not.toBe("finished");
    expect(partState(read.record, "bridget")).toBe("finished");
  });

  test("a ruling that reads a pathway unlikely: a claim that its calculator finished is dropped", () => {
    const r = screened();
    r.pathways = { ...r.pathways, vwba: { ...reading, reading: "unlikely" }, "wash-ba": { ...reading, reading: "unlikely" }, wqba: { ...reading, reading: "unlikely" } };
    r.ruling = ruleOn(r);
    const seal = sealOf(r);
    seal.finished = (["phoebe", "bridget", "calvin", "violet"] as const).map((agent) => ({ agent, job: "screening" }));
    const read = readSeal(seal);
    if (!read.ok) throw new Error(read.why);
    expect(read.droppedFinished).toEqual([{ agent: "violet", job: "screening" }]);
    expect(partState(read.record, "violet")).not.toBe("finished");
    expect(partState(read.record, "calvin")).toBe("finished");
  });

  test("a claim for a calculator whose pack did not cross is dropped; an honest seal drops nothing", () => {
    const honest = readSeal(sealOf(screened()));
    if (!honest.ok) throw new Error(honest.why);
    expect(honest.droppedFinished).toEqual([]);
    const noPacks = readSeal(JSON.parse(JSON.stringify(writeSeal({ record: screened(), sealedAt: "2026-12-15T10:00:00.000Z" }))));
    if (!noPacks.ok) throw new Error(noPacks.why);
    expect(noPacks.droppedFinished.map((d) => d.agent)).toEqual(["calvin", "violet"]);
  });

  test("on this site too, a done mark alone is not finished", () => {
    const r = fill(FILLED);
    r.agents = { phoebe: { done: true }, calvin: { done: true }, violet: { done: true } } as never;
    for (const a of ["phoebe", "calvin", "violet"] as const) expect(partState(r, a), a).not.toBe("finished");
  });

  test("a seal naming an agent it does not know is refused whole", () => {
    const seal = JSON.parse(JSON.stringify(writeSeal({ record: screened(), sealedAt: "2026-12-15T10:00:00.000Z" })));
    seal.finished = [{ agent: "wellington", job: "screening" }];
    expect(readSeal(seal)).toMatchObject({ ok: false, detail: "finished" });
    seal.finished = [{ agent: "phoebe", job: "watching" }];
    expect(readSeal(seal)).toMatchObject({ ok: false, detail: "finished" });
    seal.finished = ["phoebe"];
    expect(readSeal(seal)).toMatchObject({ ok: false, detail: "finished" });
  });

  test("a part a changed fact reopened is not finished, and the true next step is on the button", () => {
    const r = crossed(screened());
    r.agents.calvin = { ...r.agents.calvin, factsChanged: true } as never;
    expect(partState(r, "calvin")).toBe("partly filled");
    expect(landingDispatches(r, paid(r)).map((d) => d.agent)).toContain("calvin");
  });

  test("a finished or partly filled part opens with facts and never offers to begin", () => {
    for (const part of ["finished", "partly filled"] as const) {
      const lines = partOpening(part).join(" ");
      expect(lines).toMatch(/Never offer to begin again/);
      expect(lines).toMatch(/never ask for a value your tool already holds/);
      const block = chatContext({ place: "paid-site", asks: [], kept: [], figureShows: true, screen: "S", opened: true, part } as never);
      for (const line of partOpening(part)) expect(block).toContain(line);
      expect(block).not.toMatch(/\b(let's|shall we|ready to) (begin|start)\b/i);
    }
    expect(partOpening("not started")).toEqual([]);
  });

  test("no 'Meet Calvin' after his figure: the button names the true next step", () => {
    const r = screened();
    const hand = handOffFor(r, agentMap({ place: "free-site", record: r }));
    expect(hand?.label ?? "").not.toMatch(/Calvin/);
  });

  test("an agent's first message is made from facts, with the exact names", () => {
    expect(FIRST_MESSAGE_FACTS).toContain(EXACT_NAMES_FACT);
    expect(EXACT_NAMES_FACT).toMatch(/"carbon credits" and "volumetric water benefits"/);
  });
});

describe("1a: a households count keeps its unit, and the household size is never asked (findings 10 and 24)", () => {
  const households = (country: string): ProjectRecord => fill([{ key: "country", value: country }, { key: "population", value: "800", unit: "households" }]);

  test("the default comes from the carbon calculator's table, by country, and is never guessed", () => {
    expect(householdSizeDefault("KEN")).toMatchObject({ value: 3.75, from: "default" });
    expect(householdSizeDefault("BHR")).toBeNull();
    expect(householdDefaultLine(householdSizeDefault("KEN")!)).toMatch(/never ask for it/);
  });

  test("the free site never shows the row; the paid site shows the default, labelled, and the person may type over it", () => {
    const ken = households("KEN");
    expect(householdSizeRow(ken, "free-site")).toBe("hidden");
    expect(householdSizeRow(ken, "paid-site")).toBe("default");
    expect(householdSizeRow(households("BHR"), "paid-site")).toBe("empty");
    const free = recordRows(ken, { map: agentMap({ place: "free-site", record: ken }) });
    expect(free.map((r) => r.key)).not.toContain("householdSize");
    const own = recordRows(ken, { map: paid(ken) }).find((r) => r.key === "householdSize");
    expect(own?.optional).toBe(true);
    expect(own?.shown).toMatch(/3\.75 people \(default\)/);
    // The default is shown, never written.
    expect(ken.facts.population?.value.householdSize).toBeUndefined();
  });
});

describe("1c: the way back to the team lead (findings 6, 7 and 7b)", () => {
  test("the free bar has a Dispatches link, in core's word; the paid bar has none of the free bar's controls", () => {
    const html = renderToStaticMarkup(<TopBar kind="free" dispatches={{ onClick: () => {}, open: true }} />);
    expect(html).toContain("data-free-dispatches");
    expect(html).toContain(">Dispatches<");
    expect(() => renderToStaticMarkup(<TopBar {...({ kind: "signed-in", dispatches: { onClick: () => {} } } as unknown as Parameters<typeof TopBar>[0])} />)).toThrow(/free/);
  });

  test("every landing gets a note, the Project record included, and a second visit one short line", () => {
    const r = fill(FILLED.slice(0, 2));
    const map = agentMap({ place: "free-site", record: r });
    expect(landingNote("record", 1, r, map)).toMatch(/Project record/);
    expect(landingNote("record", 1, r, map)).toMatch(/boxes still blank/);
    expect(landingNote("record", 2, r, map)).toMatch(/one short line only/);
  });

  test("'Pick up where I left off' goes to the record while set-up facts are blank, then to the next agent", () => {
    const start = withBasics(newProjectRecord());
    expect(pickUp(start, agentMap({ place: "free-site", record: start }))).toMatchObject({ label: TEAM_LEAD_WORDS.pickUp, agent: "wellington" });
    const r = fill(FILLED);
    expect(pickUp(r, agentMap({ place: "free-site", record: r }))?.agent).toBe("phoebe");
  });

  test("he reacts to a box filled, asked or not, with no model call (the evening walk of 25 Dec: the record never changes in silence)", () => {
    const before = fill(FILLED.slice(0, 1));
    const after = fill([{ key: "does", value: "A made-up borehole for the village." }], before);
    const map = (record: ProjectRecord) => agentMap({ place: "free-site", record });
    expect(formReaction(before, after, "does", map)).toMatch(/^Thanks, /);
    expect(formReaction(before, after, null, map)).toMatch(/^Thanks, /);
    expect(formReaction(before, before, null, map)).toBeNull();
  });

  test("once the next agent is ready, a box filled after that is never followed by \"Next\" (F1.102)", () => {
    const before = fill(FILLED);
    const after = fill([{ key: "does", value: "A made-up borehole for the village." }], before);
    const map = (record: ProjectRecord) => agentMap({ place: "free-site", record });
    const line = formReaction(before, after, "does", map);
    expect(line).toMatch(/is ready whenever you are\.$/);
    expect(line).not.toMatch(/Next,/);
  });

  test("when the record first has what the next agent needs, he says so once", () => {
    const before = fill(FILLED.slice(0, -1));
    const after = fill(FILLED);
    const map = (record: ProjectRecord) => agentMap({ place: "free-site", record });
    expect(formReaction(before, after, "homeUse", map)).toMatch(/now has what Phoebe needs/);
  });

  test("the next agent says who it is only when nobody has introduced it (the maintainer, 16 Dec; rule 17)", () => {
    const turn = (introduce: boolean) => chatContext({ place: "free-site", asks: [], kept: [], figureShows: false, screen: "S", opened: true, introduce });
    expect(turn(true)).toContain(SAY_WHO_FACT);
    expect(turn(true)).not.toContain(INTRODUCED_FACT);
    expect(turn(false)).toContain(INTRODUCED_FACT);
    expect(turn(false)).not.toContain(SAY_WHO_FACT);
    expect(turn(false)).not.toMatch(/named you and nothing more/);
  });

  test("who has been met comes from core's map: an agent his hand-off introduced is not introduced again", () => {
    const r = fill(FILLED);
    const call = (met: readonly AgentId[]) => agentMap({ place: "free-site", record: r, met }).agents.find((a) => a.agent === "phoebe");
    expect(call([])).toMatchObject({ called: true, introduce: true });
    expect(call(["phoebe"])).toMatchObject({ called: true, introduce: false });
  });
});

describe("1d: the screening report is the first document in the Library (finding 38)", () => {
  test("dated the day it was sealed, first, locked, with the release it ran on", () => {
    const read = readSeal(JSON.parse(JSON.stringify(writeSeal({ record: screened(), sealedAt: "2026-12-15T10:00:00.000Z", release: "made-up release" }))));
    const doc = screeningLibraryDocument(read, "UTC");
    expect(doc).toMatchObject({ id: "screening-report", title: LIBRARY_REPORT_WORDS.title, day: "2026-12-15", order: 0, locked: true, prepared: "2026-12-15T10:00:00.000Z" });
    expect(doc?.versions).toEqual([{ name: LIBRARY_REPORT_WORDS.releaseRow, version: "made-up release" }]);
    expect(screeningLibraryDocument({ ok: false, why: "not a seal" })).toBeNull();
  });

  test("the seal pins the exact version of each package the screening ran with, and the report carries them (the attack on 125, finding 6)", () => {
    const versions = { "@waterbots/core": "0.11.0", "@waterbots/data": "0.1.0", "@waterbots/phoebe": "0.10.9", "@waterbots/calvin": "0.14.6" };
    const seal = sealOf(screened());
    const withVersions = JSON.parse(JSON.stringify(writeSeal({ record: screened(), packs: structuredClone(PACKS) as never, sealedAt: "2026-12-15T10:00:00.000Z", release: "made-up release", versions: { ...versions, "@waterbots/violet": "0.13.x" } })));
    // A range is not an exact version: the writer leaves it out.
    expect(withVersions.versions).toEqual(versions);
    const read = readSeal(withVersions);
    if (!read.ok) throw new Error(read.why);
    expect(read.versions).toEqual(versions);
    expect(screeningLibraryDocument(read, "UTC")?.versions).toEqual([
      { name: LIBRARY_REPORT_WORDS.releaseRow, version: "made-up release" },
      { name: "Core", version: "0.11.0" },
      { name: "Household-size table", version: "0.1.0" },
      { name: "Phoebe, eligibility", version: "0.10.9" },
      { name: "Calvin, carbon calculator", version: "0.14.6" },
    ]);
    // An older seal, with no versions, still reads; a seal with a version that is not exact, or a package it does not know, is refused whole.
    expect(readSeal(seal)).toMatchObject({ ok: true, versions: {} });
    expect(readSeal({ ...withVersions, versions: { "@waterbots/core": "^0.11.0" } })).toMatchObject({ ok: false, detail: "versions" });
    expect(readSeal({ ...withVersions, versions: { "left-pad": "1.0.0" } })).toMatchObject({ ok: false, why: "unknown key" });
  });
});

describe("waiting items 8 and 10", () => {
  test("an empty value is never written, whatever the chat says", async () => {
    const { checkAnswerFacts } = await import("./factGuard");
    const check = checkAnswerFacts([{ key: "population", name: "People served", value: "" }], { messages: ["About 600 people."], heard: [{ fact: "population", words: "600 people" }] });
    expect(check.kept).toEqual([]);
    expect(check.refused[0]?.why).toBe("no value");
  });

  test("the asked box is marked and outlined only while it is blank", async () => {
    const { RecordForm } = await import("./RecordForm");
    const blank = renderToStaticMarkup(<RecordForm record={withBasics(newProjectRecord())} asking="country" onChange={() => {}} />);
    expect(blank).toContain("data-asked-marker");
    const filled = renderToStaticMarkup(<RecordForm record={fill([{ key: "country", value: "ZMB" }])} asking="country" onChange={() => {}} />);
    expect(filled).not.toContain("data-asked-marker");
    expect(filled).not.toContain("data-asking");
  });
});

describe("F4.21: a Library form takes edits", () => {
  test("with onChange each field is a box the person types in; without it, the values only", async () => {
    const { DocumentForm } = await import("./documentPage");
    const sections = [{ title: "Made up", fields: [{ key: "a", label: "A line", value: "x" }, { key: "b", label: "A paragraph", box: true }] }];
    const edit = renderToStaticMarkup(<DocumentForm sections={sections} onChange={() => {}} asking="b" />);
    expect(edit).toContain('<input id="wb-document-a"');
    expect(edit).toContain('<textarea id="wb-document-b"');
    expect(edit).toContain("data-asking");
    expect(renderToStaticMarkup(<DocumentForm sections={sections} />)).not.toMatch(/<input|<textarea/);
  });
});

describe("finding 31: every chip the team lead offers is written to the form", () => {
  test("each field chip, on a record that needs it, writes its value and drops nothing", async () => {
    const { TEAM_LEAD_ROWS, chipWrite, fieldChips } = await import("./recordRows");
    const notWritten: string[] = [];
    for (const field of TEAM_LEAD_ROWS) {
      for (const chip of fieldChips(field)) {
        // A row that goes with another answer is written on a record that has that answer.
        const start = field === "householdSize" ? fill([{ key: "population", value: "800", unit: "households" }]) : withBasics(newProjectRecord());
        const w = chipWrite(start, chip);
        if (w.dropped !== null || w.entries.length === 0) notWritten.push(`${field}=${chip.value}`);
      }
    }
    expect(notWritten).toEqual([]);
  });
});

describe("typed text in prompts is capped (the attack on 125, 16 Dec, finding 4)", () => {
  test("each piece is quoted, on one line, and cut at the longest the record takes", async () => {
    const { PERSON_TEXT_LIMIT, personText } = await import("./personText");
    expect(PERSON_TEXT_LIMIT).toBe(280);
    expect(personText("A made-up\n\"village\" supply")).toBe("\"A made-up 'village' supply\"");
    const long = personText("z".repeat(1000));
    expect([...long].length).toBe(PERSON_TEXT_LIMIT + 2);
    expect(long.endsWith("…\"")).toBe(true);
    expect(personText("z".repeat(280))).toBe(`"${"z".repeat(280)}"`);
  });
});
