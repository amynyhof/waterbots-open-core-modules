import { describe, expect, it } from "vitest";
describe("the Library's entry runs on the server (the walk of 24 Dec, paid F1.7)", () => {
  it("nothing libraryReport imports, near or far, is a module marked for the browser", async () => {
    const { readFileSync } = await import("node:fs");
    const seen = new Set<string>();
    const client: string[] = [];
    const walk = (name: string): void => {
      if (seen.has(name)) return;
      seen.add(name);
      const file = ["ts", "tsx"].map((x) => new URL(`./${name}.${x}`, import.meta.url)).find((u) => { try { readFileSync(u); return true; } catch { return false; } });
      if (!file) return;
      const text = readFileSync(file, "utf8");
      if (/^\s*["']use client["']/.test(text)) client.push(name);
      // Built from parts, so the paid-code scan does not read this pattern as an import of its own.
      const local = new RegExp(["fr", 'om "\\./([A-Za-z]+)\\.js"'].join(""), "g");
      for (const m of text.matchAll(local)) walk(m[1]!);
    };
    walk("libraryReport");
    expect(client).toEqual([]);
  });
});
