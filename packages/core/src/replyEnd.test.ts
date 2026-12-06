import { describe, expect, test } from "vitest";
import { cleanReplyEnd, cleanReplyEndDetail } from "./replyEnd";

const SAID = "Thanks. Which kind of project is this?";

describe("cleanReplyEnd: the answer's own markup at the end of a reply", () => {
  const leaked = [
    `${SAID}", "handBack": "none", "leftForNow": [], "answers": ["A well", "A pump", "Not sure"]}`,
    `${SAID}","handBack":"none","answers":[{"label":"A well","text":"A well"}]}`,
    `${SAID}\n\n"leftForNow": [], "handBack": "wellington"}`,
    `${SAID}", "answers": ["A well", "A pu`,
    `${SAID}", "answers": [`,
    `${SAID}"\n}`.replace('"\n}', '", "handBack": "none"\n}'),
    "```json\n" + `{"reply": "x"}` + "\n```", // not at the end of real text: left for the next test
  ];
  test("takes the markup off and keeps every word before it", () => {
    for (const text of [leaked[0]!, leaked[1]!, leaked[2]!, leaked[5]!]) expect(cleanReplyEnd(text), text).toBe(SAID);
  });
  test("a tail that stops short is not a whole object, so it is kept and says so", () => {
    for (const text of [leaked[3]!, leaked[4]!]) {
      const r = cleanReplyEndDetail(text);
      expect(r.text, text).toBe(text);
      expect(r.removed).toBeNull();
      expect(r.kept).toBeDefined();
    }
  });
  test("a code fence that opened the markup goes with it", () => {
    expect(cleanReplyEnd(`${SAID}\n\n\`\`\`json\n{"handBack": "none", "answers": []}\n\`\`\``)).toBe(SAID);
  });
  test("says what it took off", () => {
    const r = cleanReplyEndDetail(`${SAID}", "handBack": "none"}`);
    expect(r.text).toBe(SAID);
    expect(r.removed).toContain("handBack");
  });
});

describe("cleanReplyEnd: real words are never cut", () => {
  test("sentences with quotes, brackets and braces come back unchanged", () => {
    const real = [
      `She asked about "answers": a word the guide uses for the chips.`,
      `Your site is {north of the river} [see the map], "near the old well".`,
      `The form has a "handBack" box, which you can ignore.`,
      `Use the list [1, 2, 3] and the set {a, b}: both are fine, "yes" or "no".`,
      `Leave it. "answers": it is hard to say, though.`,
      "No markup here at all.",
      "",
    ];
    for (const text of real) {
      expect(cleanReplyEnd(text), text).toBe(text);
      expect(cleanReplyEndDetail(text).removed, text).toBeNull();
    }
  });
  test("a field name followed by words is left alone, and says so", () => {
    const text = `Fine. "answers": these are words, not markup`;
    const r = cleanReplyEndDetail(text);
    expect(r.text).toBe(text);
    expect(r.kept).toBeDefined();
  });
  test("adversarial prose survives: a whole-looking object after words that are not a finished sentence, extra words after the object, and a field the model was only talking about", () => {
    const attacks = [
      `Here is how the tool reads it, with {"answers": []}`, // a whole object, but the prose before it has not ended
      `Fine. "answers": ["A well"]} and then she left`, // words after the object
      `She wrote "handBack": "none", "answers": [1, 2]} in the margin, and I agree`, // a whole object, then more prose
      `Ready. "answers": ["A well"], "x": }`, // not valid JSON
      `Done. "handBack": "none", "answers": [{"label": "a"}`, // a missing bracket
      `Look at this: "answers": ["a", "b"]}`, // the prose before it ends in a colon, not a sentence
    ];
    for (const text of attacks) {
      const r = cleanReplyEndDetail(text);
      expect(r.text, text).toBe(text);
      expect(r.removed, text).toBeNull();
    }
  });
  test("only the end is touched: markup in the middle stays", () => {
    const text = `One "handBack": "none", then more words follow here.`;
    expect(cleanReplyEnd(text)).toBe(text);
  });
});
