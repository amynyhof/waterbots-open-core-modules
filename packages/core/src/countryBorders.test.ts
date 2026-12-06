// countryAt: pins at well-known places. Every point here is made up; none is a real project.
import { describe, expect, test } from "vitest";
import { countryAt } from "./countryBorders";
import { COUNTRY_BORDERS } from "./countryBorders.data";

describe("countryAt: inside a country", () => {
  test.each([
    ["Kenya, near Nairobi", -1.29, 36.82, "KEN"],
    ["Tanzania, near Dodoma", -6.17, 35.74, "TZA"],
    ["Uganda, near Kampala", 0.35, 32.58, "UGA"],
    ["France, near Paris (the dataset has no ISO code for it, so the code is filled in)", 48.86, 2.35, "FRA"],
    ["Norway, near Oslo (same)", 59.91, 10.75, "NOR"],
    ["Kosovo, near Pristina (not an ISO code: the widely used XKX)", 42.66, 21.17, "XKX"],
    ["Brazil, inland", -10, -55, "BRA"],
    ["Australia, inland", -25, 134, "AUS"],
    ["Japan, near Tokyo", 35.68, 139.69, "JPN"],
    ["USA, Kansas", 38.5, -98, "USA"],
    ["Fiji, inland on Viti Levu", -17.8, 177.9, "FJI"],
    ["Antarctica", -80, 0, "ATA"],
  ])("%s", (_name, lat, lng, code) => {
    expect(countryAt(lat, lng)).toBe(code);
  });

  test("Lesotho is its own country inside South Africa's outline", () => {
    expect(countryAt(-29.6, 28.2)).toBe("LSO");
    expect(countryAt(-30.5, 25)).toBe("ZAF");
  });
});

describe("countryAt: near a border", () => {
  test("either side of the Kenya and Tanzania border", () => {
    expect(countryAt(-2.0, 37.3)).toBe("KEN");
    expect(countryAt(-4.0, 37.3)).toBe("TZA");
  });
  test("a few kilometres either side of the Kenya and Uganda border near Busia", () => {
    expect(countryAt(0.46, 34.2)).toBe("KEN");
    expect(countryAt(0.46, 33.85)).toBe("UGA");
  });
  test("a big lake belongs to the country polygons around it, not to the sea (Lake Victoria shore, Kenya side)", () => {
    expect(countryAt(-0.1, 34.75)).toBe("KEN");
  });
});

describe("countryAt: never guesses", () => {
  test.each([
    ["mid Atlantic", 0, -30],
    ["mid Pacific", 0, -150],
    ["Indian Ocean", -20, 80],
    ["off the Kenyan coast, in the sea", -4.5, 42],
    ["the North Pole", 90, 0],
  ])("open sea: %s", (_name, lat, lng) => {
    expect(countryAt(lat, lng)).toBeNull();
  });

  test.each([
    ["not a number", Number.NaN, 10],
    ["infinite", 10, Number.POSITIVE_INFINITY],
    ["latitude too high", 91, 10],
    ["latitude too low", -90.5, 10],
    ["longitude too high", 10, 180.5],
    ["longitude too low", 10, -181],
  ])("invalid numbers: %s", (_name, lat, lng) => {
    expect(countryAt(lat, lng)).toBeNull();
  });

  test("a value that is not a number at all", () => {
    expect(countryAt("1" as unknown as number, 36)).toBeNull();
    expect(countryAt(undefined as unknown as number, 36)).toBeNull();
  });

  test("the same point always gives the same answer", () => {
    expect(countryAt(-1.29, 36.82)).toBe(countryAt(-1.29, 36.82));
  });
});

describe("the data", () => {
  test("every entry starts with a 3-letter code", () => {
    for (const entry of COUNTRY_BORDERS) expect(entry.slice(0, 3)).toMatch(/^[A-Z]{3}$/);
  });
});
