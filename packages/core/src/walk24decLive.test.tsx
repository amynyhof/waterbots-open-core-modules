// The maintainer's walk of the live free site, 24 Dec 2026 (F1.110, F1.111).
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { agentMap } from "./agentMap";
import { countryNamed, prefillForm, theirWords } from "./prefill";
import { RecordForm } from "./RecordForm";
import { newProjectRecord, type ProjectRecord } from "./record";
import { RECORD_FORM_WORDS, writeRecordRow } from "./recordRows";
import { formReaction, TEAM_LEAD_WORDS } from "./teamLead";
import { withBasics } from "../test-helpers/basics";

const noop = (): void => {};
const mapOf = (record: ProjectRecord) => agentMap({ place: "free-site", record });
const withSource = writeRecordRow(withBasics(newProjectRecord()), { key: "waterSource", value: "new" }).record;

describe("F1.111: Done only once he has what the next step needs; until then the button saves", () => {
  test("while a box the next step needs is blank, the button reads Save and tells the site the record is not ready", () => {
    const map = mapOf(withSource);
    expect(map.handOn.waitingOn.length).toBeGreaterThan(0);
    const html = renderToStaticMarkup(<RecordForm record={withSource} map={map} onChange={noop} onDone={noop} />);
    expect(html).toMatch(new RegExp(`data-record-save=""[^>]*>${RECORD_FORM_WORDS.save}</button>`));
    expect(html).not.toContain(`>${RECORD_FORM_WORDS.done}</button>`);
  });
  test("without a map the button is Done, as before", () => {
    const html = renderToStaticMarkup(<RecordForm record={withSource} onChange={noop} onDone={noop} />);
    expect(html).toContain(`>${RECORD_FORM_WORDS.done}</button>`);
    expect(html).not.toContain("data-record-save");
  });
  test("his line for a record saved before it is ready is the maintainer's", () => {
    expect(TEAM_LEAD_WORDS.savedForLater).toBe("OK, we'll save here. Let me know when you're ready to pick back up.");
  });
  test("after a box he asked is filled, the next box he names is one the next step waits on, never the name first", () => {
    const line = formReaction(withBasics(newProjectRecord()), withSource, "waterSource", mapOf);
    expect(line).not.toBeNull();
    expect(line).not.toMatch(/Next, name\./);
    expect(line).toMatch(/^Thanks, the water source is in\. Next, /);
  });
});

describe("F1.110: a country the person named fills the blank box", () => {
  test("core works the country out of her own words, only when exactly one is named", () => {
    expect(countryNamed("We dore boreholes in kenya")).toBe("KEN");
    expect(countryNamed("Boreholes in Kenya and Uganda")).toBeNull();
    expect(countryNamed("We drill boreholes")).toBeNull();
  });
  test("prefill writes it when his answer left it out, and never over a country already given", () => {
    const said = theirWords([{ role: "user", text: "We dore boreholes in kenya" }]);
    const out = prefillForm(withBasics(newProjectRecord()), [], said);
    expect(out.filled.map((f) => f.box)).toEqual(["country"]);
    expect(out.record.place.country?.value).toBe("KEN");
    const given = writeRecordRow(withBasics(newProjectRecord()), { key: "country", value: "UGA" }).record;
    expect(prefillForm(given, [], said).record.place.country?.value).toBe("UGA");
  });
});

describe("the walk of 25 Dec on the live sites (F1.113, F1.114, paid F1.9)", () => {
  test("the box his form line names is the box he now asks, so filling it gets a line and its chips are the dropdown's", async () => {
    const { formReactionAsks } = await import("./teamLead");
    const { fieldChips, recordRows } = await import("./recordRows");
    const got = formReactionAsks(withBasics(newProjectRecord()), withSource, "waterSource", mapOf);
    expect(got?.asks).not.toBeNull();
    expect(got?.line).toContain("Next, ");
    const row = recordRows(withSource, { map: mapOf(withSource) }).find((r) => r.key === got!.asks);
    expect(row).toBeDefined();
    expect(fieldChips(got!.asks!).length).toBeGreaterThan(0);
  });
  test("a report inside report-preview shows, whatever order the stylesheets land in", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync(new URL("./report.css", import.meta.url), "utf8");
    expect(css).toContain(".report-preview .wb-report[data-wb-report-hidden] { display: block; }");
  });
});
