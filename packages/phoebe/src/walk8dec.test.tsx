// The free preview's walk of 8 Dec 2026: Phoebe's words. Every project here is made up.
import { describe, expect, test } from "vitest";
import { PHOEBE_PROMPT_MD } from "./generated/prompt.generated";
import { PHOEBE_TOOL_MD } from "./generated/tool.generated";
import { toolWords } from "./instructions";
import { replySoFar } from "./stream";
import { phoebeNotesBlock, readPhoebeAnswer } from "./turn";

const reply = (text: string) => readPhoebeAnswer({ reply: text })!.reply;

describe("she says hi", () => {
  test("her opening is told to start with a short hi, and a hello survives taking her name out", () => {
    for (const introduced of [true, false]) expect(phoebeNotesBlock({ opened: true, introduced })).toMatch(/a short, warm hi first/);
    expect(PHOEBE_PROMPT_MD).toMatch(/a short, warm hi first/);
    expect(reply("Hi there. Your spring project sounds worthwhile. Shall we begin?")).toBe("Hi there. Your spring project sounds worthwhile. Shall we begin?");
    expect(reply("Hi, I'm Phoebe. Shall we look at your spring project?")).toBe("Hi. Shall we look at your spring project?");
  });
});

describe("she answers the person first", () => {
  test("the stock opener is gone from her instructions and from the start of a reply", () => {
    expect(PHOEBE_PROMPT_MD).not.toMatch(/one line saying you fill in the eligibility check/);
    expect(reply("I fill in the eligibility check in the middle of the screen as we talk. A 2023 start settles one thing. When did people last test the water?")).toBe(
      "A 2023 start settles one thing. When did people last test the water?",
    );
    expect(reply("A 2023 start settles one thing, and the check fills in as we talk.")).toBe("A 2023 start settles one thing, and the check fills in as we talk.");
  });
});

describe("her closing is her verdict only", () => {
  test("neither her instructions nor her tool text hands her the later rows or the agents at later steps", () => {
    const tool = toolWords(PHOEBE_TOOL_MD);
    expect(PHOEBE_TOOL_MD).toContain("The rows you show once and never ask");
    expect(tool).not.toContain("The rows you show once and never ask");
    for (const name of ["Goldie", "Reggie", "Monty", "Audrey", "Nothing on this pathway is a row here yet"]) expect(tool, name).not.toContain(name);
    expect(tool).toContain("The carbon pathway");
    expect(PHOEBE_PROMPT_MD).not.toMatch(/rows done later|rows that are acted on later/);
    expect(phoebeNotesBlock({ eligibilityDone: true })).toMatch(/Close with your verdict only/);
  });
});

describe("American spelling in every line she writes", () => {
  test("a reply, a question, a topic and the words shown while she writes", () => {
    expect(reply("Is your organisation's organisational plan written?")).toBe("Is your organization's organizational plan written?");
    expect(readPhoebeAnswer({ reply: "x?", abstained: true, abstentionTopic: "organisation fees" })?.abstentionTopic).toBe("organization fees");
    expect(replySoFar('{"needCards":"none","reply":"Which organisation runs the pumps?')).toBe("Which organization runs the pumps?");
  });
});
