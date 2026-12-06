/**
 * A HANDOFF CARRIES A POINTER AND THE OPEN QUESTION, NOT A SUMMARY (one record, the whole journey; the maintainer's ruling of 5 Dec 2026).
 *
 * When one agent hands the project to the next, the next one reads the project record itself. What crosses is: who hands it over, the
 * record's revision at that moment, which facts to look at, and the one question still open, if there is one. There is no summary field:
 * a retold summary drifts from the record, and the record is the one place the facts live.
 *
 * This file gives facts, never a line to say: each agent finds its own words (agent rule 6).
 */
import { askOf, asksFor, factsAgentReads, type Asks } from "./facts.js";
import type { AgentMap } from "./agentMap.js";
import { isBlank, type AgentId, type FactKey, type ProjectRecord } from "./record.js";

export interface Handoff {
  from: AgentId;
  to: AgentId;
  /** The record's revision when it was handed over. The agent who takes it is told what changed after this (`changedSinceLines`). */
  revision: number;
  /** The facts the record holds that the agent who takes it reads. It looks at these on the record. */
  look: FactKey[];
  /** The one question still open for the agent who takes it, from the rule for who asks (`asksFor`), or null. The key of the fact. */
  open: FactKey | null;
}

/** Makes the handoff from `from` to `to` on this record. A pure function of the record and the map. */
export function makeHandoff(record: ProjectRecord, map: AgentMap, from: AgentId, to: AgentId, asks: Asks = asksFor(record, map)): Handoff {
  const look = factsAgentReads(to).filter((k) => !isBlank(record, k));
  return { from, to, revision: record.revision ?? 0, look, open: askOf(asks, to)?.fact ?? null };
}

/** What a handoff says, as facts for the agent who takes it. */
export function handoffLines(h: Handoff, wordsOf: (k: FactKey) => string): string[] {
  const held = h.look.length > 0 ? `Look at these on the record: ${h.look.map(wordsOf).join("; ")}.` : "The record holds nothing you read yet.";
  return [
    `${h.from} has handed the project to you, at revision ${h.revision}. Read the record: nothing is retold to you here.`,
    held,
    h.open === null ? "No question is open for you." : `The one question open for you: ${wordsOf(h.open)}.`,
  ];
}

/** True for a handoff a site read back from storage that still has the old summary field. The field is ignored: a handoff carries a pointer. */
export function readHandoff(value: unknown): Handoff | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  const agents: readonly string[] = ["wellington", "phoebe", "bridget", "calvin", "violet"];
  if (typeof v.from !== "string" || typeof v.to !== "string" || !agents.includes(v.from) || !agents.includes(v.to) || typeof v.revision !== "number") return null;
  const look = Array.isArray(v.look) ? v.look.filter((k): k is FactKey => typeof k === "string") : [];
  return { from: v.from as AgentId, to: v.to as AgentId, revision: v.revision, look, open: typeof v.open === "string" ? (v.open as FactKey) : null };
}
