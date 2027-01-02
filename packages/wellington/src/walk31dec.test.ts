// The builder's walk of 31 Dec 2026 (F1.182). Made-up project words only.
import { describe, expect, test } from "vitest";
import { addGivenFacts, newProjectRecord } from "@waterbots/core/record";
import { wellingtonBlocks } from "./turn.js";

const record = addGivenFacts(newProjectRecord(), "wellington", { name: "A made-up project", does: "A made-up supply for the tests here" } as never).record;
const visit = (messages: string[]) => wellingtonBlocks({ place: "free-site", record, messages }).find((b) => b.includes("What this visit already holds")) ?? "";

describe("the record he sees takes core's readings of her newest words (F1.182)", () => {
  test("a stage she just gave is not listed as still blank", () => {
    const before = visit(["It's a made-up borehole."]);
    const after = visit(["It's a made-up borehole.", "We are still planning it, near a made-up town."]);
    expect(before).toMatch(/still blank:[^\n]*[Ss]tage/);
    expect(after).not.toMatch(/still blank:[^\n]*[Ss]tage/);
  });
});
