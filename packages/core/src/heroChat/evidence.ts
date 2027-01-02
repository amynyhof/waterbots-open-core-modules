/**
 * The contract between an agent and the shared chat layer.
 *
 * AGENTS SUPPLY EVIDENCE; THE LAYER RENDERS IT. Every open-site agent — Phoebe
 * now, Bridget next, whoever follows — hands the layer the same shape, and the
 * layer decides how a citation looks. Nothing here knows which agent is
 * speaking, and nothing agent-specific belongs in this folder.
 *
 * THE DEPENDENCY POINTS ONE WAY. This file defines the citation shape; an
 * agent's adapter converts its own records into it. Phoebe's card parser and
 * this file happen to describe a citation identically today, and the layer
 * still must not import from hers — the moment it does, the second agent has
 * to conform to the first agent's data model rather than to the contract.
 *
 * THE AGENT NEVER WRITES CITATION TEXT. It names a card; the adapter looks that
 * card up in the committed file and fills in the citation here. A wrong page or
 * an invented link is not something an agent can produce, because it is never
 * the thing producing citation text. See CITATIONS.md (retired in #192).
 */

import type { Surface } from './surfaces.js';

/**
 * A citation, broken into the parts CITATIONS.md (retired in #192) renders.
 *
 * All four parts of the shape are present: the wording is a rewrite (in
 * `plainEnglish` on the evidence), the citation is `document` + `version` +
 * `section`, and `href` is the publisher's canonical page. There is no field
 * for verbatim source text, deliberately — this repository holds none, and
 * Level 3 is not built on the free site (see item S3, the old items archive (in GitHub's history since #192)).
 */
export type Citation = SplitCitation | LineCitation;

/**
 * A source a site holds as one plain line and, where it has one, a page: "VWBA 2.0, Appendix D" and "p. 44". The line is drawn as it
 * is, in one piece, and the page after it. Nothing is cut out of the line and put in another field, so no field shows another's words.
 * A site fills this shape when that is all it has, and the four-part one when it holds the parts for real.
 */
export interface LineCitation {
  /** The whole source line, as the site holds it. */
  source: string;
  /** The page, where the site has one. Left out: none is drawn. */
  page?: string;
  /** The publisher's page, where the site has one. Left out, or not a safe address: no link is drawn. */
  href?: string;
  /** The source line as a title attribute. Default: the source line. */
  full?: string;
  document?: never;
}

/** A source the site holds in four parts: the document, its version, the place in it and the page. */
export interface SplitCitation {
  source?: never;
  /** "VWBA 2.0" — the short document name. */
  document: string;
  /** "Version 1, September 2025" — part of the four-part shape. */
  version: string;
  /** "Appendix A · criterion 1" — where in the document. */
  section: string;
  /** "p. 32" — the printed page. */
  page: string;
  /** The publisher's canonical URL. Required; no link, no citation. */
  href: string;
  /** The source line as written on the card, for a title attribute. */
  full: string;
}

/**
 * One thing an answer rests on.
 *
 * `id` is the agent's own stable handle for it — Phoebe's is "eligibility-3".
 * The LAYER assigns the reader-facing number, never the agent, so the numbering
 * is always 1, 2, 3 in order of first appearance no matter what the agent
 * called things.
 */
export interface Evidence {
  id: string;
  /** "Criterion 3 — Internal buy-in and external support". */
  label: string;
  citation: Citation;
  /** The rule in the card's own plain words. Never the source's words. Empty while it is made or when it cannot be: see the status. */
  plainEnglish: string;
  /**
   * Where the plain English stands when `plainEnglish` is not there yet. `'making'`: the pop-up says it is being made. `'failed'`, or
   * left out with no words: the pop-up says it could not be made. Core never draws stand-in words for it.
   */
  plainEnglishStatus?: 'making' | 'failed';
  /**
   * The passage itself, as the host holds it (core holds no source text). Left out: the pop-up says the passage is not available.
   */
  passage?: string;
  /** `'making'`: the pop-up says the passage is being found. `'failed'`: it says it is not available. */
  passageStatus?: 'making' | 'failed';
  /**
   * True where the rule rests on a table or a set of figures. CITATIONS.md (retired in #192)
   * requires an honest note rather than a paraphrase that reads as precise
   * and is not.
   */
  isDataTable?: boolean;
}

export interface UserTurn {
  role: 'user';
  text: string;
  /** A stable handle for this turn, unique in the thread. Optional: see `turnKeys`. */
  id?: string;
}

export interface AgentTurn {
  role: 'agent';
  /**
   * A stable handle for this turn, unique in the thread. Core keeps what belongs to a turn (an open pop-up, a thumb picked) with the
   * turn by this handle, so a turn inserted, removed or moved never carries another turn's pick. Optional: with none, core falls back
   * to the turn's words and its place among turns with the same words (`turnKeys`). A host that edits a turn's words in place should pass one.
   */
  id?: string;
  /** The Level 1 answer: plain, complete on its own. */
  text: string;
  /** What it rests on. Empty when abstaining or exchanging pleasantries. */
  evidence: Evidence[];
  /**
   * Who is speaking, when it is not the screen's host. Wellington's Eligibility
   * invite is copied onto Phoebe's thread this way — his real words, his face.
   */
  speaker?: AgentHost;
  /** True when the agent declined because no source covered the question. */
  abstained?: boolean;
  /**
   * One action under the turn — a route, drawn as the same quiet text link
   * the desk's rows use. An agent's adapter builds it from a structured field,
   * never from prose. Either a link out or something to do here.
   */
  action?: TurnAction;
  /**
   * Buttons under the turn, from 14 Nov 2026: Wellington's "Meet Phoebe" and
   * "Keep chatting" at a handoff (W17), and Phoebe's "Learn more about …"
   * (P22). From 24 Nov 2026 every agent's chips that answer the question just
   * asked come first (src/lib/chips.ts). Only the main next step is primary and blue; the rest are quiet
   * chips (P24). Built by an adapter from fields, never from
   * prose, and drawn only under the latest turn.
   */
  buttons?: TurnButton[];
  /**
   * Wellington's, when he joins another agent's chat and asks something there: the chips that answer him (25 Nov 2026).
   * The screen he joins draws them, because the box there is that agent's.
   */
  answers?: readonly string[];
  /**
   * One caption line under the answer, in the citation line's place and size.
   * An agent's adapter builds it from a structured field, never from prose —
   * Phoebe's says what her worksheet holds after a turn that moved a row
   * (contract line 5, 21 Sep 2026). The layer draws it and knows no more.
   */
  caption?: string;
}

export interface TurnAction {
  label: string;
  /** A link out, opened in a new window. */
  href?: string;
  /** Something to do on this console. The layer calls it and knows no more. */
  go?: () => void;
}

/** A button under a turn: the blue primary one first, then plain ones. */
export interface TurnButton {
  label: string;
  primary?: boolean;
  /** The step this button opens, for a "Meet …" button: once that step is reached it is drawn quiet (21 Nov 2026). */
  reaches?: Surface;
  /**
   * A hand-off to the next step, from 24 Nov 2026 (src/lib/steps.ts): drawn in the next agent's colour, the same for
   * every agent, whether or not the visitor has been there.
   */
  handoff?: { token: string; portrait: string; name: string };
  /** Called on a tap. The layer knows no more than that. Left out when `href` is given. */
  go?: () => void;
  /** A chip that is a link to a page, drawn in the chip look and opened in the same window. Only a safe address is drawn (`safeHref`). */
  href?: string;
}

export type Turn = UserTurn | AgentTurn;

/**
 * ONE STABLE KEY FOR EVERY TURN, so that what belongs to a turn (an open pop-up, a thumb picked) stays with that turn when turns are
 * inserted, removed or reordered. The turn's own `id` when it has one; otherwise its role and words, and how many turns with the
 * same words came before it. Never its place in the list.
 */
export function turnKeys(turns: readonly Turn[]): string[] {
  const seen = new Map<string, number>();
  return turns.map((turn) => {
    if (turn.id !== undefined && turn.id !== '') return `id:${turn.id}`;
    const base = `${turn.role}:${turn.text}`;
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    return `${base}#${n}`;
  });
}

/**
 * WHICH CITED ITEM A POP-UP POINTS AT: the item's id together with its citation and label. A host that fills in the passage or the plain
 * English later hands back the same item with new words, and an open pop-up follows it; an item with the same id that is a different source
 * is another item, and the pop-up closes rather than show its words.
 */
export function citationKey(item: Evidence): string {
  return JSON.stringify([item.id, item.label, item.citation]);
}

/** The item an open pop-up points at, as the answer holds it now; undefined when it was replaced by another source or is gone. */
export function openedItem(evidence: readonly Evidence[], key: string | null): Evidence | undefined {
  return key === null ? undefined : evidence.find((item) => citationKey(item) === key);
}

/** Who is hosting this chat. Supplied by the agent, rendered by the layer. */
export interface AgentHost {
  name: string;
  /** "Eligibility and Feasibility" — what they cover, in plain words. */
  role: string;
  /** Imported portrait URL. */
  portrait: string;
  /** The identity colour token name, e.g. "--bot-phoebe". Read, never re-typed. */
  colourToken: string;
  /** Where the accent itself may not carry text: the token the name above a bubble is set in (Reef and Orchid, the brand book). */
  nameToken?: string;
  /** Composer placeholder. No agent's own note sits by the typing box (the shared console page, rule 27). */
  composerPlaceholder: string;
  /** Shown while a request is in flight. Agent-specific wording. */
  thinkingLine: string;
  /** The small label beside an abstained turn. Phoebe's is "no card for this". */
  abstainedLabel?: string;
  /** Set the answer's closing question in bold — display only. Phoebe's chat. */
  boldClosingQuestion?: boolean;
}

/**
 * What an agent hands the layer.
 *
 * Anything agent-specific that must happen when an answer arrives — Phoebe
 * moving worksheet rows, for instance — happens inside the agent's own `ask`
 * before it returns. The layer stays unaware of it.
 *
 * A thrown Error's `message` is shown to the reader as-is, so an adapter throws
 * only messages already fit to read.
 *
 * `onLive`, from 13 Nov 2026: an agent whose relay streams hands the layer its
 * reply as it is written — the whole text so far each time, or null to clear
 * it. It is real text arriving, never typing put on for show, and the answer
 * the adapter returns replaces it. An agent that does not stream ignores it.
 */
export type Ask = (
  history: { role: 'user' | 'agent'; text: string }[],
  signal: AbortSignal,
  meta?: AskMeta,
  onLive?: (text: string | null) => void
) => Promise<AgentTurn>;

/**
 * What a frame knows about a turn that the words alone do not say. Optional
 * on every ask; an agent that has no use for it ignores it.
 */
export interface AskMeta {
  /**
   * The visitor's words are one of the chips under the agent's last turn, picked or typed the same (F1.103, the maintainer's yes of
   * 24 Dec 2026): an easy turn, so an agent may think less on it. Core works it out in `useConversation`; a host never sets it.
   */
  picked?: boolean;
  /**
   * The turn was carried in from the production landing's question box
   * rather than typed here (item S13). Wellington's relay counts these under
   * their own ten-a-day cap, on top of his thirty.
   */
  carried?: boolean;
  /**
   * Phoebe's first open this visit: greet after Wellington's copied invite.
   * No visitor bubble is added; the relay still needs a turn to answer.
   */
  opened?: boolean;
  /**
   * On an opened turn: Wellington's line shows above this agent's first answer,
   * so he has introduced them, and they do not introduce themselves again
   * (agent rule 17, 22 Nov 2026). Phoebe's and Bridget's.
   */
  introduced?: boolean;
  /**
   * Bridget's: a basin was just pinned on her map, and she reports it. No
   * visitor bubble is added, the same way as `opened`.
   */
  pinned?: boolean;
  /**
   * Wellington's: he joins the visitor in another agent's chat (the
   * maintainer's ruling of 14 Nov 2026, "Wellington comes to you"). The step
   * he speaks at, and the chat box his "Keep chatting" button focuses there.
   * `open` is his own desk on a visitor's arrival: he speaks first (W29,
   * 16 Nov 2026).
   */
  at?: 'eligibility' | 'map' | 'quantification' | 'water' | 'open' | 'host' | 'record' | 'dispatches';
  composerId?: string;
  /** On `dispatches`: how many times the person has opened his Dispatches in this session, this one included (F1.97). */
  visits?: number;
  /** On `record`: the first time the person sees the record in this visit, so he orients them before he carries on (F1.98). On a line carried in from the lobby: the same, before he answers it (F1.112). */
  first?: boolean;
  /**
   * On a `host`: the page the person has just opened before its agent's task is ready. He hosts there (the maintainer,
   * 18 Dec 2026: there are no early hand-offs): where they are, and the way back.
   */
  to?: Surface;
}

/** One piece of a laid-out answer: prose, or a marker standing in the prose. */
export type Segment =
  | { kind: 'text'; text: string }
  | { kind: 'marker'; ref: number; item: Evidence };

/**
 * A segment as drawn: the laid-out ones, plus a closing question set in bold. The
 * bold one carries its own pieces, so a citation chip inside the sentence is drawn
 * in place, inside the bold, and still opens its line.
 */
export type DisplaySegment = Segment | { kind: 'strong'; parts: Segment[] };

/**
 * DISPLAY ONLY. When the answer's last sentence ends in a question mark, that
 * whole sentence comes back as one bold segment, chips included; in every other
 * case the paragraphs come back unchanged. Citation chips are ignored when
 * deciding whether the sentence ends in a question mark, so "buy it [ref5]?" and
 * "buy it? [ref5]" both count. The sentence starts after the last full stop,
 * question mark or exclamation mark followed by a space (a chip between the mark
 * and the space is ignored the same way), or after a line break. Nothing here
 * touches what was sent to the agent, what it said, or what the record holds.
 */
export function emphasiseClosingQuestion(paragraphs: Segment[][]): DisplaySegment[][] {
  const out: DisplaySegment[][] = paragraphs.map((segments) => [...segments]);
  const source = paragraphs[paragraphs.length - 1];
  if (!source) return out;

  /* The paragraph as one string, one placeholder character per chip, so a
     position in the string maps back to a segment and an offset. */
  const CHIP = '\u0001';
  const flat = source.map((s) => (s.kind === 'text' ? s.text : CHIP)).join('');

  /* Where the sentence ends: before trailing space and chips. It must end in "?". */
  let end = flat.length;
  while (end > 0 && (flat[end - 1] === CHIP || /\s/.test(flat[end - 1]!))) end -= 1;
  if (end === 0 || flat[end - 1] !== '?') return out;

  /* Where it starts: after the last sentence end before the final "?". */
  let start = 0;
  for (const match of flat.slice(0, end - 1).matchAll(/[.!?]["')\]]*(?:\s*\u0001)*\s+|\n\s*/g)) {
    start = (match.index ?? 0) + match[0].length;
  }
  while (start < end && /\s/.test(flat[start]!)) start += 1;
  if (flat.slice(start, end).replace(/\u0001/g, '').trim() === '?') return out;

  /* The bold range runs from `start` to the last chip or mark at the end, so a
     chip after the "?" is inside it; trailing space stays outside. */
  let boldEnd = flat.length;
  while (boldEnd > end && /\s/.test(flat[boldEnd - 1]!)) boldEnd -= 1;

  const before: Segment[] = [];
  const bold: Segment[] = [];
  const after: Segment[] = [];
  let offset = 0;
  for (const segment of source) {
    const length = segment.kind === 'text' ? segment.text.length : 1;
    const from = offset;
    const to = offset + length;
    offset = to;
    if (segment.kind === 'marker') {
      (from >= boldEnd ? after : from >= start ? bold : before).push(segment);
      continue;
    }
    const cut = (a: number, b: number) => segment.text.slice(a - from, b - from);
    const pieces: [Segment[], string][] = [
      [before, cut(from, Math.min(to, Math.max(from, start)))],
      [bold, cut(Math.max(from, start), Math.min(to, Math.max(from, boldEnd)))],
      [after, cut(Math.max(from, boldEnd), to)],
    ];
    for (const [into, text] of pieces) if (text) into.push({ kind: 'text', text });
  }
  out[out.length - 1]!.splice(0, source.length, ...before, { kind: 'strong', parts: bold }, ...after);
  return out;
}

export interface Layout {
  /** The answer, split into paragraphs, each split into segments. */
  paragraphs: Segment[][];
  /** Every marker placed, numbered in order of first appearance. */
  marked: { ref: number; item: Evidence }[];
  /**
   * Evidence the agent cited but never marked. Rendered beneath the answer so
   * a citation is never silently dropped just because a marker was forgotten.
   */
  unmarked: Evidence[];
}

/**
 * `[[water:eligibility/4]]` — the evidence id the agent was given, nothing else.
 *
 * WIDENED 25 SEP 2026. Phoebe's cards used to be two sets in one pack, so
 * `[[eligibility-4]]` could not be ambiguous. With a pack per pathway, a card
 * set per pack and route cards numbered from one in each, an id now carries its
 * section and its set: `water:eligibility/4`, `water:routes/R-3`. The pattern
 * takes both shapes, because an agent whose evidence ids are still the old
 * shape keeps working.
 */
const MARKER = /\[\[([A-Za-z0-9][A-Za-z0-9.:/_-]*)\]\]/g;

/** The start of a marker at the very end of the text: one or two opening brackets and the start of an id, not yet closed. */
const HALF_MARKER = /\s?(?:\[\[[A-Za-z0-9.:/_-]*\]?|\[)$/;

/**
 * Turns an agent's raw text into paragraphs and numbered markers.
 *
 * THE LAYER OWNS THE NUMBERING. The agent writes `[[eligibility-4]]`; the reader
 * sees ref1, ref2, ref3 in the order they appear, whatever the agent called
 * things and whatever order it listed them in.
 *
 * A MARKER FOR EVIDENCE THAT DOES NOT EXIST IS REMOVED, not rendered. The agent
 * can name a card it was never given; what it cannot do is make one appear. The
 * bracket text is dropped from the prose rather than shown raw, because
 * `[[eligibility-9]]` on screen is a defect leaking into an answer.
 */
export function layoutAnswer(rawText: string, evidence: Evidence[]): Layout {
  /* A reply still arriving can end half-way through a marker ("… as set out [[water:elig"). Until the marker is whole it is not shown,
     so no one sees the start of reply markup as text. */
  const text = rawText.replace(HALF_MARKER, '');
  const byId = new Map(evidence.map((item) => [item.id, item]));
  const refs = new Map<string, number>();
  const marked: { ref: number; item: Evidence }[] = [];

  const paragraphs = text.split(/\n{2,}/).map((paragraph) => {
    const segments: Segment[] = [];
    let cursor = 0;

    for (const match of paragraph.matchAll(MARKER)) {
      const id = match[1]!;
      const item = byId.get(id);
      const at = match.index ?? 0;

      const before = paragraph.slice(cursor, at);
      cursor = at + match[0].length;

      /* An unknown id takes its brackets with it and leaves the prose intact.
         The space that preceded it goes too when what follows is punctuation or
         the end of the paragraph, so a dropped marker cannot leave "a claim ."
         behind — the reader would see the defect without being able to name it. */
      if (!item) {
        let kept = before;
        const next = paragraph[cursor] ?? '';
        if (/\s$/.test(kept) && (next === '' || /[\s.,;:!?)\]]/.test(next))) {
          kept = kept.replace(/\s+$/, '');
        }
        if (kept) pushText(segments, kept);
        continue;
      }

      if (before) pushText(segments, before);

      let ref = refs.get(id);
      if (ref === undefined) {
        ref = refs.size + 1;
        refs.set(id, ref);
        marked.push({ ref, item });
      }
      segments.push({ kind: 'marker', ref, item });
    }

    const rest = paragraph.slice(cursor);
    if (rest) pushText(segments, rest);
    return segments;
  });

  return {
    paragraphs: paragraphs.filter((segments) => segments.length > 0),
    marked,
    unmarked: evidence.filter((item) => !refs.has(item.id)),
  };
}

/** Joins adjacent prose so a dropped marker does not split a sentence in two. */
function pushText(segments: Segment[], text: string) {
  const last = segments[segments.length - 1];
  if (last && last.kind === 'text') last.text += text;
  else segments.push({ kind: 'text', text });
}
