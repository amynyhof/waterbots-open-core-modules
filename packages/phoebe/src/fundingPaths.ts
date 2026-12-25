/**
 * THE FUNDING PATHS, AS A REPORT SAYS THEM (shared console page, family 4, rule 48). For each path: its name, its
 * reading (likely, more to learn or unlikely), and one line for each eligibility question she has settled, with four
 * things:
 *
 * - the criterion, in her card's own plain words;
 * - where the source states it: the card's own citation, document and page;
 * - how this project meets it: her one sentence on the row, in plain words;
 * - the source for that part, where the path has one (volumetric water benefits: the counting method in the guidebook's
 *   appendix, D-3 Volume Provided, from her route card). On a carbon line the criterion's own source covers how the
 *   project meets it, so it shows once (the coach, 29 Nov). No page is added from memory.
 *
 * PAGE NUMBERS COME FROM THE CARDS, NEVER FROM MEMORY. Each card's source line was written from the document, and
 * her card reader refuses a card whose source line has no page (`cards.ts`), so every line here carries a page core
 * holds. A question she has not asked yet is named, with why it matters.
 *
 * It reads the record and the cards. It computes no reading: the reading is the one she wrote on the record.
 */
import type { PathwayReading, ProjectRecord } from "@waterbots/core/record";
import type { StandardId } from "@waterbots/core/standards";
import { rulingReading } from "@waterbots/core/agentMap";
import { cardFor, routeFor, type Citation } from "./cards.js";
import { pathwayRows, verdictRows, type ToolRow } from "./generated/worksheet.generated.js";
import { classFor, packFor } from "./reading.js";
import { contextFor, sheetFromRecord, stateOf } from "./worksheet.js";

/** The paths in the report's order, each with its name spelled out (rule 49). */
export const FUNDING_PATH_NAMES: Partial<Record<StandardId, string>> = {
  carbon: "Carbon credits under Gold Standard",
  vwba: "Volumetric water benefits under Volumetric Water Benefit Accounting (VWBA)",
};
const ORDER: readonly StandardId[] = ["carbon", "vwba"];

/** A reading, as the report shows it under the path's name. Rule 14's three words. */
export const READING_WORDS: Record<PathwayReading["reading"], string> = {
  likely: "Likely",
  "more to learn": "More to learn",
  unlikely: "Unlikely",
};

/** One eligibility line: the four things of rule 48. */
export interface FundingLine {
  row: string;
  criterion: string;
  statedIn: Citation;
  /** How this project meets it, or what keeps it from meeting it, as one plain sentence. */
  meets: string;
  /** The source for that part, where the path has one. */
  meetsSource?: Citation;
}

/**
 * A question she has not asked yet: the rule it asks about, in her card's plain words (never the card's title, which is
 * the card's own label), and why it matters. Her asking order is kept, so the first is the one she asks next.
 */
export interface OpenQuestion {
  row: string;
  question: string;
  why: string;
  statedIn: Citation;
}

export interface FundingPath {
  pathway: StandardId;
  name: string;
  /** Her reading on the record. Left out while she has none. */
  reading?: PathwayReading["reading"];
  lines: FundingLine[];
  open: OpenQuestion[];
}

/** The water path's counting rows, whose meeting rests on the guidebook's counting method. */
const COUNTING_ROWS: Record<string, readonly string[]> = { "vwba-2.0": ["eligibility/1", "applies/W2"] };
/** The route card that holds the counting method for each pack, where it has one. */
const COUNTING_ROUTE: Record<string, string> = { "vwba-2.0": "R-8" };

/** Why an open question matters, in one plain line. */
export const OPEN_WHY = "This path's reading rests on the answer.";

/** Her sentence for a row, or a plain one in its place when she wrote none. */
function meetsSentence(state: string, because: string | undefined): string {
  if (because !== undefined && because.trim() !== "") return because.trim();
  if (state === "met" || state === "applies") return "From what the project's team has told the agents, the project meets this.";
  if (state === "fixable") return "The project does not meet this yet, and it can be changed so that it does.";
  return "The project does not meet this as it stands.";
}

/** The funding paths for a report, from the record: her readings, her rows and her cards. */
export function fundingPaths(record: Pick<ProjectRecord, "facts" | "eligibility" | "pathways"> & Partial<Pick<ProjectRecord, "ruling">>): FundingPath[] {
  const sheet = sheetFromRecord(record);
  const gsClass = classFor(record);
  const out: FundingPath[] = [];
  for (const pathway of ORDER) {
    const pack = packFor(pathway);
    if (pack === undefined) continue;
    const context = contextFor(sheet, pack, gsClass);
    const rows: ToolRow[] = [...pathwayRows(pack, context), ...verdictRows(pack, context)];
    const counting = COUNTING_ROUTE[pack] !== undefined ? routeFor(pack, COUNTING_ROUTE[pack]!)?.citation : undefined;
    const lines: FundingLine[] = [];
    const open: OpenQuestion[] = [];
    for (const row of rows) {
      const card = cardFor(pack, row.card);
      if (card === undefined) continue;
      const { state, because } = stateOf(sheet, pack, row.id) as { state: string; because?: string };
      if (state === "unchecked" || state === "unknown") {
        open.push({ row: row.id, question: card.plain, why: OPEN_WHY, statedIn: card.citation });
        continue;
      }
      lines.push({
        row: row.id,
        criterion: card.plain,
        statedIn: card.citation,
        meets: meetsSentence(state, because),
        ...(counting !== undefined && (COUNTING_ROWS[pack] ?? []).includes(row.card) ? { meetsSource: counting } : {}),
      });
    }
    // WHAT SHE RULED (paid F10.19, the second builder's find of 25 Dec): a project that crossed holds her saved ruling and no worked-out
    // readings, so the reading is the ruling's, read by core's own `rulingReading`; with no ruling, the one she wrote on the record.
    const now = record.pathways[pathway]?.reading;
    const ruled = record.ruling?.pathways[pathway as StandardId];
    const reading = ruled !== undefined ? (rulingReading(ruled, now) ?? now) : now;
    out.push({ pathway, name: FUNDING_PATH_NAMES[pathway] ?? pathway, ...(reading !== undefined ? { reading } : {}), lines, open });
  }
  return out;
}
