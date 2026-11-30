"use client";

/**
 * PHOEBE'S PART OF THE ONE REPORT: the funding paths (shared console page, family 4, rules 46 and 48). Each path's name
 * is its heading, its reading sits under it, and each eligibility line is complete sentences: the criterion, then how
 * this project meets it in normal type, with the sources apart in small print, holding only the document and page.
 * The documents are listed once, in the report's numbered sources. No label a person cannot read.
 */
import { Plain, SOURCE_IDS, SourceRef, type ReportPart, type ReportSource } from "@waterbots/core/report";
import type { ProjectRecord } from "@waterbots/core/record";
import { WATER_PACK, type Citation } from "./cards.js";
import { VERSION } from "./card.js";
import { READING_WORDS, fundingPaths, type FundingPath } from "./fundingPaths.js";

/**
 * One document a card cites, as the report's numbered list holds it, with its full title (rule 49). Gold Standard's
 * method and the guidebook take the ids the calculators use (core's `SOURCE_IDS`), so each is listed once.
 */
export function citationSource(c: Citation): ReportSource {
  if (c.document === "GS4GG PAA M400-12") {
    return { id: SOURCE_IDS.carbonV2, title: "Emission Reductions from Safe Drinking Water Supply", detail: `Gold Standard for the Global Goals (GS4GG), Paris Agreement Aligned (PAA) methodology M400-12, ${c.version}`, link: c.href };
  }
  if (c.document === "VWBA 2.0") {
    return { id: SOURCE_IDS.vwba, title: "Volumetric Water Benefit Accounting 2.0", detail: `${WATER_PACK.source.publisher.split(".")[0]}, ${c.version}`, link: c.href };
  }
  return { id: `phoebe:${c.document}:${c.version}`, title: c.document, detail: `Gold Standard for the Global Goals (GS4GG), ${c.version}`, link: c.href };
}

function Cited({ c }: { c: Citation }) {
  return <SourceRef id={citationSource(c).id} at={c.page} />;
}

/** The documents the paths' lines point to, once each. */
export function fundingSources(paths: readonly FundingPath[]): ReportSource[] {
  const out: ReportSource[] = [];
  const add = (c: Citation) => {
    const s = citationSource(c);
    if (!out.some((o) => o.id === s.id)) out.push(s);
  };
  for (const p of paths) {
    for (const l of p.lines) {
      add(l.statedIn);
      if (l.meetsSource) add(l.meetsSource);
    }
    // Only the one open question the report shows (rule 48).
    for (const q of p.open.slice(0, 1)) add(q.statedIn);
  }
  return out;
}

export function FundingPaths({ paths }: { paths: readonly FundingPath[] }) {
  return (
    <>
      {paths.map((p) => (
        <div key={p.pathway} data-funding-path={p.pathway}>
          <h3>
            <Plain text={p.name} />
          </h3>
          {p.reading !== undefined ? <p data-funding-reading="">{READING_WORDS[p.reading]}</p> : null}
          {p.lines.map((l) => (
            <div key={l.row} data-funding-line={l.row}>
              {/* Her own text, with its short forms spelled out at first use in her part (rule 49). */}
              <p>
                <Plain text={l.criterion} />
              </p>
              <p>
                <Plain text={l.meets} />
              </p>
              <p>
                <small>
                  Where the source states it: <Cited c={l.statedIn} />
                  {l.meetsSource ? (
                    <>
                      . How the project meets it: <Cited c={l.meetsSource} />
                    </>
                  ) : null}
                  .
                </small>
              </p>
            </div>
          ))}
          {/* One question not asked yet (rule 48): the one she asks next. */}
          {p.open.slice(0, 1).map((q) => (
            <div key={q.row} data-funding-open={q.row}>
              <p>
                <Plain text={`One question not asked yet is whether the project meets this rule. ${q.question} ${q.why}`} />
              </p>
              <p>
                <small>
                  Where the source states it: <Cited c={q.statedIn} />.
                </small>
              </p>
            </div>
          ))}
        </div>
      ))}
    </>
  );
}

/** Her part of the one report, from the record. */
export function phoebeReportPart(record: Pick<ProjectRecord, "facts" | "eligibility" | "pathways">): ReportPart {
  const paths = fundingPaths(record);
  return { agent: "phoebe", agentName: "Phoebe", version: VERSION, body: <FundingPaths paths={paths} />, sources: fundingSources(paths) };
}
