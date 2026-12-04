// The rail's folds are the person's: a phase they open stays open, and one they close stays closed, through every redraw.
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

type Current = Parameters<typeof JourneyRail>[0]["current"];
let dom: ReturnType<typeof makeDom>;
let draw: (current: Current, openItem?: string) => void;

beforeAll(async () => {
  dom = makeDom();
  Object.assign(globalThis, { window: globalThis, document: dom.doc, HTMLIFrameElement: class {} });
  const React = await import("react");
  const { createRoot } = await import("react-dom/client");
  const root = createRoot(dom.container as never);
  draw = (current, openItem) =>
    flushSync(() =>
      root.render(
        React.createElement(JourneyRail, {
          record: emptyRecord(), current, openItem, options: { brings }, projectName: "A made-up project",
          onHome: () => {}, onRecord: () => {}, onOpen: () => {},
        }),
      ),
    );
});

const fold = (phase: string): FakeNode => dom.container.find((n) => n.nodeName === "details" && n.getAttribute("data-phase") === phase)[0]!;
const isOpen = (phase: string) => fold(phase).hasAttribute("open");
/** What the browser does when a person clicks a phase's summary: it sets or clears the fold's own `open`, not React. */
const person = (phase: string, open: boolean) => (open ? fold(phase).attrs.set("open", "") : fold(phase).attrs.delete("open"));
const openWrites = () => dom.container.find((n) => n.nodeName === "details").flatMap((n) => n.writes.filter((w) => w.endsWith(" open")));
const forget = () => dom.container.find(() => true).forEach((n) => (n.writes = []));

describe("a phase the person opens or closes stays as they left it", () => {
  it("starts with the current phase open and the rest shut, and the phase holding the open item open too", () => {
    draw("eligibility", "made-up-activity");
    expect(["eligibility", "partners", "quantify", "plan", "monitor", "communicate"].map(isOpen)).toEqual([true, true, false, false, false, false]);
  });
  it("a later phase the person opens is still open after the rail is drawn again (typing, opening an item)", () => {
    draw("eligibility");
    expect(isOpen("quantify")).toBe(false);
    person("quantify", true);
    forget();
    for (const item of [undefined, "made-up-check", "made-up-activity", undefined]) {
      draw("eligibility", item);
      expect(isOpen("quantify"), `after drawing with ${String(item)}`).toBe(true);
    }
    expect(openWrites()).toEqual([]);
  });
  it("the current phase the person closes stays closed through the same redraws", () => {
    draw("eligibility");
    person("eligibility", false);
    forget();
    for (const item of [undefined, "made-up-check", "made-up-activity", undefined]) {
      draw("eligibility", item);
      expect(isOpen("eligibility"), `after drawing with ${String(item)}`).toBe(false);
    }
    expect(openWrites()).toEqual([]);
  });
  it("when the current phase moves, no fold is forced either way: the person's own stand", () => {
    draw("eligibility");
    person("partners", true);
    person("eligibility", false);
    forget();
    draw("partners");
    expect([isOpen("eligibility"), isOpen("partners")]).toEqual([false, true]);
    expect(openWrites()).toEqual([]);
  });
});
