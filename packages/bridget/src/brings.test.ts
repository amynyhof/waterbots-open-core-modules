// What bridget brings to the console's rails, checked by core's own rules (the new look, rule 9; the third round, item 6).
import { describe, expect, it } from "vitest";
import { bringsProblems, gatherBrings, loadedFor, railView } from "@waterbots/core/journey";
import { emptyRecord } from "@waterbots/core/record";
import { BRIDGET_BRINGS } from "./brings.js";

describe("what bridget brings", () => {
  it("is sound by core's rule, and is declared by its own agent", () => {
    expect(bringsProblems([BRIDGET_BRINGS])).toEqual([]);
    expect(BRIDGET_BRINGS.agent).toBe("bridget");
  });
  it("matches its package: core's gatherBrings takes it under its own id and refuses it under another's", () => {
    expect(() => gatherBrings({ bridget: BRIDGET_BRINGS })).not.toThrow();
    const other = "violet";
    expect(() => gatherBrings({ [other]: BRIDGET_BRINGS })).toThrow(/says it is bridget's/);
  });
  it("is the map, one tool under Partners, for every project", () => {
    expect(BRIDGET_BRINGS.brings).toEqual([{ id: "basin-map", name: "Map and basin", kind: "tool", phase: "partners" }]);
    const loaded = loadedFor(emptyRecord(), gatherBrings({ bridget: BRIDGET_BRINGS }));
    expect(loaded.workspace.map((b) => b.id)).toEqual(["basin-map"]);
  });
  it("shows in the rail under Partners, on the paid site, and Partners is no longer empty", () => {
    const partners = railView(emptyRecord(), "partners", { brings: gatherBrings({ bridget: BRIDGET_BRINGS }) }).rail.find((p) => p.id === "partners")!;
    expect(partners.listed.items.map((i) => [i.id, i.shelf])).toEqual([["basin-map", "workspace"]]);
    expect(partners.listed.notOpenYet).toBe(false);
  });
});
