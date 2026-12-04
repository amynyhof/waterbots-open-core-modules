// What phoebe brings to the console's rails, checked by core's own rules (the new look, rule 9; the second attack, finding 2).
import { describe, expect, it } from "vitest";
import { bringsProblems, gatherBrings, loadedFor } from "@waterbots/core/journey";
import { emptyRecord } from "@waterbots/core/record";
import { PHOEBE_BRINGS } from "./brings.js";

describe("what phoebe brings", () => {
  it("is sound by core's rule, and is declared by its own agent", () => {
    expect(bringsProblems([PHOEBE_BRINGS])).toEqual([]);
    expect(PHOEBE_BRINGS.agent).toBe("phoebe");
  });
  it("matches its package: core's gatherBrings takes it under its own id and refuses it under another's", () => {
    expect(() => gatherBrings({ phoebe: PHOEBE_BRINGS })).not.toThrow();
    const other = "violet";
    expect(() => gatherBrings({ [other]: PHOEBE_BRINGS })).toThrow(/says it is phoebe's/);
  });
  it("brings nothing to a project core has no facts for, unless it applies to every project", () => {
    const loaded = loadedFor(emptyRecord(), gatherBrings({ phoebe: PHOEBE_BRINGS }));
    expect([...loaded.library, ...loaded.workspace].map((b) => b.id)).toEqual(PHOEBE_BRINGS.brings.filter((b) => b.methods === undefined && b.pathways === undefined).map((b) => b.id));
  });
});
