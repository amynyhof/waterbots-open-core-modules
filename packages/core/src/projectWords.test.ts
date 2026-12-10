import { describe, expect, test } from "vitest";
import { CLASS_WORDS, PROJECT_TYPE_WORDS, STAGE_WORDS, classWords, possessive, stageWords, typeWords } from "./projectWords";
import { PROJECT_STAGES, PROJECT_TYPE_IDS } from "./record";
import { TECHNOLOGY_CLASSES } from "./technologyLabels";

describe("the words for a project's type and stage, one copy", () => {
  test("the ids are the record's, in its order, each with a name and one plain sentence", () => {
    expect(PROJECT_TYPE_WORDS.map((t) => t.id)).toEqual([...PROJECT_TYPE_IDS]);
    expect(STAGE_WORDS.map((s) => s.id)).toEqual([...PROJECT_STAGES]);
    expect(CLASS_WORDS.map((c) => c.id)).toEqual([...TECHNOLOGY_CLASSES]);
    for (const t of [...PROJECT_TYPE_WORDS, ...CLASS_WORDS]) expect([t.name !== "", t.plain !== ""]).toEqual([true, true]);
  });
  test("no type asks for a class", () => {
    expect(PROJECT_TYPE_WORDS.map((t) => t.plain).join("\n")).not.toMatch(/class/);
  });
  test("each look-up finds its words, and an unknown id finds none", () => {
    expect(typeWords("C-19")?.name).toBe("Access to potable water supply");
    expect(classWords("HWT")?.name).toBe("Household water treatment technologies");
    expect(stageWords("paper")?.words).toBe("planning");
    expect([typeWords("HWT"), classWords("C-19"), stageWords("planned")]).toEqual([undefined, undefined, undefined]);
  });
});

// The walks of 10 Dec, and Grok's attack on 117. Every name here is made up.
describe("a name's possessive", () => {
  test("a name that ends in s takes only an apostrophe; any other takes 's", () => {
    expect(possessive("Walk test pumps")).toBe("Walk test pumps'");
    expect(possessive("Kibera wells ")).toBe("Kibera wells'");
    expect(possessive("Lake Ndoto borehole")).toBe("Lake Ndoto borehole's");
    expect(possessive("Phoebe")).toBe("Phoebe's");
  });
  test("x and z take 's, as English does", () => {
    expect(possessive("Max")).toBe("Max's");
    expect(possessive("Alex")).toBe("Alex's");
    expect(possessive("Lake Oz")).toBe("Lake Oz's");
  });
  test("a name already ending in an apostrophe is kept as it is", () => {
    expect(possessive("James'")).toBe("James'");
    expect(possessive("Valley wells’")).toBe("Valley wells’");
  });
  test("quote marks around the name, or left at its end, are dropped first", () => {
    expect(possessive("\"Kibera wells\"")).toBe("Kibera wells'");
    expect(possessive("“River pump”")).toBe("River pump's");
    expect(possessive("River pump\"")).toBe("River pump's");
    expect(possessive("Bob'")).toBe("Bob's");
  });
  test("an empty name, or one of only spaces or quote marks, gives nothing", () => {
    expect([possessive(""), possessive("   "), possessive("\"\"")]).toEqual(["", "", ""]);
  });
});
