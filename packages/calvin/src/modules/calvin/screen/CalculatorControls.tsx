"use client";

import type { ReactNode } from "react";

import { saveNotice } from "../../core/saveOutcome";
import SaveNoticeBox from "../../core/SaveNotice";
import CalvinSeat from "./CalvinSeat";
import { ExportControl } from "@waterbots/core/report";

import type { CalculatorState } from "./useCalculatorState";

/**
 * CalculatorControls — the calculator's controls: the host's own header, and the Save and Export affordances.
 *
 * THE CENTRE, NOT THE RAIL (the console's second pass, B2 and B9; the maintainer, 3 Dec). The left rail is the journey,
 * and a tool is the work, in the centre. Until Calvin 0.12.0 these controls were their own part, which
 * a site mounted in a slot of the rail. They are now part of `CalculatorWork`, the one centre screen, which draws
 * them after the work on every tab. A site mounts one part, and passes `header` and `readOnlyReason` to it.
 *
 * Markup is unchanged from the standalone calculator that preceded it — the zones were extracted, never restyled.
 *
 * CONTRACT. It consumes from the state hook: `dirty`, `saving`, `save`, `exportReport` — the affordances that
 * persist the inputs. It never touches engine results; showing a computed number is the work surface's job.
 *
 * The analysis-state tag lives HERE, with the Save affordance, and never on the
 * canonical record card (Working Surface Standard §3).
 *
 * WHAT THE HOST PUTS IN IT (the cut, PR C). `header` is the host's own top of the controls — the
 * paid site puts its forecast/measured switch there (seam S14). The Save button appears only when the host passed
 * `onSave` (S1), and a read-only seat shows the host's `readOnlyReason` in its place (S5); the module never words a
 * role itself.
 */
export default function CalculatorControls({
  calc,
  header,
  readOnlyReason,
}: {
  calc: CalculatorState;
  /** Rendered at the top of the lens, above where the values live. */
  header?: ReactNode;
  /** The host's sentence for why this seat is read-only. */
  readOnlyReason?: string;
}) {
  const { dirty, saving, saveState, save, canSave, exportReport, exportButton, readOnly } = calc;

  return (
    <CalvinSeat readOnly={readOnly}>
      {/* Only the host's own top of the lens sits here (0.5.0: the lens adds no note of its own). */}
      {header ? (
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          <div className="flex flex-col gap-3">{header}</div>
        </div>
      ) : null}
      <div className={`flex shrink-0 flex-col gap-2 ${header ? "border-t border-line " : ""}p-3`}>
        {/* Analysis-state tag lives HERE, with the Save affordance — never on the canon card.
            With nowhere to save (no `onSave`), "unsaved" would describe nothing, so it is not shown. */}
        {dirty && canSave ? (
          <span
            className="t-mono self-start rounded-pill px-2"
            style={{ fontSize: 14, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--fg-1)", background: "color-mix(in oklab, var(--amber) 20%, transparent)", boxShadow: "inset 0 0 0 1px color-mix(in oklab, var(--amber) 40%, transparent)" }}
          >
            modified · unsaved
          </span>
        ) : null}
        {/* ── SAVE IS REPLACED BY THE REASON, NOT DISABLED ([#97], ruling 2026-08-12) ──
            A disabled Save button is still an OFFER — it says "you could save, just not
            right now", which is false: this caller can never save here. canon is
            that the UI stops OFFERING what the database will refuse, so the affordance
            leaves and a plain sentence takes its place. The sentence names the way out
            rather than stopping at the refusal (governing statement 8). */}
        {readOnly ? (
          readOnlyReason ? (
            <p className="text-fg-3" style={{ fontSize: 14, lineHeight: 1.55 }}>
              {readOnlyReason}
            </p>
          ) : null
        ) : !canSave ? null : (
          <>
            <button
              type="button"
              onClick={save}
              disabled={!dirty || saving}
              className={`w-full rounded-md px-3 py-2 text-caption font-medium outline-none calvin-focus-agent ${
                dirty && !saving ? "btn-primary" : "border border-line text-fg-4"
              }`}
            >
              {saving ? "Saving…" : dirty ? "Save changes" : "Saved"}
            </button>
            {/* THE BUTTON STATES THE ATTEMPT; THIS STATES THE OUTCOME (#98 2b). Without it a
                refused save left the label reading "Saved" over a record that never changed —
                and these inputs drive the ER figures a filing is built on. */}
            <SaveNoticeBox notice={saveNotice(saveState, dirty)} />
          </>
        )}
        {/* EXPORT STAYS FOR EVERYONE, INCLUDING A CONTRIBUTOR. contributor canon names
            exactly two allowances — "asking agents questions, and exporting reports" — so
            removing this alongside Save would take away half of what the role is FOR. */}
        {/* A site can turn it off (`hideExportButton`). */}
        {/* Core's one Export control (family 4, rule 13): one name on both sites, the line that says to choose "Save as
            PDF", and what happened when no print window opened. */}
        {exportButton ? (
          <ExportControl
            onExport={exportReport}
            outcome={calc.exportOutcome}
            {...(calc.exportMode !== undefined ? { mode: calc.exportMode } : {})}
            className="w-full rounded-md border border-line px-3 py-2 text-caption text-fg-1 outline-none transition-colors duration-base calvin-hover-agent calvin-focus-agent"
          />
        ) : null}
      </div>
    </CalvinSeat>
  );
}
