// Which country's land is this point on? Pure, synchronous, no network. It never guesses: no nearest-country fallback.
// Data: countryBorders.data.ts (Natural Earth, public domain). How near a border it can be wrong: countryBorders.LICENCE.md.
import { COUNTRY_BORDERS, COUNTRY_BORDERS_SCALE } from "./countryBorders.data";

interface Ring {
  readonly xs: Float64Array;
  readonly ys: Float64Array;
}

interface Polygon {
  readonly code: string;
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly rings: readonly Ring[]; // the outer ring first, then holes
}

const DIGITS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

function decodeRing(text: string): Ring {
  const xs: number[] = [];
  const ys: number[] = [];
  let value = 0;
  let factor = 1;
  let index = 0; // even numbers are x steps, odd are y steps
  let x = 0;
  let y = 0;
  for (let i = 0; i < text.length; i += 1) {
    const d = DIGITS.indexOf(text.charAt(i));
    value += (d & 31) * factor;
    if (d >= 32) {
      factor *= 32;
      continue;
    }
    const step = value % 2 === 0 ? value / 2 : -(value + 1) / 2;
    value = 0;
    factor = 1;
    if (index % 2 === 0) x += step;
    else {
      y += step;
      xs.push(x / COUNTRY_BORDERS_SCALE);
      ys.push(y / COUNTRY_BORDERS_SCALE);
    }
    index += 1;
  }
  return { xs: Float64Array.from(xs), ys: Float64Array.from(ys) };
}

let polygons: Polygon[] | null = null;

function load(): Polygon[] {
  if (polygons) return polygons;
  const out: Polygon[] = [];
  for (const country of COUNTRY_BORDERS) {
    const code = country.slice(0, 3);
    for (const polygonText of country.slice(3).split("*")) {
      const rings = polygonText.split(".").map(decodeRing);
      const outer = rings[0];
      if (!outer || outer.xs.length < 3) continue;
      out.push({
        code,
        minX: Math.min(...outer.xs),
        maxX: Math.max(...outer.xs),
        minY: Math.min(...outer.ys),
        maxY: Math.max(...outer.ys),
        rings,
      });
    }
  }
  polygons = out;
  return out;
}

// Even-odd ray test.
function inRing(ring: Ring, x: number, y: number): boolean {
  const { xs, ys } = ring;
  let inside = false;
  for (let i = 0, j = xs.length - 1; i < xs.length; j = i, i += 1) {
    const xi = xs[i] as number;
    const yi = ys[i] as number;
    const xj = xs[j] as number;
    const yj = ys[j] as number;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/**
 * The ISO 3166-1 alpha-3 code of the one country whose land polygon contains the point, else null.
 * Null for open sea, for numbers that are not a real latitude and longitude, and for a point that falls
 * in two countries' polygons at once (right on a shared border). Where the dataset has no ISO code the
 * code is the dataset's own (see countryBorders.LICENCE.md).
 */
export function countryAt(lat: number, lng: number): string | null {
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  let found: string | null = null;
  for (const polygon of load()) {
    if (lng < polygon.minX || lng > polygon.maxX || lat < polygon.minY || lat > polygon.maxY) continue;
    const [outer, ...holes] = polygon.rings as [Ring, ...Ring[]];
    if (!inRing(outer, lng, lat) || holes.some((hole) => inRing(hole, lng, lat))) continue;
    if (found !== null && found !== polygon.code) return null;
    found = polygon.code;
  }
  return found;
}
