import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { FOCUS_FIELD, TOOL_KEY_ATTR, ToolFocusFrame, applyToolFocus, focusLine, readFocus, toolKey } from "./toolFocus";

/** A stand-in for the page: rows with keys, and what was done to them. */
function page(keys: string[]) {
  const rows = keys.map((k) => ({ k, attrs: new Map<string, string>(), scrolled: 0, setAttribute(n: string, v: string) { this.attrs.set(n, v); }, removeAttribute(n: string) { this.attrs.delete(n); }, scrollIntoView() { this.scrolled += 1; } }));
  return {
    rows,
    querySelector: (s: string) => rows.find((r) => s === `[${TOOL_KEY_ATTR}="${r.k}"]`) ?? null,
    querySelectorAll: (s: string) => (s === "[data-focused]" ? rows.filter((r) => r.attrs.has("data-focused")) : []),
  };
}

describe("the tool follows the agent", () => {
  it("an agent may name only a row or input the tool has", () => {
    const keys = ["wb-row-wqba-3", "wb-row-wqba-4"];
    expect(readFocus("wb-row-wqba-3", "the worksheet", keys)).toEqual({ tool: "the worksheet", key: "wb-row-wqba-3" });
    expect(readFocus(" wb-row-wqba-4 ", "the worksheet", keys)?.key).toBe("wb-row-wqba-4");
    for (const v of ["nonsense", "", 7, null, undefined, {}]) expect(readFocus(v, "the worksheet", keys)).toBeNull();
  });
  it("marks the named row, scrolls it into view, and clears the mark on the last one", () => {
    const p = page(["a", "b"]);
    expect(applyToolFocus(p, "a")).toBe(true);
    expect(p.rows[0]!.attrs.get("data-focused")).toBe("true");
    expect(p.rows[0]!.scrolled).toBe(1);
    expect(applyToolFocus(p, "b")).toBe(true);
    expect(p.rows[0]!.attrs.has("data-focused")).toBe(false);
    expect(p.rows[1]!.attrs.get("data-focused")).toBe("true");
    expect(applyToolFocus(p, null)).toBe(false);
    expect(p.rows[1]!.attrs.has("data-focused")).toBe(false);
    expect(applyToolFocus(p, "missing")).toBe(false);
  });
  it("a row marks itself with its key, and the frame names its tool", () => {
    expect(toolKey("wb-row-wqba-3")).toEqual({ "data-tool-key": "wb-row-wqba-3" });
    const html = renderToStaticMarkup(<ToolFocusFrame focus={{ tool: "the worksheet", key: "a" }}><div {...toolKey("a")} /></ToolFocusFrame>);
    expect(html).toContain('data-tool-focus="the worksheet"');
    expect(html).toContain('data-tool-key="a"');
  });
  it("tells the agent what is marked, as a fact", () => {
    expect(focusLine(null)).toBe("Nothing in the tool is marked.");
    expect(focusLine({ tool: "the worksheet", key: "a" })).toContain('"a"');
    expect(FOCUS_FIELD.focus.type).toBe("string");
  });
});
