// The walks of 10 Dec 2026 on core 0.8.4: the hand-off button waits until Wellington has nothing left to ask, and a possessive of a name
// that ends in "s" takes only an apostrophe. Every project here is made up.
import { describe, expect, test } from "vitest";
import { possessive } from "@waterbots/core/projectWords";
import { checkWellingtonTurn } from "./turn";

const asking = {
  reply: "Before Phoebe looks at it, I just need a couple of basics. Where does the water come from today?",
  route: "eligibility",
  abstained: false,
  asking: "waterSource",
};

describe("item 2: the hand-off button waits until he is done", () => {
  test("a reply that asks the visitor a fact draws no hand-off, whatever route the model set", () => {
    const out = checkWellingtonTurn(asking, { place: "free-site", messages: ["We are drilling a borehole in a made-up valley."] });
    expect(out.ok && out.answer.route).toBe("none");
    expect(out.ok && out.answer.asking).toBe("waterSource");
  });
  test("once he asks nothing, the route stands", () => {
    const { asking: _a, ...done } = asking;
    const out = checkWellingtonTurn({ ...done, reply: "That is everything I need. Phoebe will look at eligibility with you now." }, { place: "free-site", messages: ["It is a new borehole, people drink it."] });
    expect(out.ok && out.answer.route).toBe("eligibility");
  });
});

describe("item 3: possessives", () => {
  test("a name that ends in s takes only an apostrophe", () => {
    expect(possessive("Walk test pumps")).toBe("Walk test pumps'");
    expect(possessive("Kibera wells ")).toBe("Kibera wells'");
    expect(possessive("Lake Ndoto borehole")).toBe("Lake Ndoto borehole's");
    expect(possessive("Phoebe")).toBe("Phoebe's");
    expect(possessive("")).toBe("");
  });
});
