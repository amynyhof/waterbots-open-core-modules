// Calvin and the kinds of project (decided by the maintainer on 2026-11-25): his screen, his asks, his tools and the guards on
// his numbers. Every project here is invented.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { CONDITION_LABEL, FACT_LABEL, METHOD_CONDITIONS, NO_CALCULATOR_YET, PROJECT_RULES, type GivenKindFacts } from "@waterbots/core/projectKinds";
import { addGivenFacts, emptyRecord, newProjectRecord, newScreening, type ProjectRecord } from "@waterbots/core/record";
import { computeScenario } from "../engine";
import { CALVIN_ANSWER_SCHEMA, CALVIN_ASK_KEYS, calvinAsks, calvinChatContext, calvinKnown, guardCalvinReply, PRODUCTION_NOT_GIVEN, readCalvinAnswer, type CalvinReply } from "../agent/chat";
import { addCalvinFacts, calvinNeeds, calvinProjectFromRecord } from "../agent/record";
import { calvinFactsTool, calvinRecordTools, calvinRunTools } from "../agent/tools";
import { projectRun } from "./run";
import CalculatorWork from "./CalculatorWork";
import ReportView from "./ReportView";
import { seedCalcState } from "./state";
import { useCalculatorState, type CalculatorOptions, type CalculatorState } from "./useCalculatorState";

const by = { by: "site intake", note: "invented" } as const;
const base = { name: "Invented project", population: { mode: "people" as const, served: 1200 }, country: "KEN" };
const record = (f: GivenKindFacts): ProjectRecord => addGivenFacts(newProjectRecord(), "wellington", { ...base, ...f }).record;
/** A project that already exists, with the label its site gave it. */
function existing(label: string, code?: "CWS" | "HWT"): ProjectRecord {
  const r = emptyRecord();
  r.facts.name = base.name;
  r.facts.technology = { label, ...(code ? { code } : {}), source: by };
  r.facts.population = { value: base.population, source: by };
  r.place.country = { value: base.country, source: by };
  return r;
}
function mount(r: ProjectRecord, options: CalculatorOptions = {}): { calc: CalculatorState; html: string } {
  const project = calvinProjectFromRecord(r);
  let calc!: CalculatorState;
  function Seat() {
    calc = useCalculatorState(project, options);
    return <CalculatorWork calc={calc} project={project} appVersion="test" tab="calculator" />;
  }
  return { html: renderToStaticMarkup(<Seat />), calc };
}
const text = (s: string): string => s.replace(/'/g, "&#x27;");

const CWT: GivenKindFacts = { waterSource: "existing", treatment: "central", publicPiped: false };
const SUPPLY: GivenKindFacts = { waterSource: "new", treatment: "none", sourceSafe: true };
const HOMES: GivenKindFacts = { waterSource: "existing", treatment: "homes" };

describe("community level treatment is counted again, treatment only included", () => {
  it("a figure shows, by Method 1, and it is the engine's own", () => {
    const { calc } = mount(record(CWT));
    expect(calc.state.method).toBe(1);
    expect(calc.paaResult?.result.ER).toBeGreaterThan(0);
    // The same people, country and days as a new supply: the same engine run.
    expect(calc.paaResult?.result).toEqual(mount(record(SUPPLY)).calc.paaResult?.result);
  });
  it("the report names it for what it is", () => {
    for (const [f, words] of [[CWT, "Method 1, community water treatment (CWT)"], [{ waterSource: "new", treatment: "central" }, "Method 1, community water supply with community water treatment (CWS with CWT)"], [SUPPLY, "Method 1, community water supply (CWS)"], [HOMES, "Method 2, household water treatment (HWT)"]] as const) {
      const project = calvinProjectFromRecord(record(f));
      function Report() {
        const calc = useCalculatorState(project);
        return <CalculatorWork calc={calc} project={project} appVersion="test" tab="report" />;
      }
      expect(renderToStaticMarkup(<Report />)).toContain(words);
    }
    expect(ReportView).toBeTypeOf("function");
  });
  it("a project saved with its code has its figure, with no new question", () => {
    const { calc, html } = mount(existing("Community level water treatment technologies", "CWS"));
    expect(calc.paaResult?.result.ER).toBeGreaterThan(0);
    expect(html).not.toMatch(/newer way|Redo it/i);
    expect(calc.asks.map((a) => a.key)).toEqual(["pumpPower", "meteredVolumeL"]);
  });
});

describe("where no figure shows", () => {
  const cases: [GivenKindFacts, string, RegExp][] = [
    [{ waterSource: "existing", treatment: "institution" }, NO_CALCULATOR_YET, /not set up yet/],
    [{ waterSource: "new", treatment: "homes" }, NO_CALCULATOR_YET, /not set up yet/],
    [{ waterSource: "existing", treatment: "none" }, NO_CALCULATOR_YET, /held for now/],
    [{ waterSource: "existing", treatment: "central", publicPiped: true, pipedShownUnsafe: false }, CONDITION_LABEL["public piped water"], /condition of the method is not met/],
    [{ waterSource: "restored", treatment: "none", outThreeMonths: false }, CONDITION_LABEL["restored source, 2026 version"], /condition of the method is not met/],
  ];
  it.each(cases)("%j: the sentence or the label, no figure and nothing asked", (f, words, standing) => {
    const { calc, html } = mount(record(f));
    expect(html).toContain(text(words));
    expect(html).not.toContain("Project facts needed");
    expect([calc.result, calc.asks]).toEqual([null, []]);
    expect(calc.pageContext()).toMatch(standing);
    expect(calc.pageContext()).toContain("There are NO figures on this screen");
    expect(html + calc.pageContext()).not.toMatch(/\bK[1-6]\b|experts|not covered yet/);
  });
  it("one blank fact: the sentence names it, and it is his one question", () => {
    for (const [f, key, words] of [
      [{}, "waterSource", FACT_LABEL.waterSource],
      [{ waterSource: "new" }, "treatment", FACT_LABEL.treatment],
      [{ waterSource: "new", treatment: "none" }, "sourceSafe", FACT_LABEL.sourceSafe],
      [{ waterSource: "new", treatment: "none", sourceSafe: false }, "treatment", FACT_LABEL.treatment],
      [{ waterSource: "existing", treatment: "central" }, "publicPiped", FACT_LABEL.publicPiped],
      [{ waterSource: "restored", treatment: "none" }, "outThreeMonths", FACT_LABEL.outThreeMonths],
    ] as [GivenKindFacts, string, string][]) {
      const { calc, html } = mount(record(f));
      expect(html).toContain(words);
      expect(html).toContain("Project facts needed");
      expect(calc.asks[0]?.key).toBe(key);
      expect(calc.result).toBeNull();
    }
  });
  it("a restored source is counted once its conditions and the safe-water question are answered", () => {
    const { calc } = mount(record({ waterSource: "restored", treatment: "none", outThreeMonths: true, repairPlanned: false, sourceSafe: true }));
    expect(calc.paaResult?.result.ER).toBeGreaterThan(0);
  });
  it("he is told the method's condition as a fact with its source, never a line to say", () => {
    const { calc } = mount(record({ waterSource: "restored", treatment: "none" }));
    expect(calc.pageContext()).toContain(METHOD_CONDITIONS["restored source, 2026 version"].source);
    const short = mount(record({ waterSource: "restored", treatment: "none", outThreeMonths: false }));
    expect(short.calc.pageContext()).toContain(METHOD_CONDITIONS["restored source, 2026 version"].fact);
    expect(short.calc.pageContext()).not.toMatch(/visitor reads/i);
  });
});

describe("a project credited under V1.0: each version's figure stands on its own conditions", () => {
  const RESTORED_V2: GivenKindFacts = { waterSource: "restored", treatment: "none", outThreeMonths: true, repairPlanned: false, sourceSafe: true };
  const credited = (f: GivenKindFacts): ProjectRecord => addGivenFacts(newProjectRecord(), "wellington", { ...base, ...f, creditedUnderV1: true }).record;
  it("the V2.0 figure shows while the V1.0 side waits for its own fact, which is still asked", () => {
    const { calc, html } = mount(credited(RESTORED_V2));
    expect(calc.paaResult?.result.ER).toBeGreaterThan(0);
    expect([calc.transition, calc.legacyResult]).toEqual([false, null]);
    expect(html).toContain(`V1.0 figure: Still to be said: ${FACT_LABEL.noRepairThreeMonths}`);
    expect(calc.asks.map((a) => a.key)).toContain("noRepairThreeMonths");
    expect(calc.pageContext()).toMatch(/credited under V1\.0.*The V2\.0 figure shows/);
    expect(calc.pageContext()).toContain(METHOD_CONDITIONS["restored source, 2021 version"].source);
  });
  it("with the V1.0 condition met too, the seat shows both versions", () => {
    const { calc, html } = mount(credited({ ...RESTORED_V2, noRepairThreeMonths: true }));
    expect(calc.transition).toBe(true);
    expect(html).not.toContain("V1.0 figure:");
  });
  it("the V1.0 condition not met: V2.0 still shows, under a short label", () => {
    const { calc, html } = mount(credited({ ...RESTORED_V2, noRepairThreeMonths: false }));
    expect(calc.paaResult?.result.ER).toBeGreaterThan(0);
    expect(html).toContain(`V1.0 figure: ${CONDITION_LABEL["restored source, 2021 version"]}`);
    expect(calc.asks.map((a) => a.key)).not.toContain("noRepairThreeMonths");
  });
  it("the V2.0 condition not met: no V2.0 figure on the seat, and his tool gives the V1.0 figure on its own conditions", () => {
    const r = credited({ waterSource: "restored", treatment: "none", outThreeMonths: false, noRepairThreeMonths: true, sourceSafe: true });
    const { calc, html } = mount(r);
    expect(calc.result).toBeNull();
    expect(html).toContain(CONDITION_LABEL["restored source, 2026 version"]);
    // His chat reads the same run: no V2.0 figure there either (one run, the maintainer, 29 Nov).
    const [tool] = calvinRecordTools(r);
    const out = (tool!.execute({}) as { output: { figures: Record<string, number> } }).output;
    expect(out.figures["V2.0"]).toBeUndefined();
  });
});

describe("a project that already exists keeps its answer", () => {
  it.each([["Community water supply", "CWS", 1], ["Household water treatment", "HWT", 2]] as const)("%s: the same figure, and no new question", (label, code, method) => {
    const { calc, html } = mount(existing(label, code));
    const plain = seedCalcState({ name: base.name, standards: [], technology: code, country: "KEN", population: base.population });
    expect(calc.state).toEqual(plain);
    expect(calc.state.method).toBe(method);
    expect(calc.paaResult?.result.ER).toBeGreaterThan(0);
    expect(calc.asks.map((a) => a.key)).not.toContain("waterSource");
    expect(html).not.toMatch(/newer way|Redo it/i);
  });
  it("with no figure before, it is as it was: no notice, no button and no new question", () => {
    const r = existing("Community level water treatment technologies");
    const { calc, html } = mount(r);
    expect([calc.result, calc.asks]).toEqual([null, []]);
    expect(html).toContain(text(NO_CALCULATOR_YET));
    expect(html + calc.pageContext()).not.toMatch(/newer way|Redo it|Project facts needed/i);
    // Worked out again, it is a new screening, and the agent asks for the first fact. The earlier one is unchanged.
    const again = newScreening(r, { date: "2026-11-25", agents: [{ agent: "calvin", package: "@waterbots/calvin", version: "0.8.0" }], core: "0.4.0" });
    expect(mount(again).calc.asks[0]?.key).toBe("waterSource");
    expect(mount(r).calc.asks).toEqual([]);
  });
  it("nothing he is told in his chat changes its kind", () => {
    const r = existing("Community water supply", "CWS");
    expect(addCalvinFacts(r, { waterSource: "existing", treatment: "homes" })).toMatchObject({ added: [], onRecordPage: [], newScreening: ["waterSource", "treatment"] });
  });
});

describe("what he asks and what he adds", () => {
  it("with nothing known, the source comes first, never a kind", () => {
    const s = seedCalcState({ name: "Invented", standards: [] });
    expect(calvinAsks(s).map((a) => a.key)).toEqual(["waterSource", "country", "population.served", "population.mode"]);
    expect(CALVIN_ASK_KEYS).not.toContain("technology");
    expect(calvinNeeds(record(SUPPLY))).toEqual([]);
    expect(calvinNeeds(record({ waterSource: "new", treatment: "none" }))).toEqual(["sourceSafe"]);
  });
  it("his answer holds the facts, and a fact the visitor changes is changed", () => {
    const a = readCalvinAnswer({ reply: "Thanks.", facts: { waterSource: "existing", treatment: "central", publicPiped: "no", technologyClass: "CWS", homeUse: "yes" } })!;
    expect(a.facts).toEqual({ waterSource: "existing", treatment: "central", homeUse: "yes" });
    const out = addCalvinFacts(record(SUPPLY), a.facts!);
    expect(out.changed).toEqual(["waterSource", "treatment"]);
    expect(calvinProjectFromRecord(out.record).answer).toEqual({ says: "ask", fact: "publicPiped" });
    expect(JSON.stringify(CALVIN_ANSWER_SCHEMA)).not.toMatch(/technologyClass|\bK[1-6]\b/);
  });
  it("he reads the facts as lines, and the block names one question", () => {
    const r = record({ waterSource: "new", treatment: "none" });
    const { calc } = mount(r);
    expect(calvinKnown(calc.state, r.facts)).toEqual(["The source: new", "Treatment: none", "Country: KEN", "People served: 1,200"]);
    const block = calvinChatContext({ place: "free-site", state: calc.state, screen: calc.pageContext(), answer: { says: "ask", fact: "sourceSafe" }, facts: r.facts });
    expect(block).toContain('The one thing to ask now: whether the water at the source is safe to drink (its key: "sourceSafe").');
    expect(block).not.toContain("Your part is done");
  });
  it("his instructions say the two words and hold no old line", () => {
    const prompt = readFileSync(new URL("../../../agents/calvin/prompt.md", import.meta.url), "utf8").replace(/\r\n/g, "\n");
    for (const word of ["`facts`", "`values`", "`leftForNow`", '"default"', '"assumed"', "Held for now", "Not set up yet", "Wellington comes next", "Agent Commons", "MCP"]) expect(prompt).toContain(word);
    expect(prompt).not.toMatch(/own words|one question at a time|do not know|what you filled in|experts|not covered yet|new or restored|\bK[1-6]\b/);
  });
});

describe("his tools read the one run (the maintainer, 29 Nov)", () => {
  type Out = { figure: number | null; figures: Record<string, number>; inputs: unknown; stopped?: string[] };
  const out = (tool: { execute: (raw: unknown) => unknown }, raw: unknown = {}) => (tool.execute(raw) as { output: Out }).output;
  const facts = (f: GivenKindFacts) => ({ country: "KEN", population: { mode: "people", served: 1200 }, ...f });
  it("with no record, the person's facts decide, and the figure is the one his screen shows for those facts", () => {
    for (const f of [SUPPLY, CWT, HOMES]) {
      const { calc } = mount(record(f));
      expect(out(calvinFactsTool, facts(f)).figure).toBe(calc.result!.result.ER);
    }
  });
  it("the model is never asked for a version, a method, the days or the litres", () => {
    const schema = calvinFactsTool.inputSchema as { required: string[]; properties: Record<string, unknown> };
    expect(schema.required).toEqual(["country", "population"]);
    for (const gone of ["version", "method", "technology", "mode", "preset", "etaOverride", "C_b", "DAF"]) expect(schema.properties).not.toHaveProperty(gone);
    expect(JSON.stringify(schema)).toContain("Leave it out when they have not said it.");
  });
  it("a blank fact or a condition not met stops the run, in the screen's own words, and gives no figure", () => {
    for (const f of [{}, { waterSource: "new" }, { waterSource: "existing", treatment: "none" }] as GivenKindFacts[]) {
      const o = out(calvinFactsTool, facts(f));
      expect(o.figure).toBeNull();
    }
    expect(out(calvinFactsTool, facts({})).stopped!.join(" ")).toMatch(/Missing project fact/);
  });
  it("with a record and no screen open, the record's run is the screen's run", () => {
    for (const f of [SUPPLY, HOMES]) {
      const r = record(f);
      const { calc } = mount(r);
      const o = out(calvinRecordTools(r)[0]!);
      expect(o.figure).toBe(calc.result!.result.ER);
      expect(o.inputs).toEqual(calc.run.input);
    }
    expect(out(calvinRecordTools(record({ waterSource: "existing", treatment: "none" }))[0]!).figure).toBeNull();
  });
  it("on his screen, his chat reads the screen's own run: the same inputs and the same result", () => {
    const { calc } = mount(record(SUPPLY), { exAnteSliders: true });
    const o = out(calvinRunTools(() => calc.run)[0]!);
    expect(o.figure).toBe(calc.result!.result.ER);
    expect(o.inputs).toEqual(calc.run.input);
    // The free site's sliders start the days at 347; a run made without the site's settings would not.
    expect((o.inputs as { operationalDays: number }).operationalDays).toBe(347);
    expect(projectRun(calvinProjectFromRecord(record(SUPPLY)), { exAnteSliders: true }).result!.result.ER).toBe(o.figure);
  });
  it("a project that already exists keeps its answer", () => {
    expect(out(calvinRecordTools(existing("Community water supply", "CWS"))[0]!).figure).toEqual(expect.any(Number));
    expect(out(calvinRecordTools(existing("Institutional water treatment technologies"))[0]!).figure).toBeNull();
  });
  it("the same inputs give the same figure in the chat, on the screen and in the report", () => {
    const r = record(SUPPLY);
    const { calc, html } = mount(r);
    const figure = out(calvinRunTools(() => calc.run)[0]!).figure!;
    expect(html).toContain(`${figure.toFixed(1)} tCO₂e a year`);
    expect(computeScenario({ ...calc.run.input!, version: "paa" }).result.ER).toBe(figure);
  });
});

describe("the guards on his numbers", () => {
  const { calc } = mount(record(SUPPLY));
  const reply = (values: CalvinReply["values"], facts: CalvinReply["facts"] = {}): CalvinReply => ({ reply: "Thanks.", handBack: "none", leftForNow: [], answers: [], facts, values: values ?? {} });
  const guard = (r: CalvinReply, messages: string[], asked?: string) => guardCalvinReply(r, { state: calc.state, messages, ...(asked !== undefined ? { asked } : {}) });
  it("a number the visitor gave stays; one they did not give comes back, then is taken out and said", () => {
    const g = guard(reply({ operationalDays: 300, meteredVolumeL: 5000 }, { population: { served: 900, mode: "people" } }), ["It runs three hundred days a year."]);
    expect(g.reply.values).toEqual({ operationalDays: 300 });
    expect(g.reply.facts?.population).toEqual({ mode: "people" });
    expect(g.returned).toMatch(/Water produced in a year 5000; People served 900/);
    expect(g.told).toBe("Water produced in a year and People served: not filled in, because the number is not in your messages. Please type it again.");
  });
  it("what the screen already holds is dropped with no fault, and a null still clears", () => {
    const g = guard(reply({ populationCount: 1200, litresPerPersonPerDay: 4, meteredVolumeL: null }), ["Yes."]);
    expect([g.reply.values, g.returned, g.told]).toEqual([{ meteredVolumeL: null }, null, null]);
  });
  it("a share said as a percent, and a zero said as none to that question", () => {
    expect(guard(reply({ waterQualityFactor: 0.9 }), ["About 90% pass."]).reply.values).toEqual({ waterQualityFactor: 0.9 });
    expect(guard(reply({ activityEmissions: 0 }), ["None."], "activityEmissions").reply.values).toEqual({ activityEmissions: 0 });
    expect(guard(reply({ activityEmissions: 0 }), ["None."]).returned).not.toBeNull();
  });
  it("the out-of-range message for the fact just asked, whether or not he sent the number", () => {
    const words = "Days of operation must be between 0 and 365.";
    expect(guard(reply({}), ["Around 400 days"], "operationalDays").outOfRange).toBe(words);
    expect(guard(reply({ operationalDays: 400 }), ["Around 400 days"], "operationalDays").outOfRange).toBe(words);
    expect(guard(reply({}), ["minus 5"], "population.served").outOfRange).toBe("People served must be a whole number, 1 or more.");
    expect(guard(reply({}), ["Around 300 days"], "operationalDays").outOfRange).toBeNull();
    expect(guard(reply({}), ["Around 400 days"]).outOfRange).toBeNull();
  });
  it("the water produced is filled only as the answer to his question for it (the maintainer's walk of 30 Nov)", () => {
    // A number the person gave for something else never fills it, though core's guard finds it in their messages.
    const other = guard(reply({ meteredVolumeL: 1200 }), ["It serves 1,200 people.", "Yes, a solar pump."], "pumpPower");
    expect(other.reply.values).toEqual({});
    expect(other.told).toBeNull();
    expect(other.returned).toBe(PRODUCTION_NOT_GIVEN);
    // Asked for it, but the number is in an earlier message only.
    expect(guard(reply({ meteredVolumeL: 1200 }), ["It serves 1,200 people.", "I don't know yet."], "meteredVolumeL").reply.values).toEqual({});
    // "None" or "nothing" is no figure for it: it stays blank, never 0.
    expect(guard(reply({ meteredVolumeL: 0 }), ["Nothing measured yet."], "meteredVolumeL").reply.values).toEqual({});
    // Asked for it, and given in the answer: kept.
    const given = guard(reply({ meteredVolumeL: 2_000_000 }), ["It serves 1,200 people.", "About 2 million liters a year."], "meteredVolumeL");
    expect([given.reply.values, given.returned]).toEqual([{ meteredVolumeL: 2_000_000 }, null]);
    // A null still clears it.
    expect(guard(reply({ meteredVolumeL: null }), ["Leave it blank."], "pumpPower").reply.values).toEqual({ meteredVolumeL: null });
  });
});

it("today's rules are on the record from the first fact", () => expect(record(SUPPLY).facts.rules).toBe(PROJECT_RULES));

describe("the guard on his facts (2026-11-26): a fact is filled only when the visitor gave it", () => {
  const { calc } = mount(record(SUPPLY));
  const reply = (facts: CalvinReply["facts"], more: Partial<CalvinReply> = {}): CalvinReply => ({ reply: "Thanks.", handBack: "none", leftForNow: [], answers: [], facts, values: {}, ...more });
  it("the river case: he asks whether it is piped and fills it in the same reply, with home use and safety nobody said", () => {
    const answer = readCalvinAnswer({
      reply: "Thanks. Is the river water the public piped supply?",
      handBack: "none",
      facts: { waterSource: "existing", publicPiped: false, homeUse: "yes", pipedShownUnsafe: false },
      asking: "publicPiped",
      heard: [{ fact: "waterSource", words: "people already use the river water" }],
    })!;
    expect(answer.asking).toBe("publicPiped");
    const g = guardCalvinReply(answer, { state: calc.state, messages: ["We treat it at the tank. People already use the river water."], asked: "waterSource" });
    expect(g.reply.facts).toEqual({ waterSource: "existing" });
    expect(g.returned).toMatch(/^Still blank, because the visitor has not given them: whether it is public piped water \(you are asking for it in this same reply\)/);
    expect(g.told).toBeNull();
  });
  it("his answer to the question he asked last is kept", () => {
    const g = guardCalvinReply(reply({ publicPiped: false }), { state: calc.state, messages: ["No, it is not piped."], asked: "publicPiped" });
    expect([g.reply.facts, g.returned]).toEqual([{ publicPiped: false }, null]);
  });
  it("a country or a unit nobody said is refused, and one in their words is kept", () => {
    const g = guardCalvinReply(reply({ country: "TZA", pumpPower: "solar" }, { heard: [{ fact: "pumpPower", words: "solar pump" }] }), { state: calc.state, messages: ["It has a solar pump."] });
    expect(g.reply.facts).toEqual({ pumpPower: "solar" });
  });
  it("the schema carries the two fields, and names each fact he can fill", () => {
    const props = (CALVIN_ANSWER_SCHEMA as { properties: Record<string, { items?: { properties: { fact: { enum: string[] } } } }> }).properties;
    expect(props).toHaveProperty("asking");
    expect(props.heard?.items?.properties.fact.enum).toEqual(expect.arrayContaining(["publicPiped", "homeUse", "country", "population.mode", "pumpPower"]));
  });
});

describe("a door's facts on his screen (2026-11-26)", () => {
  it("a site with no Project Record page is never pointed to one", async () => {
    const { missingFactsPrompt } = await import("./state");
    const missing = [{ key: "country", label: "the country" }] as Parameters<typeof missingFactsPrompt>[0];
    expect(missingFactsPrompt(missing)).toContain("Fill it in on the project record");
    expect(missingFactsPrompt(missing, undefined, undefined, undefined, false)).toBe("The calculator can't run yet — this project's record is missing the country.");
  });
});
