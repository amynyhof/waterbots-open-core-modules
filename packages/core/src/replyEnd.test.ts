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

describe("cleanReplyEnd: the tag form (core 0.8.1)", () => {
  const SAY = "You said the well is hand-dug. Is it covered?";
  const tails = [
    `</reply><answers>["Yes","No","Not sure"]</answers>`,
    `</reply>\n<answers>[{"label":"A well","text":"A well"}]</answers>\n<handBack>none</handBack>\n<leftForNow>[]</leftForNow>`,
    `</reply><handBack>wellington</handBack>`,
    `</reply>`,
    `</REPLY><Answers>["a"]</Answers>`,
    `<answers><chip>A well</chip><chip>A pump</chip></answers>`,
    `</reply><answers>["Yes","No"]</answers>\n\`\`\``,
  ];
  test("a whole tail of tags after a finished sentence comes off, and every word before it stays", () => {
    for (const tail of tails) {
      const r = cleanReplyEndDetail(`${SAY}${tail.startsWith("<answers") ? " " : ""}${tail}`);
      expect(r.text, tail).toBe(SAY);
      expect(r.removed, tail).not.toBeNull();
      expect(r.kept, tail).toBeUndefined();
    }
  });
  test("a tail that stops short, never closes, has a stray word, another tag or anything after it is kept, and says so", () => {
    const attacks = [
      `${SAY}</reply><answers>["Yes","No"`, // stops short
      `${SAY}</reply><answers>["Yes","No"]`, // never closed
      `${SAY}</reply><answers>["Yes","No"]</answers> thanks`, // a word after it
      `${SAY}</reply> Thanks for your patience.`, // words after the closing tag
      `${SAY}</reply><answers>["Yes"]</answers><script>x</script>`, // another tag
      `${SAY}</reply><answers>[Yes, "No"]</answers>`.replace("[Yes, ", "<b>Yes</i> ["), // a body whose tags do not match
      `${SAY}</reply><answers>one</answers><answers>two`, // the second never closes
    ];
    for (const text of attacks) {
      const r = cleanReplyEndDetail(text);
      expect(r.text, text).toBe(text);
      expect(r.removed, text).toBeNull();
      expect(r.kept, text).toBe("the tail after an answer field is not only markup");
    }
  });
  test("real prose that names a tag stays, whole", () => {
    const prose = [
      "To close the reply you write </reply> and then list the chips.",
      "The <answers> element holds the chips, and <handBack> says who goes next.",
      "She asked whether </reply><answers> was a typo, and I said it was.",
      "Use <leftForNow> for the asks she set aside. Use <answers> for the chips.",
      `Short and sweet. <answers>`,
    ];
    for (const text of prose) {
      expect(cleanReplyEnd(text), text).toBe(text);
      expect(cleanReplyEndDetail(text).removed, text).toBeNull();
    }
  });
  test("the text before the tail must end a sentence, or nothing is cut", () => {
    const text = `Is the well covered, or is it${"</reply>"}<answers>["Yes"]</answers>`;
    expect(cleanReplyEnd(text)).toBe(text);
    expect(cleanReplyEndDetail(text).kept).toBeDefined();
  });
  test("a tag in the middle of a reply stays, and the JSON form still works beside it", () => {
    const middle = `Write </reply> to close it. Then wait.`;
    expect(cleanReplyEnd(middle)).toBe(middle);
    expect(cleanReplyEnd(`${SAY}", "handBack": "none", "answers": ["Yes"]}`)).toBe(SAY);
  });
});

describe("cleanReplyEnd: leaked tool-call markup, the parameter form (core 0.8.1)", () => {
  const SAY = "You said the well is hand-dug. Is it covered?";
  test("a whole run of parameters after a finished sentence comes off", () => {
    const tails = [
      `</parameter>\n<parameter name="answers">["Yes","No"]</parameter>`,
      `</parameter><parameter name="handBack">none</parameter><parameter name="leftForNow">[]</parameter>\n</invoke>`,
      `<parameter name="answers">[{"label":"A well","text":"A well"}]</parameter></invoke></function_calls>`,
      `</parameter>`,
      `</reply><parameter name='answers'>["Yes"]</parameter>`,
    ];
    for (const tail of tails) {
      const r = cleanReplyEndDetail(SAY + tail);
      expect(r.text, tail).toBe(SAY);
      expect(r.kept, tail).toBeUndefined();
    }
  });
  test("a tail that stops short, has another parameter, or has words in it is kept, and says so", () => {
    const attacks = [
      `${SAY}</parameter><parameter name="answers">["Yes","No"]`, // never closed
      `${SAY}</parameter><parameter name="answers">["Yes"]</parameter> and thanks`, // words after
      `${SAY}</parameter><parameter name="command">rm -rf x</parameter>`, // not one of our fields
      `${SAY}<parameter name="answers">["Yes"]</parameter><parameter name="other">x</parameter>`, // a second, unknown parameter
      `${SAY}</parameter> Please also note this.`, // words after the closing tag
    ];
    for (const text of attacks) {
      const r = cleanReplyEndDetail(text);
      expect(r.text, text).toBe(text);
      expect(r.removed, text).toBeNull();
    }
    expect(cleanReplyEndDetail(attacks[0]!).kept).toBe("the tail after an answer field is not only markup");
  });
  test("real prose that names a parameter stays, whole", () => {
    const prose = [
      `A <parameter name="answers"> holds the chips, as I said.`,
      "The tool call has one parameter for each field. Each ends with </parameter> and then the next begins.",
      `Put the chips in <parameter name="answers">["a"]</parameter> when you call it.`,
    ];
    for (const text of prose) {
      expect(cleanReplyEnd(text), text).toBe(text);
      expect(cleanReplyEndDetail(text).removed, text).toBeNull();
    }
  });
});
