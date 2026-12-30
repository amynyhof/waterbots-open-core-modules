import { describe, expect, test } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ToolPage } from "./ConsoleFrame";
import { FrameNote, FrameRow, MODULE_FRAME_WORDS, NotesProvider } from "./moduleFrame";

const noop = () => {};

describe("the module frame (the maintainer, 29 Dec 2026)", () => {
  test("the header carries the tabs, how many are answered and the Show notes switch; the bar carries the hand-off", () => {
    const html = renderToStaticMarkup(
      <ToolPage
        tool="carbon-calculator"
        tabs={[{ id: "carbon-calculator", label: "Carbon credits", current: true, onPick: noop }, { id: "water-benefits-calculator", label: "Water benefits", current: false, onPick: noop }]}
        progress={{ done: 4, total: 9 }}
        notes
        handOff={{ line: "Done when every box is filled.", button: { label: "Next", onClick: noop } }}
      >
        tool
      </ToolPage>,
    );
    expect(html).toContain('role="tablist"');
    expect((html.match(/role="tab"/g) ?? []).length).toBe(2);
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain(MODULE_FRAME_WORDS.answered(4, 9));
    expect(html).toContain(MODULE_FRAME_WORDS.showNotes);
    expect(html).toContain('data-frame-hand-off=""');
    expect(html).toContain(">Next</button>");
  });

  test("one tab draws no tabs, and nothing the tool leaves out is drawn", () => {
    const html = renderToStaticMarkup(<ToolPage tool="carbon-calculator" tabs={[{ id: "carbon-calculator", label: "Carbon credits", current: true, onPick: noop }]}>tool</ToolPage>);
    expect(html).not.toContain("tablist");
    expect(html).not.toContain("data-frame-progress");
    expect(html).not.toContain(MODULE_FRAME_WORDS.showNotes);
    expect(html).not.toContain("data-frame-hand-off");
  });

  test("notes start hidden in a frame with the switch, and show where nothing hides them", () => {
    const hidden = renderToStaticMarkup(<ToolPage tool="carbon-calculator" notes><FrameNote>a long note</FrameNote></ToolPage>);
    expect(hidden).not.toContain("a long note");
    expect(hidden).toContain(`aria-label="${MODULE_FRAME_WORDS.showNote}"`);
    expect(renderToStaticMarkup(<FrameNote>a long note</FrameNote>)).toContain("a long note");
    expect(renderToStaticMarkup(<NotesProvider shown><FrameNote>a long note</FrameNote></NotesProvider>)).toContain("a long note");
  });

  test("a row marks the one the agent is on and the one just changed, and draws the tool's own content", () => {
    expect(renderToStaticMarkup(<FrameRow id="a" on>x</FrameRow>)).toMatch(/data-frame-row="a" data-frame-on=""/);
    expect(renderToStaticMarkup(<FrameRow id="b" changed>x</FrameRow>)).toMatch(/data-frame-row="b" data-frame-changed=""/);
    expect(renderToStaticMarkup(<FrameRow id="c">inside</FrameRow>)).not.toMatch(/data-frame-on|data-frame-changed/);
  });
});
