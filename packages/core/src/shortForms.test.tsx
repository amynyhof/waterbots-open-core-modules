// Short forms spelled out at first use in every part (rule 49), and the record's Location said once. Made-up words only.
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { emptyRecord } from "./record";
import { Plain, RecordTable, SHORT_FORMS, ScreeningReport, ShortFormPart, recordRows, spellOut } from "./report";

describe("short forms at first use (rule 49)", () => {
  it("spells out the first use of each in a part, and only the first", () => {
    const seen = new Set<string>();
    expect(spellOut("Counted as CWS, under PAA.", seen)).toBe("Counted as community water supply (CWS), under Paris Agreement Aligned (PAA).");
    expect(spellOut("CWS again, and PAA again.", seen)).toBe("CWS again, and PAA again.");
  });
  it("counts a text that already gives the long form first as spelled out", () => {
    const seen = new Set<string>();
    expect(spellOut("Volumetric Water Benefit Accounting (VWBA) counts it.", seen)).toBe("Volumetric Water Benefit Accounting (VWBA) counts it.");
    expect(seen.has("VWBA")).toBe(true);
  });
  it("gives a term its plain words after it, in any case, and never touches a short form inside another word", () => {
    expect(spellOut("Ex-ante, the figure is cautious.", new Set())).toBe("Ex-ante (an estimate made before the project runs), the figure is cautious.");
    expect(spellOut("tCO₂e a year", new Set())).toBe("tonnes of carbon dioxide equivalent (tCO₂e) a year");
    expect(spellOut("HTML and PAAX", new Set())).toBe("HTML and PAAX");
  });
  it("lists the short forms the paste named: ex-ante, CWT, CWS, SDWS, PAA and VVB", () => {
    const shorts = SHORT_FORMS.map((f) => f.short);
    for (const s of ["ex-ante", "CWT", "CWS", "SDWS", "PAA", "VVB"]) expect(shorts).toContain(s);
  });
  it("each part spells them out on its own, in reading order", () => {
    const html = renderToStaticMarkup(
      <>
        <ShortFormPart>
          <Plain text="One CWS." />
          <Plain text="Two CWS." />
        </ShortFormPart>
        <ShortFormPart>
          <Plain text="Three CWS." />
        </ShortFormPart>
      </>,
    );
    expect(html).toBe("One community water supply (CWS).Two CWS.Three community water supply (CWS).");
  });
  it("in the one report, a section's plain words and the record rows are spelled out too", () => {
    const html = renderToStaticMarkup(
      <ScreeningReport
        prepared="2026-11-30"
        record={{ agent: "wellington", agentName: "Wellington", body: <RecordTable rows={[{ title: "Description", value: "A made-up CWS project" }]} /> }}
        funding={{ agent: "phoebe", agentName: "Phoebe", body: <p>Under PAA, then PAA.</p> }}
      />,
    );
    expect(html).toContain("A made-up community water supply (CWS) project");
    expect(html).toContain("<p>Under Paris Agreement Aligned (PAA), then PAA.</p>");
  });
});

describe("the record's Location", () => {
  const by = { by: "person", note: "made up" } as const;
  it("leaves out the country and the region when the person's own words already name them", () => {
    const r = emptyRecord();
    r.place.words = { value: "Near a made-up town, Kenya", source: by };
    r.place.region = { value: "A made-up county", source: by };
    r.place.country = { value: "KEN", source: by };
    const location = (rec = r) => recordRows(rec, { countryName: (c) => (c === "KEN" ? "Kenya" : c) }).find((row) => row.title === "Location")?.value;
    expect(location()).toBe("Near a made-up town, Kenya, A made-up county");
    const named = structuredClone(r);
    named.place.words = { value: "Near a made-up town, a made-up county, Kenya", source: by };
    expect(location(named)).toBe("Near a made-up town, a made-up county, Kenya");
    const none = structuredClone(r);
    delete none.place.words;
    expect(location(none)).toBe("A made-up county, Kenya");
  });
});
