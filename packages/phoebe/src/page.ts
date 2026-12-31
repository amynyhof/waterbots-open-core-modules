/**
 * HER PAGE'S WORDS AND WHICH CRITERIA SHOW (the maintainer's ruling, 31 Dec 2026). The intro is her wording, word for word.
 * The criteria appear as Phoebe reaches them: every row she has worked, then the next one; the rest wait behind one button.
 */
export const PHOEBE_PAGE_WORDS = {
  intro:
    "Phoebe assesses your project against the eligibility criteria for different funding pathways, identifying gaps and opportunities to strengthen your project's fit. This early screening helps you understand which pathways may be viable before investing more time and resources, but it is not an official eligibility decision.",
  more: (n: number) => `Show the other ${n} ${n === 1 ? "criterion" : "criteria"}`,
  fewer: "Show fewer",
  readMore: "Read more: guidance beyond the eligibility criteria",
} as const;

/** The rows to show: each worked row, then the first one not yet checked. Order is kept. */
export function visibleRows<T>(rows: readonly T[], stateOf: (row: T) => string): T[] {
  const firstOpen = rows.findIndex((row) => stateOf(row) === "unchecked");
  return rows.filter((row, i) => stateOf(row) !== "unchecked" || i === firstOpen);
}
