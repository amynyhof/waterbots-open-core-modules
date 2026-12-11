/**
 * WHAT THE PERSON TELLS PHOEBE GOES INTO THE ONE RECORD (the walk of 7 Dec 2026, items 1 and 2). Until now her answer had no place for a
 * fact: she asked when the pumps started, ruled on "early 2023", and the stage stayed blank on the record, so Wellington asked again. And
 * she confirmed "the water isn't safe at the source" and wrote nothing, so no calculator joined.
 *
 * Her answer now carries the same two things Wellington's does: `context`, what the person stated, and `heard`, their own words for each
 * fact she fills, with `asking`, the one fact her reply asks for. The same guard (core's `checkAnswerFacts`) holds them, and the same
 * writer (core's `changeFacts`) puts them on the record with the person as the source. She fills only these facts: the stage, the source,
 * the treatment, whether the source water is safe, and what powers the pump (the walks of 11 Dec: she asked it, the person tapped "Solar", and
 * the record stayed blank). The rest of her work stays on her worksheet.
 */
import { checkAnswerFacts, factFields, readAsking, readHeard, type AnswerFact } from "@waterbots/core/factGuard";
import { FACT_LABEL, KIND_FACT_SCHEMA, readKindFacts, type GivenKindFacts, type KindFact } from "@waterbots/core/projectKinds";
import { chosenIn, saidIn } from "@waterbots/core/factWords";
import { FACT_NAMES } from "@waterbots/core/factNames";
import { PROJECT_STAGES, START_DATE, changeFacts, type ChangedFacts, type GivenFacts, type HomeUse, type ProjectRecord, type ProjectStage } from "@waterbots/core/record";

/** The kind facts she may fill, as the person says them. */
export const HER_KIND_FACTS = ["waterSource", "treatment", "sourceSafe"] as const satisfies readonly KindFact[];

/** Every fact her guard reads. What powers the pump is one: she asks it for a row, and the answer belongs on the record (the walks of 11 Dec). */
export const HER_FACTS: readonly string[] = [...HER_KIND_FACTS, "stage", "startDate", "pumpPower"];

/** What powers the pump, as the record holds it. */
export type PumpPower = NonNullable<GivenFacts["pumpPower"]>;
const PUMP_POWERS: readonly PumpPower[] = ["hand", "gravity", "solar", "diesel", "grid"];

/** What the person stated to her. Every field is optional. */
export interface PhoebeLearned extends GivenKindFacts {
  /** What powers the pump: only from their words or the chip they chose. */
  pumpPower?: PumpPower;
  stage?: ProjectStage;
  /** When it started running: a year, or a year and month ("2023-03"). */
  startDate?: string;
  /** Whether people use the water at home or in the community: only when core reads it outright from their message. */
  homeUse?: HomeUse;
}

/** What the site knows when it reads her answer. */
export interface PhoebeKnown {
  /** The fact her last reply asked for: its `asking`. The visitor's last message answers it. */
  asked?: string | undefined;
  /** The visitor's own messages in this chat, oldest first, never hers. Left out: no fact is kept. */
  messages?: readonly string[] | undefined;
}

const STAGE_LABEL = "whether the project is on paper, being built, or running";

/** The facts from her answer's `context`, held to the person's words. Undefined when none is kept. */
export function readPhoebeLearned(value: unknown, known: PhoebeKnown, asking: string | undefined, heard: ReturnType<typeof readHeard>): PhoebeLearned | undefined {
  const c = (typeof value === "object" && value !== null ? value : {}) as Record<string, unknown>;
  const out: PhoebeLearned = {};
  const stage = PROJECT_STAGES.find((s) => s === c.stage);
  if (stage) out.stage = stage;
  if (typeof c.startDate === "string" && START_DATE.test(c.startDate.trim())) out.startDate = c.startDate.trim();
  const power = PUMP_POWERS.find((p) => p === c.pumpPower);
  if (power) out.pumpPower = power;
  const kind = readKindFacts(c);
  for (const key of HER_KIND_FACTS) if (kind[key] !== undefined) (out as Record<string, unknown>)[key] = kind[key];
  // Without the person's messages NOTHING is kept (Grok's attack on 113, 7 Dec): every fact in HER_FACTS is held to their words the same way.
  if (known.messages === undefined) return undefined;
  const guarded = HER_FACTS;
  const facts: AnswerFact[] = guarded.flatMap((key) => {
    const said = (out as Record<string, string | boolean | undefined>)[key];
    return said === undefined ? [] : [{ key, name: key === "stage" ? STAGE_LABEL : key === "startDate" ? "when the project started running" : key === "pumpPower" ? FACT_NAMES.pumpPower : FACT_LABEL[key as KindFact], value: said }];
  });
  const check = checkAnswerFacts(facts, { messages: known.messages, asked: known.asked, asking, heard });
  for (const r of check.refused) delete (out as Record<string, unknown>)[r.fact.key];
  // What their last message states outright is kept even when she left it out (core's `saidIn`, the walk of 8 Dec).
  const latest = known.messages.at(-1);
  for (const f of latest === undefined ? [] : saidIn(latest)) {
    // Where she offered another answer than their words state, nothing is kept.
    if (asking === f.key || (c[f.key] !== undefined && c[f.key] !== f.value)) continue;
    if ((out as Record<string, unknown>)[f.key] === undefined) (out as Record<string, unknown>)[f.key] = f.value;
  }
  // HER QUESTION, THEIR CHOICE (the walks of 11 Dec, item 3): she asked what powers the pump, and their last message, a chip or their own words,
  // names exactly one (core's `chosenIn`). It is kept even when she left it out of her answer, unless she offered another, or asks it again.
  if (known.asked === "pumpPower" && asking !== "pumpPower" && latest !== undefined && out.pumpPower === undefined && c.pumpPower === undefined) {
    const chosen = PUMP_POWERS.find((p) => p === chosenIn("pumpPower", latest));
    if (chosen) out.pumpPower = chosen;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/** The `asking` and `heard` of her answer, read against her own list of facts. */
export function readPhoebeGuardFields(value: unknown): { asking: string | undefined; heard: ReturnType<typeof readHeard> } {
  const v = typeof value === "object" && value !== null ? (value as Record<string, unknown>) : {};
  return { asking: readAsking(v.asking, HER_FACTS), heard: readHeard(v.heard, HER_FACTS) };
}

/** The facts she learned, as core's record takes them. */
export function phoebeLearnedFacts(learned: PhoebeLearned): GivenFacts {
  const { stage, startDate, homeUse, pumpPower, ...kind } = learned;
  return {
    ...readKindFacts(kind),
    ...(homeUse !== undefined ? { homeUse } : {}),
    ...(stage !== undefined ? { stage } : {}),
    ...(startDate !== undefined ? { startDate } : {}),
    ...(pumpPower !== undefined ? { pumpPower } : {}),
  };
}

/**
 * Puts what she learned on the record, through core's `changeFacts`, the way Wellington's go on: a kind fact the person changes is changed and
 * the kind worked out again; a saved project's is changed by its owner, on the Project Record page; everything else is added only where blank.
 * The person is the source, "given to phoebe".
 */
export function addPhoebeFacts(record: ProjectRecord, learned: PhoebeLearned, options: { saved?: boolean } = {}): ChangedFacts {
  return changeFacts(record, "phoebe", phoebeLearnedFacts(learned), options.saved === true ? { saved: true } : {});
}

const kindProperty = (key: (typeof HER_KIND_FACTS)[number]): Record<string, unknown> => ({
  ...KIND_FACT_SCHEMA[key],
  description: `${String(KIND_FACT_SCHEMA[key].description)} Only as the visitor said it or confirmed it to you; put their words in heard.`,
});

/** The fields her answer adds: `asking` and `heard` for the guard, and `context` for what the person stated. */
export const PHOEBE_FACT_FIELDS: Record<string, Record<string, unknown>> = {
  ...factFields(HER_FACTS),
  context: {
    type: "object",
    description:
      "What the visitor stated or confirmed to you about the project in this chat, in their own words: when it started running, the source, the treatment, whether the water at the source is safe, what powers the pump. Include only what they said. A fact the record block already shows is left out.",
    properties: {
      stage: {
        type: "string",
        enum: [...PROJECT_STAGES],
        description: "Whether the project is still on paper, being built, or already running, when the visitor's words settle it (a start date in the past means running) or they confirmed it.",
      },
      startDate: {
        type: "string",
        description: 'When the project started running, as the year ("2023") or the year and month ("2023-03"), only as the visitor said it; put their words in heard. A project with a start date is already running.',
      },
      waterSource: kindProperty("waterSource"),
      treatment: kindProperty("treatment"),
      sourceSafe: kindProperty("sourceSafe"),
      pumpPower: {
        type: "string",
        enum: [...PUMP_POWERS],
        description: "What powers the pump, only as the visitor said it or chose it from your chips; put their words in heard.",
      },
    },
    additionalProperties: false,
  },
};
