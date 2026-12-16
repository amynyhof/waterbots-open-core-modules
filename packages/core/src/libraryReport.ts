/**
 * THE SCREENING REPORT, THE FIRST DOCUMENT IN THE PROJECT'S LIBRARY (the maintainer's ruling of 15 Dec; finding 38; family 10). When a screening
 * crosses, its screening report is the first document in the project's Library, unchanged and dated. The Library is the one home for reports.
 *
 * WHAT CORE GIVES, AND WHAT THE PAID SITE DOES WITH IT. Core already has every part of the report itself: `ScreeningReport` (the page), each
 * package's report part (with its own version, in the one versions table), and `ReportReader` (the reader with Close and Export). This file adds
 * only the Library entry (`screeningLibraryDocument`): its title, its date (the day the screening was sealed, never the day it was opened), the
 * release the screening ran on and the exact version of each package it ran with (the attack on 125, finding 6) as rows of the versions
 * table, and that it never changes. The paid site, once, at the crossing:
 *
 * 1. reads the seal (`readSeal`), and makes the entry from what it read;
 * 2. renders `ScreeningReport` from the crossed record, with `prepared` and `versions` from the entry and each package's part, and keeps that
 *    rendered page as the document, so it is the report as it was made, with the versions it was made with;
 * 3. files it first in the Library, and opens it in `ReportReader`. It is never made again from a later record: a tool's own Export files a
 *    new dated report beside it (family 10, not built here).
 */
import { SEAL_PACKAGES, type SealPackage, type SealRead } from "./seal.js";
import { isoDay, preparedDay } from "./screeningReport.js";

export const LIBRARY_REPORT_WORDS = {
  title: "Screening report",
  /** Under the title in the Library list: the day the screening was sealed. */
  dated: (day: string) => `From the free screening, ${day}`,
  /** Beside it: it is kept as it was made. */
  kept: "Kept as it was made. It never changes.",
  /** The versions table's row for the release the screening ran on. */
  releaseRow: "Free screening release",
  /** The versions table's row for each package the screening ran with. */
  packageRows: {
    "@waterbots/core": "Core",
    "@waterbots/data": "Household-size table",
    "@waterbots/wellington": "Wellington, team lead",
    "@waterbots/phoebe": "Phoebe, eligibility",
    "@waterbots/bridget": "Bridget, partners",
    "@waterbots/calvin": "Calvin, carbon calculator",
    "@waterbots/violet": "Violet, water benefits calculator",
  } satisfies Record<SealPackage, string>,
} as const;

/** The Library entry for a screening that crossed. */
export interface ScreeningLibraryDocument {
  /** One per project: a site that files it twice keeps the first. */
  id: "screening-report";
  title: string;
  /** The day the screening was sealed, as an ISO day ("2026-12-15"); also the report's `prepared`. */
  day: string;
  /** The words under the title. */
  dated: string;
  kept: string;
  /** First in the Library, before every other document. */
  order: 0;
  /** It never changes. */
  locked: true;
  /** Rows for the report's versions table (`ScreeningReport`'s `versions`): the release the screening ran on and each package's version, as the seal names them. */
  versions: { name: string; version: string }[];
  /** The report's `prepared`: the moment the screening was sealed. */
  prepared: string;
}

/**
 * THE LIBRARY ENTRY FOR A SCREENING THAT CROSSED. Null when the seal was refused, or holds no time it was sealed (nothing can be dated). `timeZone`
 * is the one the day is read in; the browser's own when left out.
 */
export function screeningLibraryDocument(read: SealRead, timeZone?: string): ScreeningLibraryDocument | null {
  if (!read.ok || read.sealedAt === "" || Number.isNaN(new Date(read.sealedAt).getTime())) return null;
  return {
    id: "screening-report",
    title: LIBRARY_REPORT_WORDS.title,
    day: isoDay(read.sealedAt, timeZone),
    dated: LIBRARY_REPORT_WORDS.dated(preparedDay(read.sealedAt, timeZone)),
    kept: LIBRARY_REPORT_WORDS.kept,
    order: 0,
    locked: true,
    versions: [
      ...(read.release === "" ? [] : [{ name: LIBRARY_REPORT_WORDS.releaseRow, version: read.release }]),
      ...SEAL_PACKAGES.flatMap((p) => (read.versions[p] === undefined ? [] : [{ name: LIBRARY_REPORT_WORDS.packageRows[p], version: read.versions[p]! }])),
    ],
    prepared: read.sealedAt,
  };
}
