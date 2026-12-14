/**
 * A CALCULATOR'S SEAL PACK, written from its own inputs (B C8): each calculator's package writes its pack with this, so Calvin's inputs cross from
 * the free site as Violet's do. The answers are short texts: each input the person set, as a string, never a worked-out figure. Nested inputs are
 * flattened one level ("population.served"). A value that is not a string, a number or a yes or no is left out.
 */
import { SEAL_LIMITS, type SealPack } from "./seal.js";

/** The answers of a pack: the inputs as short texts, at most the seal's cap. */
export function packAnswers(inputs: Readonly<Record<string, unknown>>, leaveOut: readonly string[] = []): Record<string, string> {
  const out: Record<string, string> = {};
  const put = (k: string, v: unknown): void => {
    if (Object.keys(out).length >= SEAL_LIMITS.answers || leaveOut.includes(k)) return;
    if (typeof v === "string" && v.trim() !== "") out[k.slice(0, SEAL_LIMITS.label)] = v.trim().slice(0, SEAL_LIMITS.answer);
    else if (typeof v === "number" && Number.isFinite(v)) out[k.slice(0, SEAL_LIMITS.label)] = String(v);
    else if (typeof v === "boolean") out[k.slice(0, SEAL_LIMITS.label)] = v ? "yes" : "no";
  };
  for (const [k, v] of Object.entries(inputs)) {
    if (v !== null && typeof v === "object" && !Array.isArray(v)) for (const [k2, v2] of Object.entries(v as Record<string, unknown>)) put(`${k}.${k2}`, v2);
    else put(k, v);
  }
  return out;
}

/** One calculator's pack. `complete` when every fact the calculator needs is given; the package says which. */
export function sealPack(key: string, name: string, inputs: Readonly<Record<string, unknown>>, options: { complete: boolean; workedExample?: boolean; leaveOut?: readonly string[] }): SealPack {
  return { key, name, status: options.complete ? "complete" : "incomplete", workedExample: options.workedExample === true, answers: packAnswers(inputs, options.leaveOut ?? []) };
}
