# Country borders: data licence and how it was made

Files: `countryBorders.data.ts` (the data), `countryBorders.ts` (`countryAt`).

## Source and licence

- Dataset: Natural Earth, "Admin 0 - Countries", 1:50m scale (`ne_50m_admin_0_countries`), 242 features.
- Fetched on 5 December 2026 from the Natural Earth vector mirror on GitHub:
  https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson
  (the mirror's `VERSION` file read `5.2.0-pre` on that day).
- Licence: public domain. Natural Earth's terms page, https://www.naturalearthdata.com/about/terms-of-use/ , says
  all versions of its raster and vector map data are in the public domain, may be used in any manner, including
  modified, for personal, educational and commercial purposes, with no permission needed and no credit required.
  Credit is given here anyway: Made with Natural Earth.
- The terms page also carries a separate note about one other data set (a non-exclusive licence for data from a
  mapping company, for a world base map); it does not cover the country polygons used here.

## What is in the data

- 1:50m scale. Coordinates rounded to 0.005 degrees (integer degrees x 200). Each ring is delta-encoded, zig-zag
  and base-32 digits in a string. Size: 262,398 characters of data, 264,240 bytes for the whole `.data.ts` file
  (limit was about 400 KB).
- Codes: the dataset's `ISO_A3`. Where it is -99 the file uses `ISO_A3_EH` (France `FRA`, Norway `NOR`; the Indian
  Ocean Territories and Ashmore and Cartier Islands are the dataset's own assignment to `AUS`). Kosovo has no
  ISO code: it is written `XKX`, the widely used user-assigned code (the dataset says `KOS`). Three areas have no
  ISO code at all and keep the dataset's own `ADM0_A3`: `SOL` (Somaliland), `CYN` (Northern Cyprus), `KAS`
  (Siachen Glacier). Disputed and odd areas follow the dataset's own assignment; nothing was added or moved.
- Lakes are inside the polygon of the country around them (the dataset does not cut them out). Countries inside
  another country's outline (for example Lesotho) are holes in the outer one, so they answer for themselves.

## How close to a border the answer can be wrong

- Rounding to 0.005 degrees moves a border point by at most about 0.4 km.
- The larger limit is the source: 1:50m lines are generalised, and the dataset's own borders are drawn for a map.
  Treat any point within a few kilometres of a border (and any small island or enclave) as uncertain, and do not
  use this to settle which side of a border a site is on. This distance is a caution, not a measured figure.
- **The margin used (6 Dec 2026):** `countryAt` also returns null for a point within 10 km (`BORDER_MARGIN_KM`) of the edge of a
  different country's land, and for a point that lands in a different country when moved 0.05 degrees (`BORDER_JITTER_DEGREES`, about
  5 km) north, south, east or west. The data is coarse (1:50m: a line is only known to a few kilometres), so within sight of a border
  the country is left blank and the carbon agent asks it once. A coast with no other country near is not a border and still answers.
  Size and cost: the data file is 264,240 bytes (about 264.8 KB built); the first lookup in a process decodes it in about 25 ms, and
  every lookup after that takes about 0.07 ms (measured on the maintainer's machine, Node 24, 6 Dec 2026).
- `countryAt` returns null where a point falls in two countries' polygons at once (right on a shared line),
  for open sea, and for latitude or longitude that is not a real number in range. It never takes the nearest country.

## How to redo it

1. Download the GeoJSON above. Read each feature's `ISO_A3` (fall back as described above); a feature is a
   `Polygon` or `MultiPolygon` of rings, outer ring first, then holes.
2. For each ring: multiply degrees by 200 and round; drop repeated points, the closing duplicate point and points
   exactly in line with their neighbours; drop rings with fewer than 3 points left.
3. Write each ring as the steps (x then y) from the previous point (the first from 0,0). Zig-zag each step
   (n >= 0 gives 2n, n < 0 gives -2n-1), then write base-32 digits low first with the alphabet
   `A-Z a-z 0-9 - _`: the first 32 characters end a number, the last 32 say more digits follow.
4. Join rings of a polygon with `.`, polygons of a country with `*`, put the 3-letter code first, one string per
   country in the exported array.
