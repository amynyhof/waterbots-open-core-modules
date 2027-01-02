// F1.103: a pick from the agent's own chips is an easy turn. Made-up words only.
import { describe, expect, it } from "vitest";
import { pickedChip } from "./useConversation.js";
import type { Turn } from "./evidence.js";

const her: Turn = { role: "agent", text: "How do people get water today?", evidence: [], buttons: [{ label: "They boil it" }, { label: "I'm not sure" }] };

describe("pickedChip (F1.103)", () => {
  it("is true for one of her chips, picked or typed the same", () => {
    expect(pickedChip([her], "They boil it")).toBe(true);
    expect(pickedChip([her], " they boil it ")).toBe(true);
  });
  it("is false for her own words typed differently, or with no chips", () => {
    expect(pickedChip([her], "They boil it over charcoal most days")).toBe(false);
    expect(pickedChip([{ role: "agent", text: "Hello", evidence: [] }], "Hello")).toBe(false);
  });
  it("reads only the agent's own last turn, never a copied one", () => {
    const copied: Turn = { role: "agent", text: "Meet Phoebe", evidence: [], speaker: "wellington" as never, buttons: [{ label: "Keep chatting" }] };
    expect(pickedChip([her, copied], "Keep chatting")).toBe(false);
  });
});
