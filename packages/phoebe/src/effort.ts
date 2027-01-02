/**
 * HOW HARD SHE THINKS ON A TURN (F1.103, the maintainer's yes of 24 Dec 2026). Her replies took 9 to 20 seconds on the live free site.
 * She keeps her model; an easy turn takes less thinking, and the real checking keeps it all. Her config says both efforts
 * (`effort`, `quick_effort`; a test keeps these the same), so both sites read one setting from here and never keep their own.
 */
export const PHOEBE_EFFORT = { full: "medium", quick: "low" } as const;

export type PhoebeEffort = (typeof PHOEBE_EFFORT)[keyof typeof PHOEBE_EFFORT];

/** The turn, as the site knows it: her first open this visit, her check waiting on the record, or a pick from her own chips (core's `picked`). */
export interface PhoebeTurnKind {
  opened?: boolean;
  waits?: boolean;
  picked?: boolean;
}

/** The effort for this turn: quick on an easy turn, full otherwise. */
export function phoebeEffort(turn: PhoebeTurnKind): PhoebeEffort {
  return turn.opened === true || turn.waits === true || turn.picked === true ? PHOEBE_EFFORT.quick : PHOEBE_EFFORT.full;
}
