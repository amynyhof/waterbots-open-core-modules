/**
 * BRIDGET'S PART OF THE ONE REPORT: section 3, partners and place (shared console page, family 4, rule 46; the coach,
 * 29 Nov 2026). It comes from her package, as the other agents' parts do, so the section is the same on both sites.
 * The record's Location shows the place and the country; her section keeps the basin's details: the basin pinned on the
 * map, its size, and the map's water-stress reading, word for word, with whether WRI published it or the site worked it
 * out. She names no partner herself: a site that holds its own partners passes them in.
 *
 * It reads the record. It computes nothing, and it needs React only here, through the `./screen` entry.
 */
import { createElement as h, type ReactNode } from "react";
import { SourceRef, type ReportPart, type ReportSource } from "@waterbots/core/report";
import type { ProjectRecord } from "@waterbots/core/record";
import { VERSION } from "./card.js";
import { readPin } from "./pin.js";

/** The map's water-stress data, as her pin checks cite it (`pin.ts`). */
export const AQUEDUCT_SOURCE: ReportSource = {
  id: "wri-aqueduct-4.0",
  title: "Aqueduct 4.0, baseline annual water stress",
  detail: "World Resources Institute (WRI)",
  link: "https://doi.org/10.46830/writn.23.00061",
};

/** The map's river basins. Their full citation is the open site's, with its map data; only the name is held here. */
export const HYDROBASINS_SOURCE: ReportSource = { id: "hydrobasins", title: "HydroBASINS, the river basins on the map" };

/** The words her section adds. */
export const BRIDGET_REPORT_WORDS = {
  basin: "River basin pinned on the map",
  area: "Basin area",
  stress: "Water stress, from the map",
  published: "Published: WRI Aqueduct 4.0's own figure for this basin.",
  derived: "Worked out by the site from the smaller basins inside it, because WRI publishes no figure at this size.",
  none: "No river basin is pinned yet.",
} as const;

function row(title: string, value: ReactNode): ReactNode {
  return h("tr", { key: title }, h("th", { scope: "row" }, title), h("td", null, value));
}

/**
 * Her part of the one report, from the record. `pin`: the pin the site holds, in the shape her turn reads it
 * (`PinnedBasin`: `hybasId`, `level`, `subAreaKm2`, `stressLabel`), checked the same way (`readPin`); it is the one
 * plain way to pass the basin when the record does not hold it, so the section never says none is pinned when one is
 * (rule 39). `partners`: the site's own partners, when it holds them.
 */
export function bridgetReportPart(record: Pick<ProjectRecord, "place">, options: { pin?: unknown; partners?: ReactNode } = {}): ReportPart {
  const pin = options.pin !== undefined ? readPin(options.pin) : null;
  const basin = pin !== null ? { id: pin.hybasId, level: pin.level, areaKm2: pin.subAreaKm2, stressLabel: pin.stressLabel } : record.place.basin?.value;
  const body = basin
    ? h(
        "table",
        { className: "wb-report-table", "data-report-basin": "" },
        h(
          "tbody",
          null,
          row(BRIDGET_REPORT_WORDS.basin, h("span", null, `Basin ${basin.id}, level ${basin.level} `, h(SourceRef, { id: HYDROBASINS_SOURCE.id }))),
          row(BRIDGET_REPORT_WORDS.area, `${Math.round(basin.areaKm2).toLocaleString("en-GB")} km²`),
          row(
            BRIDGET_REPORT_WORDS.stress,
            h(
              "span",
              null,
              `${basin.stressLabel} `,
              h(SourceRef, { id: AQUEDUCT_SOURCE.id }),
              h("small", null, ` ${basin.level === 6 ? BRIDGET_REPORT_WORDS.published : BRIDGET_REPORT_WORDS.derived}`),
            ),
          ),
        ),
      )
    : h("p", null, BRIDGET_REPORT_WORDS.none);
  return {
    agent: "bridget",
    agentName: "Bridget",
    version: VERSION,
    body: options.partners !== undefined ? h("div", null, body, options.partners) : body,
    sources: basin ? [HYDROBASINS_SOURCE, AQUEDUCT_SOURCE] : [],
  };
}
