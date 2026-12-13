"use client";

import type { CSSProperties, ReactNode } from "react";
import { ToolPage } from "./ConsoleFrame.js";
import { EMPTY_WORDS } from "./consoleWords.js";
import { LOOK, labelStyle, token } from "./look.js";
import type { ProjectRecord } from "./record.js";
import type { ChangeEntry, ChangeLog } from "./changes.js";
import { MONTHS, RECORD_FORM_WORDS, filledLine, recordRows, recordTitle, typeRow, writeRecordRow, type RecordRow, type RecordRowKey, type RowChange } from "./recordRows.js";
import { TAP_MIN } from "./tap.js";

/**
 * THE PROJECT RECORD'S TWO FACES, drawn by core (the console target of 12 Dec, change 5).
 *
 * - `RecordForm` (picture 5): one row for each fact, with dropdowns, a number box with people or households, a month and year, and the
 *   country list. The field the team lead is asking about is outlined (`asking`). The type is shown, worked out from the answers, and is
 *   never picked. Each change is written by core (`writeRecordRow`) and handed to the site (`onChange`), and the site saves it.
 * - `RecordPage` (picture 6): the saved record as a plain page, with the name, the description, one line per fact and one Edit button.
 *   Edit is the site's: it brings back the form with the team lead beside it.
 *
 * Both sit in the one page frame (`ToolPage`, "Project record"), so a site adds no title or card of its own.
 */

const ink = token("ink", LOOK.colours.ink);
const quiet = token("quiet", LOOK.colours.quiet);
const line = token("line", LOOK.colours.line);
const blue = token("blue", LOOK.colours.blue);

export interface RecordChange extends RowChange {
  /** The record after the change, written by core. The site saves it. */
  record: ProjectRecord;
  log: ChangeLog;
  entries: ChangeEntry[];
}

export interface RecordFormProps {
  record: ProjectRecord;
  /** The field the team lead is asking about: outlined. `rowOf(fact)` turns the map's fact into a row. */
  asking?: RecordRowKey | null;
  /** Each change, with the record core wrote. The site saves it. */
  onChange: (change: RecordChange) => void;
  /** The project's change list, carried on. */
  log?: ChangeLog;
  /** True for a saved project, so a change to the kind facts is allowed on this page. */
  saved?: boolean;
}

const box: CSSProperties = {
  boxSizing: "border-box",
  width: "100%",
  minHeight: TAP_MIN,
  padding: "8px 12px",
  font: "inherit",
  fontSize: 15,
  color: ink,
  background: LOOK.colours.white,
  border: `1px solid ${line}`,
  borderRadius: 8,
};
const outlined: CSSProperties = { border: `1.5px solid ${blue}`, boxShadow: "0 0 0 3px rgba(43, 91, 255, 0.12)" };

function Field({ row, asking, change }: { row: RecordRow; asking: boolean; change: (c: Omit<RowChange, "key">) => void }) {
  const style = { ...box, ...(asking ? outlined : {}) };
  const id = `wb-record-${row.key}`;
  const input = row.input;
  switch (input.kind) {
    case "text":
    case "long text":
      // Keyed by the held value, so a value saved elsewhere shows here at once.
      return <input key={row.value} id={id} style={style} defaultValue={row.value} maxLength={input.limit} onBlur={(e) => change({ value: e.currentTarget.value })} />;
    case "choice":
      return (
        <select id={id} style={{ ...style, color: row.value === "" ? quiet : ink }} value={row.value} onChange={(e) => change({ value: e.currentTarget.value })}>
          <option value="" disabled>
            {input.placeholder}
          </option>
          {input.choices.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      );
    case "month and year": {
      const [year = "", month = ""] = row.value.split("-");
      const now = new Date().getFullYear();
      const years = Array.from({ length: 61 }, (_, i) => String(now + 10 - i));
      return (
        <div style={{ display: "flex", gap: 8 }}>
          <select id={id} aria-label="Month" style={{ ...style, color: month === "" ? quiet : ink }} value={month} onChange={(e) => change({ value: year === "" ? "" : e.currentTarget.value === "" ? year : `${year}-${e.currentTarget.value}` })}>
            <option value="">Month</option>
            {MONTHS.map((m, i) => (
              <option key={m} value={String(i + 1).padStart(2, "0")}>
                {m}
              </option>
            ))}
          </select>
          <select aria-label="Year" style={{ ...style, color: year === "" ? quiet : ink }} value={year} onChange={(e) => change({ value: month === "" ? e.currentTarget.value : `${e.currentTarget.value}-${month}` })}>
            <option value="" disabled>
              Year
            </option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </div>
      );
    }
    case "count":
      return (
        <div style={{ display: "flex", gap: 8 }}>
          <input key={row.value} id={id} inputMode="numeric" style={style} defaultValue={row.value} onBlur={(e) => change({ value: e.currentTarget.value })} />
          <select aria-label="People or households" style={{ ...style, ...(asking ? outlined : {}), color: row.unit === undefined ? quiet : ink }} value={row.unit ?? ""} onChange={(e) => change({ value: "", unit: e.currentTarget.value as "people" | "households" })}>
            <option value="" disabled>
              {"People or households"}
            </option>
            {input.units.map((u) => (
              <option key={u.value} value={u.value}>
                {u.label}
              </option>
            ))}
          </select>
        </div>
      );
  }
}

function Line({ label, children, last = false }: { label: ReactNode; children: ReactNode; last?: boolean }) {
  return (
    <div data-record-row="" style={{ display: "grid", gridTemplateColumns: "minmax(160px, 1fr) minmax(0, 1.6fr)", alignItems: "center", gap: 16, padding: "10px 0", borderBottom: last ? 0 : `1px solid ${line}` }}>
      {label}
      <div>{children}</div>
    </div>
  );
}

export function RecordForm({ record, asking = null, onChange, log, saved }: RecordFormProps) {
  const rows = recordRows(record);
  const type = typeRow(record);
  const change = (key: RecordRowKey) => (c: Omit<RowChange, "key">) => {
    const done = writeRecordRow(record, { key, ...c }, { ...(log === undefined ? {} : { log }), ...(saved === undefined ? {} : { saved }) });
    if (done.entries.length > 0) onChange({ key, ...c, ...done });
  };
  return (
    <ToolPage tool="record" action={<span data-record-filled="" style={{ fontSize: 14, color: quiet }}>{filledLine(rows)}</span>}>
      <form data-record-form="" onSubmit={(e) => e.preventDefault()} style={{ fontFamily: LOOK.fonts.sans }}>
        {rows.map((r, i) => (
          <div key={r.key} data-record-field={r.key} {...(asking === r.key ? { "data-asking": "" } : {})}>
            <Line label={<label htmlFor={`wb-record-${r.key}`} style={{ fontSize: 15, color: ink }}>{r.label}</label>} last={i === rows.length - 1}>
              <Field row={r} asking={asking === r.key} change={change(r.key)} />
            </Line>
          </div>
        ))}
        <p style={{ ...labelStyle, margin: "20px 0 4px", color: quiet }}>{RECORD_FORM_WORDS.workedOut}</p>
        <Line label={<span style={{ fontSize: 15, color: ink }}>{type.label}</span>} last>
          <div data-record-type="" style={{ ...box, display: "flex", alignItems: "center", borderStyle: "dashed", background: "transparent", color: type.workedOut ? ink : quiet }}>
            {type.shown}
          </div>
        </Line>
      </form>
    </ToolPage>
  );
}

export interface RecordPageProps {
  record: ProjectRecord;
  /** The site's Edit: it shows the form again, with the team lead beside it. */
  onEdit: () => void;
  /** The day it was saved, as the site formats it. */
  savedOn?: string;
}

export function RecordPage({ record, onEdit, savedOn }: RecordPageProps) {
  const rows = recordRows(record).filter((r) => r.key !== "name" && r.key !== "does");
  const type = typeRow(record);
  const does = record.facts.does?.value;
  return (
    <ToolPage
      tool="record"
      cardTitle={recordTitle(record)}
      action={
        <button type="button" data-record-edit="" onClick={onEdit} style={{ minHeight: TAP_MIN, padding: "0 16px", font: "inherit", fontSize: 15, color: blue, background: LOOK.colours.white, border: `1px solid ${blue}`, borderRadius: 8, cursor: "pointer" }}>
          {RECORD_FORM_WORDS.edit}
        </button>
      }
    >
      <div data-record-page="" style={{ fontFamily: LOOK.fonts.sans, fontSize: 15, color: ink }}>
        <p style={{ margin: "0 0 12px" }}>{does ?? EMPTY_WORDS.notGiven}</p>
        {[...rows.map((r) => ({ key: r.key, label: r.pageLabel, shown: r.shown ?? EMPTY_WORDS.notGiven, blank: r.shown === null })), { key: "type", label: type.label, shown: type.shown, blank: !type.workedOut }].map((r, i, all) => (
          <div key={r.key} data-record-line={r.key} style={{ display: "grid", gridTemplateColumns: "minmax(160px, 1fr) minmax(0, 2.6fr)", gap: 16, padding: "12px 0", borderBottom: i === all.length - 1 ? 0 : `1px solid ${line}` }}>
            <span style={{ color: quiet }}>{r.label}</span>
            <span style={{ color: r.blank ? quiet : ink }}>{r.shown}</span>
          </div>
        ))}
        {savedOn === undefined ? null : <p data-record-saved="" style={{ margin: "16px 0 0", paddingTop: 16, borderTop: `1px solid ${line}`, fontSize: 14, color: quiet }}>{RECORD_FORM_WORDS.saved(savedOn)}</p>}
      </div>
    </ToolPage>
  );
}
