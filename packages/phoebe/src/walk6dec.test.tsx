// The paid preview's walk of 6 Dec 2026, 5b and 5d: the worksheet follows her question, carbon rows included. Every project here is made up.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { HER_PACKS, TOOL_SECTIONS, askedRows, shownGroups } from "./generated/worksheet.generated";
import { PHOEBE_PROMPT_MD } from "./generated/prompt.generated";
import { PHOEBE_ANSWER_SCHEMA } from "./instructions";
import { EligibilityWorksheet } from "./screen";
import { rowToolKey, worksheetToolKeys } from "./toolKeys";
import { contextFor } from "./worksheet";
import { readPhoebeAnswer, openedAnswer } from "./turn";
import { EMPTY_SHEET } from "./worksheet";

const carbon = TOOL_SECTIONS.find((s) => s.pack.includes("gs"))!;

describe("her answer names the row (5b)", () => {
  test("a row key she names is kept when the worksheet has it, carbon rows included; anything else moves nothing", () => {
    const key = rowToolKey(carbon.pack, carbon.rows[0]!.id);
    expect(worksheetToolKeys()).toContain(key);
    expect(readPhoebeAnswer({ reply: "How do people get water today?", answers: [], focus: key })?.focus).toBe(key);
    expect(readPhoebeAnswer({ reply: "x?", focus: ` ${key} ` })?.focus).toBe(key);
    for (const bad of ["wb-row-nowhere-G99", "", 3, null, undefined, "G12"]) expect(readPhoebeAnswer({ reply: "x?", focus: bad })?.focus, String(bad)).toBeUndefined();
    // Her opening message sets nothing and marks nothing.
    expect(openedAnswer(readPhoebeAnswer({ reply: "Hello.", focus: key })!).focus).toBeUndefined();
  });
  test("the answer's shape and her instructions ask for it on every question about a criterion", () => {
    expect(String(PHOEBE_ANSWER_SCHEMA.properties.focus.description)).toMatch(/EVERY question about a criterion, carbon rows included/);
    expect(PHOEBE_PROMPT_MD).toMatch(/set `focus` to that row's tool key/);
    expect(PHOEBE_PROMPT_MD).toMatch(/carbon rows as much as water rows/);
  });
  test("a row done later is not part of the check: not on the screen, and no key for it", () => {
    const context = contextFor(EMPTY_SHEET, carbon.pack, "");
    const later = shownGroups(carbon.pack, context).flatMap((g) => g.rows);
    expect(later.length).toBeGreaterThan(0);
    const key = rowToolKey(carbon.pack, later[0]!.id);
    const named = renderToStaticMarkup(<EligibilityWorksheet sheet={EMPTY_SHEET} gsClass="" herPacks={HER_PACKS} focusKey={key} />);
    expect(named).not.toContain(`data-tool-key="${key}"`);
    expect(named).not.toContain("Done later");
    expect(named).not.toContain("data-frame-on");
    expect(worksheetToolKeys()).not.toContain(key);
    // A row she asks about is on the screen, on its category's page.
    const asked = askedRows(carbon.pack, context)[0];
    if (asked) {
      const askedKey = rowToolKey(carbon.pack, asked.id);
      expect(renderToStaticMarkup(<EligibilityWorksheet sheet={EMPTY_SHEET} gsClass="" herPacks={HER_PACKS} focusKey={askedKey} />)).toContain(`data-tool-key="${askedKey}"`);
    }
  });
});

describe("her wording (5d)", () => {
  test("she names the pathway volumetric water benefits, never the drinking-water side, and the treatment wording follows core", () => {
    expect(PHOEBE_PROMPT_MD).toMatch(/Never call the water path "the drinking-water side"/);
    expect(PHOEBE_PROMPT_MD).toMatch(/never "treated at one shared point"/);
  });
});
