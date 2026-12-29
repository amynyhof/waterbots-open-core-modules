// The paid preview's walk of 7 Dec 2026 on core 0.8.2: what core fixes. Every project here is made up.
import { describe, expect, test } from "vitest";
import { agentMap, joiningCalculators } from "./agentMap";
import { checkAnswerFacts } from "./factGuard";
import { wordsSay } from "./factWords";
import { addGivenFacts, newProjectRecord, type PathwayReading } from "./record";
import { agentNeeds } from "./facts";
import { sealFacts } from "./seal";
import { withoutSelfIntro } from "./selfIntro";
import { americanSpelling } from "./spelling";
import { runWalk, type WalkScript } from "./walk";
import { withBasics } from "../test-helpers/basics";

const SAID = "It's community hand pumps in Kenya that people already use. The water isn't safe at the source, so we add chlorine at the pumps where people collect it.";

describe("item 1: the stated safety of the source is kept, and Violet joins", () => {
  test("the words that say it: 'isn't safe at the source' is NOT safe, and only that", () => {
    expect(wordsSay("sourceSafe", false, "The water isn't safe at the source, so we add chlorine at the pumps where people collect it.")).toBe(true);
    expect(wordsSay("sourceSafe", true, "The water isn't safe at the source")).toBe(false);
    for (const said of ["the water is not safe", "it is unsafe", "the water is contaminated", "the river water is dirty", "not safe to drink", "it isn't clean", "the water is not safe at all"]) {
      expect(wordsSay("sourceSafe", false, said), said).toBe(true);
      expect(wordsSay("sourceSafe", true, said), said).toBe(false);
    }
    // A YES needs words that place the safety at the source (Grok's attack on 113).
    for (const said of ["the source water is safe", "the water at the source is safe to drink", "it is safe before treatment", "straight from the well it is clean and drinkable"]) {
      expect(wordsSay("sourceSafe", true, said), said).toBe(true);
      expect(wordsSay("sourceSafe", false, said), said).toBe(false);
    }
    // Bare "safe to drink", and words about treated or delivered water, never fill it. An answer to a question that asked about the source places it.
    for (const said of ["the water is safe to drink", "it is clean and drinkable", "it is safe to drink after treatment", "we make it safe", "the water is safe to drink once chlorinated", "the treated water is safe", "safe at the tap"]) {
      expect(wordsSay("sourceSafe", true, said), said).toBe(false);
    }
    expect(wordsSay("sourceSafe", true, "yes, it is safe to drink", { asked: true })).toBe(true);
    expect(wordsSay("sourceSafe", true, "it is safe to drink once chlorinated", { asked: true })).toBe(false);
  });
  test("words that do not plainly say it, or say it both ways, or ask it, fill nothing", () => {
    for (const said of ["yes", "community hand pumps in Kenya", "it isn't safe, so we make it safe", "is the water safe?", "Is the water safe at the source?"]) {
      expect(wordsSay("sourceSafe", false, said), said).toBe(false);
      expect(wordsSay("sourceSafe", true, said), said).toBe(false);
    }
  });
  test("said in the opening words, it is kept: it is not only taken as the answer to a question", () => {
    const fact = { key: "sourceSafe", name: "whether the source water is safe", value: false };
    const heard = [{ fact: "sourceSafe", words: "The water isn't safe at the source" }];
    expect(checkAnswerFacts([fact], { messages: [SAID], heard }).kept).toEqual(["sourceSafe"]);
    // The same fact marked as an answer only (the old way) is refused: that was the break.
    expect(checkAnswerFacts([{ ...fact, onlyAsAnswer: true }], { messages: [SAID], heard }).refused[0]?.why).toBe("not the question just asked");
    // A bare "yes" to another question fills nothing.
    expect(checkAnswerFacts([fact], { messages: [SAID, "Yes"], heard: [{ fact: "sourceSafe", words: "Yes" }] }).kept).toEqual([]);
  });
  test("the walk's project, replayed in the journey: the stated safety is on the record, Violet joins, and no fact is asked twice", () => {
    const likely = (): PathwayReading => ({ reading: "likely", reason: "A made-up reason.", wouldChange: "Nothing here.", source: { by: "phoebe", note: "her check" } });
    const script: WalkScript = {
      volunteered: { type: "C-19", waterSource: "existing", treatment: "central", sourceSafe: false, placeWords: "Hand pumps in Kenya" },
      answers: {
        name: { name: "A made-up hand pump project" },
        does: { does: "Hand pumps for a made-up village in Kenya" },
        homeUse: { homeUse: "yes" },
        // What the person tells Phoebe goes into the record, so nobody asks it again.
        stage: { stage: "running" },
        technologyClass: { technologyClass: "CWT" as never },
        country: { country: "KEN" },
        "population.served": { population: { served: 400, mode: "people" } },
        "population.mode": { population: { mode: "people" } },
        accessLevel: { accessLevel: "full" },
        withoutProjectM3PerYear: { withoutProjectM3PerYear: 0 },
        creditedUnderV1: { creditedUnderV1: false },
      },
      readings: { vwba: likely(), carbon: { ...likely(), reading: "unlikely" } },
    };
    const walk = runWalk(script, { place: "paid-site" });
    expect(walk.record.facts.sourceSafe?.value).toBe(false);
    expect(walk.record.ruling?.pathways.vwba).toMatchObject({ inPlay: true, methods: ["vwba-d3"] });
    expect(joiningCalculators(agentMap({ place: "paid-site", record: walk.record }).pathways)).toEqual(["violet"]);
    expect(walk.askedTwice).toEqual([]);
    expect(walk.asked.map((a) => a.fact)).not.toContain("sourceSafe");
    expect(walk.asked.filter((a) => a.fact === "stage").length).toBeLessThanOrEqual(1);
  });
  test("what the person tells Phoebe is in the record, with the person as its source, so no agent has a blank stage to ask", () => {
    const before = withBasics(newProjectRecord());
    const after = addGivenFacts(before, "phoebe", { stage: "running" }).record;
    expect(after.facts.stage).toMatchObject({ value: "running", source: { by: "person", note: "given to phoebe" } });
  });
});

describe("item 3: no self-introduction and no 'welcome' under a header that names the agent", () => {
  test("Phoebe's own opening: the name, the role and the welcome go; what she will do stays, in the first person", () => {
    expect(withoutSelfIntro("Hello, and welcome. I'm Phoebe, and my job is to find which funding paths might suit your project. Shall we begin?", "Phoebe")).toBe(
      "I will find which funding paths might suit your project. Shall we begin?",
    );
    expect(withoutSelfIntro("Hi there! I am Phoebe, the eligibility agent. I find which funding paths might suit your project.", "Phoebe")).toBe("I find which funding paths might suit your project.");
    expect(withoutSelfIntro("Welcome! I find which funding paths might suit your project.", "Phoebe")).toBe("I find which funding paths might suit your project.");
  });
  test("a reply with no introduction comes back as it was, and a reply that is only an introduction is left whole", () => {
    const plain = "A borehole for 1,600 people is meaningful work. Shall we begin?";
    expect(withoutSelfIntro(plain, "Phoebe")).toBe(plain);
    expect(withoutSelfIntro("I'm Phoebe.", "Phoebe")).toBe("I'm Phoebe.");
    expect(withoutSelfIntro("I'm Phoebe, and my job is to guide you.", "Phoebe")).toBe("I will guide you.");
  });
});

describe("item 4: American spelling in every agent's words", () => {
  test("the words in the lists change and keep their case; nothing else does", () => {
    expect(americanSpelling("Your organisation can organise a programme in the centre; 20 litres, 3 metres, the colour and behaviour of the neighbours.")).toBe(
      "Your organization can organize a program in the center; 20 liters, 3 meters, the color and behavior of the neighbors.",
    );
    expect(americanSpelling("Organisation. ORGANISATIONS. Analysed, recognised and minimised.")).toBe("Organization. ORGANIZATIONS. Analyzed, recognized and minimized.");
    for (const same of ["otherwise", "promise", "advise", "raise the rise", "realistic", "item", "colony", "laboratory", "organ", "the metro", "organization", "color"]) expect(americanSpelling(same), same).toBe(same);
  });
});

describe("the start date (9th paste): any agent writes it, and a start date means running", () => {
  const BY = { by: "person" } as never;
  test("it is written, filling a blank stage with running, and kept as the person said it", () => {
    const r = addGivenFacts(withBasics(newProjectRecord()), "phoebe", { startDate: "2023-03" }).record;
    expect(r.facts.startDate).toMatchObject({ value: "2023-03", source: { by: "person" } });
    expect(r.facts.stage).toMatchObject({ value: "running" });
    expect(sealFacts(r)).toMatchObject({ startDate: "2023-03", stage: "running" });
  });
  test("a stage already said is not changed by it, and a date that is not a year or a year and month is dropped", () => {
    const r = addGivenFacts(withBasics(newProjectRecord()), "wellington", { stage: "building" }).record;
    const got = addGivenFacts(r, "phoebe", { startDate: "2023" });
    expect(got.record.facts.stage).toMatchObject({ value: "building" });
    expect(addGivenFacts(withBasics(newProjectRecord()), "phoebe", { startDate: "last spring" }).dropped).toContain("startDate");
    void BY;
  });
  test("the words must say the year, and say that the start happened", () => {
    expect(wordsSay("startDate", "2023", "They started running in early 2023.")).toBe(true);
    expect(wordsSay("startDate", "2019", "They started running in early 2023.")).toBe(false);
    // A planned or hoped-for year fills nothing: neither the date nor the stage (Grok's attack on 113).
    for (const said of ["we hope to start in 2025", "we plan to start in 2025", "it will start running in 2026", "2025", "we want to open in 2025", "the pumps are due in 2025"]) {
      expect(wordsSay("startDate", "2025", said), said).toBe(false);
      expect(wordsSay("startDate", String(said.match(/\d{4}/)![0]), said), said).toBe(false);
    }
    const chat = { messages: ["we hope to start in 2025"], heard: [{ fact: "startDate", words: "we hope to start in 2025" }] };
    expect(checkAnswerFacts([{ key: "startDate", name: "when it started running", value: "2025" }], chat).kept).toEqual([]);
  });
  test("Phoebe is asked for it of a running project, by core's list of needs", () => {
    const r = addGivenFacts(withBasics(newProjectRecord()), "wellington", { stage: "running" }).record;
    expect(agentNeeds("phoebe", r).map((n) => n.fact)).toContain("startDate");
  });
});

describe("spelling: only the agent's own words are rewritten (Grok's attack on 113)", () => {
  test("a quoted British passage, a citation block and an official title are left as published", () => {
    expect(americanSpelling('The guidebook says "the organisation must minimise the colour of its programme" and your organisation agrees.')).toBe(
      'The guidebook says "the organisation must minimise the colour of its programme" and your organization agrees.',
    );
    expect(americanSpelling("The rule is in the *Programme of Activity Requirements and Procedures*, which your organisation should read.")).toBe(
      "The rule is in the *Programme of Activity Requirements and Procedures*, which your organization should read.",
    );
    expect(americanSpelling("See Programme of Activity Requirements and Procedures, Version 3.0, for the programme of an organisation.")).toBe(
      "See Programme of Activity Requirements and Procedures, Version 3.0, for the program of an organization.",
    );
    expect(americanSpelling("It says:\n> The organisation shall minimise the programme.\nYour programme is fine.")).toBe("It says:\n> The organisation shall minimise the programme.\nYour program is fine.");
    expect(americanSpelling("Your organisation can organise a programme in the centre; 20 litres, 3 metres.")).toMatch(/organization can organize a program/);
  });
});
