"use client";

/**
 * SHORT FORMS SPELLED OUT AT FIRST USE, IN EVERY PART (shared console page, family 4, rule 49). One list, which every
 * part of the one report reads, so the same short form is spelled out the same way everywhere. Each section of the
 * report, each calculator's working in the appendix, and the record rows are a part of their own: a short form is
 * spelled out the first time it appears in each one.
 *
 * `Plain` is the text of a part. It spells out the short forms its text uses that the part has not used yet, in the
 * order the text is read. A text that already gives the long form before the short one, such as "Volumetric Water
 * Benefit Accounting (VWBA)", counts as spelled out. The frame wraps every plain string in a part's body in `Plain`; a
 * part that draws its own text through a component of its own uses `Plain` there.
 *
 * Every long form here is the standard's or the publisher's own name, or plain words for a term. Nothing is a figure.
 */
import { Children, cloneElement, createContext, isValidElement, useContext, type ReactElement, type ReactNode } from "react";

/** One short form: the long form, or plain words for a term (`gloss`: said after the term, in brackets). */
export interface ShortForm {
  short: string;
  long: string;
  /** A term rather than a name: "ex-ante (an estimate made before the project runs)". */
  gloss?: boolean;
  /** Matched in any case (a term such as "ex-ante" can start a sentence). */
  anyCase?: boolean;
}

/** The short forms the report's parts use, longest first so "UN WPP" is found before "UN". */
export const SHORT_FORMS: readonly ShortForm[] = [
  { short: "ex-ante", long: "an estimate made before the project runs", gloss: true, anyCase: true },
  { short: "ex-post", long: "worked out from what was measured after the project ran", gloss: true, anyCase: true },
  { short: "GS4GG", long: "Gold Standard for the Global Goals" },
  { short: "PAA", long: "Paris Agreement Aligned" },
  { short: "SDWS", long: "Safe Drinking Water Supply" },
  { short: "CWS", long: "community water supply" },
  { short: "CWT", long: "community water treatment" },
  { short: "HWT", long: "household water treatment" },
  { short: "IWT", long: "institutional water treatment" },
  { short: "VVB", long: "validation and verification body" },
  { short: "VWBA", long: "Volumetric Water Benefit Accounting" },
  { short: "fNRB", long: "fraction of non-renewable biomass" },
  { short: "DAF", long: "downward adjustment factor" },
  { short: "BAU", long: "business as usual" },
  { short: "GHG", long: "greenhouse gas" },
  { short: "IPCC", long: "Intergovernmental Panel on Climate Change" },
  { short: "AR5", long: "Fifth Assessment Report" },
  { short: "GWP", long: "global warming potential" },
  { short: "UNFCCC", long: "United Nations Framework Convention on Climate Change" },
  { short: "CDM", long: "Clean Development Mechanism" },
  { short: "UN WPP", long: "United Nations World Population Prospects" },
  { short: "WCFT", long: "Water Consumption Field Test" },
  { short: "WBT", long: "Water Boiling Test" },
  { short: "WRI", long: "World Resources Institute" },
  { short: "tCO₂e", long: "tonnes of carbon dioxide equivalent" },
  { short: "tCO₂", long: "tonnes of carbon dioxide" },
  { short: "CO₂", long: "carbon dioxide" },
  { short: "N₂O", long: "nitrous oxide" },
  { short: "UV", long: "ultraviolet" },
  { short: "kJ", long: "kilojoules" },
  { short: "TJ", long: "terajoules" },
  { short: "ML", long: "megalitres" },
  { short: "L/p/d", long: "litres per person per day" },
];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&");
const PATTERNS = SHORT_FORMS.map((f) => ({
  form: f,
  // A whole word: not inside another word or number, so "PAA" is not found in "PAAX" nor "ML" in "HTML".
  re: new RegExp(`(?<![\\p{L}\\p{N}])${escape(f.short)}(?![\\p{L}\\p{N}])`, f.anyCase ? "iu" : "u"),
}));

/**
 * Spells out, in one text, each short form the part has not used yet, the first time the text uses it. `seen` is the
 * part's own record of the short forms used so far; it is updated.
 */
export function spellOut(text: string, seen: Set<string>): string {
  let out = text;
  for (const { form, re } of PATTERNS) {
    if (seen.has(form.short)) continue;
    const m = re.exec(out);
    if (m === null) continue;
    seen.add(form.short);
    const before = out.slice(0, m.index).toLowerCase();
    // Already spelled out in this text, before the short form ("community water supply (CWS)"): nothing to add.
    if (!form.gloss && before.includes(form.long.toLowerCase())) continue;
    const said = m[0];
    const with_ = form.gloss ? `${said} (${form.long})` : `${form.long} (${said})`;
    out = out.slice(0, m.index) + with_ + out.slice(m.index + said.length);
  }
  return out;
}

const Seen = createContext<Set<string> | null>(null);

/** One part of the report: the short forms it uses are spelled out once, inside it. */
export function ShortFormPart({ children }: { children: ReactNode }) {
  return <Seen.Provider value={new Set()}>{children}</Seen.Provider>;
}

/** A part's text, with its short forms spelled out at first use. Outside a part, the text as it is. */
export function Plain({ text }: { text: string }) {
  const seen = useContext(Seen);
  return <>{seen === null ? text : spellOut(text, seen)}</>;
}

/** Components whose own text is a pointer or a symbol, never spelled out. */
const LEAVE = new Set<unknown>();

/** Marks a component whose text is never spelled out (a source pointer, a symbol). */
export function leaveShortForms(component: unknown): void {
  LEAVE.add(component);
}

/**
 * Every plain string in a part's tree, wrapped in `Plain`, so it is spelled out in reading order when the part is
 * drawn. Strings inside a component's own props (not its children) are the component's to wrap.
 */
export function plainStrings(node: ReactNode): ReactNode {
  if (typeof node === "string") return node.trim() === "" ? node : <Plain text={node} />;
  if (Array.isArray(node)) return Children.map(node, (n) => plainStrings(n as ReactNode));
  if (!isValidElement(node)) return node;
  const el = node as ReactElement<{ children?: ReactNode }>;
  if (LEAVE.has(el.type) || el.type === Plain) return el;
  if (el.props.children === undefined) return el;
  return cloneElement(el, undefined, plainStrings(el.props.children));
}
