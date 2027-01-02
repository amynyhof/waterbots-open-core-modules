// The builder's walk of the live free site, 31 Dec 2026 (F1.173, F1.174, F1.183). Made-up project words only.
import { describe, expect, it, test } from "vitest";
import { PREFILL_WORDS, prefillForm, prefillLine, saidIt, theirWords } from "./prefill.js";
import { newProjectRecord } from "./record.js";

const FIRST = "Test Borehole: a new borehole in Kenya with chlorine treatment at a central point in the community, serving 400 households with drinking water for home use. It is planned to start in June 2027.";

describe("a full first line (F1.173)", () => {
  test("fills the stage, the start and where the water is treated on the first turn", () => {
    const line = prefillLine(prefillForm(newProjectRecord(), [], theirWords([{ role: "user", text: FIRST }])));
    expect(line).toContain("Stage: Planning");
    expect(line).toContain("When it starts running: June 2027");
    expect(line).toContain("Where the project treats the water: In the community");
  });
});

describe("the fill line's punctuation (F1.174)", () => {
  test("an item ending in a full stop never reads \".;\"", () => {
    expect(PREFILL_WORDS.filled(["Description: A new borehole.", "Country: Kenya"])).toBe("Filled in on the record: Description: A new borehole; Country: Kenya.");
  });
});

describe("his stage or start the person's words do not bear out (F1.173)", () => {
  test("is dropped, and core's own reading fills the boxes", () => {
    const line = prefillLine(prefillForm(newProjectRecord(), [{ box: "stage", value: "running" }, { box: "startDate", value: "2026" }], theirWords([{ role: "user", text: FIRST }])));
    expect(line).toContain("Stage: Planning");
    expect(line).toContain("When it starts running: June 2027");
  });
});

describe("his stage in words off the box's list (F1.173)", () => {
  test("gives way to core's reading", () => {
    const line = prefillLine(prefillForm(newProjectRecord(), [{ box: "stage", value: "planning" }, { box: "startDate", value: "June 2027" }], theirWords([{ role: "user", text: FIRST }])));
    expect(line).toContain("Stage: Planning");
    expect(line).toContain("When it starts running: June 2027");
  });
});

describe("F1.183: a place joined from her words", () => {
  it("counts \"Kisumu, Kenya\" from \"near Kisumu in Kenya\"", () => {
    expect(saidIt({ box: "placeWords", value: "Kisumu, Kenya" }, "It's a new borehole near Kisumu in Kenya")).toBe(true);
    expect(saidIt({ box: "placeWords", value: "near Kisumu, Kenya" }, "It's a new borehole near Kisumu in Kenya")).toBe(true);
  });
  it("still refuses a part she never said", () => {
    expect(saidIt({ box: "placeWords", value: "Kisumu, Kenya" }, "It's a new borehole near Kisumu")).toBe(false);
  });
});

describe("F1.185: a \"not\" in her sentence before does not deny the next", () => {
  it("reads \"Not treated. It's already running\" as not treated and running", () => {
    const r = prefillForm(newProjectRecord(), [], theirWords([{ role: "user", text: "Not treated. It's already running, near a made-up town." }]));
    expect(r.filled.map((f) => `${f.box}=${f.value}`)).toEqual(expect.arrayContaining(["treatment=none", "stage=running"]));
  });
  it("still takes a \"not\" in the same sentence", () => {
    const r = prefillForm(newProjectRecord(), [], theirWords([{ role: "user", text: "It is not running yet." }]));
    expect(r.filled.map((f) => f.box)).not.toContain("stage");
  });
});
