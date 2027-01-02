/**
 * HER ELIGIBILITY WORKSHEET, in the middle of the console. Carried from the open site (`src/components/EligibilityWorksheet.tsx`,
 * commit 0f16957). One section per pathway, read from the tool file in each of her packs: the pathway's own state, the
 * readiness read worked out from the rows, and the rows she asks with the cited route under a Fixable one. The rows done later are not shown here
 * (the maintainer, 8 Dec): they stay in the packs for a later planning step. Then the ten considerations, which are guidance and never a gate.
 *
 * Nothing here is typed by hand: the rows, their order, their states and their colours come from the tool files, and
 * the words of each row from the card it cites. A worksheet nobody has worked shows every row as Not yet checked.
 *
 * Styled with core's tokens (`@waterbots/core/base.css`); a site's own design system may set them. The portrait is the
 * site's: pass `portrait`. `resetsOnReload` says the site keeps no worksheet between visits, and the screen says so. The
 * next step is never drawn here: it lives in the chat. The note at the top says she is checking only while her check runs.
 */
import { FrameNote, FrameRow } from "@waterbots/core/moduleFrame";
import { AskedMarker } from "@waterbots/core/askedMarker";
import { useEffect, useState, type CSSProperties } from "react";
import { safeHref } from "@waterbots/core/links";
import { toolKey } from "@waterbots/core/toolFocus";
import type { PartState } from "@waterbots/core/agentMap";
import { rowToolKey } from "./toolKeys.js";
import { CATEGORIES, PHOEBE_PAGE_WORDS, categoryPages, currentPage, trackerPosition, type CategoryPage, type PageRow } from "./page.js";
import { LOOK } from "@waterbots/core/look";
import { CONSIDERATIONS, CONSIDERATION_GROUPS, cardFor, routeFor, type Citation, type Consideration, type RowCard } from "./cards.js";
import { PATHWAY_STATE_LABEL, READINESS_LABEL, TOOL_SECTIONS, isPathwayRow, type ToolRow } from "./generated/worksheet.generated.js";
import { STATE_LABEL, contextFor, counts, nothingLeftToAsk, pathwayName, phoebeDone, readiness, stateColour, type RowStateId, type RowStatus, type Sheet } from "./worksheet.js";

export interface EligibilityWorksheetProps {
  sheet: Sheet;
  /**
   * The row she named (`focus`). Nothing here is folded any more, so it changes nothing in this component: the site puts the worksheet inside
   * core's `ToolFocusFrame` with the same key, which scrolls to the row.
   */
  focusKey?: string | null;
  /** The carbon class the record gives, in her packs' word (`classFor`), or "". */
  gsClass: string;
  /** The packs she reads. A pack she does not read says so here. */
  herPacks: readonly string[];
  /** Her portrait, as an image address. Left out, none is drawn. */
  portrait?: string;
  /** The site keeps no worksheet between visits: the empty screen says the rows reset on a reload. */
  resetsOnReload?: boolean;
  /**
   * Her check has ended, so the note at the top says she has finished instead of saying she is checking. Left out, the worksheet
   * reads it from the sheet: her part is done, or nothing is left for her to ask. A site that knows better (she handed the visitor
   * on) passes it.
   */
  checkEnded?: boolean;
  /**
   * Where her part stands, from core's one call: `partState(record, "phoebe")` (the walk of 15 Dec, finding 34). When given, it decides the note at
   * the top, so the page, the landing, the team lead's button and her first message never disagree.
   */
  part?: PartState;
}

const card: CSSProperties = { background: "var(--card)", border: "1px solid var(--line)", borderRadius: "var(--radius-md)" };
const tag: CSSProperties = { display: "inline-block", border: "1px solid var(--line)", borderRadius: "var(--radius-sm)", padding: "1px 6px", fontSize: 11, color: "var(--fg-2)" };
const bullets: CSSProperties = { margin: "0 0 14px", paddingLeft: 18, lineHeight: 1.65, listStyle: "disc" };

export default function EligibilityWorksheet({ sheet, gsClass, herPacks, focusKey = null, checkEnded, part }: EligibilityWorksheetProps) {
  const ended = part !== undefined ? part === "finished" : (checkEnded ?? (phoebeDone(sheet, gsClass) || nothingLeftToAsk(sheet, gsClass)));
  const pages = categoryPages(sheet, gsClass, herPacks);
  const keyOf = (r: PageRow) => rowToolKey(r.pack, r.row.id);
  // Once her check has ended she is asking nothing, so no row keeps her mark (the builder's walk of 31 Dec, F1.177).
  const asking = ended ? null : focusKey;
  const current = currentPage(pages, asking, keyOf);
  // The person may tap back to an earlier category; when she moves on, the page follows her again.
  const [picked, setPicked] = useState<number | null>(null);
  useEffect(() => setPicked(null), [current]);
  const shown = picked ?? current;
  const page = shown === null ? undefined : pages.find((p) => p.n === shown);
  return (
    <div data-phoebe-page={shown ?? "start"}>
      <style>{FADE_CSS}</style>
      <div key={shown ?? "start"} className="wb-phoebe-fade">
        {page === undefined ? (
          <StartPage />
        ) : (
          <>
            {ended ? <p style={{ margin: "0 0 16px", fontSize: 14, color: "var(--fg-2)" }}>{PHOEBE_PAGE_WORDS.finished}</p> : null}
            <Steps pages={pages} shown={page.n} onPick={setPicked} />
            <h2 style={{ margin: "16px 0 4px", fontSize: 20, fontWeight: 600 }}>{page.title}</h2>
            <p style={{ margin: "0 0 16px", fontSize: 16, lineHeight: 1.5, color: "var(--fg-2)" }}>{page.line}</p>
            <ol style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {page.rows.map((r) => (
                <li key={keyOf(r)} style={{ marginBottom: 8 }}>
                  <FrameRow id={keyOf(r)} on={keyOf(r) === asking} style={{ margin: 0, padding: 0, borderRadius: "var(--radius-md)" }}>
                    <Row pack={r.pack} row={r.row} status={r.status} asked={keyOf(r) === asking} />
                  </FrameRow>
                </li>
              ))}
            </ol>
          </>
        )}
      </div>
      <Tracker sheet={sheet} gsClass={gsClass} herPacks={herPacks} />
      <ReadMore />
    </div>
  );
}

/** The fade between pages; none for a person who asks for less motion. */
const FADE_CSS =
  "@keyframes wbPhoebeFade{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}.wb-phoebe-fade{animation:wbPhoebeFade .32s ease-out}@media (prefers-reduced-motion: reduce){.wb-phoebe-fade{animation:none}[data-tracker-dot]{transition:none!important}}";

function StartPage() {
  return (
    <>
      <p style={{ margin: 0, fontSize: 16, lineHeight: 1.55, color: "var(--fg-2)", maxWidth: "62ch" }}>{PHOEBE_PAGE_WORDS.intro}</p>
      <div className="eyebrow" style={{ marginTop: 24 }}>
        {PHOEBE_PAGE_WORDS.categoriesHeading}
      </div>
      <ol style={{ listStyle: "none", margin: "8px 0 0", padding: 0 }}>
        {CATEGORIES.map((c) => (
          <li key={c.n} style={{ display: "flex", gap: 14, padding: "12px 0", borderBottom: "1px solid var(--line)" }}>
            <span className="t-mono" style={{ fontSize: 14, color: "var(--agent)", width: 16, flex: "none" }}>
              {c.n}
            </span>
            <span>
              <span style={{ display: "block", fontSize: 16, fontWeight: 600, color: "var(--fg-1)" }}>{c.title}</span>
              <span style={{ fontSize: 14, color: "var(--fg-2)" }}>{c.line}</span>
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}

function Steps({ pages, shown, onPick }: { pages: readonly CategoryPage[]; shown: number; onPick: (n: number) => void }) {
  const at = pages.findIndex((p) => p.n === shown);
  return (
    <nav aria-label={PHOEBE_PAGE_WORDS.categoriesHeading} style={{ display: "flex", alignItems: "center", gap: 8 }}>
      {pages.map((p) => (
        <button
          key={p.n}
          type="button"
          aria-label={p.title}
          aria-current={p.n === shown ? "step" : undefined}
          onClick={() => onPick(p.n)}
          style={{ width: 28, height: 24, padding: 0, border: 0, background: "transparent", cursor: "pointer", display: "flex", alignItems: "center" }}
        >
          <span style={{ display: "block", width: 28, height: 4, borderRadius: 2, background: p.n === shown ? "var(--agent)" : p.rows.every((r) => r.status.state !== "unchecked") ? "color-mix(in srgb, var(--agent) 45%, white)" : "var(--line)" }} />
        </button>
      ))}
      <span style={{ marginLeft: 6, fontSize: 14, color: "var(--fg-2)" }}>{PHOEBE_PAGE_WORDS.category(at + 1, pages.length)}</span>
    </nav>
  );
}

/** The funding pathways, at the bottom of every page: each dot glides along its scale as answers come in. */
function Tracker({ sheet, gsClass, herPacks }: { sheet: Sheet; gsClass: string; herPacks: readonly string[] }) {
  const w = PHOEBE_PAGE_WORDS;
  return (
    <section aria-label={w.tracker} style={{ borderTop: "1px solid var(--line)", marginTop: 28, paddingTop: 16 }}>
      <div className="eyebrow">{w.tracker}</div>
      {TOOL_SECTIONS.filter((p) => herPacks.includes(p.pack)).map((p) => {
        const context = contextFor(sheet, p.pack, gsClass);
        const read = readiness(sheet, p.pack, context);
        const tally = counts(sheet, p.pack, context);
        const total = Object.values(tally).reduce((a, b) => a + b, 0);
        const pos = trackerPosition(read, tally.met, total);
        return (
          <div key={p.pack} data-tracker={p.pack} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 16, rowGap: 6, marginTop: 12, fontSize: 14 }}>
            <span style={{ flex: "0 1 220px", color: "var(--fg-1)" }}>
              {pathwayName(p.pack)} <span style={{ color: "var(--fg-2)" }}>· {READINESS_LABEL[read]}</span>
            </span>
            {/* The dot rides a thin bar and the scale's words sit under it, so the dot never covers a word (F4.65). */}
            <div style={{ flex: "1 1 260px" }}>
              <div style={{ position: "relative", height: 22 }}>
                <div style={{ position: "absolute", left: 0, right: 0, top: 6, height: 10, borderRadius: 5, background: "linear-gradient(90deg, #FBE9E9 0%, #FFF4DB 50%, #E6F5EC 100%)" }} />
                <span
                  data-tracker-dot=""
                  aria-hidden
                  style={{
                    position: "absolute",
                    top: 0,
                    left: `calc(${pos}% - 11px)`,
                    width: 22,
                    height: 22,
                    borderRadius: "50%",
                    border: "2px solid #FFFFFF",
                    boxSizing: "border-box",
                    background: TRACKER_COLOUR[p.pack] ?? "var(--agent)",
                    boxShadow: "0 1px 4px rgba(11,20,40,0.25)",
                    transition: "left 0.9s cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4, fontSize: 12, color: "var(--fg-2)" }}>
                <span>{w.scale.low}</span>
                <span>{w.scale.middle}</span>
                <span>{w.scale.high}</span>
              </div>
            </div>
          </div>
        );
      })}
      <p style={{ margin: "12px 0 0", fontSize: 12, lineHeight: 1.6, color: "var(--fg-2)" }}>
        {w.scaleKey.map(([label, means], i) => (
          <span key={label}>
            {i > 0 ? " " : null}
            <strong style={{ color: "var(--fg-1)", fontWeight: 600 }}>{label}:</strong> {means}
          </span>
        ))}
      </p>
    </section>
  );
}

/** Each pathway's dot in the colour of the agent who counts it: Calvin's Reef for carbon credits, Violet's Orchid for water benefits. */
const TRACKER_COLOUR: Readonly<Record<string, string>> = { "gs-paa-v2.0": "#0E8A94", "vwba-2.0": "#A457D4" };

/** The guidance beyond the criteria, last, behind Read more (the maintainer's ruling, 31 Dec 2026). */
function ReadMore() {
  return (
    <details data-read-more="" style={{ marginTop: 20 }}>
      <summary style={{ cursor: "pointer", fontSize: 14, fontWeight: 600, color: LOOK.colours.blue, minHeight: "var(--wb-tap, 36px)", display: "flex", alignItems: "center" }}>
        {PHOEBE_PAGE_WORDS.readMore}
      </summary>
      <section aria-labelledby="wb-considerations-heading" style={{ marginTop: 12 }}>
        <div className="eyebrow" style={{ marginBottom: 8 }}>
          Guidance, not a gate
        </div>
        <h2 id="wb-considerations-heading" style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 600 }}>
          Ten selection considerations
        </h2>
        <FrameNote>
          <p className="t-caption" style={{ margin: 0, lineHeight: 1.65, maxWidth: "68ch" }}>
            These are for choosing well between projects that already qualify for volumetric water benefits. They help you choose — they are never a bar to entry, they carry
            no ranking, and how much each one counts for is yours to decide, not ours.
          </p>
        </FrameNote>
        {CONSIDERATION_GROUPS.map((group) => (
          <div key={group.key} style={{ marginTop: 24 }}>
            <h3 style={{ margin: "0 0 4px", fontSize: 14, fontWeight: 600, color: "var(--fg-1)" }}>{group.label}</h3>
            <FrameNote>
              <p className="t-caption" style={{ margin: "0 0 12px", lineHeight: 1.6 }}>
                {group.note}
              </p>
            </FrameNote>
            <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
              {CONSIDERATIONS.filter((c) => c.group === group.key).map((consideration) => (
                <li key={consideration.number} style={{ marginBottom: 8 }}>
                  <ConsiderationRow consideration={consideration} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    </details>
  );
}

export { rowToolKey, worksheetToolKeys } from "./toolKeys.js";

function Row({ pack, row, status, asked = false }: { pack: string; row: ToolRow; status: RowStatus; asked?: boolean }) {
  const [open, setOpen] = useState(false);
  const panelId = rowToolKey(pack, row.id);
  const found: RowCard | undefined = cardFor(pack, row.card);
  const routes = (status.routes ?? []).map((id) => routeFor(pack, id)).filter((r) => r !== undefined);
  return (
    <div {...toolKey(panelId)} style={{ ...card, padding: 0, overflow: "hidden" }}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        style={{ width: "100%", display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 14, rowGap: 6, padding: "12px 16px", background: "transparent", border: 0, cursor: "pointer", textAlign: "left", font: "inherit", color: "inherit" }}
      >
        <span style={{ flex: "1 1 220px", minWidth: 0, fontSize: 14, color: "var(--fg-1)", fontWeight: asked ? 500 : 400, display: "flex", alignItems: "center" }}>
          {asked ? <AskedMarker /> : null}
          {row.title}
        </span>
        {asked ? <span style={{ flex: "none", fontSize: 12, color: "var(--fg-2)" }}>{PHOEBE_PAGE_WORDS.asking}</span> : <StateBadge state={status.state} pathway={isPathwayRow(row)} />}
        <Chevron open={open} />
      </button>
      {open ? (
        <div id={panelId} style={{ padding: "2px 16px 16px" }}>
          {found ? (
            <p className="t-body" style={{ margin: "0 0 12px", color: "var(--fg-2)", fontSize: 14 }}>
              {found.plain}
            </p>
          ) : null}
          {status.because ? (
            <Note
              label={status.state === "met" ? "What settled this" : status.state === "unknown" ? "What would find this out" : status.state === "blocked" ? "Why this one stops here" : "What would change this"}
              colour={stateColour(status.state)}
              text={status.because}
            />
          ) : null}
          {routes.map((route) => (
            <div key={route.id} style={{ margin: "0 0 12px", padding: "10px 12px", borderLeft: `2px solid ${stateColour("fixable")}`, background: "var(--paper)", borderRadius: "var(--radius-sm)" }}>
              <div className="eyebrow" style={{ marginBottom: 6 }}>
                A way forward — {route.title}
              </div>
              <p className="t-caption" style={{ margin: "0 0 8px", lineHeight: 1.6 }}>
                {route.route}
              </p>
              <p className="t-caption" style={{ margin: "0 0 8px", lineHeight: 1.6, color: "var(--fg-3)" }}>
                {route.notPromise}
              </p>
              <CitationTags citation={route.citation} />
            </div>
          ))}
          {found && found.evidence.length > 0 ? (
            <>
              <div className="eyebrow" style={{ marginBottom: 8 }}>
                What you would be asked to show
              </div>
              <ul className="t-caption" style={bullets}>
                {found.evidence.map((item, i) => (
                  <li key={i} style={{ marginBottom: 4 }}>
                    {item}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
          {found ? <CitationTags citation={found.citation} /> : null}
        </div>
      ) : null}
    </div>
  );
}

function ConsiderationRow({ consideration }: { consideration: Consideration }) {
  const [open, setOpen] = useState(false);
  const panelId = `wb-consideration-${consideration.number}`;
  return (
    <div style={{ ...card, padding: 0, overflow: "hidden" }}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        style={{ width: "100%", display: "flex", alignItems: "center", gap: 14, padding: "11px 16px", background: "transparent", border: 0, cursor: "pointer", textAlign: "left", font: "inherit", color: "inherit" }}
      >
        <span style={{ flex: 1, minWidth: 0, fontSize: 14, color: "var(--fg-2)" }}>{consideration.title}</span>
        <Chevron open={open} />
      </button>
      {open ? (
        <div id={panelId} style={{ padding: "2px 16px 16px" }}>
          <p className="t-body" style={{ margin: "0 0 12px", color: "var(--fg-2)", fontSize: 14 }}>
            {consideration.summary}
          </p>
          <div className="eyebrow" style={{ marginBottom: 6 }}>
            Why it matters
          </div>
          <p className="t-caption" style={{ margin: "0 0 14px", lineHeight: 1.65 }}>
            {consideration.why}
          </p>
          <div className="eyebrow" style={{ marginBottom: 8 }}>
            How to weigh it — guidance, not a gate
          </div>
          <ul className="t-caption" style={bullets}>
            {consideration.weigh.map((item, i) => (
              <li key={i} style={{ marginBottom: 4 }}>
                {item}
              </li>
            ))}
          </ul>
          <CitationTags citation={consideration.citation} />
        </div>
      ) : null}
    </div>
  );
}

/** The citation as tags: a value with a hairline border and no fill. The link is the publisher's own page. */
function CitationTags({ citation }: { citation: Citation }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
      <span style={tag} title={citation.full}>
        {citation.document}
      </span>
      <span style={tag} title={citation.full}>
        {citation.section}
      </span>
      <span style={tag} title={`${citation.version} · ${citation.page}`}>
        {citation.page}
      </span>
      <a href={safeHref(citation.href) ?? undefined} target="_blank" rel="noopener noreferrer" className="t-caption" style={{ fontSize: 11.5, color: "var(--tide)" }}>
        Source document
      </a>
    </div>
  );
}

function Note({ label, colour, text }: { label: string; colour: string; text: string }) {
  return (
    <div style={{ margin: "0 0 12px", padding: "10px 12px", borderLeft: `2px solid ${colour}`, background: "var(--paper)", borderRadius: "var(--radius-sm)" }}>
      <div className="eyebrow" style={{ marginBottom: 6 }}>
        {label}
      </div>
      <p className="t-caption" style={{ margin: 0, lineHeight: 1.6 }}>
        {text}
      </p>
    </div>
  );
}

function StateBadge({ state, pathway }: { state: string; pathway: boolean }) {
  const label = pathway ? (PATHWAY_STATE_LABEL[state] ?? STATE_LABEL[state] ?? state) : (STATE_LABEL[state] ?? state);
  const dot: RowStateId = state === "applies" ? "met" : state === "does-not-apply" ? "blocked" : (state as RowStateId);
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 7, flex: "none", fontSize: 12, color: "var(--fg-2)" }}>
      <span aria-hidden style={{ width: 7, height: 7, borderRadius: "var(--radius-pill)", background: stateColour(dot), flex: "none" }} />
      {label}
    </span>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden
      style={{ flex: "none", color: "var(--fg-3)", transform: open ? "rotate(90deg)" : "rotate(0deg)", transition: "transform var(--duration-base) var(--ease-out)" }}
    >
      <path d="M6 3.5 10.5 8 6 12.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
