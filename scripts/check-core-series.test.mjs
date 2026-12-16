// Calvin and Violet accept any core in the same series, so one agent can be released without the others (agreed by the
// maintainer on 2026-11-23). Calvin, Violet, Phoebe and Bridget need the parts a later core added (0.6.4: the one
// report, the chips, the open tab; 0.6.5: the short forms; 0.6.6, Violet only: the water section's name in the one
// report), so their pin says the lowest core they need, still within the series (the coach, 29 Nov 2026): "~0.6.5"
// takes 0.6.5 and every later 0.6, and nothing older or newer. Core 0.7.0 (the console's second pass) moved all five to
// the 0.7 series (the maintainer, 3 Dec 2026): Phoebe needs its journey part, and the rest move with it. Core 0.8.0 (one
// record, the whole journey, 5 Dec 2026) moved all five to the 0.8 series: it removes the region and changes who asks for each fact.
// Core 0.9.0 (one console, round 1, 12 Dec 2026) moved all five to the 0.9 series: it removes names (the rail's `laterNote`,
// `countryFromWords`) and the record form now writes the facts. Core 0.10.0 (one console, round 3, 14 Dec 2026) moved all five to the 0.10
// series: a record row may now be one of eight more (`RecordRowKey`), and `rowOf` names the rows for the basin, the type and the household size.
// Core 0.11.0 (the fix batch after the walk of 15 Dec, 16 Dec 2026) moved all five to the 0.11 series: each agent's turn takes the
// part's state (`partState`), and the seal carries the finished parts.
// Wellington keeps the plain series. The series is read from core's own version, so nobody edits this file when core's minor number
// moves (the coach, 16 Dec 2026): the four with a lowest core take "~a.b.0" of core's series, unless NEEDS names a later core in that series.
// Run by `npm test`. It reads the real files.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const pkg = (name) => JSON.parse(readFileSync(fileURLToPath(new URL(`../packages/${name}/package.json`, import.meta.url)), "utf8"));
const core = pkg("core").version;
const [major, minor] = core.split(".");

/** The agents whose pin names the lowest core they need ("~a.b.c"). The rest take any core in the series ("a.b.x"). */
const TILDE = ["calvin", "violet", "phoebe", "bridget"];
/** A later core an agent needs within a series, as "a.b.c". Counts only while it is in core's own series; empty when none. */
const NEEDS = {};
const inSeries = (v) => v !== undefined && v.startsWith(`${major}.${minor}.`);
/** The lowest core each agent needs, worked out from core's own version. */
const LOWEST = Object.fromEntries(TILDE.map((name) => [name, inSeries(NEEDS[name]) ? NEEDS[name] : `${major}.${minor}.0`]));

/** True when a core of this version is in the range: "a.b.x", or "~a.b.c" (c or later, in the series a.b). */
const accepts = (range, version) => {
  const [vMajor, vMinor, vPatch] = version.split(".").map(Number);
  if (range.endsWith(".x")) return version.startsWith(range.slice(0, -1));
  const m = /^~(\d+)\.(\d+)\.(\d+)$/.exec(range);
  if (m === null) return false;
  return vMajor === Number(m[1]) && vMinor === Number(m[2]) && vPatch >= Number(m[3]);
};

for (const name of ["calvin", "violet", "phoebe", "wellington", "bridget"]) {
  test(`${name} accepts the core it needs, in the series ${major}.${minor}`, () => {
    const range = pkg(name).dependencies["@waterbots/core"];
    const lowest = LOWEST[name];
    assert.equal(range, lowest === undefined ? `${major}.${minor}.x` : `~${lowest}`);
    assert.ok(accepts(range, core), core);
    for (const v of [lowest ?? `${major}.${minor}.0`, `${major}.${minor}.99`]) assert.ok(accepts(range, v), v);
    for (const v of [`${major}.${Number(minor) + 1}.0`, `${Number(major) + 1}.${minor}.0`, "0.2.0"]) assert.ok(!accepts(range, v), v);
    if (lowest !== undefined) {
      const [, , patch] = lowest.split(".").map(Number);
      if (patch > 0) assert.ok(!accepts(range, `${major}.${minor}.${patch - 1}`), "an older core");
    }
  });
}
