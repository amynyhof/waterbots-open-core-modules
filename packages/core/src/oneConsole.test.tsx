// The one-console sprint, round 1 (12 Dec 2026): core's parts for the record, the page frame, the document page, sign-up and the landing.
// Every project, person and organization here is made up.
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { agentMap, handOnFrom, ruleOn } from "./agentMap";
import { ToolPage, TOOL_PAGES, TOOL_PAGE_WORDS } from "./ConsoleFrame";
import { EMPTY_WORDS, NO_NAME, SIGN_UP_WORDS, notCalledLine, projectName, projectNameInSentence } from "./consoleWords";
import { COUNTRY_NAMES, countryName } from "./countryNames";
import { DocumentForm, DocumentPage, documentStatus, filledCount } from "./documentPage";
import { FACT_TABLE } from "./facts";
import { landingDispatches, landingWelcome } from "./landing";
import { NO_CALCULATOR_YET } from "./projectKinds";
import { RecordForm, RecordPage } from "./RecordForm";
import { RECORD_ROW_KEYS, factsOfRow, filledLine, givenOf, recordRows, recordTitle, rowOf, startDateWords, typeRow, writeRecordRow, type RowChange } from "./recordRows";
import { FACT_KEYS, factText, newProjectRecord, type ProjectRecord } from "./record";
import { readSeal, writeSeal } from "./seal";
import { SignUpCard } from "./SignUpCard";

const noop = () => {};
const fill = (changes: readonly RowChange[], start: ProjectRecord = newProjectRecord()): ProjectRecord => changes.reduce((r, c) => writeRecordRow(r, c).record, start);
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

describe("the record form's rows (picture 5)", () => {
  test("a new project shows nine rows, none filled, and the type waits for the facts", () => {
    const rows = recordRows(newProjectRecord());
    expect(rows.map((r) => r.label)).toEqual(["Name", "Description", "Stage", "When it starts running", "Country", "People served", "The water source", "Where the project treats the water", "Is the water for household use (drinking, cooking and other needs at home)?"]);
    expect(filledLine(rows)).toBe("0 of 9 filled");
    expect(typeRow(newProjectRecord())).toEqual({ label: "Project type", shown: EMPTY_WORDS.typeWaits, workedOut: false });
  });
  test("every choice is core's: the stage, the source, the treatment, home use, the units and the country list", () => {
    const rows = recordRows(newProjectRecord());
    const choices = (key: string) => {
      const input = rows.find((r) => r.key === key)!.input;
      return input.kind === "choice" ? input.choices.map((c) => c.label) : input.kind === "count" ? input.units.map((u) => u.label) : [];
    };
    expect(choices("stage")).toEqual(["Planning", "Being built", "Already running"]);
    expect(choices("waterSource")).toEqual(["A new source", "A source brought back after it had stopped", "A source people already use"]);
    expect(choices("homeUse")).toEqual(["Yes", "No", "Not sure"]);
    expect(choices("population")).toEqual(["People", "Households"]);
    expect(choices("country")).toHaveLength(COUNTRY_NAMES.length);
    expect(rows.find((r) => r.key === "waterSource")!.input).toMatchObject({ placeholder: "Pick one: new, restored, or already in use" });
  });
  test("each change is the person's, from the Project Record page, and the type is worked out from the answers, never picked", () => {
    let r = newProjectRecord();
    let log = { entries: [] as ReturnType<typeof writeRecordRow>["log"]["entries"] };
    for (const c of FILLED) ({ record: r, log } = writeRecordRow(r, c, { log }));
    expect(filledLine(recordRows(r))).toBe("9 of 9 filled");
    expect(r.facts.type?.value).toBe("C-11");
    expect(typeRow(r)).toMatchObject({ workedOut: true });
    expect(log.entries.every((e) => e.via === "record page" && e.by === "person")).toBe(true);
    expect(r.facts.waterSource?.source.by).toBe("person");
    expect(r.place.country?.value).toBe("ZMB");
    expect(r.facts.population?.value).toEqual({ served: 600, mode: "people" });
    expect(recordRows(r).map((x) => x.shown)).toEqual(["A made-up village supply", "A new borehole with chlorine added at the tap stand.", "Being built", "March 2027", "Zambia", "600 people", "A new source", "In the community: at one central point, or where people collect the water", "Yes"]);
  });
  test("a value a row does not take changes nothing", () => {
    const r = fill(FILLED);
    for (const bad of [{ key: "stage", value: "flying" }, { key: "country", value: "XXX" }, { key: "population", value: "-4" }, { key: "startDate", value: "next spring" }] as RowChange[]) {
      expect(givenOf(bad)).toBeNull();
      expect(writeRecordRow(r, bad)).toMatchObject({ record: r, entries: [], dropped: { key: bad.key } });
    }
    // An emptied box is not a value the row refuses: it blanks the fact (the coach's call of 13 Dec).
    expect(givenOf({ key: "name", value: "  " })).toBeNull();
    expect(writeRecordRow(r, { key: "name", value: "  " }).record.facts.name).toBeUndefined();
  });
  test("the unit may change alone, and a later write stands over the person's own earlier one", () => {
    const r = fill([{ key: "population", value: "", unit: "households" }], fill(FILLED));
    expect(r.facts.population?.value).toEqual({ served: 600, mode: "households" });
    expect(fill([{ key: "stage", value: "running" }], r).facts.stage?.value).toBe("running");
  });
  test("a yes-or-no fact shows only when a method asks it of this project, or the record holds it", () => {
    const keys = (r: ProjectRecord) => recordRows(r).map((x) => x.key);
    expect(keys(fill(FILLED))).not.toContain("sourceSafe");
    const existing = fill([{ key: "waterSource", value: "new" }, { key: "treatment", value: "none" }]);
    expect(keys(existing)).toContain("sourceSafe");
    expect(fill([{ key: "sourceSafe", value: "yes" }], existing).facts.sourceSafe?.value).toBe(true);
  });
  test("a start date reads as a month and a year, and a fact the map asks maps to its row", () => {
    expect([startDateWords("2027-03"), startDateWords("2023")]).toEqual(["March 2027", "2023"]);
    expect([rowOf("population.mode"), rowOf("waterSource"), rowOf("basin"), rowOf("type"), rowOf("population.householdSize"), rowOf("lpcd")]).toEqual(["population", "waterSource", "basin", "type", "householdSize", null]);
    expect(RECORD_ROW_KEYS).toContain("homeUse");
  });
});

describe("the record's two faces, drawn by core", () => {
  test("the form sits in the one page frame, outlines the field being asked for, and shows the type as worked out", () => {
    const html = renderToStaticMarkup(<RecordForm record={fill(FILLED.slice(0, 6))} asking="waterSource" onChange={noop} />);
    expect(html).toContain(">Project record</h1>");
    expect(html).toContain("6 of 9 filled");
    expect(html).toMatch(/data-record-field="waterSource" data-asking=""/);
    // The module frame (29 Dec): the asked row is the row he is on.
    expect(html).toMatch(/data-frame-row="waterSource" data-frame-on=""/);
    expect((html.match(/data-frame-on=""/g) ?? []).length).toBe(1);
    expect((html.match(/data-asking=""/g) ?? []).length).toBe(1);
    expect(html).not.toContain("Worked out from your answers");
    expect(html).toContain("Project type");
    expect(html).toContain(EMPTY_WORDS.typeWaits);
  });
  test("the saved page reads as a plain page: the name, the description, one line per fact, blanks as not given, and one Edit", () => {
    let edits = 0;
    const page = <RecordPage record={fill(FILLED.slice(0, 5))} onEdit={() => (edits += 1)} savedOn="12 December 2026" />;
    const html = renderToStaticMarkup(page);
    expect(html).toMatch(/<h2[^>]*>A made-up village supply<\/h2>/);
    expect(html).toContain("Starts running");
    expect(html).toContain(EMPTY_WORDS.notGiven);
    expect(html).toContain("Saved 12 December 2026");
    expect((html.match(/data-record-edit=""/g) ?? []).length).toBe(1);
    expect(html).not.toMatch(/<select|<input/);
    (page.props.onEdit as () => void)();
    expect(edits).toBe(1);
  });
  test("a project with no name has one name everywhere", () => {
    expect(recordTitle(newProjectRecord())).toBe(NO_NAME);
    expect([projectName("  "), projectName(" Made-up well "), projectNameInSentence(undefined)]).toEqual(["Unnamed project", "Made-up well", "your project"]);
  });
});

describe("one page frame for every tool page (change 4)", () => {
  test("each tool's page has core's title and one card, in the module frame; the site adds none", () => {
    for (const tool of TOOL_PAGES) {
      const html = renderToStaticMarkup(<ToolPage tool={tool}>made-up tool</ToolPage>);
      expect(html).toContain(`data-tool-page="${tool}"`);
      expect((html.match(/<h1/g) ?? []).length).toBe(1);
      expect(html).toContain(TOOL_PAGE_WORDS[tool].title);
      expect(html).toContain('data-frame-head=""');
      expect((html.match(/data-card=""/g) ?? []).length).toBe(1);
    }
    expect(() => renderToStaticMarkup(<ToolPage tool={"made-up" as never} />)).toThrow(/not a tool page/);
  });
});

describe("one set of words for every empty state, and for an agent not called", () => {
  test("the empty states are core's", () => {
    expect(EMPTY_WORDS.noCalculators).toBe("No calculators called yet. Phoebe's check decides who joins.");
    expect(EMPTY_WORDS.notGiven).toBe("Not given yet");
  });
  test("a calculator that does not count this kind of project gives the one sentence", () => {
    expect(notCalledLine("not covered yet", "Calvin")).toBe(NO_CALCULATOR_YET);
    expect(notCalledLine("pathway unlikely", "Calvin")).toMatch(/Calvin/);
  });
});

describe("the hand-off and where the team lead sits (F1.65)", () => {
  test("a new project starts the same at both doors: him in the right rail beside the form, then Phoebe", () => {
    for (const place of ["free-site", "paid-site"] as const) {
      const before = agentMap({ place, record: newProjectRecord(), reads: ["vwba", "carbon"] });
      expect(before.teamLead).toEqual({ seat: "right rail", center: "record form" });
      expect(before.handOn.show).toBe(false);
      const after = agentMap({ place, record: fill(FILLED), reads: ["vwba", "carbon"] });
      expect(after.handOn).toEqual({ show: true, to: "phoebe", waitingOn: [] });
      expect(after.teamLead).toEqual(place === "free-site" ? { seat: "right rail", center: "saved record" } : { seat: "center", center: "dispatches" });
    }
  });
  test("open chat keeps him in the center, with no hand-off", () => {
    for (const place of ["lobby-chat", "home"] as const) expect(agentMap({ place }).teamLead).toEqual({ seat: "center", center: "open chat" });
    expect(handOnFrom({ step: "report or sign-up" } as never)).toEqual({ show: false, to: null, waitingOn: [] });
  });
});

describe("the crossing", () => {
  test("a record filled in on the form crosses whole, the country as its own fact", () => {
    const before = fill(FILLED);
    const read = readSeal(JSON.parse(JSON.stringify(writeSeal({ record: before, sealedAt: "2026-12-12T10:00:00.000Z" }))));
    if (!read.ok) throw new Error(read.why);
    for (const key of FACT_KEYS) expect(factText(read.record, key), key).toBe(factText(before, key));
    expect(recordRows(read.record).map((r) => r.shown)).toEqual(recordRows(before).map((r) => r.shown));
  });
  test("the sign-up card says the project is saved, asks a name and an email, and keeps the site's sign-in under it", () => {
    const html = renderToStaticMarkup(<SignUpCard projectName="A made-up village supply" onCreate={noop} below={<span>made-up sign-in method</span>} />);
    expect(html).toContain(SIGN_UP_WORDS.saved);
    expect(html).toContain("Create your account to open A made-up village supply.");
    expect((html.match(/<input/g) ?? []).length).toBe(2);
    expect(html).toContain("Create my account");
    expect(html.indexOf("Create my account")).toBeLessThan(html.indexOf("made-up sign-in method"));
    expect(renderToStaticMarkup(<SignUpCard onCreate={noop} />)).toContain("Create your account to open your project.");
  });
  test("the landing's dispatches come from the record and the saved project's map, in the journey's order", () => {
    const saved = (r: ProjectRecord) => landingDispatches(r, agentMap({ place: "paid-site", record: r, saved: true }));
    const r = fill(FILLED);
    const reading = { reading: "likely", reason: "made up", wouldChange: "made up", source: { by: "phoebe", note: "made up" } } as const;
    r.pathways = { carbon: reading, vwba: reading, "wash-ba": reading, wqba: reading };
    r.ruling = ruleOn(r);
    // Her saved ruling, once it has read every pathway, is the end of her check: her part is finished without a `done` mark (the walk of 15 Dec,
    // finding 34).
    expect(saved(r).map((d) => d.agent)).toEqual(["bridget", "calvin", "violet"]);
    expect(saved({ ...r, ruling: undefined } as never).map((d) => d.agent)).toEqual(["phoebe"]);
    r.agents = { phoebe: { done: true } } as never;
    expect(saved(r)).toEqual([
      { agent: "bridget", project: "A made-up village supply", message: "Drop a pin on the map so I can find your basin." },
      { agent: "calvin", project: "A made-up village supply", message: "Set how you expect the project to perform." },
      { agent: "violet", project: "A made-up village supply", message: "Tell me how the water will be counted each year." },
    ]);
    expect(saved({ ...r, place: { ...r.place, basin: { value: {} as never, source: { by: "bridget" } } as never } }).map((d) => d.agent)).toEqual(["calvin", "violet"]);
    expect(saved(newProjectRecord()).map((d) => d.agent)).not.toContain("calvin");
    expect(landingWelcome("Sam")).toBe("Welcome, Sam. Your project is saved, with everything from your screening.");
  });
});

describe("the document page (change 8)", () => {
  test("a letter page on a shaded desk: the organization left, the date right, the page number bottom right, no blue band", () => {
    const html = renderToStaticMarkup(
      <DocumentPage title="A made-up report" status={documentStatus({ version: 3 })} organization="A made-up organization" date="12 December 2026" page={1} pages={2}>
        made-up body
      </DocumentPage>,
    );
    expect(html).toContain("background:var(--wb-desk, #EEF0F5)");
    expect(html).toMatch(/data-document-head=""[^>]*color:var\(--wb-document-ink[^>]*><span>A made-up organization<\/span><span>12 December 2026<\/span>/);
    expect(html).toContain("Page 1 of 2");
    expect(html).toContain("Version 3");
    expect(html).not.toContain("wb-report-kicker");
  });
  test("a Library form is the form itself, with the field being asked about outlined", () => {
    const sections = [{ title: "Project details", fields: [{ key: "name", label: "Project name", value: "A made-up well" }, { key: "start", label: "Start date" }] }, { title: "Description", fields: [{ key: "does", label: "Description", box: true }] }];
    const html = renderToStaticMarkup(<DocumentForm sections={sections} asking="start" />);
    expect(html).toContain("A. Project details");
    expect(html).toMatch(/data-form-field="does"[^>]*><label[^>]*>Description<\/label>/);
    expect(html).toMatch(/data-form-field="start" data-asking=""/);
    expect(documentStatus(filledCount(sections))).toBe("Draft · 1 of 3 fields filled");
  });
});

describe("who may write each fact", () => {
  test("the doc says what the fact table says, and no fact is written in a chat", () => {
    const doc = readFileSync(new URL("../../../docs/who-writes-each-fact.md", import.meta.url), "utf8").replace(/\r\n/g, "\n");
    for (const f of FACT_TABLE) expect(doc, f.key).toContain(`| \`${f.key}\` | ${f.words} | ${f.writtenIn.join(", ")} |`);
    expect((doc.match(/^\| `/gm) ?? []).length).toBe(FACT_TABLE.length);
    expect(FACT_TABLE.flatMap((f) => f.writtenIn)).not.toContain("chat");
  });
  test("every row of the form is a fact the table says is written on the record form", () => {
    const onForm = new Set(FACT_TABLE.filter((f) => f.writtenIn.includes("record form")).map((f) => f.key));
    // The basin is only shown on the form: it is written with the map pin.
    for (const key of RECORD_ROW_KEYS.filter((k) => k !== "basin")) for (const fact of factsOfRow(key)) expect(onForm.has(fact), fact).toBe(true);
    expect(countryName("ZMB")).toBe("Zambia");
  });
});
