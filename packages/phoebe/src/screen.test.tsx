// Her worksheet, drawn on a made-up worksheet.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { HER_PACKS, TOOL_SECTIONS, verdictRows } from "./generated/worksheet.generated";
import { EligibilityWorksheet } from "./screen";
import { EMPTY_SHEET, applyUpdates } from "./worksheet";

const W = "vwba-2.0";

describe("the eligibility worksheet on screen", () => {
  test("a worksheet nobody has worked shows every row as not yet checked, with no reading and no banner", () => {
    const html = renderToStaticMarkup(<EligibilityWorksheet sheet={EMPTY_SHEET} gsClass="" herPacks={HER_PACKS} />);
    expect(html).toContain("Which pathways could this project count on?");
    expect(html).toContain("Nothing has been checked yet. Rows change as you work through them with Phoebe.");
    expect(html).not.toContain("reset if you reload");
    expect(html).not.toContain("This pathway reads likely");
    expect(html).not.toContain("<img");
    expect(html).toContain("Ten selection considerations");
  });
  test("a pathway whose rows are all met reads likely, and the worksheet draws no next-stop box and no map button", () => {
    const sheet = applyUpdates(EMPTY_SHEET, {
      pathways: [{ pack: W, id: "W1", state: "applies" }, { pack: W, id: "W2", state: "applies" }],
      rows: ["1", "2", "4"].map((id) => ({ pack: W, id, state: "met" as const, because: "Said." })),
    });
    const html = renderToStaticMarkup(<EligibilityWorksheet sheet={sheet} gsClass="" herPacks={HER_PACKS} portrait="phoebe.svg" resetsOnReload />);
    expect(html).toContain("The reading from these rows");
    expect(html).toContain('src="phoebe.svg"');
    for (const gone of ["This pathway reads likely", "next stop", "Open the map", "Partners", "basin map"]) expect(html).not.toContain(gone);
  });
  test("the note at the top says she is checking only while her check runs, and says so in plain words when it has ended", () => {
    const running = renderToStaticMarkup(<EligibilityWorksheet sheet={EMPTY_SHEET} gsClass="" herPacks={HER_PACKS} />);
    expect(running).toContain("Phoebe is checking your project against these criteria.");
    expect(running).not.toContain("finished checking");
    // Every row of every pathway she reads has a verdict: her part is done, so the sheet itself says the check has ended.
    const rows = TOOL_SECTIONS.flatMap((part) => verdictRows(part.pack, {}).map((row) => ({ pack: part.pack, id: row.id, state: "met" as const, because: "Said." })));
    const pathways = TOOL_SECTIONS.flatMap((part) => part.rows.filter((r) => r.takes.of === "pathway-state").map((r) => ({ pack: part.pack, id: r.id, state: "applies" as const })));
    const done = applyUpdates(EMPTY_SHEET, { rows, pathways });
    const ended = renderToStaticMarkup(<EligibilityWorksheet sheet={done} gsClass="" herPacks={HER_PACKS} />);
    expect(ended).toContain("Phoebe has finished checking your project against these criteria.");
    expect(ended).not.toContain("is checking");
    // A site that knows her check ended (she handed the visitor on) says so, and one that knows it is running says that.
    expect(renderToStaticMarkup(<EligibilityWorksheet sheet={EMPTY_SHEET} gsClass="" herPacks={HER_PACKS} checkEnded />)).toContain("finished checking");
    expect(renderToStaticMarkup(<EligibilityWorksheet sheet={done} gsClass="" herPacks={HER_PACKS} checkEnded={false} />)).toContain("is checking");
  });
  test("a pack she does not read says so", () => {
    expect(renderToStaticMarkup(<EligibilityWorksheet sheet={EMPTY_SHEET} gsClass="" herPacks={[W]} />)).toContain("Phoebe does not read this pathway’s cards yet");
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
    const html = renderToStaticMarkup(<EligibilityWorksheet sheet={EMPTY_SHEET} gsClass="" herPacks={HER_PACKS} />);
    const keys = worksheetToolKeys();
    expect(keys.length).toBeGreaterThan(0);
    const first = TOOL_SECTIONS.find((s) => s.rows.length > 0)!;
    const key = rowToolKey(first.pack, first.rows[0]!.id);
    expect(keys).toContain(key);
    expect(readFocus(key, "the eligibility check", keys)).toEqual({ tool: "the eligibility check", key });
    expect(readFocus("wb-row-nonsense", "the eligibility check", keys)).toBeNull();
    // A row she shows has its key on it. A row hidden for the project's class is not drawn, so only a drawn one is checked.
    const drawn = [...html.matchAll(/data-tool-key="([^"]+)"/g)].map((m) => m[1]!);
    expect(drawn.length).toBeGreaterThan(0);
    for (const d of drawn) expect(keys).toContain(d);
  });
});
