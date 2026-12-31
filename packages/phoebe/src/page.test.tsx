// Her page (the maintainer's ruling, 31 Dec 2026): her intro word for word and always shown, no row codes, the criteria
// appearing as Phoebe reaches them, and the guidance beyond the criteria last, behind "Read more". Every project is made up.
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { EligibilityWorksheet } from "./screen.js";
import { PHOEBE_PAGE_WORDS, visibleRows } from "./page.js";
import { EMPTY_SHEET, applyUpdates } from "./worksheet.js";

const W = "vwba-2.0";
const C = "gs-paa-v2.0";

describe("which criteria show", () => {
  it("shows each worked row, then the first one not yet checked", () => {
    const rows = ["a", "b", "c", "d"];
    const states: Record<string, string> = { a: "met", b: "unchecked", c: "unchecked", d: "fixable" };
    expect(visibleRows(rows, (r) => states[r]!)).toEqual(["a", "b", "d"]);
    expect(visibleRows(rows, () => "unchecked")).toEqual(["a"]);
  });
});

describe("her page", () => {
  const html = renderToStaticMarkup(<EligibilityWorksheet sheet={EMPTY_SHEET} gsClass="" herPacks={[W, C]} />);
  it("opens on her intro, word for word, outside the notes", () => {
    expect(html).toContain(PHOEBE_PAGE_WORDS.intro.replace("'", "&#x27;"));
    expect(html).not.toContain("Why start here");
    expect(html).not.toContain("One section per pathway");
  });
  it("shows no row codes", () => {
    expect(html).not.toMatch(/class="t-mono"[^>]*>(#?\d+|[A-Z]\d+)</);
  });
  it("shows one criterion per pathway before any is checked, with a button for the rest", () => {
    expect(html).toContain("data-more-criteria");
    expect(html).toMatch(/Show the other \d+ criteri/);
  });
  it("keeps the guidance beyond the criteria last, behind Read more", () => {
    expect(html).toContain(PHOEBE_PAGE_WORDS.readMore);
    expect(html.indexOf("data-read-more")).toBeGreaterThan(html.lastIndexOf("data-more-criteria"));
  });
  it("shows a worked row and the next one", () => {
    const sheet = applyUpdates(EMPTY_SHEET, { rows: [{ pack: W, id: "1", state: "met" }] });
    const worked = renderToStaticMarkup(<EligibilityWorksheet sheet={sheet} gsClass="" herPacks={[W, C]} />);
    expect((worked.match(/data-tool-key/g) ?? []).length).toBeGreaterThan((html.match(/data-tool-key/g) ?? []).length);
  });
});
