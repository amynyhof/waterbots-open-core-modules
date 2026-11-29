/// <reference types="node" />
// Family 4, Console and surfaces: core's shared parts. Every project here is made up.
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AGENT_COLOURS, agentColour, agentStyle } from "./agentColours";
import { COMMONS_WORDS, commonsAgents, type AgentCard } from "./commons";
import { agentMap } from "./agentMap";
import { BETA_NOTE, CONSOLE_STEPS, EXPORT_WORDS, HANDOFF_WORDS, KEEP_CHATTING, SAVE_WORDS, SCOPE_NOTE, UNSAVED_WARNING, WAITING_FACT_WORDS, exportHint, exportOutcomeLine, handoffLabel, handoffWaitingLabel, leaveWarning, stepNumber, waitingFacts, workOn } from "./consoleWords";
import { emptyRecord } from "./record";
import { LIVE_DOORS, isLive, liveAgents } from "./live";
import { describeSaveFailure, saveNotice } from "./saveOutcome";
import { CREW } from "./crew";
import { PRINTING_ATTRIBUTE, PRINT_ROOT_CLASS, PRINT_WAIT_MS, SMALL_SCREEN_PX, SMALL_SCREEN_QUERY, exportMode, printReport } from "./print";
import { ExportControl, LABEL_TEXT_PX, REPORT_FRAME_WORDS, REPORT_SECTIONS, ReportFrame, exportModeStore, reportFooterLine, reportStamp } from "./report";
import { CELL_LABEL, labelReportTables, labelTable } from "./reportLabels";
import { TAP_MIN, TAP_MIN_PX } from "./tap";
import type { NoteLine } from "./noteFacts";

const read = (rel: string): string => readFileSync(new URL(rel, import.meta.url), "utf8").replace(/\r\n/g, "\n");

describe("one colour list (rule 7)", () => {
  it("Calvin is Reef and Violet is Orchid", () => {
    expect(agentColour("calvin")).toEqual({ name: "Reef", hex: "#0E8A94" });
    expect(agentColour("violet")).toEqual({ name: "Orchid", hex: "#A457D4" });
  });
  // The maintainer's decision of 28 Nov, from both sites' inputs.
  it("Wellington is Tide and Phoebe Anemone, each name in its colour; Bridget is Surf, her name in ink", () => {
    expect(AGENT_COLOURS.wellington).toEqual({ name: "Tide", hex: "#2B5BFF", nameIn: "colour" });
    expect(AGENT_COLOURS.phoebe).toEqual({ name: "Anemone", hex: "#A04E7E", nameIn: "colour", accent: { name: "Anemone Light", hex: "#C36E9F", use: "her portrait's antenna only" } });
    expect(AGENT_COLOURS.bridget).toEqual({ name: "Surf", hex: "#14C8D9", nameIn: "ink" });
  });
  it("a name set in its colour passes the contrast test on white; Surf and the antenna's colour do not, and are never text", () => {
    const lum = (h: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const onWhite = (h: string) => 1.05 / (lum(h) + 0.05);
    for (const c of Object.values(AGENT_COLOURS)) if (c?.nameIn === "colour") expect(onWhite(c.hex), c.name).toBeGreaterThanOrEqual(4.5);
    expect(onWhite(AGENT_COLOURS.bridget!.hex)).toBeLessThan(4.5);
    expect(onWhite(AGENT_COLOURS.phoebe!.accent!.hex)).toBeLessThan(4.5);
  });
  it("a screen's root sets --agent from it, for every agent now", () => {
    expect(agentStyle("calvin")).toEqual({ "--agent": "#0E8A94" });
    expect(agentStyle("phoebe")).toEqual({ "--agent": "#A04E7E" });
    expect(agentStyle("wellington")).toEqual({ "--agent": "#2B5BFF" });
    expect(agentStyle("bridget")).toEqual({ "--agent": "#14C8D9" });
  });
});

describe("one tap size (rule 8)", () => {
  it("is 44 pixels, as a number, as CSS and as the token in both stylesheets", () => {
    expect(TAP_MIN_PX).toBe(44);
    expect(TAP_MIN).toBe("var(--wb-tap, 44px)");
    expect(read("./base.css")).toContain("--wb-tap: 44px;");
    expect(read("./report.css")).toContain("--wb-tap: 44px;");
  });
  it("core's note buttons take it", () => {
    expect(read("./notes.tsx")).toMatch(/const noteButton = \{\n  minHeight: TAP_MIN,\n  minWidth: TAP_MIN,/);
  });
});

describe("the console's words", () => {
  it("the six steps are the crew list's six phases, the shared page's three first", () => {
    expect(CONSOLE_STEPS.slice(0, 3)).toEqual(["Eligibility", "Partners", "Quantify"]);
    const phases = new Set(CREW.map((s) => s.phase).filter((p) => p !== "all"));
    expect(new Set(CONSOLE_STEPS)).toEqual(phases);
  });
  // Rule 30: the step bar shows six steps, so the button has no "of 3".
  it("a hand-off button reads as rule 30 says, its number from the step bar", () => {
    expect(handoffLabel("Partners", "Bridget & Ally", { savedProject: true })).toBe("Step 2: Partners. Open Bridget & Ally");
    expect(CONSOLE_STEPS.map(stepNumber)).toEqual([1, 2, 3, 4, 5, 6]);
  });
  // The maintainer's decision of 28 Nov: a saved project introduces nobody (agent rule 17).
  it("during a screening the button says Meet; on a saved project it says Open, chosen by the door's facts", () => {
    expect(handoffLabel("Partners", "Bridget & Ally", { savedProject: false })).toBe("Step 2: Partners. Meet Bridget & Ally");
    expect(handoffLabel("Partners", "Bridget & Ally")).toBe("Step 2: Partners. Meet Bridget & Ally");
    expect(handoffLabel("Quantify", "Calvin", null)).toBe("Step 3: Quantify. Meet Calvin");
    expect(HANDOFF_WORDS).toEqual({ meet: "Meet", open: "Open" });
  });
  it("the older form still builds, and gives the same words, its number and count left out", () => {
    expect(handoffLabel("Partners", 2, 3, "Bridget & Ally", { savedProject: true })).toBe("Step 2: Partners. Open Bridget & Ally");
    expect(handoffLabel("Quantify", 1, 1, "Calvin")).toBe("Step 3: Quantify. Meet Calvin");
  });
  // Rule 28: when the next agent cannot start, the button names the missing fact, never only "Go to Project Record".
  it("when the next agent cannot start, the words name the missing fact in plain words", () => {
    expect(handoffWaitingLabel("Partners", "Bridget & Ally", ["country"])).toBe("Step 2: Partners. Bridget & Ally can start once we know which country the project is in.");
    expect(handoffWaitingLabel("Eligibility", "Phoebe", ["waterSource", "country"])).toBe(
      "Step 1: Eligibility. Phoebe can start once we know where the water comes from and which country the project is in.",
    );
    expect(handoffWaitingLabel("Quantify", "Calvin", ["technology", "technology"])).toBe("Step 3: Quantify. Calvin can start once we know what technology the project uses.");
    expect(handoffWaitingLabel("Quantify", "Violet", [])).toBe("Step 3: Quantify. Violet cannot start yet.");
    for (const words of Object.values(WAITING_FACT_WORDS)) expect(words).not.toMatch(/Project Record/);
  });
  it("the facts it names are the ones the map is waiting for", () => {
    const map = agentMap({ place: "paid-site", record: emptyRecord() });
    expect(map.next.step).toBe("gather facts");
    expect(waitingFacts(map).length).toBeGreaterThan(0);
    for (const f of waitingFacts(map)) expect(WAITING_FACT_WORDS[f]).toBeTruthy();
    expect(waitingFacts({ next: { step: "report or sign-up" } })).toEqual([]);
  });
  // Rule 27: one short line under the typing box; the scope sentence is its own, for the menu.
  it("the beta note is one short line, and the scope sentence is apart from it", () => {
    expect(BETA_NOTE).toBe("WaterBots is in beta and can get things wrong.");
    expect(SCOPE_NOTE).toMatch(/^We are currently focused on carbon crediting and water benefits for safe water supply/);
    expect(BETA_NOTE).not.toContain("focused");
  });
  it("the export's words name one button and tell the person to choose Save as PDF", () => {
    expect(EXPORT_WORDS.button).toBe("Export report (PDF)");
    expect(EXPORT_WORDS.hint).toContain('"Save as PDF"');
    expect(EXPORT_WORDS.inTab).toMatch(/^No print window opened, so the report is open in its own tab\./);
    expect(EXPORT_WORDS.failed).toMatch(/^No print window opened, and the report could not open/);
    expect([KEEP_CHATTING, UNSAVED_WARNING.length > 0]).toEqual(["Keep chatting", true]);
  });
  it("no word of the console's has an exclamation mark (agent rule 5)", () => {
    const leave = [leaveWarning({ unsaved: true, saving: false }), leaveWarning({ unsaved: false, saving: true }), leaveWarning({ unsaved: true, saving: true })].flatMap((w) => Object.values(w!));
    for (const w of [BETA_NOTE, KEEP_CHATTING, UNSAVED_WARNING, ...Object.values(EXPORT_WORDS), ...leave, SAVE_WORDS.save, SAVE_WORDS.saving, SAVE_WORDS.saved, ...Object.values(SAVE_WORDS.chip)]) expect(w).not.toContain("!");
  });
});

// The maintainer's decision of 28 Nov: the paid site's words, word for word (its inputs, section 1).
describe("the unsaved-work warning, in the paid site's words", () => {
  it("names what the work is on: one, two or three things, with no comma before and; or this page", () => {
    expect(workOn([])).toBe("this page");
    expect(workOn(["the calculator"])).toBe("the calculator");
    expect(workOn(["the project record", "the calculator"])).toBe("the project record and the calculator");
    expect(workOn(["the project record", "the calculator", "the transition checklist"])).toBe("the project record, the calculator and the transition checklist");
  });
  it("the leave warning's three cases, with its two buttons", () => {
    expect(leaveWarning({ unsaved: true, saving: false, on: ["the calculator"] })).toEqual({
      title: "You have unsaved changes",
      body: "Your changes to the calculator have not been saved yet. If you leave now, they will be lost.",
      stay: "Stay on this page",
      leave: "Leave anyway",
    });
    expect(leaveWarning({ unsaved: false, saving: true, on: ["the project record"] })).toMatchObject({
      title: "A save is still running",
      body: "Your save to the project record is still running. It will finish either way, but if you leave now, you will not be told whether it worked.",
    });
    expect(leaveWarning({ unsaved: true, saving: true })).toMatchObject({
      title: "You have work in progress",
      body: "Some changes to this page are not saved yet, and another save is still running. If you leave now, the unsaved changes will be lost, and you will not be told whether the running save worked.",
    });
  });
  it("no warning at all when nothing is unsaved and nothing is saving", () => {
    expect(leaveWarning({ unsaved: false, saving: false, on: ["the calculator"] })).toBeNull();
  });
  it("the one-line warning is the paid site's words, for this page", () => {
    expect(UNSAVED_WARNING).toBe("Your changes to this page have not been saved yet. If you leave now, they will be lost.");
  });
  it("the line beside Save is already the paid site's, word for word", () => {
    expect(saveNotice({ kind: "idle" }, true)).toEqual({ tone: "neutral", text: "Unsaved changes" });
    expect(saveNotice({ kind: "saving" }, true)?.text).toBe("Saving… don't close this tab until it finishes.");
    expect(saveNotice({ kind: "saved" }, false)?.text).toBe("Saved to the project record.");
    expect(saveNotice({ kind: "error", message: describeSaveFailure(undefined) }, true)?.text).toBe("Save failed — the record is unchanged. The server did not say why.");
    expect(saveNotice({ kind: "idle" }, false)).toBeNull();
  });
  it("the words on the Save buttons and chips", () => {
    expect([SAVE_WORDS.save, SAVE_WORDS.saving, SAVE_WORDS.saved]).toEqual(["Save", "Saving…", "Saved"]);
    expect(SAVE_WORDS.chip).toEqual({ unsaved: "unsaved", saving: "saving…", failed: "save failed" });
    expect(SAVE_WORDS.notSavedYet(["the country", "the count"])).toBe("Not saved yet: the country, the count.");
  });
});

// The maintainer's decision of 28 Nov: one source for "live".
describe("which agents are live, at each door: one list", () => {
  it("Phoebe and Bridget are live on both sites, as are Wellington, Calvin and Violet", () => {
    for (const id of ["wellington", "phoebe", "bridget", "calvin", "violet"]) for (const door of ["free-site", "paid-site"]) expect(isLive(id, door), `${id} ${door}`).toBe(true);
    expect(liveAgents("free-site")).toEqual(["wellington", "phoebe", "bridget", "calvin", "violet"]);
    expect(liveAgents("paid-site")).toEqual(["wellington", "phoebe", "bridget", "calvin", "violet"]);
  });
  it("in the Agent Commons: the agents whose packages work there; not Wellington, and not Bridget until F1.11 is ruled", () => {
    expect(liveAgents("agent-commons")).toEqual(["phoebe", "calvin", "violet"]);
    expect(LIVE_DOORS).toEqual(["free-site", "paid-site", "agent-commons"]);
  });
  it("a seat with no package, or a door the list does not rule, is never live", () => {
    expect(isLive("reggie", "free-site")).toBe(false);
    expect(isLive("calvin", "mcp")).toBe(false);
    expect(isLive("calvin", "lobby-chat")).toBe(false);
  });
  it("the Agent Commons opens an installed agent only where the list says it is live there", () => {
    const card = (id: AgentCard["id"]): AgentCard => ({ id, version: "1.0.0", places: ["free-site", "paid-site", "agent-commons"], screen: false });
    const list = commonsAgents([card("calvin"), card("bridget"), card("wellington")]);
    expect(Object.fromEntries(list.filter((a) => a.status === "installed").map((a) => [a.id, a.opens]))).toEqual({ wellington: false, bridget: false, calvin: true });
    expect(read("./commons.ts")).toContain('isLive(seat.id, "agent-commons")');
  });
});

describe("the Agent Commons reads the installed agents (F4.3, rule 15)", () => {
  const card = (id: AgentCard["id"], version: string, places: AgentCard["places"]): AgentCard => ({ id, version, places, screen: false });
  it("lists the installed agents first, with their own versions; every other seat is coming", () => {
    const list = commonsAgents([card("violet", "0.10.0", ["free-site", "paid-site", "agent-commons", "mcp"]), card("calvin", "0.10.0", ["free-site", "paid-site", "agent-commons", "mcp"])]);
    expect(list.slice(0, 2).map((a) => [a.id, a.version, a.status, a.opens])).toEqual([
      ["calvin", "0.10.0", "installed", true],
      ["violet", "0.10.0", "installed", true],
    ]);
    expect(list.slice(2).every((a) => a.status === "coming" && a.version === null && !a.opens)).toBe(true);
    expect(list).toHaveLength(CREW.length);
  });
  it("names, role words and jobs come from the crew list; colours from core's list; every card is not yet graded", () => {
    const [calvin] = commonsAgents([card("calvin", "0.10.0", ["agent-commons"])]);
    const seat = CREW.find((s) => s.id === "calvin")!;
    expect(calvin).toMatchObject({ name: seat.name, role: seat.seat, job: seat.job, colour: AGENT_COLOURS.calvin, grade: COMMONS_WORDS.notGraded });
    expect(COMMONS_WORDS.notGraded).toBe("Not yet graded");
  });
  it("an installed agent opens only where its package works; a card given twice counts once", () => {
    const list = commonsAgents([card("bridget", "0.3.0", ["free-site", "paid-site"]), card("bridget", "9.9.9", ["agent-commons"])]);
    expect(list[0]).toMatchObject({ id: "bridget", version: "0.3.0", status: "installed", opens: false });
  });
});

describe("one report frame (rule 14)", () => {
  const lines: NoteLine[] = [{ key: "a", label: "Days a year", amount: "", text: "Assumed for now.", by: "agent" }];
  type FrameProps = Parameters<typeof ReportFrame>[0];
  const frame = (extra: Partial<FrameProps> = {}, omit: readonly ("conditions" | "site")[] = []) => {
    const props: FrameProps = {
      agent: "calvin",
      agentName: "Calvin",
      id: "r1",
      kind: "PAA V2.0 Report",
      stage: "Ex-ante estimate",
      title: "A title",
      projectName: "Invented test project",
      details: <p>details</p>,
      result: { title: "The result", body: <p>result</p> },
      method: { title: "The method", body: <p>method</p> },
      values: { title: "The values", body: <p>values</p> },
      conditions: { title: "What must be true", body: <p>conditions</p> },
      site: <p>site</p>,
      noteLines: lines,
      produced: <p>produced</p>,
      use: <p>use</p>,
      generatedAt: "26 Nov 2026, 19:00 GMT",
      versions: ["engine v1", "Calvin"],
      ...extra,
    };
    for (const k of omit) delete props[k];
    return renderToStaticMarkup(<ReportFrame {...props} />);
  };
  it("has one header, the sections in one order, and one footer", () => {
    const html = frame();
    const order = [...html.matchAll(/data-report-section="([a-z]+)"/g)].map((m) => m[1]);
    expect(order).toEqual(["header", ...REPORT_SECTIONS]);
    expect(html).toContain(`${REPORT_FRAME_WORDS.brand} · PAA V2.0 Report`);
    expect(html).toContain('data-report-stage="">Ex-ante estimate');
    expect(html).toContain("<h2>Project details</h2>");
    expect(html).toContain("<h2>How these figures were produced</h2>");
    expect(html).toContain("<h2>On the use of these figures</h2>");
    expect(html).toContain('data-report-footer="">Generated 26 Nov 2026, 19:00 GMT · engine v1 · Calvin</footer>');
  });
  it("leaves out a section the report does not have, and never changes the order", () => {
    const order = [...frame({}, ["conditions", "site"]).matchAll(/data-report-section="([a-z]+)"/g)].map((m) => m[1]);
    expect(order).toEqual(["header", "details", "result", "method", "values", "notes", "produced", "use"]);
  });
  it("sets the agent's colour on its own root, and can be hidden on screen", () => {
    expect(frame()).toMatch(/^<div id="r1" class="wb-report" data-wb-report="calvin" style="--agent:#0E8A94">/);
    expect(frame({ hidden: true, className: "print-report" })).toMatch(/^<div id="r1" class="wb-report print-report" data-wb-report="calvin" data-wb-report-hidden="" style="--agent:#0E8A94">/);
  });
  it("prints the notes in core's one table, under the agent's label", () => {
    expect(frame()).toContain("Notes added by Calvin, a WaterBots agent");
    expect(frame()).toMatch(/class="wb-notes" data-report-section="notes"/);
  });
  it("one time stamp: the day, the month in words, the year, the time and the zone", () => {
    expect(reportStamp(new Date("2026-11-27T00:25:20Z"), "UTC")).toBe("27 Nov 2026, 00:25 UTC");
    expect(reportFooterLine("", ["v1"])).toBe("Generated — · v1");
  });
  it("its stylesheet keeps the report inside the page, in one font, and prints only the print area", () => {
    const css = read("./report.css");
    expect(css).toMatch(/\.wb-report \{\n  box-sizing: border-box;\n  width: 100%;\n  max-width: 100%;/);
    expect(css).toContain("font-family: var(--font-sans,");
    expect(css).toContain("html[data-wb-printing] body > *:not(.wb-print-root) { display: none !important; }");
    expect(css).not.toMatch(/position: absolute/);
    expect(css).not.toMatch(/visibility: hidden/);
  });
});

// ── The print part, with a small stand-in for the page ───────────────────────────────────────────────────────────

interface FakeStyle {
  map: Map<string, string>;
  readonly length: number;
  item(i: number): string;
  getPropertyValue(k: string): string;
  setProperty(k: string, v: string): void;
}
function fakeStyle(init: Record<string, string> = {}): FakeStyle {
  const map = new Map(Object.entries(init));
  return {
    map,
    get length() { return map.size; },
    item: (i) => [...map.keys()][i] ?? "",
    getPropertyValue: (k) => map.get(k) ?? "",
    setProperty: (k, v) => { map.set(k, v); },
  };
}
interface FakeElement {
  className: string;
  children: FakeElement[];
  attrs: Map<string, string>;
  outerHTML: string;
  parent: FakeElement | null;
  parentElement: FakeElement | null;
  style: FakeStyle;
  appendChild(c: FakeElement): FakeElement;
  cloneNode(deep: boolean): FakeElement;
  remove(): void;
  setAttribute(k: string, v: string): void;
  getAttribute(k: string): string | null;
  removeAttribute(k: string): void;
  hasAttribute(k: string): boolean;
  querySelector(sel: string): { textContent: string } | null;
}
function el(className = "", html = "<div></div>"): FakeElement {
  const e: FakeElement = {
    className,
    children: [],
    attrs: new Map(),
    outerHTML: html,
    parent: null,
    parentElement: null,
    style: fakeStyle(),
    appendChild(c) { c.parent = e; e.children.push(c); return c; },
    cloneNode() { return el(e.className, e.outerHTML); },
    remove() { if (e.parent) e.parent.children = e.parent.children.filter((c) => c !== e); e.parent = null; },
    setAttribute(k, v) { e.attrs.set(k, v); },
    getAttribute(k) { return e.attrs.get(k) ?? null; },
    removeAttribute(k) { e.attrs.delete(k); },
    hasAttribute(k) { return e.attrs.has(k); },
    querySelector(sel) { return sel === "h1" ? { textContent: "A title" } : null; },
  };
  return e;
}
type Listener = (e: { type: string }) => void;
interface Sheet {
  href: string | null;
  disabled: boolean;
  media: { mediaText: string };
  cssRules: Array<{ cssText: string }>;
  ownerNode: { textContent: string } | null;
}
interface PageOptions {
  opens?: boolean;
  sheets?: Sheet[];
  tokens?: Record<string, string>;
  /** The screen is narrower than 600 pixels. Left out, the page has no `matchMedia` at all. */
  small?: boolean;
}
/** A page whose `window.print()` does what `print` says. `fire` sends a page event, as the browser would. */
function page(print: (fire: (type: string) => void) => void, { opens = true, sheets = [], tokens = {}, small }: PageOptions = {}) {
  const body = el("body");
  const html = el("html");
  html.setAttribute("lang", "en");
  const listeners = new Map<string, Set<Listener>>();
  const fire = (type: string) => { for (const l of [...(listeners.get(type) ?? [])]) l({ type }); };
  const opened: string[] = [];
  const blobs: string[] = [];
  const g = globalThis as Record<string, unknown>;
  g.document = {
    body,
    documentElement: html,
    title: "Page",
    baseURI: "https://site.test/app/console",
    visibilityState: "visible",
    styleSheets: sheets,
    adoptedStyleSheets: [],
    createElement: () => el(),
    querySelectorAll: (sel: string) => (sel.includes(PRINT_ROOT_CLASS) ? body.children.filter((c) => c.className === PRINT_ROOT_CLASS) : []),
  };
  g.window = {
    addEventListener: (t: string, l: Listener) => { if (!listeners.has(t)) listeners.set(t, new Set()); listeners.get(t)!.add(l); },
    removeEventListener: (t: string, l: Listener) => listeners.get(t)?.delete(l),
    print: () => print(fire),
    open: (url: string) => { opened.push(url); return opens ? {} : null; },
    setTimeout: (f: () => void, ms: number) => setTimeout(f, ms),
    clearTimeout: (t: ReturnType<typeof setTimeout>) => clearTimeout(t),
    ...(small !== undefined ? { matchMedia: (q: string) => ({ matches: small && q === SMALL_SCREEN_QUERY, addEventListener() {}, removeEventListener() {} }) } : {}),
  };
  // The report sits in a shell that sets the tokens given here; `<html>` sets only --card.
  g.getComputedStyle = (x: FakeElement) => fakeStyle(x === html ? { "--card": "#ffffff" } : { "--card": "#ffffff", ...tokens });
  vi.spyOn(URL, "createObjectURL").mockImplementation((b) => {
    void (b as Blob).text().then((t) => blobs.push(t));
    return `blob:https://site.test/${++blobCount}`;
  });
  const revoked: string[] = [];
  vi.spyOn(URL, "revokeObjectURL").mockImplementation((u) => { revoked.push(u); });
  return { body, html, listeners, opened, blobs, fire, revoked };
}
let blobCount = 0;
const areas = (p: { body: FakeElement }) => p.body.children.filter((c) => c.className === PRINT_ROOT_CLASS).length;
/** The export's own listeners. The one `pagehide` listener that frees the tab's address when the page is left is not one. */
const listening = (p: { listeners: Map<string, Set<Listener>> }) => [...p.listeners].filter(([type]) => type !== "pagehide").reduce((n, [, s]) => n + s.size, 0);
const report = (html = "<div class=\"wb-report\"><h1>A title</h1></div>") => el("wb-report", html) as unknown as HTMLElement;
const saved = { document: globalThis.document, window: globalThis.window, getComputedStyle: globalThis.getComputedStyle };
beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  Object.assign(globalThis as Record<string, unknown>, saved);
});

describe("the print part (rule 13)", () => {
  it("prints a copy of the report from its own area under <body>, and empties it after the print", async () => {
    let seen: { area: number; printing: boolean } | null = null;
    const p = page((fire) => {
      fire("beforeprint");
      seen = { area: areas(p), printing: p.html.hasAttribute(PRINTING_ATTRIBUTE) };
      fire("afterprint");
    });
    expect(await printReport(report())).toBe("printed");
    expect(seen).toEqual({ area: 1, printing: true });
    expect(areas(p)).toBe(0);
    expect(p.html.hasAttribute(PRINTING_ATTRIBUTE)).toBe(false);
    expect(p.opened).toEqual([]);
    expect(listening(p)).toBe(0);
  });
  it("when no print window opens, waits a moment, then opens the report in its own tab and says so", async () => {
    const p = page(() => {});
    const outcome = printReport(report());
    await vi.advanceTimersByTimeAsync(PRINT_WAIT_MS - 1);
    expect(p.opened).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(1);
    expect(await outcome).toBe("in-tab");
    expect(p.opened).toHaveLength(1);
    expect(areas(p)).toBe(0);
    expect(listening(p)).toBe(0);
  });
  it("when the tab cannot open either, says that too", async () => {
    page(() => {}, { opens: false });
    const outcome = printReport(report());
    await vi.advanceTimersByTimeAsync(PRINT_WAIT_MS);
    expect(await outcome).toBe("failed");
  });

  // Point 1 of the attack on #72: a print() that does not wait for the print window.
  it("where print() returns at once and the print window opens a moment later, it prints, and opens no tab", async () => {
    let seen = -1;
    const p = page((fire) => {
      setTimeout(() => { fire("beforeprint"); seen = areas(p); }, 120);
      setTimeout(() => fire("afterprint"), 4000);
    });
    const outcome = printReport(report());
    await vi.advanceTimersByTimeAsync(PRINT_WAIT_MS + 1000);
    expect(await outcome).toBe("printed");
    expect(seen).toBe(1);
    expect(p.opened).toEqual([]);
    expect(areas(p)).toBe(1); // the print window is still open
    await vi.advanceTimersByTimeAsync(4000);
    expect(areas(p)).toBe(0);
    expect(p.html.hasAttribute(PRINTING_ATTRIBUTE)).toBe(false);
    expect(listening(p)).toBe(0);
  });

  // Point 2: "beforeprint" and never "afterprint" (a cancelled window, some browsers built into apps).
  it("where print() waits and no afterprint comes, the area still leaves the page when print() returns", async () => {
    const p = page((fire) => fire("beforeprint"));
    expect(await printReport(report())).toBe("printed");
    expect(areas(p)).toBe(0);
    expect(p.html.hasAttribute(PRINTING_ATTRIBUTE)).toBe(false);
    expect(listening(p)).toBe(0);
  });
  it("where print() returns at once and no afterprint comes, the area leaves once the person is back on the page", async () => {
    const p = page((fire) => { setTimeout(() => fire("beforeprint"), 50); });
    const outcome = printReport(report());
    await vi.advanceTimersByTimeAsync(5000);
    expect(await outcome).toBe("printed");
    expect(areas(p)).toBe(1);
    p.fire("pointerdown");
    expect(areas(p)).toBe(0);
    expect(p.html.hasAttribute(PRINTING_ATTRIBUTE)).toBe(false);
    expect(listening(p)).toBe(0);
  });
  it("a second export after a cancelled print prints the report, not a blank page", async () => {
    let at = -1;
    let print = (fire: (t: string) => void) => fire("beforeprint"); // the first: cancelled, no afterprint
    const p = page((fire) => print(fire));
    await printReport(report());
    // The second: the first print's afterprint turns up late, then this print's own window opens.
    print = (fire) => { fire("afterprint"); fire("beforeprint"); at = areas(p); fire("afterprint"); };
    expect(await printReport(report())).toBe("printed");
    expect(at).toBe(1);
    expect(areas(p)).toBe(0);
    expect(listening(p)).toBe(0);
  });
  it("a second export while the first's print window is still open ends the first, with its listeners", async () => {
    const p = page((fire) => { setTimeout(() => fire("beforeprint"), 10); });
    const first = printReport(report());
    await vi.advanceTimersByTimeAsync(20);
    expect(await first).toBe("printed");
    const second = printReport(report());
    expect(areas(p)).toBe(1);
    await vi.advanceTimersByTimeAsync(20);
    expect(await second).toBe("printed");
    p.fire("afterprint");
    expect(areas(p)).toBe(0);
    expect(listening(p)).toBe(0);
  });

  // Point 3: the tab's report looks as it does on the page.
  it("the tab reads relative addresses against the page, keeps rules a script added, and links linked sheets", async () => {
    const sheets: Sheet[] = [
      { href: "https://site.test/assets/site.css", disabled: false, media: { mediaText: "" }, cssRules: [], ownerNode: null },
      {
        href: null,
        disabled: false,
        media: { mediaText: "" },
        cssRules: [{ cssText: "@font-face { font-family: Brand; src: url(\"fonts/brand.woff2\"); }" }, { cssText: ".added-by-script { color: rgb(1, 2, 3); }" }],
        ownerNode: { textContent: "" },
      },
      { href: null, disabled: true, media: { mediaText: "" }, cssRules: [{ cssText: ".a-theme-turned-off { color: red; }" }], ownerNode: null },
    ];
    const p = page(() => {}, { sheets });
    const outcome = printReport(report());
    await vi.advanceTimersByTimeAsync(PRINT_WAIT_MS);
    expect(await outcome).toBe("in-tab");
    await vi.waitFor(() => expect(p.blobs).toHaveLength(1));
    const tab = p.blobs[0]!;
    expect(tab).toContain("<base href=\"https://site.test/app/console\">");
    expect(tab).toContain("<link rel=\"stylesheet\" href=\"https://site.test/assets/site.css\">");
    expect(tab).toContain("src: url(\"fonts/brand.woff2\")");
    expect(tab).toContain(".added-by-script { color: rgb(1, 2, 3); }");
    expect(tab).not.toContain("a-theme-turned-off");
    expect(tab).toContain("<body class=\"wb-report-tab\">");
  });

  // Point 4: what the copy would lose by sitting outside the screen.
  it("the copy carries the tokens the site sets around the screen, and leaves <html>'s own to <html>", async () => {
    let copy: FakeElement | undefined;
    const p = page((fire) => { fire("beforeprint"); copy = p.body.children[0]?.children[0]; }, { tokens: { "--fg-1": "rgb(1, 2, 3)", "--agent": "#0E8A94" } });
    await printReport(report());
    expect(copy?.style.getPropertyValue("--fg-1")).toBe("rgb(1, 2, 3)");
    expect(copy?.style.getPropertyValue("--agent")).toBe("#0E8A94");
    expect(copy?.style.getPropertyValue("--card")).toBe("");
  });

  // Point 5: nothing inside a report can clip it.
  it("the print rules and the tab undo a fixed height, a clip, a scroll box or a transform inside the report", () => {
    const css = read("./report.css");
    const undo = [
      "height: auto !important;",
      "max-height: none !important;",
      "overflow: visible !important;",
      "transform: none !important;",
      "clip-path: none !important;",
      "contain: none !important;",
    ];
    const inside = ":not(svg, svg *, img, canvas, video, picture, iframe, .sr-only, .visually-hidden)";
    const block = (selectors: string[], indent: string) =>
      `${selectors.map((s) => indent + s).join(",\n")} {\n${undo.map((d) => `${indent}  ${d}`).join("\n")}\n${indent}}`;
    expect(css).toContain(block(["html[data-wb-printing] .wb-print-root .wb-report", `html[data-wb-printing] .wb-print-root .wb-report ${inside}`], "  "));
    expect(css).toContain(block(["body.wb-report-tab .wb-report", `body.wb-report-tab .wb-report ${inside}`], ""));
  });
});

// ── The sites' walk of core 0.6.0 (27 Nov): a small or built-in screen, readable text, and no word broken ─────────

describe("a small or built-in screen opens the report in its own tab (rule 22)", () => {
  it("the site's choice wins; with none, under 600 pixels is the tab and anything wider the print window", () => {
    expect(SMALL_SCREEN_PX).toBe(600);
    expect(exportMode("tab")).toBe("tab");
    expect(exportMode("print")).toBe("print");
    expect(exportMode()).toBe("print"); // no page at all
    page(() => {});
    expect(exportMode()).toBe("print"); // a page with no media queries
    page(() => {}, { small: true });
    expect(exportMode()).toBe("tab");
    expect(exportMode("print")).toBe("print");
    page(() => {}, { small: false });
    expect(exportMode()).toBe("print");
    expect(exportMode("tab")).toBe("tab");
  });
  it("in tab mode, Export opens the report in its own tab at once, with no print window and no print area", async () => {
    let printed = 0;
    const p = page(() => { printed++; });
    expect(await printReport(report(), { mode: "tab" })).toBe("in-tab");
    expect(printed).toBe(0);
    expect(p.opened).toHaveLength(1);
    expect(areas(p)).toBe(0);
    expect(p.html.hasAttribute(PRINTING_ATTRIBUTE)).toBe(false);
    expect(listening(p)).toBe(0);
  });
  it("in tab mode, a tab that cannot open says so, and never falls back to the print window", async () => {
    let printed = 0;
    page(() => { printed++; }, { opens: false });
    expect(await printReport(report(), { mode: "tab" })).toBe("failed");
    expect(printed).toBe(0);
  });
  it("with no mode, a screen under 600 pixels gets the tab and a wider one the print window", async () => {
    let printed = 0;
    const small = page(() => { printed++; }, { small: true });
    expect(await printReport(report())).toBe("in-tab");
    expect(printed).toBe(0);
    expect(small.opened).toHaveLength(1);
    const wide = page((fire) => { printed++; fire("beforeprint"); fire("afterprint"); }, { small: false });
    expect(await printReport(report())).toBe("printed");
    expect(printed).toBe(1);
    expect(wide.opened).toHaveLength(0);
  });
  it("its words say the report opens in its own tab, and never that a print window opens", () => {
    expect(exportHint("print")).toBe(EXPORT_WORDS.hint);
    expect(exportHint("tab")).toBe(EXPORT_WORDS.hintTab);
    for (const words of [EXPORT_WORDS.hintTab, EXPORT_WORDS.openedTab]) {
      expect(words).toContain("its own tab");
      expect(words).toContain('"Save as PDF"');
      expect(words).not.toMatch(/print window/i);
    }
    expect(EXPORT_WORDS.failedTab).not.toMatch(/print window/i);
    expect(exportOutcomeLine("tab", "in-tab")).toBe(EXPORT_WORDS.openedTab);
    expect(exportOutcomeLine("tab", "failed")).toBe(EXPORT_WORDS.failedTab);
    expect(exportOutcomeLine("print", "in-tab")).toBe(EXPORT_WORDS.inTab);
    expect(exportOutcomeLine("print", "failed")).toBe(EXPORT_WORDS.failed);
    expect(exportOutcomeLine("tab", "printed")).toBeNull();
    expect(exportOutcomeLine("print", null)).toBeNull();
  });
  it("the Export control says what it will do, in the site's mode, and what happened", () => {
    const html = (props: Partial<Parameters<typeof ExportControl>[0]>) => renderToStaticMarkup(<ExportControl onExport={() => {}} outcome={null} {...props} />);
    expect(html({ mode: "tab" })).toContain('data-export-mode="tab"');
    expect(html({ mode: "tab" })).toContain(EXPORT_WORDS.hintTab.replace(/"/g, "&quot;"));
    expect(html({})).toContain('data-export-mode="print"');
    expect(html({})).toContain(EXPORT_WORDS.hint.replace(/"/g, "&quot;"));
    expect(html({ mode: "tab", outcome: "in-tab" })).toContain(EXPORT_WORDS.openedTab.replace(/"/g, "&quot;").replace(/'/g, "&#x27;"));
    expect(html({ mode: "print", outcome: "in-tab" })).toContain("No print window opened");
  });
});

describe("readable text (rule 21)", () => {
  it("the Export control's line and outcome are at least 14 pixels", () => {
    expect(LABEL_TEXT_PX).toBe(14);
    const html = renderToStaticMarkup(<ExportControl onExport={() => {}} outcome="failed" />);
    const sizes = [...html.matchAll(/font-size:(\d+(?:\.\d+)?)px/g)].map((m) => Number(m[1]));
    expect(sizes).toHaveLength(2);
    for (const size of sizes) expect(size).toBeGreaterThanOrEqual(14);
  });
  it("core's screen parts have no text under 14 pixels, and a note's box is 16", () => {
    for (const file of ["./SaveNotice.tsx", "./rangedNumber.tsx", "./report.tsx"]) {
      for (const m of read(file).matchAll(/fontSize: ?(\d+(?:\.\d+)?)/g)) expect(Number(m[1]), file).toBeGreaterThanOrEqual(14);
    }
    const notes = read("./notes.tsx");
    const editor = notes.slice(0, notes.indexOf("export function NotesOnValues"));
    for (const m of editor.matchAll(/fontSize: ?(\d+(?:\.\d+)?)/g)) expect(Number(m[1])).toBeGreaterThanOrEqual(14);
    expect(editor).toMatch(/<textarea[\s\S]*?fontSize: 16/);
  });
  it("on a screen, no report text is under 14 pixels and a paragraph is 16; a printed page keeps its sizes", () => {
    const css = read("./report.css");
    const screen = css.slice(css.indexOf("@media screen {"), css.indexOf("\n}\n", css.indexOf("@media screen {")) + 3);
    expect(screen).toContain(".wb-report, .wb-report :not(h1, h1 *, h2, h2 *, h3, h3 *, svg, svg *) { font-size: 14px !important; }");
    expect(screen).toContain(".wb-report :is(p, li, .wb-report-intro) { font-size: 16px !important; }");
    expect(screen).toContain(".wb-report { --fg-4: var(--fg-3, #5e6d77); }");
    // The printed report is unchanged.
    expect(css).toMatch(/\.wb-report \{[^}]*font-size: 11px;/);
    expect(css).toContain(".wb-report .wb-report-foot { margin-top: 14px; padding-top: 6px; border-top: 1px solid var(--line, #d9e0e3); color: var(--fg-3, #5e6d77); font-size: 9px; }");
  });
});

describe("no word is broken in the middle (the sites' walk, 27 Nov)", () => {
  it("a report breaks a word only when it is wider than its whole line, never to narrow a column", () => {
    const css = read("./report.css");
    expect(css).not.toContain("overflow-wrap: anywhere");
    expect(css).toMatch(/\.wb-report \{[^}]*overflow-wrap: break-word;\n  word-break: normal;/);
    expect(css).toContain(".wb-report th, .wb-report td { overflow-wrap: break-word !important; word-break: normal !important; }");
  });
  it("on a small screen the report's own tab keeps the width for the report", () => {
    expect(read("./report.css")).toContain("@media screen and (max-width: 599.98px) { body.wb-report-tab { padding: 16px; } }");
    expect(SMALL_SCREEN_QUERY).toBe("(max-width: 599.98px)");
  });
  it("on a screen a table's columns fit their words, and a narrow report shows each row as short lines", () => {
    const css = read("./report.css");
    const screen = css.slice(css.indexOf("@media screen {"), css.indexOf("\n}\n", css.indexOf("@media screen {")) + 3);
    expect(screen).toContain(".wb-report table { table-layout: auto !important; }");
    expect(screen).toContain(".wb-report col { width: auto !important; }");
    expect(screen).toContain(".wb-report { container-type: inline-size; }");
    expect(screen).toContain("@container (max-width: 559.98px) {");
    expect(screen).toContain(".wb-report table, .wb-report tbody, .wb-report tfoot, .wb-report tr, .wb-report th, .wb-report td { display: block; width: auto !important; }");
    expect(screen).toContain(".wb-report thead, .wb-report colgroup { display: none; }");
  });
  it("on a screen the kicker is a darker shade of the agent's colour, which passes the contrast test", () => {
    const css = read("./report.css");
    const screen = css.slice(css.indexOf("@media screen {"), css.indexOf("\n}\n", css.indexOf("@media screen {")) + 3);
    expect(screen).toContain(".wb-report .wb-report-kicker { color: color-mix(in oklab, var(--agent, var(--tide, #0e7c86)) 75%, #000000); }");
  });
  it("printed from its own tab, the report has no padding of its own, as in the print area, so it prints on the same pages", () => {
    const css = read("./report.css");
    const print = css.slice(css.indexOf("@media print {"));
    expect(print).toContain("body.wb-report-tab { max-width: none; padding: 0; }\n  body.wb-report-tab .wb-report { padding: 0; }");
  });
});

// ── The attack on #76 (28 Nov) ───────────────────────────────────────────────────────────────────────────────────

/** A small stand-in for a table: a header row of names, then body rows of values. */
function fakeTable(head: Array<string | [string, number]> | null, body: string[][]) {
  const cell = (text: string, colSpan = 1) => {
    const attrs = new Map<string, string>();
    return { colSpan, textContent: text, attrs, setAttribute: (k: string, v: string) => { attrs.set(k, v); }, removeAttribute: (k: string) => { attrs.delete(k); } };
  };
  const headRow = head === null ? null : { cells: head.map((h) => (typeof h === "string" ? cell(h) : cell(h[0], h[1]))) };
  const bodyRows = body.map((r) => ({ cells: r.map((t) => cell(t)) }));
  return { tHead: headRow === null ? null : { rows: [headRow] }, rows: [...(headRow ? [headRow] : []), ...bodyRows], headRow, bodyRows };
}
const labels = (rows: Array<{ cells: Array<{ attrs: Map<string, string> }> }>) => rows.map((r) => r.cells.map((c) => c.attrs.get(CELL_LABEL) ?? null));

describe("a narrow report's tables keep their column names (the attack on #76, point 1)", () => {
  it("each body cell gets its column's name, from the header row", () => {
    const t = fakeTable(["Value", "Amount", "Source"], [["People served", "1,200", "entered"], ["Days a year", "347", "assumed"]]);
    expect(labelTable(t)).toBe(6);
    expect(labels(t.bodyRows)).toEqual([["Value", "Amount", "Source"], ["Value", "Amount", "Source"]]);
    expect(labels([t.headRow!])).toEqual([[null, null, null]]);
  });
  it("a header cell that spans columns names each of them, and an empty header names none", () => {
    const t = fakeTable([["Parameter", 2], "", "Unit"], [["SE", "kJ", "3.1", "kJ/L"]]);
    labelTable(t);
    expect(labels(t.bodyRows)).toEqual([["Parameter", "Parameter", null, "Unit"]]);
  });
  it("a table with no header is left as it is", () => {
    const t = fakeTable(null, [["Project", "Invented"]]);
    expect(labelTable(t)).toBe(0);
    expect(labels(t.bodyRows)).toEqual([[null, null]]);
  });
  it("a column that changes its name changes its label on the next draw", () => {
    const t = fakeTable(["Value", "Note"], [["Days", "A note"]]);
    labelTable(t);
    t.headRow!.cells[1]!.textContent = "Amount";
    labelTable(t);
    expect(labels(t.bodyRows)).toEqual([["Value", "Amount"]]);
  });
  it("the frame writes them on every draw, the copy that prints carries them, and the narrow layout shows them", () => {
    expect(labelReportTables(null)).toBe(0);
    expect(labelReportTables({ querySelectorAll: () => [fakeTable(["Value"], [["x"]])] })).toBe(1);
    const frame = read("./report.tsx");
    expect(frame).toMatch(/useLayoutEffect\(\(\) => \{\n {4}labelReportTables\(root\.current\);\n {2}\}\);/);
    expect(frame).toContain("ref={root}");
    expect(read("./print.ts")).toContain("  labelReportTables(copy);\n  return copy;");
    const css = read("./report.css");
    const narrow = css.slice(css.indexOf("@container (max-width: 559.98px) {"));
    expect(narrow).toContain(".wb-report :is(td, th)[data-label]::before { content: attr(data-label); display: block;");
  });
});

describe("the report's own tab keeps its address while it is needed (the attack on #76, point 2)", () => {
  it("a tab opened in the background and looked at after 90 seconds still finds the report: no timer frees its address", async () => {
    const p = page(() => {});
    expect(await printReport(report(), { mode: "tab" })).toBe("in-tab");
    const url = p.opened[0]!;
    await vi.advanceTimersByTimeAsync(90_000);
    expect(p.revoked).not.toContain(url);
  });
  it("the address is freed at the next export, or when the person leaves the page", async () => {
    const p = page(() => {});
    await printReport(report(), { mode: "tab" });
    const first = p.opened[0]!;
    await printReport(report(), { mode: "tab" });
    const second = p.opened[1]!;
    expect(p.revoked).toContain(first);
    expect(p.revoked).not.toContain(second);
    p.fire("pagehide");
    expect(p.revoked).toContain(second);
  });
  it("a tab that could not open frees its address at once", async () => {
    const p = page(() => {}, { opens: false });
    expect(await printReport(report(), { mode: "tab" })).toBe("failed");
    expect(p.revoked).toHaveLength(1);
  });
});

describe("the first line beside Export already matches the mode (the attack on #76, point 3)", () => {
  it("in the browser the very first draw reads the width; a page drawn on the server says print, and React redraws it", () => {
    expect(exportModeStore.getServerSnapshot()).toBe("print");
    page(() => {}, { small: true });
    expect(exportModeStore.getSnapshot()).toBe("tab");
    page(() => {}, { small: false });
    expect(exportModeStore.getSnapshot()).toBe("print");
    expect(read("./report.tsx")).toContain("useSyncExternalStore(exportModeStore.subscribe, exportModeStore.getSnapshot, exportModeStore.getServerSnapshot)");
  });
  it("it follows the width as the window is resized", () => {
    const changes: string[] = [];
    (globalThis as Record<string, unknown>).window = { matchMedia: () => ({ matches: false, addEventListener: (t: string) => changes.push(`+${t}`), removeEventListener: (t: string) => changes.push(`-${t}`) }) };
    const stop = exportModeStore.subscribe(() => {});
    stop();
    expect(changes).toEqual(["+change", "-change"]);
  });
});

// The free site's walk of core 0.6.1 (28 Nov).
describe("the free site's walk of core 0.6.1", () => {
  it("a report that opened in its own tab is said in the success colour; only a failure is in the warning colour", () => {
    const html = (outcome: "in-tab" | "failed", mode: "tab" | "print") => renderToStaticMarkup(<ExportControl onExport={() => {}} outcome={outcome} mode={mode} />);
    for (const mode of ["tab", "print"] as const) {
      expect(html("in-tab", mode)).toMatch(/data-export-outcome="in-tab" style="[^"]*color:var\(--approved-text, #1d6b49\)/);
      expect(html("failed", mode)).toMatch(/data-export-outcome="failed" style="[^"]*color:var\(--warn-text, #8a3b23\)/);
    }
  });
  it("in print, the closing sections and the footer stay together, so a page never holds only their end", () => {
    const print = read("./report.css").slice(read("./report.css").indexOf("@media print {"));
    expect(print).toContain(".wb-report .wb-report-closing { break-inside: avoid; }");
    expect(print).toContain(".wb-report .wb-report-foot { break-before: avoid; break-inside: avoid; }");
  });
});
