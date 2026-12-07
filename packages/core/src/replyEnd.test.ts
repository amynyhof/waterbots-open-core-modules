import { describe, expect, test } from "vitest";
import { cleanReplyAndChips, cleanReplyEnd, cleanReplyEndDetail } from "./replyEnd";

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
      `${SAY}</reply><answers>["Yes","No"]</answers> thanks and bye`.replace("</answers> thanks and bye", "</answers>x"), // a stray letter after it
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
      `${SAY}</parameter><parameter name="answers">["Yes","No"`, // stops short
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

describe("cleanReplyEnd: harder cases on the tag and parameter forms (coach decisions on 109)", () => {
  const SAY = "You said the well is hand-dug. Is it covered?";
  const KEPT = "the tail after an answer field is not only markup";
  const stays = (text: string): void => {
    const r = cleanReplyEndDetail(text);
    // Nothing a person needs is cut: the text comes back exactly, and `kept` says why.
    expect(r.text, text).toBe(text);
    expect(r.removed, text).toBeNull();
    expect(r.kept, text).toBe(KEPT);
  };
  test("a partly closed parameter run is kept", () => {
    stays(`${SAY}</parameter><parameter name="answers">["Yes"]</parameter><parameter name="handBack">none`);
    stays(`${SAY}</parameter><parameter name="answers">["Yes"]</parameter><parameter name="handBack">none</para`);
    stays(`${SAY}<parameter name="answers">["Yes"]</parameter><parameter name="leftForNow">[]`);
    stays(`${SAY}<parameter name="answers">["Yes"</parameter></invoke>`.replace('["Yes"</', '["Yes"</'));
  });
  test("nested tags that do not balance are kept", () => {
    stays(`${SAY}</reply><answers><chip>A well</answers>`);
    stays(`${SAY}</reply><answers><chip>A well</chip></chip></answers>`);
    stays(`${SAY}</reply><answers><a><b>x</a></b></answers>`);
    stays(`${SAY}</parameter><parameter name="answers"><chip>A well</parameter>`);
  });
  test("a body that is almost JSON with a stray word is kept", () => {
    stays(`${SAY}</reply><answers>["Yes","No"] and maybe</answers>`.replace(" and maybe", " maybe]"));
    stays(`${SAY}</parameter><parameter name="answers">["Yes", "No",]</parameter>`.replace("]</parameter>", "] stray</parameter>"));
    stays(`${SAY}</reply><handBack>none, wellington</handBack><answers>[1,2</answers>`);
  });
  test("a sentence that ends right on the first tag of a tail that is not whole is kept, whole", () => {
    stays(`${SAY}</reply><answers>["Yes"`);
    stays(`${SAY}<answers>`);
    stays(`${SAY}</parameter>and then she added a thought.`);
    stays(`${SAY}<parameter name="answers">`);
    stays(`${SAY}</reply><answers>["Yes"]</answers> Thanks.`);
  });
  test("a whole tail still comes off right after the same sentence, so the line between them is the tail's completeness only", () => {
    expect(cleanReplyEnd(`${SAY}</reply><answers>["Yes"]</answers>`)).toBe(SAY);
    expect(cleanReplyEnd(`${SAY}</parameter><parameter name="answers">["Yes"]</parameter>`)).toBe(SAY);
  });
});

describe("cleanReplyEnd: the three cases from the paid site's pull request 392 (the walk of 6 Dec)", () => {
  const SAY = "Grants help.";
  test("an unclosed leak at the end comes off, and the chips come with it", () => {
    const text = `${SAY}</reply>
<parameter name="answers">["More"]`;
    const r = cleanReplyEndDetail(text);
    expect(r.text).toBe(SAY);
    expect(r.removed).toContain("answers");
    expect(r.kept).toBeUndefined();
    expect(r.answers).toEqual(["More"]);
    const tag = cleanReplyEndDetail(`${SAY}</reply><answers>["More","Less"]`);
    expect(tag.text).toBe(SAY);
    expect(tag.answers).toEqual(["More", "Less"]);
  });
  test("an open last element is cut only when it is the only one, and only when its body is a whole array or value", () => {
    for (const text of [
      `${SAY}</reply><parameter name="answers">["More"`, // the array stops short
      `${SAY}</reply><parameter name="answers">More`, // not an array
      `${SAY}</reply><parameter name="handBack">none`, // a bare word may be a word cut short
      `${SAY}</reply><parameter name="answers">["More"]</parameter><parameter name="leftForNow">[]`, // a run with a last element left open
      `${SAY}</reply><parameter name="answers">["More"] and then some words`,
    ]) {
      const r = cleanReplyEndDetail(text);
      expect(r.text, text).toBe(text);
      expect(r.removed, text).toBeNull();
    }
  });
  test("a leaked field with another name (such as place) comes off, whole, and only from the closed list", () => {
    const text = `${SAY}</reply><parameter name="place">Kenya</parameter><parameter name="answers">["More"]</parameter></invoke>`;
    const r = cleanReplyEndDetail(text);
    expect(r.text).toBe(SAY);
    expect(r.answers).toEqual(["More"]);
    expect(cleanReplyEnd(`${SAY}<parameter name="route">"none"</parameter>`)).toBe(SAY);
    for (const stays of [
      `${SAY}<parameter name="command">rm -rf x</parameter>`, // a name not on the list
      `${SAY}<parameter name="place">Kenya <b>and more</b></parameter>`, // a tag inside the value
      `${SAY}<parameter name="place">${"x".repeat(200)}</parameter>`, // too long to be a value
      `${SAY}<parameter name="place">Kenya</parameter> and some words`, // words after it
      `The tool has a <parameter name="place">Kenya</parameter> field.`, // prose that names one
    ]) {
      expect(cleanReplyEnd(stays), stays).toBe(stays);
    }
  });
  test("the chips are not lost when a whole leak is cut", () => {
    const text = `Is it covered?</reply><parameter name="answers">["Yes","No"]</parameter>`;
    const r = cleanReplyAndChips(text, []);
    expect(r.text).toBe("Is it covered?");
    expect(r.chips).toEqual(["Yes", "No"]);
    // The model's own field wins when it gave chips that hold; a chip is still checked as readChips checks it.
    expect(cleanReplyAndChips(text, ["Not sure"]).chips).toEqual(["Not sure"]);
    expect(cleanReplyAndChips("Grants help.</reply><answers>[\"More\"]", []).chips).toEqual([]);
    const json = cleanReplyAndChips(`Is it covered?", "handBack": "none", "answers": ["Yes", "No"]}`, undefined);
    expect(json.text).toBe("Is it covered?");
    expect(json.chips).toEqual(["Yes", "No"]);
  });
});
