/** THE TEAM LEAD'S WORDS FOR THE WAY BACK TO HIM AND HIS SHORT LINES (the walk of 15 Dec, findings 6, 7 and 7b). The calls are in `teamLead.ts`. */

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
  next: (label: string) => `Next, ${lower(label)}.`,
  /** Once a colleague's step is ready, the one next step stays that step (the maintainer's ruling of 24 Dec, F1.102). */
  stillReady: (name: string) => `${name} is ready whenever you are.`,
  /** The record saved and closed before he has what the next step needs (the maintainer's ruling and words of 24 Dec, F1.111). */
  savedForLater: "OK, we'll save here. Let me know when you're ready to pick back up.",
  /** New boxes, and why. */
  newBoxes: (labels: readonly string[], agent: string) => `${labels.length === 1 ? "A new box appeared" : "New boxes appeared"} from that answer: ${list(labels.map(lower))}. ${agent} needs ${labels.length === 1 ? "it" : "them"} to check the project.`,
} as const;
