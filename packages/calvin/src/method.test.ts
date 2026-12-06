import { describe, expect, test } from "vitest";
import { technologyToMethod } from "./agent";
import { technologyToMethod as inScreen } from "./modules/calvin/screen/method";

describe("technologyToMethod, exported from his agent entry (0.14.1)", () => {
  test("is the one copy: a site imports it from the entry and deletes its own", () => {
    expect(technologyToMethod).toBe(inScreen);
  });
  test("CWS runs Method 1, HWT runs Method 2, anything else runs none", () => {
    expect(technologyToMethod("CWS")).toBe(1);
    expect(technologyToMethod("HWT")).toBe(2);
    expect(technologyToMethod("other")).toBeUndefined();
    expect(technologyToMethod(undefined)).toBeUndefined();
  });
});
