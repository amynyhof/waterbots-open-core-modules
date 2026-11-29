/**
 * THE ACCURACY LINE'S FIGURE (shared console page, family 4, rule 50). Each entry is one dated result of the real-filing
 * check for one exact calculator version: how close the calculator came to the real filings. The private side runs the
 * check, and the coach supplies its figure. No figure here is ever written from memory, and no entry names a filing or a
 * project.
 *
 * THE LIST IS EMPTY FOR NOW (the maintainer, 29 Nov 2026): the coach supplies the figure from the latest real-filing
 * check. While no entry matches a report's versions, the report shows no accuracy line, and says nothing in its place.
 */
import type { AgentId } from "./record.js";

/** One real-filing check: a calculator, its exact version, the day of the check, and how close it came. */
export interface AccuracyCheck {
  /** The calculator agent: "calvin" or "violet". */
  agent: AgentId;
  /** The exact package version the check ran on, such as "0.11.0". */
  version: string;
  /** The day of the check, as YYYY-MM-DD. */
  checkedOn: string;
  /** How close it came, in the check's own words, such as "1%". */
  within: string;
}

/** The dated results core holds. Each is added only from the latest real-filing check. */
export const ACCURACY_CHECKS: readonly AccuracyCheck[] = [];

/** What each calculator counts, as the line says it. */
const WHAT: Partial<Record<AgentId, string>> = { calvin: "carbon", violet: "water" };

/**
 * The latest check for this exact version, made on or before the report's day, or null when there is none. A check made
 * after the report's day is not "as of this report's date".
 */
export function latestCheck(agent: AgentId, version: string, reportDay: string, checks: readonly AccuracyCheck[] = ACCURACY_CHECKS): AccuracyCheck | null {
  const found = checks.filter((c) => c.agent === agent && c.version === version && c.checkedOn <= reportDay);
  found.sort((a, b) => (a.checkedOn < b.checkedOn ? 1 : a.checkedOn > b.checkedOn ? -1 : 0));
  return found[0] ?? null;
}

/**
 * The accuracy line for one calculator, or null when core holds no result for its version. The words are rule 50's.
 */
export function accuracyLine(agent: AgentId, version: string, reportDay: string, checks: readonly AccuracyCheck[] = ACCURACY_CHECKS): string | null {
  const check = latestCheck(agent, version, reportDay, checks);
  const what = WHAT[agent];
  if (check === null || what === undefined) return null;
  return `As of this report's date, using the agent versions listed above, the ${what} calculator matched the real filings to within ${check.within}.`;
}
