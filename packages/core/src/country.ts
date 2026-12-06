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

// ── A country the person names (the walk of 6 Dec, item 7: ruled yes by the maintainer) ──────────────────────────────

/** A country as a site lists it: its ISO three-letter code and its name. */
export interface CountryName {
  iso: string;
  name: string;
}

/** How a place's words are folded before they are matched: no accents, lower case, letters and numbers only. */
function foldPlaceWords(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * The code of the one country these words name, word for word, or null when they name none or more than one. A name inside a longer
 * name that also matched gives way to it ("Guinea" inside "Guinea-Bissau"). A city or a region is never a country here.
 */
export function countryIsoFor(words: string, countries: readonly CountryName[]): string | null {
  const text = ` ${foldPlaceWords(words)} `;
  if (text.trim() === "") return null;
  const hits: { iso: string; start: number; end: number }[] = [];
  for (const country of countries) {
    const name = foldPlaceWords(country.name);
    if (!name) continue;
    for (let at = text.indexOf(` ${name} `); at !== -1; at = text.indexOf(` ${name} `, at + 1)) hits.push({ iso: country.iso, start: at + 1, end: at + 1 + name.length });
  }
  const standing = hits.filter((h) => !hits.some((o) => o !== h && o.start <= h.start && o.end >= h.end && o.end - o.start > h.end - h.start));
  const found = new Set(standing.map((h) => h.iso));
  return found.size === 1 ? [...found][0]! : null;
}

/** A turn no visitor typed, such as "(The visitor opened Calvin's chat.)". */
const NOT_TYPED = /^\s*\(The visitor\b[^)]*\)\s*$/;

/**
 * The country an agent may fill from what it heard: the one country the agent named, when the person's OWN messages name that same one
 * country, exactly. Never from a city or a region, never from two countries, and never from the agent's own words. Null otherwise.
 */
export function countryFromWords(said: string, messages: readonly string[], countries: readonly CountryName[]): string | null {
  const iso = countryIsoFor(said, countries);
  if (iso === null) return null;
  return messages.filter((m) => !NOT_TYPED.test(m)).some((m) => countryIsoFor(m, countries) === iso) ? iso : null;
}

/** What the note of a country says once the person has chosen between their words and the pin. */
export const COUNTRY_SETTLED_NOTE = "confirmed against the pin";

/** The person's country and the pin's, when they differ and the person has not yet said which is right. */
export function countryClash(record: Pick<ProjectRecord, "place">): { said: string; pin: string } | null {
  const held = record.place.country;
  const pin = countryOfPin(record);
  if (held === undefined || pin === null || held.source.by !== "person" || held.value === pin || held.source.note.includes(COUNTRY_SETTLED_NOTE)) return null;
  return { said: held.value, pin };
}

/** The fact an agent is told when they differ: ask which is right, once, and change nothing until the person says. Null when they agree. */
export function countryClashLine(record: Pick<ProjectRecord, "place">, nameOf: (iso: string) => string = (iso) => iso): string | null {
  const c = countryClash(record);
  return c === null ? null : `The person said the country is ${nameOf(c.said)}, and the pin they placed is in ${nameOf(c.pin)}. Ask them once, in plain words, which is right, and change nothing until they say.`;
}

/** The person says which is right: their own words ("said"), or the pin ("pin"). A new record. Either way the person is the source. */
export function settleCountry(record: ProjectRecord, which: "said" | "pin"): ProjectRecord {
  const c = countryClash(record);
  if (c === null) return record;
  const out = structuredClone(record);
  out.place.country = { value: which === "pin" ? c.pin : c.said, source: { by: "person", note: `${which === "pin" ? "the pin was right" : "their words were right"}; ${COUNTRY_SETTLED_NOTE}` } };
  out.revision = (record.revision ?? 0) + 1;
  return out;
}

/** A copy of the record without a country that was only worked out from the pin, so a country the person names takes its place. */
export function withoutPinCountry(record: ProjectRecord): ProjectRecord {
  if (record.place.country?.source.note !== PIN_COUNTRY_NOTE) return record;
  const out = structuredClone(record);
  delete out.place.country;
  return out;
}
