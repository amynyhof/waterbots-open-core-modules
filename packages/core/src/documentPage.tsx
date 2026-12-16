"use client";

import { askedHere } from "./askedMarker.js";
import type { CSSProperties, ReactNode } from "react";
import { DOCUMENT_WORDS } from "./consoleWords.js";
import { LOOK, token } from "./look.js";

/**
 * THE DOCUMENT PAGE, one for every report and every Library form (the console target of 12 Dec, change 8; pictures 3 and 4).
 *
 * - A strip across the top of the center: the document's title, one quiet status ("Version 3", "Draft · 2 of 9 fields filled") and the
 *   site's one action (its export button).
 * - Under it, a lightly shaded desk, and on the desk one letter-size page. The page's header is in dark blue text: the organization on
 *   the left, the date on the right. The page number sits at the bottom right. There is no blue band.
 * - A report lies on the page as the report itself (`ScreeningReport`, a calculator's report): `wb-document` turns its headings dark blue
 *   and drops its band. A Library form lies on it as the form itself (`DocumentForm`).
 *
 * The page is 8.5 inches wide at 72 to the inch, as printed; it never grows wider than the center. The site passes the words and handles the
 * clicks; it draws no frame of its own.
 */

const ink = token("ink", LOOK.colours.ink);
const quiet = token("quiet", LOOK.colours.quiet);
const line = token("line", LOOK.colours.line);
const docInk = token("document-ink", LOOK.colours.documentInk);
const blue = token("blue", LOOK.colours.blue);

/** A letter page on screen: 8.5 by 11 inches at 72 to the inch. */
export const LETTER_PX = { width: 612, height: 792 } as const;

export interface DocumentPageProps {
  /** The document's title, in the strip and at the top of the page. */
  title: string;
  /** The one quiet status beside the action: `documentStatus(...)` gives the words. */
  status?: string;
  /** The site's one action, such as its export button. */
  action?: ReactNode;
  /** The organization, at the left of the page's header. */
  organization: string;
  /** The date, at the right of the page's header, as the site formats it. */
  date: string;
  /** This page's number and the document's count of pages, at the bottom right. */
  page?: number;
  pages?: number;
  /** The document: a report, or a `DocumentForm`. */
  children: ReactNode;
}

/** The status words: a report's version, or a form's draft count. Core's words, so both sites say it the same way. */
export function documentStatus(of: { version: number } | { filled: number; fields: number }): string {
  return "version" in of ? DOCUMENT_WORDS.version(of.version) : DOCUMENT_WORDS.draft(of.filled, of.fields);
}

export function DocumentPage({ title, status, action, organization, date, page = 1, pages = 1, children }: DocumentPageProps) {
  const head: CSSProperties = { display: "flex", justifyContent: "space-between", gap: 16, color: docInk, fontSize: 11 };
  return (
    <main data-document-page="" style={{ width: "100%", fontFamily: LOOK.fonts.sans }}>
      <div data-document-strip="" style={{ display: "flex", alignItems: "center", gap: 16, padding: "12px 32px", background: LOOK.colours.white, borderBottom: `1px solid ${line}` }}>
        <h1 style={{ margin: 0, flex: 1, fontSize: 18, fontWeight: 600, color: ink }}>{title}</h1>
        {status === undefined ? null : <span data-document-status="" style={{ fontSize: 14, color: quiet }}>{status}</span>}
        {action}
      </div>
      <div data-document-desk="" style={{ background: token("desk", LOOK.colours.desk), padding: "18px 16px 32px", display: "flex", justifyContent: "center" }}>
        <article
          className="wb-document"
          data-letter-page=""
          style={{ boxSizing: "border-box", width: LETTER_PX.width, maxWidth: "100%", minHeight: LETTER_PX.height, padding: "36px 72px 24px", background: LOOK.colours.white, boxShadow: LOOK.shadow, display: "flex", flexDirection: "column", color: ink, fontFamily: "Arial, Helvetica, sans-serif" }}
        >
          <header data-document-head="" style={head}>
            <span>{organization}</span>
            <span>{date}</span>
          </header>
          <h2 data-document-title="" style={{ margin: "28px 0 8px", fontSize: 18, fontWeight: 700, color: docInk }}>{title}</h2>
          <div style={{ flex: 1, fontSize: 10.5, lineHeight: 1.5 }}>{children}</div>
          <footer data-page-number="" style={{ ...head, justifyContent: "flex-end", marginTop: 16, color: ink, fontSize: 9 }}>
            {DOCUMENT_WORDS.page(page, pages)}
          </footer>
        </article>
      </div>
    </main>
  );
}

// ── A Library form, as the form itself (picture 3) ────────────────────────────────────────────────────────────────

/** One field of a Library form: a line to write on, or a box for a paragraph. */
export interface DocumentField {
  key: string;
  label: string;
  value?: string;
  box?: boolean;
}

export interface DocumentFormSection {
  title: string;
  fields: readonly DocumentField[];
}

export interface DocumentFormProps {
  /** The form's one line under its title (what it is for). */
  intro?: string;
  sections: readonly DocumentFormSection[];
  /** The field the agent is asking about: outlined, while it is blank. */
  asking?: string;
  /**
   * THE PERSON WRITES A FIELD (F4.21, the walk of 14 Dec): what a finished edit does, once the box loses focus or Enter is pressed. Each field
   * becomes a box the person types in, as on the record form; the site writes the value as the person's and hands the form back. Left out:
   * the form shows each value and takes no edits.
   */
  onChange?: (key: string, value: string) => void;
}

/** How many of a form's fields hold a value, for the strip's status. */
export function filledCount(sections: readonly DocumentFormSection[]): { filled: number; fields: number } {
  const all = sections.flatMap((s) => s.fields);
  return { filled: all.filter((f) => (f.value ?? "").trim() !== "").length, fields: all.length };
}

export function DocumentForm({ intro, sections, asking, onChange }: DocumentFormProps) {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  return (
    <div data-document-form="">
      {intro === undefined ? null : <p style={{ margin: "0 0 12px" }}>{intro}</p>}
      {sections.map((s, i) => (
        <section key={s.title} style={{ marginBottom: 14 }}>
          <h3 style={{ margin: "0 0 6px", fontSize: 12, fontWeight: 700, color: docInk }}>{`${letters[i] ?? i + 1}. ${s.title}`}</h3>
          {s.fields.map((f) => {
            const outlined = askedHere(asking, f.key, (f.value ?? "").trim() === "");
            const mark: CSSProperties = outlined ? { outline: `1.5px solid ${blue}`, background: "#EEF3FF" } : {};
            const id = `wb-document-${f.key}`;
            const done = (value: string) => {
              if (onChange !== undefined && value !== (f.value ?? "")) onChange(f.key, value);
            };
            const typed: CSSProperties = { font: "inherit", color: "inherit", background: "transparent", border: 0, outline: "none", width: "100%", boxSizing: "border-box", padding: 0 };
            return f.box ? (
              <div key={f.key} data-form-field={f.key} {...(outlined ? { "data-asking": "" } : {})} style={{ margin: "6px 0 8px" }}>
                <label htmlFor={id} style={{ display: "block", marginBottom: 3 }}>{f.label}</label>
                <div style={{ minHeight: 54, border: `1px solid ${ink}`, padding: 4, ...mark }}>
                  {onChange === undefined ? f.value : <textarea id={id} defaultValue={f.value ?? ""} rows={3} onBlur={(e) => done(e.currentTarget.value)} style={{ ...typed, resize: "vertical", minHeight: 46 }} />}
                </div>
              </div>
            ) : (
              <div key={f.key} data-form-field={f.key} {...(outlined ? { "data-asking": "" } : {})} style={{ display: "flex", alignItems: "flex-end", gap: 8, margin: "6px 0" }}>
                <label htmlFor={id} style={{ whiteSpace: "nowrap" }}>{f.label}</label>
                <span style={{ flex: 1, minHeight: 14, borderBottom: `1px solid ${ink}`, padding: "0 2px", ...mark }}>
                  {onChange === undefined ? f.value : <input id={id} type="text" defaultValue={f.value ?? ""} onBlur={(e) => done(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); done(e.currentTarget.value); } }} style={typed} />}
                </span>
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
