// Only safe link addresses reach the page (the second attack, finding 1). Every address here is made up.
import { describe, expect, it } from "vitest";
import { safeHref } from "./links";

describe("safeHref", () => {
  it.each([
    ["a relative path", "/made-up/page", "/made-up/page"],
    ["a relative file", "made-up.html", "made-up.html"],
    ["a dotted relative path", "../made-up", "../made-up"],
    ["a query only", "?made=up", "?made=up"],
    ["a colon after the first slash", "made/up:page", "made/up:page"],
    ["a fragment", "#made-up", "#made-up"],
    ["https", "https://example.test/made-up", "https://example.test/made-up"],
    ["http", "http://example.test/made-up", "http://example.test/made-up"],
    ["https in capitals", "HTTPS://example.test", "HTTPS://example.test"],
    ["spaces around a good address", "  https://example.test/a  ", "https://example.test/a"],
  ])("allows %s", (_what, href, out) => {
    expect(safeHref(href)).toBe(out);
  });
  it.each([
    ["javascript:", "javascript:alert(1)"],
    ["javascript: in capitals", "JavaScript:alert(1)"],
    ["javascript: with a new line in it", "java\nscript:alert(1)"],
    ["javascript: with a tab in it", "java\tscript:alert(1)"],
    ["javascript: after spaces", "   javascript:alert(1)"],
    ["javascript: after a control character", "\u0001javascript:alert(1)"],
    ["data:", "data:text/html,made-up"],
    ["vbscript:", "vbscript:made-up"],
    ["file:", "file:///made-up"],
    ["mailto:", "mailto:made-up@example.test"],
    ["a protocol-relative address", "//example.test/made-up"],
    ["a backslash form", String.fromCharCode(92) + String.fromCharCode(92) + "example.test"],
    ["a slash and backslash", "/" + String.fromCharCode(92) + "example.test"],
    ["an empty address", ""],
    ["only spaces", "   "],
    ["a missing address", undefined],
    ["null", null],
  ])("refuses %s", (_what, href) => {
    expect(safeHref(href as string)).toBeNull();
  });
});
