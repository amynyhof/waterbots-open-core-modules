/** THE TEAM LEAD'S WORDS FOR THE WAY BACK TO HIM AND HIS SHORT LINES (the walk of 15 Dec, findings 6, 7 and 7b). The calls are in `teamLead.ts`. */

const lower = (s: string): string => (s.length > 1 && s[1] === s[1]!.toLowerCase() ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const list = (xs: readonly string[]): string => (xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** The words of this part. Core's, so both sites say them the same way. */
export const TEAM_LEAD_WORDS = {
  /** The free bar's link: the same word as the paid bar's first tab. */
  dispatches: "Dispatches",
  pickUp: "Pick up where I left off",
  /** His opening at the top of the next agent's panel: the second of his two short hand-off messages (finding 20). */
  opening: (step: string | null, agent: string) => (step === null ? `Over to ${agent}.` : `${step}, with ${agent}.`),
  /** The box he asked about is filled, and the next blank he needs. */
  gotIt: (label: string) => `Thanks, ${lower(label)} is in.`,
  next: (label: string) => `Next, ${lower(label)}.`,
  /** New boxes, and why. */
  newBoxes: (labels: readonly string[], agent: string) => `${labels.length === 1 ? "A new box appeared" : "New boxes appeared"} from that answer: ${list(labels.map(lower))}. ${agent} needs ${labels.length === 1 ? "it" : "them"} to check the project.`,
} as const;
