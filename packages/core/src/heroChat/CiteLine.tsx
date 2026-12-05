/**
 * Level 2, and the end of a citation on this site.
 *
 * ONE LINE AND NOTHING MORE — source · version · section · page → canonical
 * link. CITATIONS.md (retired in #192) fixes both the contents and the order. There is no Level 3
 * here: the pop-out with a verbatim source-text tab is a paid-platform feature
 * (item S3, the old items archive (in GitHub's history since #192)), and this repository holds no verbatim source text to put
 * in one.
 *
 * EVERY VALUE COMES FROM A COMMITTED CARD FILE, by way of the agent's adapter.
 * The agent supplied a number and nothing else.
 *
 * A DATASET HAS NO PAGE, and from 24 Sep 2026 the page slot may be empty for
 * that reason — Bridget's Knowledge tab cites two published datasets, which
 * carry a version and a publisher and no printed page. The slot is dropped
 * with its separator rather than drawn empty; nothing else about the line, its
 * contents or its order changes, and a card with a page still shows one.
 */

import { useContext } from 'react';
import { FRAME_WORDS } from '../consoleWords.js';
import { safeHref } from '../links.js';
import { HostSlotsContext } from './hostSlots.js';
import type { Citation, Evidence } from './evidence.js';

/** A one-line citation whose source is empty or blank has nothing to say, so no line is drawn for it. */
export function citationDrawsLine(citation: Citation): boolean {
  return citation.source === undefined || citation.source.trim() !== '';
}

export default function CiteLine({ item, id }: { item: Evidence; id?: string }) {
  const { citation } = item;
  const { seePassage } = useContext(HostSlotsContext);
  if (!citationDrawsLine(citation)) return null;

  const href = safeHref(citation.href);
  return (
    <div className="wb-cite-line" id={id} title={citation.full ?? citation.source}>
      {citation.source === undefined ? (
        <>
          <span>{citation.document}</span>
          <span aria-hidden="true">·</span>
          <span>{citation.version}</span>
          <span aria-hidden="true">·</span>
          <span>{citation.section}</span>
        </>
      ) : (
        <span>{citation.source}</span>
      )}
      {citation.page && (
        <>
          <span aria-hidden="true">·</span>
          <span>{citation.page}</span>
        </>
      )}
      {href !== null && (
        <a className="wb-cite-link" href={href} target="_blank" rel="noopener noreferrer">
          Source
          <span className="wb-cite-ext" aria-hidden="true">
            ↗
          </span>
        </a>
      )}
      {seePassage !== undefined && (
        <button type="button" className="wb-cite-link wb-cite-passage" onClick={() => seePassage(item)}>
          {FRAME_WORDS.seePassage}
        </button>
      )}
    </div>
  );
}

/**
 * The honest note for a rule that rests on figures.
 *
 * CITATIONS.md (retired in #192): a number-dense passage is sent to the source rather than
 * paraphrased into prose that reads as precise and is not.
 */
export function DataTableNote() {
  return (
    <p className="t-caption" style={{ margin: '4px 0 0', color: 'var(--ink-3)' }}>
      This rule rests on a data table. Read it at the source rather than from a summary.
    </p>
  );
}
