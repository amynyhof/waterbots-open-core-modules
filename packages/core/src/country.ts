/**
 * THE COUNTRY, WORKED OUT FROM THE PIN (the maintainer, 5 Dec 2026). When the person pins the project on the partners agent's map, the
 * pin's own location says the country, from open country-border data (`countryBorders.ts`; its licence is in `countryBorders.LICENCE.md`).
 * Nobody is asked. With no pin, the carbon agent asks once, when he needs it (`facts.ts`). A country the person said stays theirs.
 */
import { countryAt } from "./countryBorders.js";
import { type ProjectRecord, type Source } from "./record.js";

/** The note a worked-out country carries, so a later pin may replace it and a person's own word never is. */
export const PIN_COUNTRY_NOTE = "worked out from the pin's location";

/** The country (ISO three-letter code) at the pin's location, or null: no pin, a pin with no location, or open sea. */
export function countryOfPin(record: Pick<ProjectRecord, "place">): string | null {
  const point = record.place.basin?.value.point;
  return point === undefined ? null : countryAt(point.lat, point.lng);
}

/**
 * Fills the country from the pin. A blank country is filled; a country this function worked out from an earlier pin is replaced when
 * the pin moved; a country the person gave stays. Returns a new record, with the revision up by one when the country changed.
 */
export function addPinCountry(record: ProjectRecord): ProjectRecord {
  const found = countryOfPin(record);
  const held = record.place.country;
  if (found === null || held?.value === found) return record;
  if (held !== undefined && held.source.note !== PIN_COUNTRY_NOTE) return record;
  const source: Source = { by: "site intake", note: PIN_COUNTRY_NOTE };
  const out = structuredClone(record);
  out.place.country = { value: found, source };
  out.revision = (record.revision ?? 0) + 1;
  return out;
}
