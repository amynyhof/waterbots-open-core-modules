// What calvin brings to the console's rails, checked by core's own rule (the new look, rule 9).
import { describe, expect, it } from "vitest";
import { bringsProblems, loadedFor } from "@waterbots/core/journey";
import { emptyRecord } from "@waterbots/core/record";
import { CALVIN_BRINGS } from "./brings.js";

describe("what calvin brings", () => {
  it("is sound by core's rule, and is declared by its own agent", () => {
    expect(bringsProblems([CALVIN_BRINGS])).toEqual([]);
    expect(CALVIN_BRINGS.agent).toBe("calvin");
  });
  it("brings nothing to a project core has no facts for, unless it applies to every project", () => {
    const loaded = loadedFor(emptyRecord(), [CALVIN_BRINGS]);
    expect([...loaded.library, ...loaded.workspace].map((b) => b.id)).toEqual(CALVIN_BRINGS.brings.filter((b) => b.methods === undefined && b.pathways === undefined).map((b) => b.id));
  });
});
