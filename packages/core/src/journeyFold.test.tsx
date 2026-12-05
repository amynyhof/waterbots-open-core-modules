// The rail's folds: a phase starts folded unless it is the current one, which opens itself; the person's own opening and closing stand through every redraw.
// This draws the rail into a small fake DOM (below) and redraws it, so the test sees what React really writes. Made-up data only.
import { flushSync } from "react-dom";
import { beforeAll, describe, expect, it } from "vitest";
import { JourneyRail } from "./JourneyRail";
import { gatherBrings, type AgentBrings } from "./journey";
import { emptyRecord } from "./record";

/**
 * A small fake DOM, enough for React to draw and redraw into: no new dependency. It records every write React makes to a
 * node's attributes, so a test can see whether a redraw touched a fold the person had opened or shut.
 */
class FakeNode {
  nodeType = 1;
  childNodes: FakeNode[] = [];
  parentNode: FakeNode | null = null;
  attrs = new Map<string, string>();
  writes: string[] = [];
  style: Record<string, string> = {};
  listeners = new Map<string, unknown[]>();
  textContent_ = "";
  constructor(public nodeName: string, public ownerDocument: unknown) {}
  get firstChild(): FakeNode | null { return this.childNodes[0] ?? null; }
  get lastChild(): FakeNode | null { return this.childNodes.at(-1) ?? null; }
  get nextSibling(): FakeNode | null { const i = this.parentNode?.childNodes.indexOf(this) ?? -1; return i < 0 ? null : this.parentNode!.childNodes[i + 1] ?? null; }
  /** A fold's own `open` property reflects its attribute, as a browser does. It is the page's write, not React's, so it is not counted in `writes`. */
  get open() { return this.attrs.has("open"); }
  set open(v: boolean) { if (v) this.attrs.set("open", ""); else this.attrs.delete("open"); }
  get tagName() { return this.nodeName.toUpperCase(); }
  get namespaceURI() { return "http://www.w3.org/1999/xhtml"; }
  set textContent(v: string) { this.childNodes = []; if (v !== "") { const t = new FakeText(v, this.ownerDocument); t.parentNode = this; this.childNodes.push(t); } }
  get textContent() { return this.childNodes.map((c) => c.textContent).join(""); }
  appendChild(c: FakeNode) { c.parentNode?.removeChild(c); c.parentNode = this; this.childNodes.push(c); return c; }
  insertBefore(c: FakeNode, ref: FakeNode | null) { c.parentNode?.removeChild(c); c.parentNode = this; const i = ref === null ? this.childNodes.length : this.childNodes.indexOf(ref); this.childNodes.splice(i, 0, c); return c; }
  removeChild(c: FakeNode) { const i = this.childNodes.indexOf(c); if (i >= 0) this.childNodes.splice(i, 1); c.parentNode = null; return c; }
  setAttribute(k: string, v: string) { this.attrs.set(k, String(v)); this.writes.push(`set ${k}`); }
  removeAttribute(k: string) { this.attrs.delete(k); this.writes.push(`remove ${k}`); }
  hasAttribute(k: string) { return this.attrs.has(k); }
  getAttribute(k: string) { return this.attrs.get(k) ?? null; }
  addEventListener(t: string, f: unknown) { this.listeners.set(t, [...(this.listeners.get(t) ?? []), f]); }
  removeEventListener() {}
  contains(n: FakeNode | null): boolean { return n === this || this.childNodes.some((c) => c.contains(n)); }
  find(pred: (n: FakeNode) => boolean): FakeNode[] { return [...(pred(this) ? [this] : []), ...this.childNodes.flatMap((c) => c.find(pred))]; }
}
class FakeText extends FakeNode {
  constructor(public data: string, doc: unknown) { super("#text", doc); this.nodeType = 3; this.textContent_ = data; }
  override get textContent() { return this.data; }
  override set textContent(v: string) { this.data = v; }
  get nodeValue() { return this.data; }
  set nodeValue(v: string) { this.data = v; }
}
function makeDom() {
  const doc: Record<string, unknown> = {};
  doc["createElement"] = (t: string) => new FakeNode(t, doc);
  doc["createElementNS"] = (_ns: string, t: string) => new FakeNode(t, doc);
  doc["createTextNode"] = (v: string) => new FakeText(v, doc);
  doc["createComment"] = (v: string) => { const n = new FakeText(v, doc); n.nodeType = 8; return n; };
  doc["addEventListener"] = () => {};
  doc["removeEventListener"] = () => {};
  doc["nodeType"] = 9;
  doc["activeElement"] = null;
  doc["defaultView"] = null;
  doc["documentElement"] = new FakeNode("html", doc);
  const container = new FakeNode("div", doc);
  doc["body"] = container;
  return { doc, container };
}


const list: AgentBrings[] = [
  { agent: "phoebe", brings: [{ id: "made-up-check", name: "A made-up check", kind: "tool", phase: "eligibility" }] },
  { agent: "bridget", brings: [{ id: "made-up-activity", name: "A made-up activity", kind: "activity", phase: "partners" }] },
];
const brings = gatherBrings(Object.fromEntries(list.map((d) => [d.agent, d])) as Record<AgentBrings["agent"], AgentBrings>);
const PHASES_IN_ORDER = ["eligibility", "partners", "quantify", "plan", "monitor", "communicate"] as const;

type Current = Parameters<typeof JourneyRail>[0]["current"];
let shared: ReturnType<typeof makeDom>;

beforeAll(() => {
  shared = makeDom();
  Object.assign(globalThis, { window: globalThis, document: shared.doc, HTMLIFrameElement: class {} });
});

/** A rail drawn into its own fake page. `draw` draws it again, as a site does on every keystroke, tab or item. */
async function rail() {
  const React = await import("react");
  const { createRoot } = await import("react-dom/client");
  const container = new FakeNode("div", shared.doc);
  const root = createRoot(container as never);
  const draw = (current: Current, openItem?: string) =>
    flushSync(() =>
      root.render(
        React.createElement(JourneyRail, {
          record: emptyRecord(), current, openItem, options: { brings }, projectName: "A made-up project",
          onHome: () => {}, onRecord: () => {}, onOpen: () => {},
        }),
      ),
    );
  const fold = (phase: string): FakeNode => container.find((n) => n.nodeName === "details" && n.getAttribute("data-phase") === phase)[0]!;
  return {
    draw,
    isOpen: (phase: string) => fold(phase).hasAttribute("open"),
    /** What the browser does when a person clicks a phase's summary: it sets or clears the fold's own `open`, not React. */
    person: (phase: string, open: boolean) => (open ? fold(phase).attrs.set("open", "") : fold(phase).attrs.delete("open")),
    openWrites: () => container.find((n) => n.nodeName === "details").flatMap((n) => n.writes.filter((w) => w.endsWith(" open"))),
    forget: () => container.find(() => true).forEach((n) => (n.writes = [])),
  };
}

describe("phases start folded except the one the person is in, and the person's own opening and closing stand (the maintainer, 5 Dec)", () => {
  // Any phase can be opened to look. The one the person is in opens itself.
  const starts: [string, Current, string | undefined, boolean[]][] = [
    ["no phase current yet", null, undefined, [false, false, false, false, false, false]],
    ["the first phase current", "eligibility", undefined, [true, false, false, false, false, false]],
    ["a middle phase current", "quantify", undefined, [false, false, true, false, false, false]],
    ["the last phase current", "communicate", undefined, [false, false, false, false, false, true]],
    ["an item open in another phase", "eligibility", "made-up-activity", [true, false, false, false, false, false]],
  ];
  it.each(starts)("on first draw, with %s, only the current phase is open", async (_name, current, openItem, expected) => {
    const r = await rail();
    r.draw(current, openItem);
    expect(PHASES_IN_ORDER.map(r.isOpen)).toEqual(expected);
  });
  it("a rail first drawn before its phase is known opens that phase when it arrives, and no other", async () => {
    const r = await rail();
    r.draw(null);
    r.draw("quantify");
    expect(PHASES_IN_ORDER.map(r.isOpen)).toEqual([false, false, true, false, false, false]);
  });
  it("when the current phase moves on, the new one opens itself and no phase the person opened or shut is touched", async () => {
    const r = await rail();
    r.draw("eligibility");
    r.person("plan", true);
    r.draw("partners");
    expect(PHASES_IN_ORDER.map(r.isOpen)).toEqual([true, true, false, true, false, false]);
    r.person("partners", false);
    r.draw("partners");
    r.draw("partners", "made-up-activity");
    expect(r.isOpen("partners")).toBe(false);
  });
  it("a phase the person opens or shuts stays as they left it through every redraw (typing, opening an item), and shutting one shuts no other", async () => {
    const r = await rail();
    r.draw("eligibility");
    r.person("quantify", true);
    r.person("eligibility", false);
    r.forget();
    for (const [current, item] of [["eligibility", undefined], ["eligibility", "made-up-check"], ["eligibility", "made-up-activity"]] as const) {
      r.draw(current, item);
      expect(PHASES_IN_ORDER.map(r.isOpen), `after drawing ${current} with ${String(item)}`).toEqual([false, false, true, false, false, false]);
    }
    expect(r.openWrites()).toEqual([]);
  });
  it("a person who folds the current phase keeps it folded through every redraw, until another phase becomes current and then this one again", async () => {
    const r = await rail();
    r.draw("eligibility");
    r.person("eligibility", false);
    r.draw("eligibility");
    r.draw("eligibility", "made-up-check");
    r.draw("eligibility");
    expect(r.isOpen("eligibility")).toBe(false);
    r.draw("partners");
    expect(r.isOpen("partners")).toBe(true);
    expect(r.isOpen("eligibility")).toBe(false);
    r.draw("eligibility");
    expect(r.isOpen("eligibility")).toBe(true);
  });
  it("React writes nothing to a fold's open attribute after the first draw", async () => {
    const r = await rail();
    r.draw("eligibility");
    r.forget();
    r.draw("partners");
    r.draw(null);
    expect(r.openWrites()).toEqual([]);
  });
});
