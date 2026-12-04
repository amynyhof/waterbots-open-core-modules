// What Phoebe brings to the console's rails (the new look of 3 Dec, rule 9): the things, and the phase each sits under. Core
// holds no list of its own; it reads this one, filtered by the project's methods (`loadedFor` in `@waterbots/core/journey`).
// Only real things are declared. A site passes this to core's `railView` as one of `options.brings`.
import type { AgentBrings } from "@waterbots/core/journey";

export const PHOEBE_BRINGS: AgentBrings = {
  agent: "phoebe",
  brings: [
    // Her tool: the eligibility worksheet. It shows on every project, and its count of criteria met sits on its own card.
    { id: "eligibility-check", name: "Eligibility check", kind: "tool", phase: "eligibility" },
  ],
};
