// What Calvin brings to the console's rails (the new look of 3 Dec, rule 9): the things, and the phase each sits under. Core
// holds no list of its own; it reads this one, filtered by the project's methods (`loadedFor` in `@waterbots/core/journey`).
// Only real things are declared. A site gathers it with core's `gatherBrings` (which checks it matches this package) and passes the result to `railView`.
import type { AgentBrings } from "@waterbots/core/journey";

export const CALVIN_BRINGS: AgentBrings = {
  agent: "calvin",
  brings: [
    // His tool: the carbon calculator, on a project where one of the carbon methods applies.
    { id: "carbon-calculator", name: "Carbon credits calculator", kind: "tool", phase: "quantify", methods: ["carbon-v2.0", "carbon-v1.0", "carbon-transition"] },
    // His formal outputs, on the Library: shown only on a project on the carbon pathway.
    { id: "carbon-checklist", name: "Carbon checklist", kind: "output", phase: "quantify", pathways: ["carbon"] },
    { id: "carbon-report", name: "Carbon report", kind: "output", phase: "quantify", pathways: ["carbon"] },
  ],
};
