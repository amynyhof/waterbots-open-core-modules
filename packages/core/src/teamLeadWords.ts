/** THE TEAM LEAD'S WORDS FOR THE WAY BACK TO HIM AND HIS SHORT LINES (the walk of 15 Dec, findings 6, 7 and 7b). The calls are in `teamLead.ts`. */
import { KIND_ASKS } from "./projectKinds.js";
import type { RecordRowKey } from "./recordRows.js";

/**
 * THE NEXT BOX, ASKED AS A FULL QUESTION (the maintainer's evening walk of 25 Dec, F1.128: "Next, the water source." taught nothing). Each
 * says what is wanted and, where it helps, the choices and why it matters, in simple, full sentences. A row with no line here is asked from
 * core's own question about its fact (`KIND_ASKS`), or by its label.
 */
const NEXT_ASKS: Partial<Record<RecordRowKey, string>> = {
  name: "Next, what is the project called? Any name you use for it is fine.",
  does: "Next, could you tell me in a sentence what the project does, for whom and where?",
  population: "Next, about how many people will the project serve? You can give it as people or as households.",
  stage: "Next, where is the project now: still being planned, being built, or already running?",
  startDate: "Next, when did the project start running, or when do you expect it to? A month and a year is enough.",
  country: "Next, which country is the project in?",
  waterSource: "Next, where will the project's water come from? It can be a new source, a source brought back after it stopped working, or a source people already use. This tells us how the project is counted.",
  treatment: "Next, does the project treat the water, and if it does, where: in the community, in people's homes, or at a school, clinic or other building? This also tells us how the project is counted.",
  homeUse: "Next, will people use this water at home, for drinking, cooking or other household needs? This decides which funding paths can count it.",
  householdSize: "Next, about how many people live in one household there? It turns the households into a count of people.",
  pumpPower: "Next, how is the water moved: by hand, by gravity, by solar power, by a diesel pump or from the grid?",
  placeWords: "Next, where exactly is the project, in your own words: a town, a district or a region?",
};
const sentence = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

const lower = (s: string): string => (s.length > 1 && s[1] === s[1]!.toLowerCase() ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const list = (xs: readonly string[]): string => (xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** The words of this part. Core's, so both sites say them the same way. */
export const TEAM_LEAD_WORDS = {
  /** The free bar's link: the same word as the paid bar's first tab. */
  dispatches: "Dispatches",
  pickUp: "Pick up where I left off",
  /** Under his first message on a new project (the maintainer's walk of 18 Dec, F1.82): the record form opens, and he asks its first box. */
  getStarted: "Get started",
  /** The box he asked about is filled, and the next blank he needs. */
  gotIt: (label: string) => `Thanks, ${lower(label)} is in.`,
  next: (key: RecordRowKey, label: string): string => {
    const own = NEXT_ASKS[key];
    if (own !== undefined) return own;
    const ask = (KIND_ASKS as Partial<Record<string, { about: string; why: string }>>)[key];
    return ask !== undefined ? `Next, could you tell me ${ask.about}? ${sentence(ask.why)}.` : `Next, could you tell me ${lower(label)}?`;
  },
  /** A count typed with no unit yet (the maintainer's walk of 29 Dec, F1.156): he waits for it before he moves on. */
  whichUnit: (served: number) => `Is ${served.toLocaleString("en-US")} a number of people, or of households?`,
  /** Once a colleague's step is ready, the one next step stays that step (the maintainer's ruling of 24 Dec, F1.102). */
  stillReady: (name: string) => `${name} is ready whenever you are.`,
  /** New boxes, and why. */
  newBoxes: (labels: readonly string[], agent: string) => `${labels.length === 1 ? "A new box appeared" : "New boxes appeared"} from that answer: ${list(labels.map(lower))}. ${agent} needs ${labels.length === 1 ? "it" : "them"} to check the project.`,
} as const;
