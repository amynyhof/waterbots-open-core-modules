// Her page (the maintainer's ruling and boards, 31 Dec 2026): her intro and the five categories at the start, one category per page
// after that, the row she asks marked the frame's way, the funding pathways tracked at the bottom, and the guidance behind Read more.
// Every project is made up.
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { EligibilityWorksheet } from "./screen.js";
import { CATEGORIES, PHOEBE_PAGE_WORDS, ROW_CATEGORY, categoryPages, currentPage, phoebeProgress, trackerPosition } from "./page.js";
import { askedRows, TOOL_SECTIONS } from "./generated/worksheet.generated.js";
import { rowToolKey } from "./toolKeys.js";
import { EMPTY_SHEET, applyUpdates, contextFor } from "./worksheet.js";

const W = "vwba-2.0";
const C = "gs-paa-v2.0";
const HERS = [W, C];
const html = (sheet = EMPTY_SHEET, focusKey: string | null = null) =>
  renderToStaticMarkup(<EligibilityWorksheet sheet={sheet} gsClass="" herPacks={HERS} focusKey={focusKey} />);

describe("the five categories", () => {
  it("puts every row she asks, on every pathway, under one category", () => {
    for (const part of TOOL_SECTIONS) {
      for (const row of askedRows(part.pack, contextFor(EMPTY_SHEET, part.pack, ""))) {
        expect(ROW_CATEGORY[part.pack]?.[row.id], `${part.pack} ${row.id}`).toBeGreaterThan(0);
      }
    }
    expect(CATEGORIES.map((c) => c.n)).toEqual([1, 2, 3, 4, 5]);
  });
  it("opens on the start page, then follows the row she asks, then the first category still open", () => {
    const pages = categoryPages(EMPTY_SHEET, "", HERS);
    const keyOf = (r: { pack: string; row: { id: string } }) => rowToolKey(r.pack, r.row.id);
    expect(currentPage(pages, null, keyOf)).toBeNull();
    expect(currentPage(pages, rowToolKey(C, "G12"), keyOf)).toBe(5);
    const sheet = applyUpdates(EMPTY_SHEET, { rows: [{ pack: W, id: "W1", state: "met" }] });
    expect(currentPage(categoryPages(sheet, "", HERS), null, keyOf)).toBe(1);
  });
  it("counts the rows checked for the frame's progress line", () => {
    const p = phoebeProgress(EMPTY_SHEET, "", HERS);
    expect(p.done).toBe(0);
    expect(p.total).toBeGreaterThan(0);
  });
  it("moves a pathway's dot from Unlikely to Likely, gliding inside More to learn", () => {
    expect(trackerPosition("likely-not", 0, 5)).toBeLessThan(trackerPosition("not-enough-known", 0, 5));
    expect(trackerPosition("not-enough-known", 1, 5)).toBeLessThan(trackerPosition("not-enough-known", 3, 5));
    expect(trackerPosition("likely-eligible", 5, 5)).toBeGreaterThan(trackerPosition("not-enough-known", 4, 5));
  });
});

describe("her page", () => {
  it("starts on her intro and the five categories, with no row codes and no pathway tags on rows", () => {
    const start = html();
    expect(start).toContain(PHOEBE_PAGE_WORDS.intro.replace("'", "&#x27;"));
    expect(start).toContain(PHOEBE_PAGE_WORDS.categoriesHeading);
    for (const c of CATEGORIES) expect(start).toContain(c.title);
    expect(start).not.toContain("data-frame-row");
  });
  it("shows one category on its own page, without the intro, and marks the row she asks the frame's way", () => {
    const page = html(EMPTY_SHEET, rowToolKey(C, "M2"));
    expect(page).not.toContain("Phoebe assesses your project");
    expect(page).toContain(CATEGORIES[0]!.title);
    expect(page).not.toContain(CATEGORIES[1]!.title + "</h2>");
    expect(page).toContain("data-frame-on");
    expect(page).toContain("data-asked-marker");
    expect(page).toContain(PHOEBE_PAGE_WORDS.category(1, 5));
  });
  it("tracks every pathway she reads at the bottom, and keeps the guidance last, behind Read more", () => {
    const start = html();
    expect(start).toContain(`data-tracker="${W}"`);
    expect(start).toContain(`data-tracker="${C}"`);
    expect(start.indexOf("data-read-more")).toBeGreaterThan(start.indexOf("data-tracker"));
  });
});

describe("the builder's walk of 31 Dec", () => {
  it("marks no row once her check has ended (F1.177)", () => {
    const key = rowToolKey(C, "G12");
    const sheet = applyUpdates(EMPTY_SHEET, { rows: [{ pack: W, id: "W1", state: "met" }] });
    const asking = renderToStaticMarkup(<EligibilityWorksheet sheet={sheet} gsClass="" herPacks={HERS} focusKey={key} part="partly filled" />);
    const ended = renderToStaticMarkup(<EligibilityWorksheet sheet={sheet} gsClass="" herPacks={HERS} focusKey={key} part="finished" />);
    expect(asking).toContain(PHOEBE_PAGE_WORDS.asking);
    expect(ended).not.toContain(PHOEBE_PAGE_WORDS.asking);
    expect(ended).toContain(PHOEBE_PAGE_WORDS.finished);
  });
  it("puts the scale's words under the bar, where the dot cannot cover them (F4.65)", () => {
    const out = html();
    expect(out).toMatch(/data-tracker-dot=""[\s\S]*?<span>Unlikely<\/span><span>More to learn<\/span><span>Likely<\/span>/);
  });
});
