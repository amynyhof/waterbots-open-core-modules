// What violet brings to the console's rails, checked by core's own rules (the new look, rule 9; the second attack, finding 2).
import { describe, expect, it } from "vitest";
import { bringsProblems, gatherBrings, loadedFor } from "@waterbots/core/journey";
import { emptyRecord } from "@waterbots/core/record";
import { VIOLET_BRINGS } from "./brings.js";

describe("what violet brings", () => {
  it("is sound by core's rule, and is declared by its own agent", () => {
    expect(bringsProblems([VIOLET_BRINGS])).toEqual([]);
    expect(VIOLET_BRINGS.agent).toBe("violet");
  });
  it("matches its package: core's gatherBrings takes it under its own id and refuses it under another's", () => {
    expect(() => gatherBrings({ violet: VIOLET_BRINGS })).not.toThrow();
    const other = "calvin";
    expect(() => gatherBrings({ [other]: VIOLET_BRINGS })).toThrow(/says it is violet's/);
  });
  it("brings nothing to a project core has no facts for, unless it applies to every project", () => {
    const loaded = loadedFor(emptyRecord(), gatherBrings({ violet: VIOLET_BRINGS }));
    expect([...loaded.library, ...loaded.workspace].map((b) => b.id)).toEqual(VIOLET_BRINGS.brings.filter((b) => b.methods === undefined && b.pathways === undefined).map((b) => b.id));
  });
});
