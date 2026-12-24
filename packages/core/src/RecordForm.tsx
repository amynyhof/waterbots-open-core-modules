"use client";

import { ASKED_OUTLINE, AskedMarker, askedHere } from "./askedMarker.js";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ToolPage } from "./ConsoleFrame.js";
import { EMPTY_WORDS } from "./consoleWords.js";
import { LOOK, labelStyle, token } from "./look.js";
import type { ProjectRecord } from "./record.js";
import type { AgentMap } from "./agentMap.js";
import type { ChangeEntry, ChangeLog } from "./changes.js";
import { MONTHS, RECORD_FORM_WORDS, droppedLine, filledLine, recordRows, recordTitle, setupBlank, typeRow, whoGave, writeRecordRow, type RecordRow, type RecordRowKey, type RowChange, type RowWrite } from "./recordRows.js";
import type { FactKey } from "./record.js";
import SaveNoticeBox from "./SaveNotice.js";
import type { SaveNotice } from "./saveOutcome.js";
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
 * Both sit in the one page frame (`ToolPage`, "Project record"), so a site adds no title or card of its own. What both sites asked of them
 * (A 7.1 to 7.3, B C1): rows of the site's own in core's row style (`extraRows`, `extra`), a read-only face, `onDirty` for the site's leave
 * warning, the "who gave it" mark on every row, a typed box that is kept when the record changes underneath it, a value that could not be
 * kept shown as such and never as "Saved", and no "Saved" line on the free site.
 */

const ink = token("ink", LOOK.colours.ink);
const quiet = token("quiet", LOOK.colours.quiet);
const line = token("line", LOOK.colours.line);
const blue = token("blue", LOOK.colours.blue);

export interface RecordChange extends RowChange, RowWrite {}

/** A row of the site's own (a paid-only fact, the crediting period), drawn in core's row style. */
export interface ExtraRow {
  key: string;
  label: ReactNode;
  /** The box on the form, or the value on the page. */
  content: ReactNode;
}

export interface RecordFormProps {
  record: ProjectRecord;
  /** The field the team lead is asking about: outlined. `rowOf(fact)` turns the map's fact into a row. */
  asking?: RecordRowKey | null;
  /**
   * Each write, with the record core wrote. The site saves `change.record`. A write that could not keep its value comes too, with
   * `dropped` set and the record as it was: the form shows what could not be kept, and the site must not say "Saved" for it.
   */
  onChange: (change: RecordChange) => void;
  /** True while a box holds typing not yet written, so the site's leave warning keeps working. */
  onDirty?: (dirty: boolean) => void;
  /** The project's change list, carried on. */
  log?: ChangeLog;
  /** True for a saved project, so a change to the kind facts is allowed on this page. */
  saved?: boolean;
  /** No boxes: the values as text (a contributor, an archived project). */
  readOnly?: boolean;
  /** Rows of the site's own, after core's, in core's row style. */
  extraRows?: readonly ExtraRow[];
  /** A panel of the site's own under the rows (the crediting period). */
  extra?: ReactNode;
  /** The site's save notice (`saveNotice`), shown under the form. A value the form could not keep is shown first, and "Saved" never with it. */
  notice?: SaveNotice | null;
  /** The mark beside each row saying who gave it. Default true. */
  marks?: boolean;
  /**
   * The site's map (`agentMap`). Core reads what it asks for now from it (`asksFor(record, map).now`): a row of the eight that core asks for shows
   * while it is blank, and the set-up waits for it. Pass the same map to `recordFace`, `landingFor` and `setupFinished`.
   */
  map?: AgentMap;
  /** Overrides the map's list, only for a caller with a list of its own. Left out, the map's is used. */
  asks?: readonly FactKey[];
  /**
   * THE FORM'S DONE BUTTON (round 3, item 2). The site shows the saved page when it is pressed, never on its own when a box is filled. Left out:
   * no Done (a read-only face). While a box the next step needs is blank (the map's `handOn.waitingOn`), the button reads "Save" and passes
   * `ready: false`: the record is kept and closed, and the person cannot move on until it is (the maintainer's ruling of 24 Dec, F1.111).
   */
  onDone?: (ready: boolean) => void;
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
const outlined: CSSProperties = ASKED_OUTLINE;

interface FieldProps {
  row: RecordRow;
  asking: boolean;
  /** The typing in this box not yet written, or undefined. */
  draft: string | undefined;
  type: (value: string) => void;
  commit: (c: Omit<RowChange, "key">) => void;
  /** One pick in the month and year boxes, read and written through the form's one held value (`RecordForm`). */
  pickDatePart: (part: "month" | "year", value: string) => void;
}

/** The years the start date offers: ten ahead and fifty back, with a stored year outside them still there, so it shows as picked. */
export function dateYears(stored: string, now = new Date().getFullYear()): string[] {
  const years = Array.from({ length: 61 }, (_, i) => String(now + 10 - i));
  if (/^\d{4}$/.test(stored) && !years.includes(stored)) years.push(stored);
  return years.sort((a, b) => Number(b) - Number(a));
}

function Field({ row, asking, draft, type, commit, pickDatePart }: FieldProps) {
  const style = { ...box, ...(asking ? outlined : {}) };
  const id = `wb-record-${row.key}`;
  const input = row.input;
  // A box keeps what the person typed while the record changes underneath it; it shows the record's value again once that is written.
  const text = draft ?? row.value;
  const choice = (list: readonly { value: string; label: string }[], value: string, placeholder: string, onPick: (v: string) => void, extra: CSSProperties = {}, label?: string) => (
    <select id={label === undefined ? id : undefined} aria-label={label} style={{ ...style, ...extra, color: value === "" ? quiet : ink }} value={value} onChange={(e) => onPick(e.currentTarget.value)}>
      {/* The first choice empties the box: an emptied box blanks that fact. */}
      <option value="">{placeholder}</option>
      {list.map((c) => (
        <option key={c.value} value={c.value}>
          {c.label}
        </option>
      ))}
    </select>
  );
  switch (input.kind) {
    case "text":
    case "long text":
      return <input id={id} style={style} value={text} maxLength={input.limit} onChange={(e) => type(e.currentTarget.value)} onBlur={(e) => commit({ value: e.currentTarget.value })} />;
    case "choice":
      return choice(input.choices, row.value, input.placeholder, (v) => commit({ value: v }));
    case "month and year": {
      // THE MONTH IS KEPT IN BOTH ORDERS (round 3, item 1). Both picks are held on the screen (the draft) until the record shows them, so a pick
      // made while the last save is still on its way builds on the other pick and not on the record as it was. A month picked before the year
      // waits on the screen for the year, and is never thrown away. Each pick reads and writes the form's one held value, which is current at the
      // moment of the pick, so two picks before the screen draws again keep both (the attack on 123).
      const [year = "", month = ""] = (draft ?? dateDraft(row.value)).split("|");
      const years = dateYears(year).map((y) => ({ value: y, label: y }));
      const months = MONTHS.map((m, i) => ({ value: String(i + 1).padStart(2, "0"), label: m }));
      const pick = pickDatePart;
      return (
        <div style={{ display: "flex", gap: 8 }}>
          {choice(months, month, "Month", (m) => pick("month", m), {}, "Month")}
          {choice(years, year, "Year", (y) => pick("year", y), {}, "Year")}
        </div>
      );
    }
    case "number":
      return (
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <input id={id} inputMode="decimal" style={style} value={text} placeholder={input.fallback?.value} onChange={(e) => type(e.currentTarget.value)} onBlur={(e) => commit({ value: e.currentTarget.value })} />
          <span style={{ fontSize: 14, color: quiet, whiteSpace: "nowrap" }}>{input.unit}</span>
          {input.fallback !== undefined && text === "" ? <span style={{ fontSize: 13, color: quiet }}>{input.fallback.words}</span> : null}
        </div>
      );
    case "shown only":
      return <span id={id} style={{ fontSize: 15, color: row.shown === null ? quiet : ink }}>{row.shown ?? input.where}</span>;
    case "count":
      return (
        <div style={{ display: "flex", gap: 8 }}>
          <input id={id} inputMode="numeric" style={style} value={text} onChange={(e) => type(e.currentTarget.value)} onBlur={(e) => commit({ value: e.currentTarget.value })} />
          {choice(input.units, row.unit ?? "", "People or households", (u) => (u === "" ? undefined : commit({ value: "", unit: u as "people" | "households" })), asking ? outlined : {}, "People or households")}
        </div>
      );
  }
}

/** The start date as the form holds it while a pick is on its way: "year|month", either part empty. */
export function dateDraft(value: string): string {
  const [year = "", month = ""] = value.split("-");
  return `${year}|${month}`;
}

/**
 * ONE PICK IN THE MONTH AND YEAR BOXES (round 3, item 1): what the screen holds after it ("year|month"), and the value to write, or null for
 * none. Both parts are taken from what the screen holds, never from the record alone, so a pick made while the last save is on its way keeps
 * the other pick. A month with no year is held on the screen and writes nothing; a year writes the year, with the month when one is held.
 * Emptying the year empties the fact, if the record held one.
 */
export function pickDate(held: string, part: "month" | "year", value: string, recordValue: string): { held: string; write: string | null } {
  const [heldYear = "", heldMonth = ""] = held.split("|");
  const year = part === "year" ? value : heldYear;
  const month = part === "month" ? value : heldMonth;
  const next = `${year}|${month}`;
  if (year !== "") return { held: next, write: month === "" ? year : `${year}-${month}` };
  return { held: next, write: recordValue !== "" ? "" : null };
}

/**
 * THE START DATE'S HELD PICKS, IN ONE PLACE (the attack on 123): each pick reads the value held now and writes the next one back at once, so
 * two picks that land before the screen draws again keep both, in either order. It starts from the record's value when nothing is held.
 */
export function heldDatePicks(): { pick: (part: "month" | "year", value: string, recordValue: string) => { held: string; write: string | null }; forget: () => void; held: () => string | undefined } {
  let held: string | undefined;
  return {
    pick: (part, value, recordValue) => {
      const next = pickDate(held ?? dateDraft(recordValue), part, value, recordValue);
      held = next.held;
      return next;
    },
    forget: () => {
      held = undefined;
    },
    held: () => held,
  };
}

/** The mark beside a row's label: who gave its value, with the help line on hover and for a screen reader. */
function Mark({ record, rowKey }: { record: ProjectRecord; rowKey: RecordRowKey | "type" }) {
  const who = whoGave(record, rowKey);
  if (who === null) return null;
  return (
    <span data-row-mark={who.mark} title={who.help} style={{ ...labelStyle, marginLeft: 10, color: quiet, whiteSpace: "nowrap" }}>
      {who.words}
      <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>{`: ${who.help}`}</span>
    </span>
  );
}

/** One row in core's row style: the label on the left, the box or value on the right. A site's own rows use it too (`extraRows`). */
export function RecordLine({ label, children, last = false }: { label: ReactNode; children: ReactNode; last?: boolean }) {
  return (
    <div data-record-row="" style={{ display: "grid", gridTemplateColumns: "minmax(160px, 1fr) minmax(0, 1.6fr)", alignItems: "center", gap: 16, padding: "10px 0", borderBottom: last ? 0 : `1px solid ${line}` }}>
      {label}
      <div>{children}</div>
    </div>
  );
}

export function RecordForm({ record, asking = null, onChange, onDirty, log, saved, readOnly = false, extraRows = [], extra, notice = null, marks = true, map, asks, onDone }: RecordFormProps) {
  const asked = { ...(map === undefined ? {} : { map }), ...(asks === undefined ? {} : { asks }) };
  const rows = recordRows(record, asked);
  const type = typeRow(record);
  const [drafts, setDrafts] = useState<Partial<Record<RecordRowKey, string>>>({});
  // The start date's held picks, in one place that is current at the moment of a pick (not the value of the last drawn screen).
  const heldDate = useRef(heldDatePicks()).current;
  const [dropped, setDropped] = useState<RowWrite["dropped"]>(null);
  const dirty = Object.keys(drafts).length > 0;
  const told = useRef(false);
  useEffect(() => {
    if (told.current === dirty) return;
    told.current = dirty;
    onDirty?.(dirty);
  }, [dirty, onDirty]);
  // The start date's picks are let go once the record shows them.
  const startDate = rows.find((r) => r.key === "startDate")?.value ?? "";
  useEffect(() => {
    if (drafts.startDate !== undefined && dateDraft(startDate) === drafts.startDate) forget("startDate");
  }, [startDate, drafts.startDate]);
  const forget = (key: RecordRowKey) => {
    if (key === "startDate") heldDate.forget();
    setDrafts((d) => {
      const { [key]: _gone, ...rest } = d;
      return rest;
    });
  };
  const pickDatePart = (part: "month" | "year", value: string) => {
    const recordValue = rows.find((r) => r.key === "startDate")?.value ?? "";
    const next = heldDate.pick(part, value, recordValue);
    setDrafts((d) => ({ ...d, startDate: next.held }));
    if (next.write !== null) commit("startDate")({ value: next.write });
  };
  const commit = (key: RecordRowKey) => (c: Omit<RowChange, "key">) => {
    const held = rows.find((r) => r.key === key);
    // Leaving a box without changing it writes nothing.
    if (held !== undefined && c.unit === undefined && c.value.trim() === held.value) {
      forget(key);
      return;
    }
    const done = writeRecordRow(record, { key, ...c }, { ...(log === undefined ? {} : { log }), ...(saved === undefined ? {} : { saved }) });
    setDropped(done.dropped);
    // A value that could not be kept stays in its box, so the person sees what they typed beside the line that says so.
    // The start date's picks stay held until the record shows them (round 3, item 1).
    if (done.dropped === null && key !== "startDate") forget(key);
    if (done.entries.length > 0 || done.dropped !== null) onChange({ key, ...c, ...done });
  };
  // The box asked about is marked and outlined only while it is blank (the walk of 15 Dec, finding 14 and waiting item 10).
  const askedRow = (r: { key: RecordRowKey; shown?: string | null }) => !readOnly && askedHere(asking, r.key, r.shown === null || r.shown === undefined);
  const label = (r: { key: RecordRowKey; label: string; shown?: string | null }) => (
    <span style={{ display: "flex", alignItems: "baseline", flexWrap: "wrap" }}>
      <label htmlFor={`wb-record-${r.key}`} style={{ fontSize: 15, color: ink }}>{r.label}</label>
      {askedRow(r) ? <AskedMarker /> : null}
      {marks ? <Mark record={record} rowKey={r.key} /> : null}
    </span>
  );
  // A BOX JUST FILLED SHOWS IT (the maintainer's walk of 18 Dec, F1.83): a row whose value changes is lit in the page's faded blue, with a
  // thin keyline in the bar's underline blue, and fades back after a few seconds. Whoever wrote it: the person, a chip or an agent.
  const lit = useJustFilled(rows);
  const all = rows.length + extraRows.length;
  const picked = rows.some((r) => r.key === "type");
  const blank = setupBlank(record, asked).length;
  // DONE ONLY WHEN HE HAS WHAT HE NEEDS (the maintainer's ruling of 24 Dec, F1.111): until then the button saves and closes.
  const ready = map === undefined || map.handOn.waitingOn.length === 0;
  // A value the form could not keep outranks the site's own notice: a save that dropped a value never reads "Saved".
  const shown: SaveNotice | null = dropped !== null ? { tone: "fail", text: droppedLine(dropped) } : notice !== null && notice.tone === "ok" && dirty ? null : notice;
  return (
    <ToolPage tool="record" action={<span data-record-filled="" style={{ fontSize: 14, color: quiet }}>{filledLine(rows)}</span>}>
      <form data-record-form="" {...(readOnly ? { "data-read-only": "" } : {})} onSubmit={(e) => e.preventDefault()} style={{ fontFamily: LOOK.fonts.sans }}>
        {rows.map((r, i) => (
          <div key={r.key} data-record-field={r.key} {...(askedRow(r) ? { "data-asking": "" } : {})} {...(lit.has(r.key) ? { "data-just-filled": "" } : {})} style={justFilledStyle(lit.has(r.key))}>
            <RecordLine label={label(r)} last={i === all - 1}>
              {readOnly ? (
                <span style={{ fontSize: 15, color: r.shown === null ? quiet : ink }}>{r.shown ?? EMPTY_WORDS.notGiven}</span>
              ) : (
                <Field row={r} asking={askedRow(r)} draft={drafts[r.key]} type={(v) => setDrafts((d) => ({ ...d, [r.key]: v }))} commit={commit(r.key)} pickDatePart={pickDatePart} />
              )}
            </RecordLine>
          </div>
        ))}
        {extraRows.map((x, i) => (
          <div key={x.key} data-record-extra={x.key}>
            <RecordLine label={<span style={{ fontSize: 15, color: ink }}>{x.label}</span>} last={rows.length + i === all - 1}>
              {x.content}
            </RecordLine>
          </div>
        ))}
        {extra === undefined ? null : <div data-record-extra-panel="" style={{ marginTop: 16 }}>{extra}</div>}
        {/* A project made under the older rules picks its type in its own row, so nothing is worked out below. */}
        {picked ? null : (
          <>
            {/* "Project type", with no tag and no heading over it (the walk of 15 Dec, finding 12). */}
            <RecordLine label={<span style={{ fontSize: 15, color: ink }}>{type.label}</span>} last>
              <div data-record-type="" style={{ ...box, display: "flex", alignItems: "center", borderStyle: "dashed", background: "transparent", color: type.workedOut ? ink : quiet }}>
                {type.shown}
              </div>
            </RecordLine>
          </>
        )}
        <div data-record-notice="">
          <SaveNoticeBox notice={shown} />
        </div>
        {readOnly || onDone === undefined ? null : (
          <div data-record-done-row="" style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 16, marginTop: 20 }}>
            {blank === 0 ? null : <span data-record-still-blank="" style={{ fontSize: 14, color: quiet }}>{RECORD_FORM_WORDS.stillBlank(blank)}</span>}
            <button type="button" data-record-done="" {...(ready ? {} : { "data-record-save": "" })} onClick={() => onDone(ready)} style={{ minHeight: TAP_MIN, padding: "0 24px", font: "inherit", fontSize: 15, fontWeight: 600, color: LOOK.colours.white, background: blue, border: `1px solid ${blue}`, borderRadius: 8, cursor: "pointer" }}>
              {ready ? RECORD_FORM_WORDS.done : RECORD_FORM_WORDS.save}
            </button>
          </div>
        )}
      </form>
    </ToolPage>
  );
}

export interface RecordPageProps {
  record: ProjectRecord;
  /** The site's Edit: it shows the form again, with the team lead beside it. Left out, or `readOnly`: no Edit. */
  onEdit?: () => void;
  /** The day it was saved, as the site formats it. The free site passes none: nothing is saved there (B C1). */
  savedOn?: string;
  /** No Edit (a contributor, an archived project). */
  readOnly?: boolean;
  /** The site's own rows, after core's, in core's row style. */
  extraRows?: readonly ExtraRow[];
  /** A panel of the site's own under the rows (the crediting period). */
  extra?: ReactNode;
  /** The mark beside each line saying who gave it. Default false: the saved face reads as a plain page. */
  marks?: boolean;
}

export function RecordPage({ record, onEdit, savedOn, readOnly = false, extraRows = [], extra, marks = false }: RecordPageProps) {
  const rows = recordRows(record).filter((r) => r.key !== "name" && r.key !== "does");
  const type = typeRow(record);
  const does = record.facts.does?.value;
  const lines: { key: string; label: ReactNode; shown: ReactNode; blank: boolean; mark?: RecordRowKey | "type" }[] = [
    ...rows.map((r) => ({ key: r.key, label: r.pageLabel, shown: r.shown ?? EMPTY_WORDS.notGiven, blank: r.shown === null, mark: r.key })),
    ...extraRows.map((x) => ({ key: x.key, label: x.label, shown: x.content, blank: false })),
    // A project made under the older rules shows its picked type among the rows.
    ...(rows.some((r) => r.key === "type") ? [] : [{ key: "type", label: type.label, shown: type.shown, blank: !type.workedOut, mark: "type" as const }]),
  ];
  const edit = readOnly || onEdit === undefined ? undefined : (
    <button type="button" data-record-edit="" onClick={onEdit} style={{ minHeight: TAP_MIN, padding: "0 16px", font: "inherit", fontSize: 15, color: blue, background: LOOK.colours.white, border: `1px solid ${blue}`, borderRadius: 8, cursor: "pointer" }}>
      {RECORD_FORM_WORDS.edit}
    </button>
  );
  return (
    <ToolPage tool="record" cardTitle={recordTitle(record)} {...(edit === undefined ? {} : { action: edit })}>
      <div data-record-page="" style={{ fontFamily: LOOK.fonts.sans, fontSize: 15, color: ink }}>
        <p style={{ margin: "0 0 12px" }}>{does ?? EMPTY_WORDS.notGiven}</p>
        {lines.map((r, i) => (
          <div key={r.key} data-record-line={r.key} style={{ display: "grid", gridTemplateColumns: "minmax(160px, 1fr) minmax(0, 2.6fr)", gap: 16, padding: "12px 0", borderBottom: i === lines.length - 1 ? 0 : `1px solid ${line}` }}>
            <span style={{ color: quiet }}>
              {r.label}
              {marks && r.mark !== undefined ? <Mark record={record} rowKey={r.mark} /> : null}
            </span>
            <span style={{ color: r.blank ? quiet : ink }}>{r.shown}</span>
          </div>
        ))}
        {extra === undefined ? null : <div data-record-extra-panel="" style={{ marginTop: 16 }}>{extra}</div>}
        {savedOn === undefined ? null : <p data-record-saved="" style={{ margin: "16px 0 0", paddingTop: 16, borderTop: `1px solid ${line}`, fontSize: 14, color: quiet }}>{RECORD_FORM_WORDS.saved(savedOn)}</p>}
      </div>
    </ToolPage>
  );
}

/** How long a box just filled stays lit before it fades back. */
export const JUST_FILLED_MS = 3500;

/** The rows whose shown value changed to a value since the last draw, lit for `JUST_FILLED_MS`. Nothing is lit on the first draw. */
function useJustFilled(rows: readonly { key: RecordRowKey; shown: string | null }[]): ReadonlySet<RecordRowKey> {
  const before = useRef<Map<RecordRowKey, string | null> | null>(null);
  const [lit, setLit] = useState<ReadonlySet<RecordRowKey>>(new Set());
  const now = rows.map((r) => `${r.key}=${r.shown ?? ""}`).join("|");
  useEffect(() => {
    const was = before.current;
    before.current = new Map(rows.map((r) => [r.key, r.shown]));
    if (was === null) return;
    const fresh = rows.filter((r) => r.shown !== null && was.has(r.key) && was.get(r.key) !== r.shown).map((r) => r.key);
    if (fresh.length === 0) return;
    setLit((l) => new Set([...l, ...fresh]));
    const timer = setTimeout(() => setLit((l) => new Set([...l].filter((k) => !fresh.includes(k)))), JUST_FILLED_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the rows' keys and shown values are the trigger.
  }, [now]);
  return lit;
}

function justFilledStyle(on: boolean): CSSProperties {
  return {
    background: on ? LOOK.colours.page : "transparent",
    boxShadow: on ? `inset 3px 0 0 ${LOOK.colours.underline}` : "none",
    borderRadius: 6,
    margin: "0 -10px",
    padding: "0 10px",
    transition: "background-color 1.2s ease, box-shadow 1.2s ease",
  };
}
