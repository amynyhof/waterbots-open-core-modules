// Her worksheet, drawn on a made-up worksheet.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { HER_PACKS, TOOL_SECTIONS, verdictRows } from "./generated/worksheet.generated";
import { EligibilityWorksheet } from "./screen";
import { EMPTY_SHEET, applyUpdates } from "./worksheet";
import { PHOEBE_PAGE_WORDS } from "./page";

const W = "vwba-2.0";

describe("the eligibility worksheet on screen", () => {
  test("a worksheet nobody has worked opens on the start page: her intro, the five categories and the pathways, nothing read yet", () => {
    const html = renderToStaticMarkup(<EligibilityWorksheet sheet={EMPTY_SHEET} gsClass="" herPacks={HER_PACKS} />);
    expect(html).toContain(PHOEBE_PAGE_WORDS.categoriesHeading);
    expect(html).not.toContain("reset if you reload");
    expect(html).not.toContain("· Likely");
    expect(html).not.toContain("<img");
    expect(html).toContain("Ten selection considerations");
  });
  test("a pathway whose rows are all met reads likely, and the worksheet draws no next-stop box and no map button", () => {
    const sheet = applyUpdates(EMPTY_SHEET, {
      pathways: [{ pack: W, id: "W1", state: "applies" }, { pack: W, id: "W2", state: "applies" }],
      rows: ["1", "2", "4"].map((id) => ({ pack: W, id, state: "met" as const, because: "Said." })),
    });
    const html = renderToStaticMarkup(<EligibilityWorksheet sheet={sheet} gsClass="" herPacks={HER_PACKS} portrait="phoebe.svg" resetsOnReload />);
    expect(html).toContain("Volumetric water benefits <span");
    expect(html).toMatch(/Volumetric water benefits <span[^>]*>· Likely/);
    for (const gone of ["This pathway reads likely", "next stop", "Open the map", "Partners", "basin map"]) expect(html).not.toContain(gone);
  });
  test("once her check has ended, the page says so in plain words; while it runs, it does not", () => {
    const running = renderToStaticMarkup(<EligibilityWorksheet sheet={EMPTY_SHEET} gsClass="" herPacks={HER_PACKS} />);
    expect(running).not.toContain(PHOEBE_PAGE_WORDS.finished);
    const rows = TOOL_SECTIONS.flatMap((part) => verdictRows(part.pack, {}).map((row) => ({ pack: part.pack, id: row.id, state: "met" as const, because: "Said." })));
    const pathways = TOOL_SECTIONS.flatMap((part) => part.rows.filter((r) => r.takes.of === "pathway-state").map((r) => ({ pack: part.pack, id: r.id, state: "applies" as const })));
    const done = applyUpdates(EMPTY_SHEET, { rows, pathways });
    expect(renderToStaticMarkup(<EligibilityWorksheet sheet={done} gsClass="" herPacks={HER_PACKS} />)).toContain(PHOEBE_PAGE_WORDS.finished);
    expect(renderToStaticMarkup(<EligibilityWorksheet sheet={done} gsClass="" herPacks={HER_PACKS} checkEnded={false} />)).not.toContain(PHOEBE_PAGE_WORDS.finished);
  });
  test("a pack she does not read is neither tracked nor asked", () => {
    const html = renderToStaticMarkup(<EligibilityWorksheet sheet={EMPTY_SHEET} gsClass="" herPacks={[W]} />);
    expect(html).toContain(`data-tracker="${W}"`);
    expect(html).not.toContain('data-tracker="gs-paa-v2.0"');
  });
});

describe("the tool follows the agent: each row can be named", () => {
  test("the screen entry and the package entry both export the keys, so a site can name a row (0.10.1)", async () => {
    const screen = await import("./screen");
    const sheet = await import("./EligibilityWorksheet");
    expect(screen.worksheetToolKeys).toBe(sheet.worksheetToolKeys);
    expect(screen.rowToolKey).toBe(sheet.rowToolKey);
    expect(screen.worksheetToolKeys().length).toBeGreaterThan(0);
    const entry = await import("./index");
    expect(entry.worksheetToolKeys).toBe(sheet.worksheetToolKeys);
    expect(entry.rowToolKey).toBe(sheet.rowToolKey);
  });
  test("a drawn row carries its key, and every key an agent may name is a row that can be drawn", async () => {
    const { rowToolKey, worksheetToolKeys } = await import("./EligibilityWorksheet");
    const { readFocus } = await import("@waterbots/core/toolFocus");
    const keys = worksheetToolKeys();
    expect(keys.length).toBeGreaterThan(0);
    const first = TOOL_SECTIONS.find((s) => s.rows.length > 0)!;
    const key = rowToolKey(first.pack, first.rows[0]!.id);
    expect(keys).toContain(key);
    expect(readFocus(key, "the eligibility check", keys)).toEqual({ tool: "the eligibility check", key });
    expect(readFocus("wb-row-nonsense", "the eligibility check", keys)).toBeNull();
    const html = renderToStaticMarkup(<EligibilityWorksheet sheet={EMPTY_SHEET} gsClass="" herPacks={HER_PACKS} focusKey={key} />);
    // A row she shows has its key on it. A row hidden for the project's class is not drawn, so only a drawn one is checked.
    const drawn = [...html.matchAll(/data-tool-key="([^"]+)"/g)].map((m) => m[1]!);
    expect(drawn.length).toBeGreaterThan(0);
    for (const d of drawn) expect(keys).toContain(d);
  });
});
