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

/** A point this near (in kilometres) to the edge of a different country's land is too near a border to say which side it is on. */
export const BORDER_MARGIN_KM = 10;

/** A pin that lands in different countries when moved by this many degrees (about 5 km) north, south, east or west is on a border. */
export const BORDER_JITTER_DEGREES = 0.05;

const KM_PER_DEGREE = 111.2;

/** The distance in kilometres from a point to the line between two points, on a flat map scaled for the latitude. Close enough for a few kilometres. */
function segmentKm(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const k = Math.cos((py * Math.PI) / 180);
  const dx = (bx - ax) * k;
  const dy = by - ay;
  const ex = (px - ax) * k;
  const ey = py - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, (ex * dx + ey * dy) / len2));
  return Math.hypot(ex - t * dx, ey - t * dy) * KM_PER_DEGREE;
}

/** True when the edge of any polygon of a different country, or any polygon of a different country the point is inside, is within the margin. */
function nearOtherCountry(lat: number, lng: number, code: string): boolean {
  const dLat = BORDER_MARGIN_KM / KM_PER_DEGREE;
  const dLng = dLat / Math.max(0.05, Math.cos((lat * Math.PI) / 180));
  for (const polygon of load()) {
    if (polygon.code === code) continue;
    if (lng < polygon.minX - dLng || lng > polygon.maxX + dLng || lat < polygon.minY - dLat || lat > polygon.maxY + dLat) continue;
    for (const ring of polygon.rings) {
      const { xs, ys } = ring;
      for (let i = 0, j = xs.length - 1; i < xs.length; j = i, i += 1) {
        if (segmentKm(lng, lat, xs[j] as number, ys[j] as number, xs[i] as number, ys[i] as number) < BORDER_MARGIN_KM) return true;
      }
    }
  }
  return false;
}

/** The one country whose land polygon contains the point, with no safety margin. Null for open sea, bad numbers and a point in two countries at once. */
function containing(lat: number, lng: number): string | null {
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

/**
 * The ISO 3166-1 alpha-3 code of the one country whose land polygon contains the point, else null. It never guesses and it never
 * settles a border: the answer is null for open sea, for numbers that are not a real latitude and longitude, for a point in two
 * countries' polygons at once, for a point within `BORDER_MARGIN_KM` of the edge of a different country's land, and for a point that lands
 * in a different country when it is moved `BORDER_JITTER_DEGREES` north, south, east or west. A blank country is then asked, once, by the
 * carbon agent. The data is 1:50m (`countryBorders.LICENCE.md`), so a border is only known to a few kilometres.
 */
export function countryAt(lat: number, lng: number): string | null {
  const code = containing(lat, lng);
  if (code === null) return null;
  for (const [a, b] of [[BORDER_JITTER_DEGREES, 0], [-BORDER_JITTER_DEGREES, 0], [0, BORDER_JITTER_DEGREES], [0, -BORDER_JITTER_DEGREES]] as const) {
    const other = containing(lat + a, lng + b);
    if (other !== null && other !== code) return null;
  }
  return nearOtherCountry(lat, lng, code) ? null : code;
}
