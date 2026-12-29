/**
 * THE MAINTAINER'S WALK OF 29 DEC 2026 (sprint 1, walk line 2): a count with no unit is not an answer yet (F1.156); her words for the
 * treatment question (F1.157); no "You" or "From a chat" beside a box (F1.158, tested in secondHalf).
 */
import { describe, expect, test } from "vitest";

import { newProjectRecord, type ProjectRecord } from "./record.js";
import { recordRows, writeRecordRow, type RowChange } from "./recordRows.js";
import { formReactionAsks } from "./teamLead.js";
import { agentMap } from "./agentMap.js";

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
