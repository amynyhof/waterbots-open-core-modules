/**
 * THE REPORT'S DAYS, kept out of the report's page module (the walk of 24 Dec, paid F1.7). The page module is marked for the browser
 * ("use client"), and the Library's entry for a crossed screening is worked out on the server, so a server call into it failed and the
 * screening report was never kept. These two are plain functions and run anywhere.
 */

/** The day, as the masthead prints it: "29 November 2026". */
export function preparedDay(when: Date | string, timeZone?: string): string {
  const day = typeof when === "string" ? new Date(when.length === 10 ? `${when}T12:00:00Z` : when) : when;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", ...(timeZone !== undefined ? { timeZone } : {}) }).format(day);
}

/** The day as YYYY-MM-DD, for the accuracy line's "as of this report's date". */
export function isoDay(when: Date | string, timeZone?: string): string {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}$/.test(when)) return when;
  const day = typeof when === "string" ? new Date(when) : when;
  const parts = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", ...(timeZone !== undefined ? { timeZone } : {}) }).formatToParts(day);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

