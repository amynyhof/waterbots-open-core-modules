// F1.103: one effort setting, read by both sites.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PHOEBE_EFFORT, phoebeEffort } from "./effort.js";

const config = readFileSync(new URL("./agents/phoebe/config.yaml", import.meta.url), "utf8");

describe("phoebeEffort (F1.103)", () => {
  it("is quick on her hello, while her check waits, and on a pick from her chips", () => {
    expect(phoebeEffort({ opened: true })).toBe("low");
    expect(phoebeEffort({ waits: true })).toBe("low");
    expect(phoebeEffort({ picked: true })).toBe("low");
  });
  it("keeps full thinking for a typed answer", () => {
    expect(phoebeEffort({})).toBe("medium");
  });
  it("matches her config", () => {
    expect(config).toMatch(new RegExp(`^effort: ${PHOEBE_EFFORT.full}\\b`, "m"));
    expect(config).toMatch(new RegExp(`^quick_effort: ${PHOEBE_EFFORT.quick}\\b`, "m"));
  });
});
