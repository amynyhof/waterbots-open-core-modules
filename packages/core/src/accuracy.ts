/**
 * THE ACCURACY LINE'S FIGURE (shared console page, family 4, rule 50; the maintainer's ruling of 29 Nov 2026). Each
 * entry is one dated result of the real-filing check for one exact version of a calculator's ENGINE, the math, not of
 * the agent's package: a package can change its words or its screens and keep the same math. The private side runs
 * the check, and the coach supplies its figure. No figure here is ever written from memory, and no entry names a
 * filing or a project. The largest gap is never recorded or shown: only how many filings, and the average gap.
 *
 * A report shows the line only for an engine version that has a result made on or before the report's day; for any
 * other it leaves the line out, and says nothing in its place.
 */
import type { AgentId } from "./record.js";

/** One real-filing check: a calculator's engine, its exact version, the day of the check, and how close it came. */
export interface AccuracyCheck {
  /** The calculator agent whose engine was checked: "calvin" or "violet". */
  agent: AgentId;
  /** The exact version of the engine the check ran on, such as "0.19.0" (Calvin's `GS4GG_CALCULATOR_VERSION`). */
  engineVersion: string;
  /** The day of the check, as YYYY-MM-DD. */
  checkedOn: string;
  /** How many real filings the check compared. */
  filings: number;
  /** The average gap, in the check's own words, such as "0.003%". */
  averageGap: string;
}

/**
 * The dated results core holds. Each is added only from the latest real-filing check.
 *
 * - 29 Nov 2026: Session A's real-filing check, on `@waterbots/calvin` 0.10.2 and core 0.6.3, whose carbon engine is
 *   0.19.0. Calvin 0.11.0 runs the same engine: no file of its math changed.
 */
export const ACCURACY_CHECKS: readonly AccuracyCheck[] = [
  { agent: "calvin", engineVersion: "0.19.0", checkedOn: "2026-11-29", filings: 5, averageGap: "0.003%" },
];

/** What each calculator counts, as the line says it. */
const WHAT: Partial<Record<AgentId, string>> = { calvin: "carbon", violet: "volumetric water benefits" };

/**
 * The latest check for this exact engine version, made on or before the report's day, or null when there is none. A
 * check made after the report's day is not "as of this report's date".
 */
export function latestCheck(agent: AgentId, engineVersion: string, reportDay: string, checks: readonly AccuracyCheck[] = ACCURACY_CHECKS): AccuracyCheck | null {
  const found = checks.filter((c) => c.agent === agent && c.engineVersion === engineVersion && c.checkedOn <= reportDay);
  found.sort((a, b) => (a.checkedOn < b.checkedOn ? 1 : a.checkedOn > b.checkedOn ? -1 : 0));
  return found[0] ?? null;
}

/** The accuracy line for one calculator's engine, in the maintainer's words of 29 Nov, or null when core holds no result. */
export function accuracyLine(agent: AgentId, engineVersion: string, reportDay: string, checks: readonly AccuracyCheck[] = ACCURACY_CHECKS): string | null {
  const check = latestCheck(agent, engineVersion, reportDay, checks);
  const what = WHAT[agent];
  if (check === null || what === undefined) return null;
  const filings = `${check.filings} real ${check.filings === 1 ? "filing" : "filings"}`;
  return `As of this report's date, using the agent versions listed above, the ${what} calculator matched ${filings} to within ${check.averageGap} on average.`;
}
