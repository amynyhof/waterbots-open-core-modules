// Her part of the one report, section 3 (the coach, 29 Nov 2026). Every project here is made up.
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ScreeningReport, recordRows } from "@waterbots/core/report";
import { emptyRecord, type ProjectRecord } from "@waterbots/core/record";
import { BRIDGET_REPORT_WORDS, bridgetReportPart } from "./report.js";
import { VERSION } from "./card.js";

const by = { by: "person", note: "made up" } as const;
function pinned(level: 4 | 6): ProjectRecord {
  const r = emptyRecord();
  r.place.basin = { value: { id: 1234567890, level, areaKm2: 4321.4, stressLabel: "High (40-80%)" }, source: by };
  return r;
}
const render = (r: ProjectRecord) => renderToStaticMarkup(h(ScreeningReport, { prepared: "2026-11-29", partners: bridgetReportPart(r) }));

describe("her part of the one report", () => {
  it("is section 3's body, named as hers, with her version in the one table", () => {
    const html = render(pinned(6));
    expect(html).toContain('<h2>1. Partners and place</h2><p class="wb-report-by">Bridget</p>');
    expect(html).toContain(`<th scope="row">Bridget</th><td>${VERSION}</td>`);
  });
  it("keeps the basin's details: the basin, its area and the map's reading, word for word", () => {
    const html = render(pinned(6));
    expect(html).toContain("Basin 1234567890, level 6");
    expect(html).toContain("4,321 km²");
    expect(html).toContain("High (40-80%)");
    // Her first use of WRI is spelled out (rule 49).
    expect(html).toContain(BRIDGET_REPORT_WORDS.published.replace("WRI", "World Resources Institute (WRI)").replace(/'/g, "&#x27;"));
    expect(render(pinned(4))).toContain(BRIDGET_REPORT_WORDS.derived.replace("WRI", "World Resources Institute (WRI)"));
    expect(html).toContain('<li data-source="wri-aqueduct-4.0">Aqueduct 4.0, baseline annual water stress. World Resources Institute (WRI).');
  });
  it("the record's Location shows the place in words, never the basin", () => {
    const r = pinned(6);
    r.place.words = { value: "Near a made-up town", source: by };
    const location = recordRows(r).find((row) => row.title === "Location");
    expect(location?.value).toBe("Near a made-up town");
  });
  it("reads the pin the site holds, so section 3 never says none is pinned when one is (rule 39)", () => {
    const pin = { hybasId: 1234567890, level: 6, subAreaKm2: 4321.4, stressLabel: "High (40-80%)" };
    const html = renderToStaticMarkup(h(ScreeningReport, { prepared: "2026-11-30", partners: bridgetReportPart(emptyRecord(), { pin }) }));
    expect(html).toContain("Basin 1234567890, level 6");
    expect(html).not.toContain(BRIDGET_REPORT_WORDS.none);
    // A pin the map could not have made is refused whole, as in her turn.
    const bad = renderToStaticMarkup(h(ScreeningReport, { prepared: "2026-11-30", partners: bridgetReportPart(emptyRecord(), { pin: { ...pin, level: 5 } }) }));
    expect(bad).toContain(BRIDGET_REPORT_WORDS.none);
  });
  it("says plainly when no basin is pinned, and names no partner herself", () => {
    expect(render(emptyRecord())).toContain(`<p>${BRIDGET_REPORT_WORDS.none}</p>`);
    const withPartners = renderToStaticMarkup(h(ScreeningReport, { prepared: "2026-11-29", partners: bridgetReportPart(pinned(6), { partners: h("p", null, "The site's own partners.") }) }));
    expect(withPartners).toContain("The site&#x27;s own partners.");
  });
});
