/**
 * HER PAGE: FIVE CATEGORIES OF QUESTIONS (the maintainer's ruling and approved boards, 31 Dec 2026).
 *
 * Her criteria are grouped by the kind of question they ask, not by funding pathway. The page opens on her intro and the five
 * categories, then shows one category at a time; the funding pathways are tracked at the bottom of every page. A new pathway puts
 * each of its criteria under one of these five categories. A test fails when an asked row has no category.
 */
import { askedRows, TOOL_SECTIONS, type ToolRow } from "./generated/worksheet.generated.js";
import { contextFor, stateOf, type RowStatus, type Sheet } from "./worksheet.js";

export const PHOEBE_PAGE_WORDS = {
  intro:
    "Phoebe assesses your project against the eligibility criteria for different funding pathways, identifying gaps and opportunities to strengthen your project's fit. This early screening helps you understand which pathways may be viable before investing more time and resources, but it is not an official eligibility decision.",
  categoriesHeading: "Five categories of questions",
  category: (n: number, of: number) => `Category ${n} of ${of}`,
  tracker: "Your funding pathways",
  scale: { low: "Unlikely", middle: "More to learn", high: "Likely" },
  scaleKey: [
    ["Likely", "every criterion is met."],
    ["More to learn", "some criteria are still open, or need a change to the project."],
    ["Unlikely", "a criterion is not met and cannot change."],
  ] as const,
  asking: "Phoebe is asking",
  finished: "Phoebe has finished checking your project.",
  readMore: "Read more: guidance beyond the eligibility criteria",
} as const;

export interface Category {
  n: number;
  title: string;
  line: string;
}

/** The five categories, in the order she asks them. */
export const CATEGORIES: readonly Category[] = [
  { n: 1, title: "What does the project do?", line: "Every pathway starts with what the project builds and what it gives people." },
  { n: 2, title: "Is the need real there today?", line: "Funders count a change only for people who really lack safe water now." },
  { n: 3, title: "Would it happen anyway?", line: "A pathway counts what the funding makes possible, not what would happen without it." },
  { n: 4, title: "How does it get counted?", line: "Each pathway has its own rules for measuring the benefit." },
  { n: 5, title: "Timing", line: "Some pathways need the project to apply within a set time." },
];

/** Which category each asked row sits in, by pack and row id. */
export const ROW_CATEGORY: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  "vwba-2.0": { W1: 1, "2": 2, "4": 3, W2: 4, "1": 4 },
  "gs-paa-v2.0": { T1: 1, T3: 1, M1: 1, M2: 1, P2: 1, T2: 2, M5: 2, M9: 2, M13: 3, T4: 4, P1: 4, M6: 4, G12: 5 },
};

export interface PageRow {
  pack: string;
  row: ToolRow;
  status: RowStatus;
}

export interface CategoryPage extends Category {
  rows: PageRow[];
}

/** The categories with the rows this project has in each, from the packs she reads; a category with no rows is left out. */
export function categoryPages(sheet: Sheet, gsClass: string, herPacks: readonly string[]): CategoryPage[] {
  const byCat = new Map<number, PageRow[]>();
  for (const part of TOOL_SECTIONS) {
    if (!herPacks.includes(part.pack)) continue;
    const context = contextFor(sheet, part.pack, gsClass);
    for (const row of askedRows(part.pack, context)) {
      const n = ROW_CATEGORY[part.pack]?.[row.id];
      if (n === undefined) continue;
      const list = byCat.get(n) ?? [];
      list.push({ pack: part.pack, row, status: stateOf(sheet, part.pack, row.id) });
      byCat.set(n, list);
    }
  }
  return CATEGORIES.filter((c) => (byCat.get(c.n) ?? []).length > 0).map((c) => ({ ...c, rows: byCat.get(c.n) ?? [] }));
}

/**
 * The page to show: the category of the row she is asking about; else the first category with a row not yet checked; else the
 * last one. Before anything is checked or asked, the start page (null).
 */
export function currentPage(pages: readonly CategoryPage[], focusKey: string | null, keyOf: (r: PageRow) => string): number | null {
  const started = focusKey !== null || pages.some((p) => p.rows.some((r) => r.status.state !== "unchecked"));
  if (!started || pages.length === 0) return null;
  const focused = focusKey === null ? undefined : pages.find((p) => p.rows.some((r) => keyOf(r) === focusKey));
  if (focused !== undefined) return focused.n;
  const open = pages.find((p) => p.rows.some((r) => r.status.state === "unchecked"));
  return (open ?? pages[pages.length - 1]!).n;
}

/** How many of her asked rows are checked, for the frame's progress line (`ToolPage`'s `progress`). */
export function phoebeProgress(sheet: Sheet, gsClass: string, herPacks: readonly string[]): { done: number; total: number } {
  const rows = categoryPages(sheet, gsClass, herPacks).flatMap((p) => p.rows);
  return { done: rows.filter((r) => r.status.state !== "unchecked").length, total: rows.length };
}

/**
 * Where a pathway's dot sits on its scale, from 0 (Unlikely) to 100 (Likely). Inside "More to learn" it moves with the share of
 * criteria met, so it glides as answers come in.
 */
export function trackerPosition(read: string, met: number, total: number): number {
  if (read === "likely-not") return 6;
  if (read === "likely-eligible") return 94;
  return Math.round(33 + 34 * (total > 0 ? met / total : 0));
}
