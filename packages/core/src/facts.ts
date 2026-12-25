/**
 * THE FACT TABLE (one record, the whole journey; the maintainer approved it on 5 Dec 2026). For every project fact: what it means,
 * its one home in the record, who may write it, which agents read it, and which agents' work needs it. Core's rule for who ASKS
 * for a fact follows from this table and the journey (`asksFor`); it is never a fixed name.
 *
 * THE RULE (design page, section 2; the maintainer's rulings 1 to 3):
 * - The first agent called for this project whose work needs a fact asks for it, while it is blank.
 * - The team lead asks only what he needs to hand the project over: the project's type first, from core's list, and then, only for a
 *   drinking-water type, the source and the treatment (`handOverFacts`). He never assumes the type.
 * - A fact no called agent needs is never asked for. A fact an agent only hears, when the person says it, is not asked at all.
 * - Asking is kept apart from writing and from reading: the person writes every one of these facts; the agent that asks only puts
 *   the question.
 * - Calvin and Violet share the last step. Where both are called and both need a fact, Calvin asks it and Violet reads it.
 *
 * This file does no sums and reads no page. It only says who owns what.
 */
import { decentDescription, handOverFacts, type AgentMap } from "./agentMap.js";
import { FACT_NAMES } from "./factNames.js";
import {
  DRINKING_WATER_TYPE,
  carbonAnswer,
  isBlank,
  waterAnswer,
  type AgentId,
  type FactKey,
  type ProjectRecord,
} from "./record.js";

/** Who may write a fact. "person" is the person, in a chat, a tool, the Project Record page or the site's own box. */
export type FactWriter = "person" | "site intake" | "her check";

/**
 * WHERE A FACT IS WRITTEN (the one-console sprint, 12 Dec 2026; `docs/who-writes-each-fact.md`, which a test keeps the same as this table):
 * - "record form": the person, on core's record form (`RecordForm`). The team lead sits beside it and writes nothing.
 * - "map pin": the person's pin on the partners agent's map (the country, worked out from the pin, only where the form has none).
 * - "calculator": the person, in a calculator's own boxes, starting from the record.
 * - "her check": the eligibility agent's own check.
 * - "core": worked out by core from other facts, never typed or picked.
 * - "older project": kept from a project saved before today's rules.
 */
export const FACT_PLACES = ["record form", "map pin", "calculator", "her check", "core", "older project"] as const;
export type FactPlace = (typeof FACT_PLACES)[number];

/** One fact's entry. */
export interface FactEntry {
  key: FactKey;
  /** The fact in plain words, as a sentence names it ("the water source"). */
  words: string;
  /** What it means. */
  meaning: string;
  /** Its one home in the record, as a path. */
  home: string;
  /** Who may write it. Core never writes a fact on its own, and never fills a unit. */
  writers: readonly FactWriter[];
  /** Where it is written. No agent writes a fact from what the person said in a chat. */
  writtenIn: readonly FactPlace[];
  /** The agents whose code reads it. */
  readers: readonly AgentId[];
  /**
   * How it is asked. "journey": the first called agent whose work needs it points to its field, by the rule above. "heard": no agent asks
   * it; the person fills it in when they choose. No agent writes either from what the person said.
   */
  asked: "journey" | "heard";
}

const PERSON: readonly FactWriter[] = ["person"];
const CALCS: readonly AgentId[] = ["calvin", "violet"];
const KIND_READERS: readonly AgentId[] = ["wellington", "phoebe", "calvin", "violet"];

const FORM: readonly FactPlace[] = ["record form"];
const CALC: readonly FactPlace[] = ["calculator"];
// Round 3, item 7: the eight rows the paid site's old editor had are on the record form too, so the person writes those facts there as well.
const CALC_AND_FORM: readonly FactPlace[] = ["calculator", "record form"];
const WRITTEN_IN: Partial<Record<FactKey, readonly FactPlace[]>> = {
  type: ["core", "record form"],
  technologyClass: ["older project", "record form"],
  creditedUnderV1: ["calculator", "her check"],
  technology: ["older project"],
  "population.householdSize": CALC_AND_FORM,
  lpcd: CALC,
  pumpPower: CALC_AND_FORM,
  accessLevel: CALC_AND_FORM,
  withoutProjectM3PerYear: CALC_AND_FORM,
  country: ["record form", "map pin"],
  placeWords: ["older project", "record form"],
  basin: ["map pin"],
};

const e = (key: FactKey, meaning: string, home: string, readers: readonly AgentId[], asked: FactEntry["asked"] = "journey", writers: readonly FactWriter[] = PERSON): FactEntry => ({
  key, words: FACT_NAMES[key], meaning, home, writers, writtenIn: WRITTEN_IN[key] ?? FORM, readers, asked,
});

/** Every fact an agent may add (`FACT_KEYS`), with its owners. A test keeps the two lists the same. */
export const FACT_TABLE: readonly FactEntry[] = [
  e("name", "What the project is called (up to 160 characters). The team lead gathers it on every project (the maintainer, 25 Dec 2026, F1.120).", "facts.name", ["wellington", "phoebe", "bridget"], "journey"),
  e("does", "The project in the person's own words (up to 280). The team lead gathers a decent one, four words or more, on every project (F1.120).", "facts.does", ["wellington", "phoebe", "bridget"], "journey"),
  e("type", "The one type it matches, from the list both sites share (C-1 to C-20, or none).", "facts.type", ["wellington", "phoebe", "bridget"]),
  e("technologyClass", "The kind of drinking-water technology; only beside type C-19.", "facts.technologyClass", ["phoebe", "calvin", "violet"]),
  e("stage", "On paper, being built, or running.", "facts.stage", ["wellington", "phoebe", "bridget"]),
  e("startDate", "When the project started running: a year, or a year and month (2023, or 2023-03). Heard by any agent; Phoebe asks it of a running project, and a start date fills a blank stage with running.", "facts.startDate", ["wellington", "phoebe", "bridget"]),
  e("waterSource", "A new source, one brought back after it had stopped, or one people already use.", "facts.waterSource", KIND_READERS),
  e("treatment", "None, in the community (one central point, or where people collect the water), in homes, at an institution, or more than one.", "facts.treatment", KIND_READERS),
  e("sourceSafe", "Asked only when the method's table says it decides the project.", "facts.sourceSafe", KIND_READERS),
  e("outThreeMonths", "A restored source, carbon 2026 version.", "facts.outThreeMonths", KIND_READERS),
  e("repairPlanned", "A restored source, carbon 2026 version.", "facts.repairPlanned", KIND_READERS),
  e("noRepairThreeMonths", "A restored source, carbon 2021 version.", "facts.noRepairThreeMonths", KIND_READERS),
  e("publicPiped", "Treatment at one central point of a supply people already use.", "facts.publicPiped", KIND_READERS),
  e("pipedShownUnsafe", "Public piped water only.", "facts.pipedShownUnsafe", KIND_READERS),
  e("homeUse", "Whether people use the water for drinking, cooking or other household needs, wherever they collect it (VWBA 2.0, D-3, p.45). Asked of a new or alternative supply only, and written whenever the person says it. \"No\" means not used for those needs at all. \"Not sure\" is an answer.", "facts.homeUse", ["wellington", "violet"]),
  e("creditedUnderV1", "A transitioning project: already credited under the carbon method's V1.0.", "facts.creditedUnderV1", ["phoebe", "calvin"], "journey", ["person", "her check"]),
  e("technology", "The site's own label, kept for a project made before today's rules. Under today's rules it is worked out, never typed in.", "facts.technology", CALCS, "journey", ["site intake"]),
  e("population.served", "The count, as entered, in the unit beside it. A unit is never filled in on its own.", "facts.population.served", ["wellington", "phoebe", "calvin", "violet"]),
  e("population.mode", "The unit of the count. Never assumed.", "facts.population.mode", ["wellington", "phoebe", "calvin", "violet"]),
  e("population.householdSize", "When the project has its own figure. Households are never converted by core.", "facts.population.householdSize", CALCS),
  e("lpcd", "The project's own figure. Without one, the calculator keeps its cited default and calls it a default.", "facts.lpcd", ["calvin"], "heard"),
  e("pumpPower", "Hand, gravity, solar, diesel or grid.", "facts.pumpPower", ["calvin"]),
  e("accessLevel", "Full or limited access to the water; picks the water calculator's liters a day.", "facts.accessLevel", ["violet"]),
  e("withoutProjectM3PerYear", "The water before the project, in cubic meters a year; 0 for a new supply.", "facts.withoutProjectM3PerYear", ["violet"]),
  e("country", "ISO three-letter code. Worked out from the pin's location when the person pins; otherwise the carbon agent asks once.", "place.country", ["calvin"], "journey", ["person", "site intake"]),
  e("placeWords", "The person's own words (up to 160). Never used to look a value up.", "place.words", ["wellington", "phoebe", "bridget"]),
  e("basin", "The river basin pinned on the partners agent's map, with the map's own reading.", "place.basin", ["bridget"]),
];

/** A fact's entry. */
export function factEntry(key: FactKey): FactEntry {
  return FACT_TABLE.find((f) => f.key === key)!;
}

/** A fact in plain words, for a sentence. */
export function factWords(key: FactKey): string {
  return factEntry(key).words;
}

/** The facts an agent's code reads. A site checks that the copy of the record it sends an agent holds all of them. */
export function factsAgentReads(agent: AgentId): FactKey[] {
  return FACT_TABLE.filter((f) => f.readers.includes(agent)).map((f) => f.key);
}

/** The rest of the record, and who writes each part. */
export interface PartEntry {
  part: string;
  home: string;
  writer: string;
  note: string;
}

export const RECORD_PARTS: readonly PartEntry[] = [
  { part: "each pathway's reading", home: "pathways", writer: "the eligibility agent (`addPhoebeResults`)", note: "likely, more to learn, unlikely" },
  { part: "the worksheet's rows", home: "eligibility", writer: "the eligibility agent only; the person answers or explains, and she rules on it", note: "core's seven row states" },
  { part: "the calculators' packs a seal carried", home: "packs", writer: "`readSeal` only; the answers are the person's, as typed", note: "answers as words, never a figure; read with `sealedLines`" },
  { part: "an older seal's worksheet rows", home: "olderRows", writer: "`readSeal` only", note: "three states as that shape had them, never turned into core's seven; read with `sealedLines`" },
  { part: "her saved ruling", home: "ruling", writer: "her check only (`ruleOn`, run in `addPhoebeResults`)", note: "stamped with the revision she ruled at" },
  { part: "each agent's own part", home: "agents.<agent>", writer: "that agent (`setAgentResults`); core takes an estimate off when a fact change makes it not fit", note: "inputs, estimate, questions asked, done" },
  { part: "the person's notes on values", home: "agents.<agent>.notes", writer: "the person", note: "an agent never writes here" },
  { part: "the kind of project, the carbon class, the methods, who is called", home: "not stored", writer: "core works them out each time, from the facts", note: "never typed in" },
  { part: "the rules version", home: "facts.rules", writer: "core stamps it", note: "a site hands it back as it came" },
  { part: "the screening's stamp", home: "screening", writer: "core (`newScreening`)", note: "a screening that exists never changes" },
  { part: "the revision", home: "revision", writer: "core, on every write that changes a fact", note: "its change list is a record of its own (`changes.ts`)" },
];

// ── Who asks ─────────────────────────────────────────────────────────────────────────────────────────────────────

/** One fact to ask, and the agent who asks it. */
export interface FactAsk {
  fact: FactKey;
  asker: AgentId;
  /** True when no figure or step can go on without it. Otherwise it may be left blank. */
  needed: boolean;
}

/** What each agent's work needs, with the sort of need. Each list holds only facts the record can hold. */
export type Need = { fact: FactKey; needed: boolean };

function need(fact: FactKey, needed = true): Need {
  return { fact, needed };
}

/** The kind fact a calculator's own table says decides the project next, or none. */
function kindAsk(a: ReturnType<typeof carbonAnswer>): Need[] {
  return a.says === "ask" ? [need(a.fact)] : [];
}

/** What an agent's work needs on this record, from the table above. A package may pass its own current needs to `asksFor`. */
export function agentNeeds(agent: AgentId, record: ProjectRecord): Need[] {
  const { facts } = record;
  switch (agent) {
    case "wellington":
      return handOverFacts(record).map((f) => need(f === "population" ? "population.served" : f));
    case "phoebe":
      return [
        need("stage", false),
        ...(facts.stage?.value === "running" ? [need("startDate")] : []),
        ...(facts.type?.value === DRINKING_WATER_TYPE ? [need("technologyClass", false)] : []),
        need("creditedUnderV1", false),
      ];
    case "bridget":
      return [need("placeWords"), need("basin", false)];
    case "calvin": {
      const a = carbonAnswer(facts);
      return [...kindAsk(a), need("country"), need("population.served"), need("population.mode")];
    }
    case "violet": {
      const a = waterAnswer(facts);
      return [
        ...kindAsk(a),
        need("population.served"),
        need("population.mode"),
        need("accessLevel"),
        need("withoutProjectM3PerYear"),
      ];
    }
  }
}

/** The journey, in order: the team lead first, then the agents the map calls, then the ones it will call when the agent before is done. */
export function journeyOf(map: AgentMap): { called: AgentId[]; waiting: AgentId[] } {
  const order: AgentId[] = ["wellington", "phoebe", "bridget", "calvin", "violet"];
  const called = order.filter((a) => map.agents.some((c) => c.agent === a && c.called));
  const waiting = order.filter((a) => map.agents.some((c) => c.agent === a && !c.called && c.because === "waiting for the agent before"));
  return { called, waiting };
}

/** What the rule gives: each fact to ask now, with who asks; and what will be asked of the agents still waiting their turn. */
export interface Asks {
  now: FactAsk[];
  later: FactAsk[];
}

/**
 * WHO ASKS FOR EACH FACT, as a rule over this project's journey. Walks the called agents in order; each blank fact an agent's work
 * needs goes to the first one that needs it. A fact no called agent needs is not in the list. In the lobby chat nothing is asked at all. `later` holds the same for agents the
 * map has not called yet, so a site can show what is coming without asking it early.
 *
 * `needs` lets an agent's package say what its work needs right now (for example the water calculator's option decides which of her
 * facts she needs); left out, the table above is used.
 */
export function asksFor(record: ProjectRecord, map: AgentMap, needs: Partial<Record<AgentId, readonly Need[]>> = {}): Asks {
  // The lobby is open chat: nothing is asked there, however blank the record, and no agent is next (the maintainer, 6 Dec 2026).
  if (map.place === "lobby-chat") return { now: [], later: [] };
  const { called, waiting } = journeyOf(map);
  const taken = new Set<FactKey>();
  // The water calculator is not called while a fact that decides it is blank (home use, or whether the water at the source is safe), so no called agent needs it: the team lead asks it (the rule's second clause).
  const deciding: Need[] = map.next.step === "gather facts" ? (["homeUse", "sourceSafe"] as const).filter((f) => map.next.step === "gather facts" && map.next.facts.includes(f)).map((f) => need(f)) : [];
  const lead: readonly Need[] = [...agentNeeds("wellington", record), ...deciding];
  const walk = (agents: readonly AgentId[]): FactAsk[] => {
    const out: FactAsk[] = [];
    for (const asker of agents) {
      for (const n of needs[asker] ?? (asker === "wellington" ? lead : agentNeeds(asker, record))) {
        // A description of a word or two is not one yet, so it is still asked (F1.120).
        const thin = n.fact === "does" && !decentDescription(record.facts.does?.value);
        if (taken.has(n.fact) || (!isBlank(record, n.fact) && !thin) || factEntry(n.fact).asked === "heard") continue;
        taken.add(n.fact);
        out.push({ fact: n.fact, asker, needed: n.needed });
      }
    }
    return out;
  };
  return { now: walk(called), later: walk(waiting) };
}

/**
 * THE ONE LIST OF FACTS STILL TO ASK (the maintainer, 7 Dec 2026): every blank fact an answer needs, from the carbon method and the water method
 * alike, each with who asks it, in the order of the journey: the ones to ask now, then the ones that wait for an agent's turn. A fact that
 * decides a method is asked when it is blank, and nothing is held silently. A site reads this one list and never merges two.
 */
export function factsToAsk(record: ProjectRecord, map: AgentMap, needs: Partial<Record<AgentId, readonly Need[]>> = {}): FactAsk[] {
  const asks = asksFor(record, map, needs);
  return [...asks.now, ...asks.later];
}

/** The one question to ask this agent now, or null: the first of its own asks, from the rule. */
export function askOf(asks: Asks, agent: AgentId): FactAsk | null {
  return asks.now.find((a) => a.asker === agent) ?? null;
}
