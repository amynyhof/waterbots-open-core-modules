/**
 * THE NARROW REPORT'S LABELS (family 4, the attack on #76). A report narrower than 560 pixels shows each table row as
 * short lines, one cell to a line, and hides the table's header (`report.css`). So that a stacked value still says
 * which value it is, the frame writes each column's name on every cell of that column, as `data-label`, and the narrow
 * layout shows it above the cell. The narrow report then says the same thing as the wide one.
 *
 * A column's name is the text of its cell in the table's last header row (`<thead>`), counting a cell that spans
 * columns once for each. A table with no header has nothing to name, and is left as it is. The names are written again
 * on every draw, so a column that changes its name changes its label too.
 */

/** The attribute that carries a cell's column name. */
export const CELL_LABEL = "data-label";

/** The parts of a table cell this reads and writes, as a browser's DOM has them. */
export interface LabelCell {
  colSpan?: number;
  textContent: string | null;
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
}
export interface LabelRow {
  cells: ArrayLike<LabelCell>;
}
export interface LabelTable {
  tHead: { rows: ArrayLike<LabelRow> } | null;
  rows: ArrayLike<LabelRow>;
}

const span = (cell: LabelCell): number => Math.max(1, Math.floor(cell.colSpan ?? 1) || 1);

/** Writes each column's name on the cells of one table. Returns how many cells were labelled. */
export function labelTable(table: LabelTable): number {
  const headRows = table.tHead ? Array.from(table.tHead.rows) : [];
  const header = headRows.at(-1);
  if (header === undefined) return 0;
  const names: string[] = [];
  for (const cell of Array.from(header.cells)) {
    const name = (cell.textContent ?? "").replace(/\s+/g, " ").trim();
    for (let i = 0; i < span(cell); i++) names.push(name);
  }
  let labelled = 0;
  for (const row of Array.from(table.rows)) {
    if (headRows.includes(row)) continue;
    let column = 0;
    for (const cell of Array.from(row.cells)) {
      const name = names[column] ?? "";
      if (name !== "") {
        cell.setAttribute(CELL_LABEL, name);
        labelled++;
      } else cell.removeAttribute(CELL_LABEL);
      column += span(cell);
    }
  }
  return labelled;
}

/** Writes the column names on every table inside a report. Returns how many cells were labelled. */
export function labelReportTables(root: unknown): number {
  const r = root as { querySelectorAll?: (selector: string) => ArrayLike<unknown> } | null | undefined;
  if (typeof r?.querySelectorAll !== "function") return 0;
  let labelled = 0;
  for (const table of Array.from(r.querySelectorAll("table"))) labelled += labelTable(table as LabelTable);
  return labelled;
}
