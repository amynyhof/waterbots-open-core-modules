/**
 * Level 1, with its markers.
 *
 * The plain answer is what a reader gets by default and is complete on its own. A citation is one small "ref" beside the line it
 * supports, and nothing else (the maintainer, 5 Dec): no box under the answer, no second copy of the citation's words. Choosing
 * the "ref" opens the one pop-up (`CitationPopup`), which holds the name and place, the link to the source, the plain English and
 * the passage.
 *
 * THE READER CHOOSES. Nothing is opened until someone asks for it.
 *
 * A "ref" IS A BUTTON, not a link: it opens a pop-up on this page; the link out to the publisher lives inside the pop-up.
 * Evidence the agent cited but never marked still gets its "ref", after the answer, so a forgotten marker never silently removes one.
 */

import { useCallback, useContext, useEffect, useState } from 'react';
import { CITATION_WORDS } from '../consoleWords.js';
import CitationPopup from './CitationPopup.js';
import { citationKey, emphasiseClosingQuestion, layoutAnswer, openedItem, type DisplaySegment, type Evidence, type Segment } from './evidence.js';
import { HostSlotsContext } from './hostSlots.js';

export default function AnswerBody({
  text,
  evidence,
  boldClosingQuestion = false,
}: {
  text: string;
  evidence: Evidence[];
  /** Set the closing question in bold. Display only; Phoebe's chat asks for it. */
  boldClosingQuestion?: boolean;
}) {
  const layout = layoutAnswer(text, evidence);
  const paragraphs = boldClosingQuestion ? emphasiseClosingQuestion(layout.paragraphs) : layout.paragraphs;
  const { onCitationOpen } = useContext(HostSlotsContext);
  /* What is open is the cited item itself (its id, label and citation together), never its id alone, and it belongs to this turn: the
     transcript keys each turn by a stable handle, so this state goes with the turn when turns move. */
  const [openKey, setOpenKey] = useState<string | null>(null);
  const close = useCallback(() => setOpenKey(null), []);
  /* The pop-up reads the evidence as the turn holds it now, so a passage the host fills in later shows up in an open pop-up. If the item
     it points at was replaced by another source, or is gone, nothing is drawn, and the open state is cleared just below. */
  const opened = openedItem(evidence, openKey);
  useEffect(() => {
    if (openKey !== null && opened === undefined) setOpenKey(null);
  }, [openKey, opened]);

  /* "ref" when the answer has one reference, "ref 1", "ref 2" when it has more. */
  const total = layout.marked.length + layout.unmarked.length;
  const refWords = (n: number) => (total > 1 ? `${CITATION_WORDS.ref} ${n}` : CITATION_WORDS.ref);

  function drawRef(item: Evidence, n: number, key: string | number) {
    return (
      <button
        key={key}
        type="button"
        className="wb-cite-ref"
        onClick={() => {
          setOpenKey(citationKey(item));
          onCitationOpen?.(item);
        }}
        aria-haspopup="dialog"
        aria-label={`${refWords(n)}: ${item.label}`}
      >
        {refWords(n)}
      </button>
    );
  }

  /* One piece of prose: text as it is, a "ref" as its button. The bold closing
     question draws its own pieces through here, so a "ref" inside it still opens. */
  function drawSegment(segment: Segment, key: number) {
    if (segment.kind === 'text') return segment.text;
    return drawRef(segment.item, segment.ref, key);
  }

  return (
    <>
      {paragraphs.map((segments, p) => {
        const drawLine = (line: DisplaySegment[]) =>
          line.map((segment, i) =>
            segment.kind === 'strong' ? (
              <strong key={i} style={{ fontWeight: 600, color: 'var(--ink)' }}>
                {segment.parts.map((part, j) => drawSegment(part, j))}
              </strong>
            ) : (
              drawSegment(segment, i)
            )
          );
        /* LISTS SHOW AS LISTS (the shared console page of 26 Nov 2026, rule 6). Display only. */
        const list = asList(segments);
        const ListTag = list?.ordered ? 'ol' : 'ul';

        return (
          <div key={p} style={{ marginBottom: 9 }}>
            {list ? (
              <ListTag className="t-body wb-answer-list">
                {list.items.map((item, i) => (
                  <li key={i}>{drawLine(item)}</li>
                ))}
              </ListTag>
            ) : (
              <p className="t-body" style={{ margin: 0, color: 'var(--ink-2)', whiteSpace: 'pre-wrap' }}>
                {drawLine(segments)}
              </p>
            )}
          </div>
        );
      })}

      {/* Evidence the agent cited but never marked: its "ref" after the answer, not dropped. */}
      {layout.unmarked.length > 0 && (
        <div className="wb-cite-more">{layout.unmarked.map((item, i) => drawRef(item, layout.marked.length + i + 1, `more-${item.id}`))}</div>
      )}

      {opened !== undefined && <CitationPopup item={opened} onClose={close} />}
    </>
  );
}

const BULLET = /^\s*(?:[-*•]|(\d+)[.)])\s+/;

/**
 * A paragraph whose every line starts with a bullet ("- ", "* ", "• ") or a
 * number ("1. "), as its lines, with the bullet taken off; null when it is prose.
 * Two lines at least, so one sentence that starts with a dash stays prose.
 */
function asList(segments: DisplaySegment[]): { ordered: boolean; items: DisplaySegment[][] } | null {
  const lines: DisplaySegment[][] = [[]];
  for (const segment of segments) {
    if (segment.kind !== 'text') {
      lines[lines.length - 1]!.push(segment);
      continue;
    }
    segment.text.split('\n').forEach((piece, i) => {
      if (i > 0) lines.push([]);
      if (piece !== '') lines[lines.length - 1]!.push({ ...segment, text: piece });
    });
  }
  const items = lines.filter((line) => line.length > 0);
  if (items.length < 2) return null;
  const starts = items.map((line) => (line[0]!.kind === 'text' ? BULLET.exec((line[0] as { text: string }).text) : null));
  if (starts.some((m) => m === null)) return null;
  const ordered = starts.every((m) => m?.[1] !== undefined);
  return {
    ordered,
    items: items.map((line, i) => {
      const [first, ...rest] = line;
      const text = first!.kind === 'text' ? first!.text.slice(starts[i]![0].length) : '';
      return text === '' ? rest : [{ ...first!, text } as DisplaySegment, ...rest];
    }),
  };
}
