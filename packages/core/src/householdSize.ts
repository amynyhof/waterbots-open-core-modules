/**
 * PEOPLE IN EACH HOUSEHOLD: A METHOD VALUE WITH A COUNTRY DEFAULT (the maintainer's ruling of 15 Dec, finding 10; the households count of
 * finding 24). It is never asked, and never counted as a blank. The default is the UN 2022 national average for the project's country, from
 * the one table core and both calculators read (`@waterbots/data`, through `householdSize.data.ts`). A project's own figure, typed on the record, always wins. A country
 * the table does not have has no default: nothing is guessed in its place, and a figure that needs one waits for the project's own.
 *
 * WHICH SITE SHOWS WHAT is core's, from the place (`householdSizeRow`): the free site never shows the row and uses the default; the paid site
 * shows the default, labelled "default" with its source, and the person may type their own over it.
 */
import { HOUSEHOLD_SIZE_DATA } from "./householdSize.data.js";
import type { ProjectRecord } from "./record.js";

/** One country's row, as the table holds it. */
export interface HouseholdSizeRow {
  name: string;
  peoplePerHousehold: number;
  source: string;
  reference_year: number;
}

const ROWS = HOUSEHOLD_SIZE_DATA.countries as unknown as Record<string, HouseholdSizeRow>;

/** The table's own source, in words, for the "default" label. */
export const HOUSEHOLD_SIZE_SOURCE = "UN 2022 national average household size";

/** A household size in force, and where it comes from. */
export interface HouseholdSize {
  value: number;
  /** "project": typed on the record. "default": the country's row in the UN table. */
  from: "project" | "default";
  /** The source in words: "UN 2022 national average household size (Kenya)", or "the project's own figure". */
  source: string;
}

/** The country's default, or null when the table has no row for it. Never a stand-in. */
export function householdSizeDefault(iso: string | undefined): HouseholdSize | null {
  if (iso === undefined) return null;
  const row = ROWS[iso.toUpperCase()];
  return row === undefined ? null : { value: row.peoplePerHousehold, from: "default", source: `${HOUSEHOLD_SIZE_SOURCE} (${row.name})` };
}

/** The household size in force for a record: the project's own, else the country's default, else null. */
export function householdSizeFor(record: Pick<ProjectRecord, "facts" | "place">): HouseholdSize | null {
  const own = record.facts.population?.value.householdSize;
  if (own !== undefined && own > 0) return { value: own, from: "project", source: "the project's own figure" };
  return householdSizeDefault(record.place.country?.value);
}

/** The line an agent reads when a count is in households and the project has no figure of its own: a fact to use, never a question to ask. */
export function householdDefaultLine(d: HouseholdSize): string {
  return `People per household: ${d.value}, the default for the country (${d.source}). It turns the households into people; never ask for it, and say it is a default if you mention it.`;
}

/** Every country the table has, by its ISO code. A calculator lists these. */
export function householdSizeCountries(): Readonly<Record<string, HouseholdSizeRow>> {
  return ROWS;
}

/**
 * HOW THE ROW SHOWS, FROM THE PLACE: on the free site never ("hidden"); on the paid site always beside a count in households, with the
 * default in it and the word "default" ("default"), or the project's own figure ("own"). A paid record with no default for its country shows
 * an empty box the person may fill ("empty"); it still never counts as a blank.
 */
export function householdSizeRow(record: Pick<ProjectRecord, "facts" | "place">, place: "free-site" | "paid-site"): "hidden" | "default" | "own" | "empty" {
  if (place === "free-site" || record.facts.population?.value.mode !== "households") return "hidden";
  const now = householdSizeFor(record);
  return now === null ? "empty" : now.from === "project" ? "own" : "default";
}
