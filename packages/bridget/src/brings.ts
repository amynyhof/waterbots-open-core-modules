// What Bridget brings to the console's rails (the new look, rule 9; the maintainer, 4 Dec: the data rights check was finished on
// 26 Nov, and her map is a tool under Partners). Core holds no list of its own; it reads this one. Only real things are declared.
// The map SCREEN and its data files are not in this package: the site draws its own screen when the person chooses this tool.
// A site gathers it with core's `gatherBrings` and passes the result to `railView`.
import type { AgentBrings } from "@waterbots/core/journey";

export const BRIDGET_BRINGS: AgentBrings = {
  agent: "bridget",
  brings: [
    // Her tool: the map and basin. It shows on every project, so a project can always be placed on the map.
    { id: "basin-map", name: "Map and basin", kind: "tool", phase: "partners" },
  ],
};
