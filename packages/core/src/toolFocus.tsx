/**
 * THE TOOL FOLLOWS THE AGENT (one record, the whole journey; the maintainer's ruling of 5 Dec 2026).
 *
 * When an agent asks about a row or an input in its tool, it names it, and the tool shows it: it scrolls the row or input into view and
 * marks it. The agent may name only a row or input the tool really has (`readFocus`), so a made-up name moves nothing. A tool marks each
 * row or input it can show with `toolKey` (`data-tool-key`).
 *
 * The other direction: a person's change in the tool is the person's own write to the record (`writeByPerson`, `changes.ts`), and the
 * agent is told at its next turn (`changedSinceLines`). Only the eligibility agent rules on a row, and her ruling never blocks the
 * person: the tool shows the person's value and her ruling beside it.
 */
import { useEffect, useRef, type ReactNode } from "react";

/** The attribute a tool puts on each row or input it can show. */
export const TOOL_KEY_ATTR = "data-tool-key";

/** The props that mark a row or an input as one an agent may name. */
export function toolKey(key: string): { "data-tool-key": string } {
  return { "data-tool-key": key };
}

/** What an agent asked the tool to show: the tool, and the row or input in it. */
export interface ToolFocus {
  tool: string;
  key: string;
}

/** The field an agent's answer may add to name the row or input it is asking about. A site adds it to the agent's answer schema. */
export const FOCUS_FIELD = {
  focus: { type: "string", description: "The key of the row or input in the tool that your question is about. Leave empty when it is about none." },
} as const;

/**
 * Reads what an agent named. Kept only when it is a key the tool really has: `keys` is the list of the tool's rows and inputs as the
 * screen holds them now. A key that is not in it, or not text, moves nothing.
 */
export function readFocus(named: unknown, tool: string, keys: readonly string[]): ToolFocus | null {
  return typeof named === "string" && keys.includes(named.trim()) ? { tool, key: named.trim() } : null;
}

/** What the agent is told it is showing: a fact, never a line to say. */
export function focusLine(focus: ToolFocus | null): string {
  return focus === null ? "Nothing in the tool is marked." : `The tool is showing "${focus.key}" in ${focus.tool}: it is marked for the visitor.`;
}

/** The smallest part of the DOM the focus needs, so a test can pass a stand-in. */
interface FocusRoot {
  querySelector(selector: string): FocusTarget | null;
  querySelectorAll(selector: string): ArrayLike<FocusTarget>;
}
interface FocusTarget {
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
  scrollIntoView?: (options?: { block?: "center"; behavior?: "smooth" | "auto" }) => void;
}

/** Marks the one row or input named, clears the mark on any other, and scrolls the named one into view. Returns true when it found it. */
export function applyToolFocus(root: FocusRoot, key: string | null): boolean {
  for (const el of Array.from(root.querySelectorAll("[data-focused]"))) el.removeAttribute("data-focused");
  if (key === null) return false;
  const target = root.querySelector(`[${TOOL_KEY_ATTR}="${key.replace(/["\\]/g, "")}"]`);
  if (target === null) return false;
  target.setAttribute("data-focused", "true");
  target.scrollIntoView?.({ block: "center", behavior: "smooth" });
  return true;
}

/** The frame a tool sits in. With `focus` set, the row or input it names is scrolled into view and marked (`data-focused`). */
export function ToolFocusFrame({ focus, children }: { focus: ToolFocus | null; children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const key = focus?.key ?? null;
  useEffect(() => {
    if (ref.current !== null) applyToolFocus(ref.current, key);
  }, [key]);
  return (
    <div ref={ref} data-tool-focus={focus?.tool ?? ""}>
      {children}
    </div>
  );
}
