/**
 * HER ELIGIBILITY PROGRESS IN THE RAIL (shared console page, family 4, rules 54 and 59). While Phoebe works, the rail's
 * progress reads "Eligibility progress". Each pathway reads "N of M criteria met" in full words, and under it the
 * criteria she will ask about, by name, each marked met, open or not met, so the person sees what is coming.
 *
 * It draws the data `eligibilityProgress` (or `recordEligibilityProgress`) gives, and computes nothing itself. The site
 * places it in its rail; the words are hers.
 */
import type { CSSProperties } from "react";
import { PROGRESS_WORDS, stateColour, type PathwayProgress } from "./worksheet.js";

export interface EligibilityProgressProps {
  /** Her progress, from `recordEligibilityProgress(record)` or `eligibilityProgress(sheet, packs)`. */
  progress: readonly PathwayProgress[];
  /** The heading's level in the site's rail. Default 2. */
  level?: 2 | 3 | 4;
}

const dot = (colour: string): CSSProperties => ({
  display: "inline-block",
  width: 8,
  height: 8,
  borderRadius: "50%",
  background: colour,
  marginRight: 8,
  flex: "none",
});

export default function EligibilityProgress({ progress, level = 2 }: EligibilityProgressProps) {
  const Heading = `h${level}` as "h2" | "h3" | "h4";
  const Pathway = `h${Math.min(level + 1, 6)}` as "h3" | "h4" | "h5";
  return (
    <section data-eligibility-progress="" aria-label={PROGRESS_WORDS.heading}>
      <Heading style={{ margin: "0 0 8px", fontSize: 15, fontWeight: 600 }}>{PROGRESS_WORDS.heading}</Heading>
      {progress.map((p) => (
        <div key={p.pack} data-pathway={p.pack} style={{ marginBottom: 12 }}>
          <Pathway style={{ margin: 0, fontSize: 14, fontWeight: 600 }}>{p.name}</Pathway>
          <p data-progress-line="" style={{ margin: "2px 0 6px", fontSize: 14 }}>
            {p.line}
          </p>
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {p.criteria.map((c) => (
              <li key={c.id} data-criterion={c.id} data-mark={c.mark} style={{ display: "flex", alignItems: "baseline", fontSize: 14, lineHeight: 1.5 }}>
                <span aria-hidden="true" style={dot(stateColour(c.state))} />
                <span>
                  {c.name}: <span data-mark-words="">{c.markWords}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
