// The walks of 11 Dec on core 0.8.5, item 3: she asked what powers the pump, the person tapped "Solar", and the record stayed blank. Every
// project here is made up.
import { describe, expect, test } from "vitest";
import { newProjectRecord } from "@waterbots/core/record";
import { PHOEBE_ANSWER_SCHEMA } from "./instructions";
import { HER_FACTS, addPhoebeFacts } from "./learned";
import { openedAnswer, readPhoebeAnswer } from "./turn";
import { EMPTY_SHEET, applyUpdates, eligibilityProgress } from "./worksheet";

const OPENING = "It's a made-up community borehole with a pump.";
const answer = (extra: Record<string, unknown>, known: { asked?: string; messages?: readonly string[] }) =>
  readPhoebeAnswer({ reply: "Thank you.", answers: [], ...extra }, known);

describe("what powers the pump reaches the record", () => {
  test("her answer has a place for it", () => {
    expect(HER_FACTS).toContain("pumpPower");
    const context = (PHOEBE_ANSWER_SCHEMA.properties as Record<string, { properties?: Record<string, unknown> }>).context!;
    expect(Object.keys(context.properties!)).toContain("pumpPower");
  });

  test("the chip they chose, with her context, is kept and written with the person as its source", () => {
    const got = answer({ context: { pumpPower: "solar" }, heard: [{ fact: "pumpPower", words: "Solar" }] }, { asked: "pumpPower", messages: [OPENING, "Solar"] });
    expect(got?.context).toEqual({ pumpPower: "solar" });
    const record = addPhoebeFacts(newProjectRecord(), got!.context!).record;
    expect(record.facts.pumpPower).toMatchObject({ value: "solar", source: { by: "person", note: "given to phoebe" } });
  });

  test("the chip they chose is kept even when she left it out of her answer", () => {
    expect(answer({}, { asked: "pumpPower", messages: [OPENING, "Solar"] })?.context).toEqual({ pumpPower: "solar" });
    expect(answer({}, { asked: "pumpPower", messages: [OPENING, "It runs on a diesel generator."] })?.context).toEqual({ pumpPower: "diesel" });
  });

  test("never guessed: another value than their words, a question, a denial, two powers, or no question asked keeps nothing", () => {
    expect(answer({ context: { pumpPower: "grid" }, heard: [{ fact: "pumpPower", words: "Solar" }] }, { asked: "pumpPower", messages: [OPENING, "Solar"] })?.context).toBeUndefined();
    for (const said of ["Solar?", "Not solar", "Solar and diesel", "Not sure"]) {
      expect(answer({}, { asked: "pumpPower", messages: [OPENING, said] })?.context, said).toBeUndefined();
    }
    // Not asked: a bare word in passing is not an answer, and she put nothing in her context.
    expect(answer({}, { messages: [OPENING, "Solar"] })?.context).toBeUndefined();
    // Asked again in this reply: not given yet.
    expect(answer({ asking: "pumpPower" }, { asked: "pumpPower", messages: [OPENING, "Solar"] })?.context).toBeUndefined();
    // No messages: nothing is kept.
    expect(answer({ context: { pumpPower: "solar" }, heard: [{ fact: "pumpPower", words: "Solar" }] }, {})?.context).toBeUndefined();
  });
});

// From the free site's session: a "Met" on a "does this apply" row stayed "Met", so the path's badge found no "Applies".
describe("a 'does this apply' row takes only Applies or Does not apply", () => {
  const BECAUSE = "Made-up reason for a test.";
  test("her answer: a Met on W1 or T1 is Applies, a Not met is Does not apply, anything else is dropped", () => {
    const got = readPhoebeAnswer({
      reply: "Thanks.",
      rows: [
        { pack: "vwba-2.0", id: "W1", state: "met", because: BECAUSE },
        { pack: "gs-paa-v2.0", id: "T1", state: "blocked", because: BECAUSE },
        { pack: "gs-paa-v2.0", id: "T2", state: "unknown", because: BECAUSE },
        { pack: "gs-paa-v2.0", id: "T3", state: "blocked" },
      ],
      pathways: [{ pack: "vwba-2.0", id: "W2", state: "met" }],
    })!;
    expect(got.rows).toEqual([]);
    expect(got.pathways).toEqual([
      { pack: "vwba-2.0", id: "W1", state: "applies", because: BECAUSE },
      { pack: "gs-paa-v2.0", id: "T1", state: "does-not-apply", because: BECAUSE },
      { pack: "vwba-2.0", id: "W2", state: "applies" },
    ]);
  });

  test("where she also wrote the row as a pathway, her pathway answer is the one kept", () => {
    const got = readPhoebeAnswer({
      reply: "Thanks.",
      rows: [{ pack: "vwba-2.0", id: "W1", state: "met", because: BECAUSE }],
      pathways: [{ pack: "vwba-2.0", id: "W1", state: "does-not-apply", because: BECAUSE }],
    })!;
    expect(got.pathways).toEqual([{ pack: "vwba-2.0", id: "W1", state: "does-not-apply", because: BECAUSE }]);
  });

  test("the worksheet: a row update of Met on W1 is saved as Applies, and the criteria count does not move", () => {
    const sheet = applyUpdates(EMPTY_SHEET, { rows: [{ pack: "vwba-2.0", id: "W1", state: "met", because: BECAUSE }, { pack: "gs-paa-v2.0", id: "T1", state: "blocked", because: BECAUSE }] });
    expect(sheet.rows["vwba-2.0"]?.W1?.state).toBe("applies");
    expect(sheet.rows["gs-paa-v2.0"]?.T1?.state).toBe("does-not-apply");
    const before = eligibilityProgress(EMPTY_SHEET, [{ pack: "vwba-2.0" }, { pack: "gs-paa-v2.0" }]).map((p) => [p.met, p.of]);
    const after = eligibilityProgress(sheet, [{ pack: "vwba-2.0" }, { pack: "gs-paa-v2.0" }]).map((p) => [p.met, p.of]);
    expect(after).toEqual(before);
  });
});

// From the paid site's session: when she opens by asking for a fact, the tap that answers it is tied to her question.
describe("her opening turn keeps the question it asks", () => {
  test("asking survives the opened turn, so the next tap is kept", () => {
    const opened = openedAnswer(readPhoebeAnswer({ reply: "Hi. What powers the pump?", answers: ["Solar", "Diesel"], asking: "pumpPower" })!);
    expect(opened.asking).toBe("pumpPower");
    expect(answer({}, { asked: opened.asking!, messages: ["Solar"] })?.context).toEqual({ pumpPower: "solar" });
  });
});

// Grok's attack on 119, items 5 and 6.
describe("Grok's attack on 119: the question just asked, and the opening turn", () => {
  test("item 5: she asked what powers the pump earlier, then asked something else; a tapped 'Solar' is kept nowhere", () => {
    // Turn 1 asked what powers the pump. The person answered something else, and turn 2 asked the stage. The site passes turn 2's asking.
    const turn2 = readPhoebeAnswer({ reply: "Is it running yet?", answers: ["Running", "Being built"], asking: "stage" }, { asked: "pumpPower", messages: [OPENING, "Let me check."] })!;
    expect(turn2.context).toBeUndefined();
    const messages = [OPENING, "Let me check.", "Solar"];
    // She leaves it out: nothing. She hands it in all the same: still nothing, because a bare chip answers only the question just asked.
    expect(answer({}, { asked: turn2.asking!, messages })?.context).toBeUndefined();
    expect(answer({ context: { pumpPower: "solar" }, heard: [{ fact: "pumpPower", words: "Solar" }] }, { asked: turn2.asking!, messages })?.context).toBeUndefined();
  });

  test("item 6: the opening turn keeps only her words, her chips and her question", () => {
    const read = readPhoebeAnswer({
      reply: "Hi. What powers the pump?",
      answers: ["Solar", "Diesel"],
      asking: "pumpPower",
      cited: ["water:eligibility/4"],
      needCards: "carbon:routes",
      learnMore: "baseline survey",
      rows: [{ pack: "vwba-2.0", id: "1", state: "met", because: "Made-up." }],
    })!;
    const withExtra = { ...read, focus: "made-up-key", madeUpField: "kept nowhere", askAgain: { rows: {}, sorts: {} } } as typeof read;
    const opened = openedAnswer(withExtra);
    expect(opened).toEqual({
      reply: read.reply,
      answers: ["Solar", "Diesel"],
      asking: "pumpPower",
      cited: [],
      rows: [],
      pathways: [],
      sorts: [],
      needCards: "none",
      handBack: "none",
      showTool: false,
      learnMore: "",
      abstained: false,
    });
  });
});
