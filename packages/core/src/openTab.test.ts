// The open tab (shared console page, rule 42; the coach, 29 Nov 2026): one fact every agent reads the same way.
import { describe, expect, it } from "vitest";
import { AGENT_TABS, doorBlock, doorFactLines, openTabLine } from "./places";

const door = { savedProject: false, changesKept: "on save", recordPage: false } as const;

describe("which of its tabs the person has open", () => {
  it("is one fact, with leave to offer in the agent's own words, and no line to say", () => {
    expect(AGENT_TABS).toEqual(["chat", "tool", "knowledge", "credentials"]);
    expect(openTabLine("tool")).toBe("The person has your tool open, with your chat beside it. You may offer, in your own words, to explain it or to keep chatting.");
    expect(openTabLine("tool", "the eligibility check")).toMatch(/^The person has the eligibility check open/);
    expect(openTabLine("tool")).not.toMatch(/Tool tab/);
    expect(openTabLine("chat")).toBe("The person has your Chat tab open.");
    expect(openTabLine(undefined)).toBeNull();
    for (const tab of AGENT_TABS) expect(openTabLine(tab)).not.toMatch(/"/);
  });
  it("reaches every agent through the door's facts, which every agent reads", () => {
    expect(doorFactLines("free-site", { ...door, openTab: "knowledge" })).toContain(openTabLine("knowledge"));
    expect(doorBlock("paid-site", { ...door, openTab: "credentials" })).toContain("- The person has your Credentials page open");
    expect(doorFactLines("free-site", door).join(" ")).not.toContain("tab open");
  });
});
