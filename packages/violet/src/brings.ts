// What Violet brings to the console's rails (the new look of 3 Dec, rule 9): the things, and the phase each sits under. Core
// holds no list of its own; it reads this one, filtered by the project's methods (`loadedFor` in `@waterbots/core/journey`).
// Only real things are declared. A site passes this to core's `railView` as one of `options.brings`.
import type { AgentBrings } from "@waterbots/core/journey";

export const VIOLET_BRINGS: AgentBrings = {
  agent: "violet",
  brings: [
    // Her tool: the D-3 calculator. It shows on a project where the D-3 method applies.
    { id: "water-benefits-calculator", name: "Volumetric water benefits calculator", kind: "tool", phase: "quantify", methods: ["vwba-d3"] },
  ],
};
