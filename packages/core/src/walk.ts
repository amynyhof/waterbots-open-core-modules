/**
 * THE JOURNEY HARNESS (one record, the whole journey; the maintainer's ruling of 5 Dec 2026).
 *
 * Runs a made-up project through every agent in order, on core's own rules: the agent map says who is called, the fact table says who
 * asks what (`asksFor`), the writes go through the record's checks, and her ruling is made by `ruleOn`. The person's answers and her
 * readings are RECORDED: nothing here calls a model, so it costs nothing and runs on every pull request. A live run (the real models,
 * on the test workspace) happens only when the maintainer asks, and reports its cost.
 *
 * What it proves: how many questions the person is asked on the whole journey, who asked each, that no fact is asked twice, that a
 * fact nobody needs is never asked, and that the record that comes out is the same whichever way it got there (`sameFacts`).
 */
import { agentMap, ruleOn, type MapInput } from "./agentMap.js";
import { trackChanges, emptyChangeLog, type ChangeLog } from "./changes.js";
import { addPinCountry } from "./country.js";
import { asksFor } from "./facts.js";
import {
  FACT_KEYS,
  addGivenFacts,
  factText,
  setAgentResults,
  type AgentId,
  type FactKey,
  type GivenFacts,
  type PathwayReading,
  type ProjectRecord,
} from "./record.js";
import type { StandardId } from "./standards.js";

/** What the person has recorded to say, and what the eligibility agent read. */
export interface WalkScript {
  /** Said at the start, to the team lead, before anything is asked. */
  volunteered?: GivenFacts;
  /** The person's answer to each question, by the fact it asks. A fact asked that is not here ends the walk, and `stuckOn` says which. */
  answers: Partial<Record<FactKey, GivenFacts>>;
  /** Her readings of the pathways, as she gave them. */
  readings: Partial<Record<StandardId, PathwayReading>>;
  /** At the partners step the person pins the project here. Left out: no pin. */
  pin?: NonNullable<GivenFacts["basin"]>;
}

export interface Asked {
  agent: AgentId;
  fact: FactKey;
}

export interface WalkResult {
  record: ProjectRecord;
  log: ChangeLog;
  /** Every question the person was asked, in order. */
  asked: Asked[];
  /** Facts asked more than once. Empty when no one was asked twice. */
  askedTwice: FactKey[];
  /** The agents called, in the order they were first called. */
  called: AgentId[];
  /** The fact the walk stopped on for want of a recorded answer, or null when it reached the end. */
  stuckOn: FactKey | null;
}

export interface WalkOptions {
  place?: "free-site" | "paid-site";
  /** Start from this record instead of a new one (a screening that crossed in a seal). */
  from?: ProjectRecord;
  log?: ChangeLog;
  saved?: boolean;
}

/** Runs the walk to its end, or to the first question with no recorded answer. */
export function runWalk(script: WalkScript, options: WalkOptions = {}): WalkResult {
  const place = options.place ?? "free-site";
  let record = options.from ?? newRecord();
  let log = options.log ?? emptyChangeLog();
  const asked: Asked[] = [];
  const called: AgentId[] = [];
  const write = (agent: AgentId, given: GivenFacts, counts: boolean): void => {
    const done = addGivenFacts(record, agent, given, counts ? {} : { via: "site intake", asked: false });
    const tracked = trackChanges(record, done.record, { via: counts ? "chat" : "site intake", agent });
    record = tracked.record;
    log = tracked.log;
  };
  if (script.volunteered !== undefined && options.from === undefined) write("wellington", script.volunteered, true);

  const ranPartners = (): boolean => record.agents.bridget?.done === true;
  for (let turn = 0; turn < 80; turn++) {
    const input: MapInput = { place, record, changes: log, ...(options.saved === true ? { saved: true } : {}) };
    const map = agentMap(input);
    for (const a of map.agents) if (a.called && !called.includes(a.agent)) called.push(a.agent);
    const asks = asksFor(record, map);
    const next = map.next;
    if (next.step === "gather facts") {
      const ask = asks.now[0];
      if (ask === undefined) return finish(null);
      const answer = script.answers[ask.fact];
      if (answer === undefined) return finish(ask.fact);
      asked.push({ agent: ask.asker, fact: ask.fact });
      write(ask.asker, answer, true);
    } else if (next.step === "call" && next.agent === "phoebe") {
      // Her check: she reads the pathways, and rules. A ruling she already made and nobody changed is not made again.
      record = { ...record, pathways: { ...record.pathways, ...script.readings } };
      record = { ...record, ruling: ruleOn(record) };
      record = setAgentResults(record, "phoebe", { done: true });
      if (record.agents.phoebe !== undefined) delete record.agents.phoebe.factsChanged;
    } else if (next.step === "call") {
      const ask = asks.now.find((a) => a.asker === next.agent);
      if (next.agent === "bridget" && !ranPartners()) {
        const ownAsk = ask === undefined ? undefined : script.answers[ask.fact];
        if (ask !== undefined && ownAsk !== undefined) {
          asked.push({ agent: ask.asker, fact: ask.fact });
          write("bridget", ownAsk, true);
          continue;
        }
        if (script.pin !== undefined && record.place.basin === undefined) {
          const pinned = addGivenFacts(record, "bridget", { basin: script.pin }, { via: "tool", asked: false });
          const t = trackChanges(record, pinned.record, { via: "tool", agent: "bridget" }, log);
          record = addPinCountry(t.record);
          log = t.log;
        }
        record = setAgentResults(record, "bridget", { done: true });
      } else if (ask !== undefined) {
        const answer = script.answers[ask.fact];
        if (answer === undefined) return finish(ask.fact);
        asked.push({ agent: ask.asker, fact: ask.fact });
        write(ask.asker, answer, true);
      } else {
        record = setAgentResults(record, next.agent, { done: true });
      }
    } else {
      return finish(null);
    }
  }
  return finish(null);

  function finish(stuckOn: FactKey | null): WalkResult {
    const seen = new Set<FactKey>();
    const twice = new Set<FactKey>();
    for (const a of asked) (seen.has(a.fact) ? twice : seen).add(a.fact);
    return { record, log, asked, askedTwice: [...twice], called, stuckOn };
  }
}

/** True when two records hold the same facts, each one's value the same text. The sources and the revision may differ. */
export function sameFacts(a: ProjectRecord, b: ProjectRecord): boolean {
  return differingFacts(a, b).length === 0;
}

/** The facts two records hold differently. */
export function differingFacts(a: ProjectRecord, b: ProjectRecord): FactKey[] {
  return FACT_KEYS.filter((k) => factText(a, k) !== factText(b, k));
}

/** How many questions each agent asked on a walk. */
export function countQuestions(asked: readonly Asked[]): Partial<Record<AgentId, number>> {
  const out: Partial<Record<AgentId, number>> = {};
  for (const a of asked) out[a.agent] = (out[a.agent] ?? 0) + 1;
  return out;
}

/** What a visitor in the lobby chat is offered: the two ways forward the maintainer ruled on 6 Dec 2026. */
export type LobbyOffer = "free screening" | "sign-up";

export interface LobbyWalk {
  /** Project questions the lobby asks. Always empty: the lobby is open chat and runs no intake. */
  asked: Asked[];
  /** The ways forward the map gives him to offer (the free screening is the Free site, signing up is the paid site). */
  offers: LobbyOffer[];
  /** What the map says he does here. */
  step: string;
  /** What the visitor said, kept as facts that can carry into the screening. He does not go looking for more. */
  carried: ProjectRecord;
}

/**
 * A visitor in the lobby describes a project (the maintainer's ruling of 6 Dec 2026). The lobby is open chat: the map holds no
 * question for him to ask, he offers the free screening or the sign-up, and only what the visitor already said can carry.
 */
export function runLobby(said: GivenFacts = {}): LobbyWalk {
  const map = agentMap({ place: "lobby-chat" });
  const asks = asksFor(newRecord(), map);
  const doors = map.next.step === "answer questions" ? map.next.doors : [];
  const offers: LobbyOffer[] = [];
  if (doors.includes("free-site")) offers.push("free screening");
  if (doors.includes("paid-site")) offers.push("sign-up");
  return {
    asked: map.next.step === "gather facts" || map.next.step === "call" ? asks.now.map((a) => ({ agent: a.asker, fact: a.fact })) : [],
    offers,
    step: map.next.step,
    carried: addGivenFacts(newRecord(), "wellington", said).record,
  };
}

function newRecord(): ProjectRecord {
  return addGivenFacts({ recordVersion: 1, facts: {}, pathways: {}, place: {}, agents: {} } as ProjectRecord, "wellington", {}).record;
}
