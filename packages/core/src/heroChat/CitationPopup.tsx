/**
 * THE ONE POP-UP A CITATION OPENS (the maintainer, 5 Dec). In an answer a citation is one small "ref" and nothing else; this holds
 * everything: the citation's name and place (document, version, section, page), a link to the source, the plain English and the
 * passage itself. Both citation shapes draw here, the split one and the one-line one.
 *
 * A PART THAT IS NOT THERE SAYS SO IN PLAIN WORDS. While the plain English is being made the pop-up says it is being made; if it
 * cannot be made it says that. It never draws stand-in words that look like content, and it draws no row it has nothing for.
 * Core holds no source text: the passage is the host's (`Evidence.passage`).
 */

import { useEffect, useRef } from 'react';
import { CITATION_WORDS } from '../consoleWords.js';
import { safeHref } from '../links.js';
import type { Citation, Evidence } from './evidence.js';

/** Where a citation is, as the parts a person reads in order: the document, its version, the place in it, the page. Blank parts are left out. */
export function citationPlace(citation: Citation): string[] {
  const parts = citation.source === undefined ? [citation.document, citation.version, citation.section, citation.page] : [citation.source, citation.page ?? ''];
  return parts.map((part) => part.trim()).filter((part) => part !== '');
}

/** What the plain-English part shows: the words, or one honest line about why there are none. */
export function plainEnglishPart(item: Evidence): { words: string } | { note: string } {
  if (item.plainEnglishStatus === 'making') return { note: CITATION_WORDS.plainMaking };
  const words = item.plainEnglish.trim();
  if (item.plainEnglishStatus === 'failed' || words === '') return { note: CITATION_WORDS.plainFailed };
  return { words };
}

/** What the passage part shows, the same way. */
export function passagePart(item: Evidence): { words: string } | { note: string } {
  if (item.passageStatus === 'making') return { note: CITATION_WORDS.passageMaking };
  const words = (item.passage ?? '').trim();
  if (item.passageStatus === 'failed' || words === '') return { note: CITATION_WORDS.passageNone };
  return { words };
}

export default function CitationPopup({ item, onClose }: { item: Evidence; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const place = citationPlace(item.citation);
  const href = safeHref(item.citation.href);
  const plain = plainEnglishPart(item);
  const passage = passagePart(item);

  /* A native modal dialog: the browser puts it above everything on the page, closes it on Escape, keeps focus inside it and
     gives focus back to the "ref" that opened it. */
  useEffect(() => {
    const el = dialog.current;
    if (el && !el.open && typeof el.showModal === 'function') el.showModal();
  }, []);

  const titleId = `cite-title-${item.id}`;
  return (
    <dialog
      ref={dialog}
      className="wb-cite-popup"
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        /* A click on the dimmed page behind the box closes it. */
        if (event.target === dialog.current) onClose();
      }}
    >
      <div className="wb-cite-popup-body">
        <div className="wb-cite-popup-head">
          <h2 id={titleId} className="wb-cite-popup-title">
            {item.label}
          </h2>
          <button type="button" className="wb-cite-popup-close" onClick={onClose} aria-label={CITATION_WORDS.close}>
            ×
          </button>
        </div>

        {(place.length > 0 || href !== null) && (
          <section className="wb-cite-popup-part">
            <h3 className="eyebrow">{CITATION_WORDS.where}</h3>
            {place.length > 0 && <p className="wb-cite-popup-place">{place.join(' · ')}</p>}
            {href !== null && (
              <a className="wb-cite-popup-link" href={href} target="_blank" rel="noopener noreferrer">
                {CITATION_WORDS.openSource}
                <span aria-hidden="true"> ↗</span>
              </a>
            )}
          </section>
        )}

        <section className="wb-cite-popup-part">
          <h3 className="eyebrow">{CITATION_WORDS.plain}</h3>
          {'words' in plain ? <p className="wb-cite-popup-words">{plain.words}</p> : <p className="wb-cite-popup-note" role="status">{plain.note}</p>}
          {item.isDataTable && <p className="wb-cite-popup-note">{CITATION_WORDS.dataTable}</p>}
        </section>

        <section className="wb-cite-popup-part">
          <h3 className="eyebrow">{CITATION_WORDS.passage}</h3>
          {'words' in passage ? <blockquote className="wb-cite-popup-passage">{passage.words}</blockquote> : <p className="wb-cite-popup-note" role="status">{passage.note}</p>}
        </section>
      </div>
    </dialog>
  );
}
