// The one-console sprint, round 1, second half (13 Dec 2026): what the two sites asked of core. Every project, person and organization here
// is made up.
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { agentMap, ruleOn } from "./agentMap";
import { calculatorsShown, crewShown, handOffFor, journeySteps, landingFor, teamLeadMode, turnButtons } from "./consoleCalls";
import { AboutAgentPage, RailFold, RailList, RailListItem, ReportReader } from "./consoleParts";
import { CenterFrame, Notice, ToolPage, TopBar } from "./ConsoleFrame";
import { CLOSED_CALCULATOR_WORDS, EMPTY_WORDS, FREE_BAR_WORDS, SIGN_UP_WORDS } from "./consoleWords";
import { RecordForm, RecordPage } from "./RecordForm";
import { droppedLine, outsideTodaysTypes, typeRow, whoGave, writeRecordRow, type RowChange } from "./recordRows";
import { factText, newProjectRecord, type ProjectRecord } from "./record";
import { SAME_NUMBERS_PROJECTS, sameNumbersPair } from "./sameNumbers";
import { readSeal, releaseLine, writeSeal } from "./seal";
import { packAnswers, sealPack } from "./sealPack";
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
const ruled = (r: ProjectRecord): ProjectRecord => {
  const out = structuredClone(r);
  out.pathways.carbon = { reading: "likely", reason: "made up", wouldChange: "made up", source: { by: "phoebe", note: "made up" } };
  out.pathways.vwba = { reading: "likely", reason: "made up", wouldChange: "made up", source: { by: "phoebe", note: "made up" } };
  out.ruling = ruleOn(out);
  out.agents.phoebe = { ...out.agents.phoebe, done: true };
  out.agents.bridget = { ...out.agents.bridget, done: true };
  return out;
};

describe("the form's write: clearing, values it cannot keep, and who wrote it (the coach's calls; A 7.2, A's risks 1 and 4)", () => {
  test("an emptied box blanks that fact, as the person's own write", () => {
    const before = fill(FILLED);
    const done = writeRecordRow(before, { key: "stage", value: "" });
    expect(done.cleared).toBe(true);
    expect(done.record.facts.stage).toBeUndefined();
    expect(done.entries).toEqual([expect.objectContaining({ fact: "stage", before: "building", by: "person", via: "record page" })]);
    expect(done.entries[0]).not.toHaveProperty("agent");
    expect(done.record.revision).toBeGreaterThan(before.revision ?? 0);
  });
  test("emptying a kind fact takes off the type core worked out, and every reading", () => {
    const before = ruled(fill(FILLED));
    expect(before.facts.type).toBeDefined();
    const done = writeRecordRow(before, { key: "waterSource", value: "" });
    expect(done.record.facts.waterSource).toBeUndefined();
    expect(done.record.facts.type).toBeUndefined();
    expect(done.record.pathways).toEqual({});
    expect(done.record.agents.phoebe?.factsChanged).toBe(true);
  });
  test("emptying the count of people takes off the count; the unit alone is not an emptied box", () => {
    const r = fill(FILLED);
    expect(writeRecordRow(r, { key: "population", value: "" }).record.facts.population?.value.served).toBeUndefined();
    expect(writeRecordRow(r, { key: "population", value: "", unit: "households" }).record.facts.population?.value).toEqual({ served: 600, mode: "households" });
  });
  test("a date typed in words never empties the stored date, and comes back as dropped, never as saved", () => {
    const before = fill(FILLED);
    const done = writeRecordRow(before, { key: "startDate", value: "March 2023" });
    expect(done.record.facts.startDate?.value).toBe("2027-03");
    expect(done.entries).toEqual([]);
    expect(done.dropped).toEqual({ key: "startDate", value: "March 2023" });
    expect(droppedLine(done.dropped!)).toMatch(/could not be kept/);
    expect(droppedLine(done.dropped!)).not.toMatch(/Saved/);
  });
  test("a count out of range is dropped too, and the record keeps its count", () => {
    const done = writeRecordRow(fill(FILLED), { key: "population", value: "-4" });
    expect(done.dropped?.key).toBe("population");
    expect(done.record.facts.population?.value.served).toBe(600);
  });
  test("the same value again is no change and nothing dropped", () => {
    const done = writeRecordRow(fill(FILLED), { key: "stage", value: "building" });
    expect(done.entries).toEqual([]);
    expect(done.dropped).toBeNull();
  });
  test("what the person types is recorded as the person's write, never the team lead's", () => {
    const r = fill(FILLED);
    for (const k of ["stage", "startDate", "waterSource", "treatment", "homeUse"] as const) expect(r.facts[k]?.source.by).toBe("person");
    expect(r.place.country?.source.by).toBe("person");
    expect(whoGave(r, "stage")).toEqual({ mark: "you", words: "You", help: expect.stringMatching(/You gave this/) });
    expect(whoGave(r, "type")?.mark).toBe("worked out");
    expect(whoGave(newProjectRecord(), "stage")).toBeNull();
    const crossed = readSeal(JSON.parse(JSON.stringify(writeSeal({ record: r, sealedAt: "2026-12-13T09:00:00.000Z" }))));
    if (!crossed.ok) throw new Error(crossed.why);
    expect(whoGave(crossed.record, "stage")?.mark).toBe("screening");
    for (const k of ["stage", "waterSource", "type"] as const) expect(whoGave(crossed.record, k)?.help).not.toMatch(/Wellington/);
  });
});

describe("a project that is not a water supply (the coach's call 1)", () => {
  test("with every fact given and no type, the type reads 'not worked out yet', with the pathways it covers", () => {
    const r = fill([{ key: "waterSource", value: "new" }, { key: "treatment", value: "central" }, { key: "homeUse", value: "no" }]);
    expect(typeRow(r)).toEqual({ label: "Project type", shown: EMPTY_WORDS.typeNotWorkedOut, workedOut: false });
    expect(outsideTodaysTypes(r)).toBe(true);
    expect(outsideTodaysTypes(fill(FILLED))).toBe(false);
    expect(outsideTodaysTypes(newProjectRecord())).toBe(false);
  });
});

describe("the record form and page (A 7.1, 7.3; B C1)", () => {
  test("read-only: no boxes on the form, no Edit on the page", () => {
    const r = fill(FILLED);
    const form = renderToStaticMarkup(<RecordForm record={r} onChange={noop} readOnly />);
    expect(form).toContain("data-read-only");
    expect(form).not.toMatch(/<input|<select/);
    expect(renderToStaticMarkup(<RecordPage record={r} onEdit={noop} readOnly />)).not.toContain("data-record-edit");
    expect(renderToStaticMarkup(<RecordPage record={r} />)).not.toContain("data-record-edit");
  });
  test("the site's own rows sit in core's row style, on the form and the page, and the extra panel under them", () => {
    const extraRows = [{ key: "crediting", label: "Crediting period", content: <span>Seven years</span> }];
    const form = renderToStaticMarkup(<RecordForm record={fill(FILLED)} onChange={noop} extraRows={extraRows} extra={<p>Panel</p>} />);
    expect(form).toMatch(/data-record-extra="crediting"><div data-record-row/);
    expect(form).toContain("data-record-extra-panel");
    expect(renderToStaticMarkup(<RecordPage record={fill(FILLED)} extraRows={extraRows} />)).toContain('data-record-line="crediting"');
  });
  test("each row carries the mark of who gave it, on the form; the page is plain unless asked", () => {
    expect(renderToStaticMarkup(<RecordForm record={fill(FILLED)} onChange={noop} />)).toContain('data-row-mark="you"');
    expect(renderToStaticMarkup(<RecordPage record={fill(FILLED)} />)).not.toContain("data-row-mark");
    expect(renderToStaticMarkup(<RecordPage record={fill(FILLED)} marks />)).toContain('data-row-mark="worked out"');
  });
  test("the free site passes no saved date, so there is no 'Saved' line", () => {
    expect(renderToStaticMarkup(<RecordPage record={fill(FILLED)} onEdit={noop} />)).not.toContain("data-record-saved");
  });
  test("the site's save notice shows under the form, in core's box", () => {
    const html = renderToStaticMarkup(<RecordForm record={fill(FILLED)} onChange={noop} notice={{ tone: "fail", text: "Save failed — the record is unchanged. Offline." }} />);
    expect(html).toMatch(/data-record-notice[^>]*><div role="alert"/);
  });
  test("every choice can be emptied: its first choice is the blank one", () => {
    const html = renderToStaticMarkup(<RecordForm record={fill(FILLED)} onChange={noop} />);
    expect(html).not.toMatch(/<option value="" disabled/);
  });
});

describe("where a project opens, and the team lead's mode (A 7.13, B C3)", () => {
  test("a new project opens on the record form; on the paid site a crossing opens on Dispatches", () => {
    const map = agentMap({ place: "paid-site", record: fill(FILLED), saved: true });
    expect(landingFor(newProjectRecord(), map, { isNew: true })).toEqual({ center: "record form", seat: "right rail" });
    expect(landingFor(fill(FILLED), map, { justSaved: true })).toEqual({ center: "dispatches", seat: "center" });
  });
  test("on the free site there are no Dispatches: he stays in the rail beside the saved record, with its Edit", () => {
    const map = agentMap({ place: "free-site", record: fill(FILLED) });
    expect(landingFor(fill(FILLED), map, { justSaved: true })).toEqual({ center: "saved record", seat: "right rail" });
    expect(teamLeadMode(map)).toBe("open chat");
    expect(teamLeadMode(agentMap({ place: "free-site", record: newProjectRecord() }))).toBe("project set-up");
  });
});

describe("the hand-off and the buttons under a turn (A 7.12, B C7)", () => {
  test("once the set-up facts are given: the next agent, her place, and 'Meet' during a screening, 'Open' on a saved project", () => {
    const r = fill(FILLED);
    const map = agentMap({ place: "free-site", record: r, reads: ["vwba", "carbon"] });
    expect(handOffFor(r, map)).toEqual({ agent: "phoebe", place: "eligibility-check", label: "Step 1: Eligibility. Meet Phoebe" });
    expect(handOffFor(r, map, null, { saved: true })?.label).toBe("Step 1: Eligibility. Open Phoebe");
    expect(turnButtons(r, map)).toEqual({ kind: "next", handOff: expect.objectContaining({ agent: "phoebe" }) });
  });
  test("nothing while a needed fact is blank, or while the turn asks about a blank fact", () => {
    const blank = fill(FILLED.slice(0, 6));
    expect(handOffFor(blank, agentMap({ place: "free-site", record: blank }))).toBeNull();
    const r = fill(FILLED);
    const map = agentMap({ place: "free-site", record: r, reads: ["vwba", "carbon"] });
    expect(handOffFor(r, map, { asks: "pumpPower" })).toBeNull();
    expect(turnButtons(r, map, { asks: "pumpPower" })).toBeNull();
    expect(handOffFor(r, map, { asks: "stage" })).not.toBeNull();
  });
});

describe("the crew and the six phases (A 7.10, 7.11)", () => {
  test("the later agents are listed under their phases from the roster, as 'coming soon'", () => {
    const steps = journeySteps(agentMap({ place: "free-site", record: fill(FILLED) }));
    expect(steps.map((s) => s.name)).toEqual(["Eligibility", "Partners", "Quantify", "Plan", "Monitor", "Communicate"]);
    expect(steps.find((s) => s.name === "Plan")?.crew).toContainEqual({ id: "reggie", name: "Reggie", state: "coming soon", line: "Reggie, coming soon" });
    expect(steps.find((s) => s.name === "Eligibility")?.crew[0]).toMatchObject({ id: "phoebe", state: "called" });
  });
  test("an agent once shown stays shown", () => {
    const r = ruled(fill(FILLED));
    const map = agentMap({ place: "free-site", record: r, reads: ["vwba", "carbon"] });
    const shown = crewShown(map);
    expect(shown).toEqual(expect.arrayContaining(["wellington", "calvin", "violet"]));
    const later = agentMap({ place: "free-site", record: writeRecordRow(r, { key: "waterSource", value: "" }).record, reads: ["vwba", "carbon"] });
    expect(crewShown(later, shown)).toEqual(expect.arrayContaining(["calvin", "violet"]));
    expect(crewShown(later)).not.toContain("calvin");
  });
  test("a calculator shown before and no longer called is closed, with core's words for why", () => {
    const r = ruled(fill(FILLED));
    const map = agentMap({ place: "free-site", record: r, reads: ["vwba", "carbon"] });
    expect(calculatorsShown(map).map((c) => c.state)).toEqual(["shown", "shown"]);
    const later = agentMap({ place: "free-site", record: writeRecordRow(r, { key: "waterSource", value: "" }).record, reads: ["vwba", "carbon"] });
    expect(calculatorsShown(later)).toEqual([]);
    const closed = calculatorsShown(later, ["calvin", "violet"]);
    expect(closed.map((c) => c.state)).toEqual(["closed", "closed"]);
    expect(CLOSED_CALCULATOR_WORDS.reopen).toMatch(/opens again/);
  });
});

describe("the seal: each calculator's pack, and the free site's release (B C8, A 7.19)", () => {
  test("a pack's answers are short texts, never objects, one level deep", () => {
    expect(packAnswers({ method: 1, countryIso: "ZMB", qpwEntered: false, populationCount: null, population: { served: 600, mode: "people" }, list: [1, 2] })).toEqual({
      method: "1", countryIso: "ZMB", qpwEntered: "no", "population.served": "600", "population.mode": "people",
    });
    expect(sealPack("calvin", "Carbon credits calculator", { method: 1 }, { complete: false })).toEqual({ key: "calvin", name: "Carbon credits calculator", status: "incomplete", workedExample: false, answers: { method: "1" } });
  });
  test("a pack crosses in the seal and comes back on the record", () => {
    const pack = sealPack("calvin", "Carbon credits calculator", { countryIso: "ZMB", populationCount: 600 }, { complete: true });
    const read = readSeal(JSON.parse(JSON.stringify(writeSeal({ record: fill(FILLED), sealedAt: "2026-12-13T09:00:00.000Z", packs: [pack] }))));
    if (!read.ok) throw new Error(read.why);
    expect(read.record.packs).toEqual([pack]);
  });
  test("the free site's release crosses, and the paid site gets one line when it differs", () => {
    const seal = writeSeal({ record: fill(FILLED), sealedAt: "2026-12-13T09:00:00.000Z", release: "free-site 2026.12.13" });
    expect(seal.release).toBe("free-site 2026.12.13");
    const read = readSeal(JSON.parse(JSON.stringify(seal)));
    if (!read.ok) throw new Error(read.why);
    expect(read.release).toBe("free-site 2026.12.13");
    expect(releaseLine(read, "free-site 2026.12.13")).toBeNull();
    expect(releaseLine(read, "free-site 2026.12.20")).toMatch(/2026\.12\.13.*2026\.12\.20/);
    expect(writeSeal({ record: fill(FILLED), sealedAt: "x" })).not.toHaveProperty("release");
    expect(readSeal({ ...JSON.parse(JSON.stringify(seal)), release: 4 })).toEqual({ ok: false, why: "over a limit", detail: "release" });
    expect(readSeal({ ...JSON.parse(JSON.stringify(seal)), release: "x".repeat(81) })).toEqual({ ok: false, why: "over a limit", detail: "release" });
  });
});

describe("the same-numbers projects ship in core (A 7.20)", () => {
  test("each fills in, crosses and comes back with the same facts", () => {
    expect(SAME_NUMBERS_PROJECTS.length).toBeGreaterThanOrEqual(4);
    for (const p of SAME_NUMBERS_PROJECTS) {
      const { before, after } = sameNumbersPair(p);
      for (const k of ["stage", "country", "waterSource", "treatment", "homeUse", "type"] as const) expect(factText(after, k)).toBe(factText(before, k));
    }
  });
});

describe("the frame's new parts (A 7.7, 7.8, 7.9; B C4, C6, C10, C12; the coach's call 5)", () => {
  test("the free bar: 'Sign up' until something is on the record, then 'Save and sign up' and Export", () => {
    const empty = renderToStaticMarkup(<TopBar kind="free" save={{ onClick: noop }} exportIt={{ onClick: noop }} />);
    expect(empty).toContain(`>${FREE_BAR_WORDS.signUp}<`);
    expect(empty).not.toContain("data-free-export");
    const held = renderToStaticMarkup(<TopBar kind="free" save={{ onClick: noop }} exportIt={{ onClick: noop }} onRecord />);
    expect(held).toContain(`>${FREE_BAR_WORDS.saveAndSignUp}<`);
    expect(held).toContain("data-free-export");
    expect(FREE_BAR_WORDS.links.registerInterest).toBe("Register your interest");
  });
  test("sections inside one card, and a notice above it", () => {
    const html = renderToStaticMarkup(
      <CenterFrame title="Organization" cardTitle="A made-up organization" notice={<Notice tone="ok">Saved.</Notice>} sections={[{ id: "rename", title: "Rename", children: <p>box</p> }, { id: "members", title: "Members", children: <p>list</p> }]} />,
    );
    expect(html.match(/data-card="/g)?.length).toBe(1);
    expect(html.match(/data-card-section/g)?.length).toBe(2);
    expect(html).toMatch(/data-frame-notice[^>]*><div data-notice="ok" role="status"/);
  });
  test("a tool page can leave its card's title off, and the map's card fills the height", () => {
    expect(renderToStaticMarkup(<ToolPage tool="eligibility-check" cardTitle={null}>x</ToolPage>)).not.toContain("data-card-title-row");
    expect(renderToStaticMarkup(<ToolPage tool="basin-map">x</ToolPage>)).toContain("data-fill");
  });
  test("the rail list pieces: a label, a fold, an item with its current dot", () => {
    const html = renderToStaticMarkup(
      <RailList label="Projects">
        <RailListItem name="A made-up project" current onOpen={noop} />
        <RailFold label="Archived">
          <RailListItem name="Another" />
        </RailFold>
      </RailList>,
    );
    expect(html).toContain("data-rail-label");
    expect(html).toMatch(/data-rail-item="" data-current=""/);
    expect(html).toContain("data-rail-fold");
  });
  test("the About page in core's frame, for the team lead too, with the empty Knowledge Pack line", () => {
    const html = renderToStaticMarkup(<AboutAgentPage agent="wellington" tab="knowledgePack" />);
    expect(html).toContain("About Wellington");
    expect(html).toMatch(/data-about-tab="credentials"/);
    expect(html).toContain(EMPTY_WORDS.noKnowledgePack("Wellington"));
  });
  test("the report reader: the letter page on the desk, with Close and Export", () => {
    const html = renderToStaticMarkup(<ReportReader onClose={noop} after={<p>checklist</p>}><h1>Report</h1></ReportReader>);
    expect(html).toContain("data-letter-page");
    expect(html).toContain("data-reader-close");
    expect(html).toContain('data-export=""');
    expect(html).toContain("data-reader-after");
  });
  test("sign-up for a person with an account, or an organization: no boxes, and its own words", () => {
    const has = renderToStaticMarkup(<SignUpCard projectName="A made-up supply" onCreate={noop} account={{ kind: "has account" }} onCarry={noop} />);
    expect(has).not.toContain("wb-sign-up-email");
    expect(has).toContain(SIGN_UP_WORDS.haveAccount.button);
    const org = renderToStaticMarkup(<SignUpCard onCreate={noop} account={{ kind: "in organization", organization: "A made-up trust" }} onCarry={noop} below={<span>site line</span>} />);
    expect(org).toContain("Carry it in");
    expect(org).toContain("A made-up trust");
    expect(org).toContain("site line");
  });
  test("base.css: every rule has no weight, so a site's own styles win; the faded blue is in it", () => {
    const css = readFileSync(new URL("./base.css", import.meta.url), "utf8");
    expect(css).not.toMatch(/^\.[a-z]/m);
    // Every selector, inside a media query or not, is inside :where(). Comments are taken out first.
    const rules = css.replace(/\/\*[\s\S]*?\*\//g, "").match(/[^{};]+\{/g) ?? [];
    const selectors = rules.map((r) => r.slice(0, -1).trim()).filter((r) => !r.startsWith("@"));
    expect(selectors.length).toBeGreaterThan(100);
    expect(selectors.filter((r) => !r.startsWith(":where("))).toEqual([]);
    expect(css).toContain(":where(.t-caption)");
    expect(css).toMatch(/:where\(\[data-shell\][^)]*\) \{ background-color: var\(--wb-page/);
  });
});
