/**
 * THE KEYS AN AGENT MAY NAME, so the tool can follow her (no React: a site's server reads these too).
 * Each row of the worksheet has one key (`data-tool-key`, core's `toolFocus.tsx`); a site checks what she names against `worksheetToolKeys()`
 * with core's `readFocus` before the tool scrolls to the row.
 */
import { TOOL_SECTIONS } from "./generated/worksheet.generated.js";

/** The key an agent names to point at one row (`data-tool-key`; core's `toolFocus.tsx`). */
export function rowToolKey(pack: string, id: string): string {
  return `wb-row-${pack}-${id}`;
}

/** Every row the worksheet can show, by its key: the only names an agent may use to point at one (`readFocus`). */
export function worksheetToolKeys(): string[] {
  return TOOL_SECTIONS.flatMap((s) => s.rows.map((r) => rowToolKey(s.pack, r.id)));
}
