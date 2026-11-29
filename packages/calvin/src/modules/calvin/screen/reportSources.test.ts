// The documents his report points to are the ones his index of public sources holds, word for word (rule 47).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ALL_CALVIN_SOURCES, calvinSources } from "./reportSources";

const index = readFileSync(new URL("../../../sources/public-index.yaml", import.meta.url), "utf8");

describe("his report's sources", () => {
  it("each has the title and the address his index holds", () => {
    for (const s of ALL_CALVIN_SOURCES) {
      const entry = index.slice(index.indexOf(`id: "${s.id}"`));
      expect(index, s.id).toContain(`id: "${s.id}"`);
      expect(entry.slice(0, entry.indexOf("rights:")), s.id).toContain(`title: "${s.title}${s.id === "gs-429-v1-methodology" ? " (legacy)" : ""}"`);
      expect(entry.slice(0, entry.indexOf("rights:")), s.id).toContain(`canonical_url: "${s.link}"`);
    }
  });
  it("a run lists only the documents it points to, the current method first", () => {
    expect(calvinSources({ v2: true, transition: false, ageSplit: false, householdSize: false }).map((s) => s.id)).toEqual(["gs-429-v2-methodology", "gs-457-daf", "a64-amt-009-fnrb"]);
    expect(calvinSources({ v2: true, transition: true, ageSplit: true, householdSize: true }).map((s) => s.id)).toEqual(["gs-429-v2-methodology", "gs-429-v1-methodology", "gs-457-daf", "a64-amt-009-fnrb", "un-wpp-2024-pop-age1", "un-hh-size-2022"]);
  });
});
