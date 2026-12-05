// Two instance problems, held with a real React drawing into a small fake DOM: an open pop-up follows its own cited item, and a thumb
// belongs to its own answer and sends its pick once. Made-up turns, made-up sources.
import { flushSync } from "react-dom";
import { beforeAll, describe, expect, it } from "vitest";
import type { AgentHost, Turn } from "./heroChat/evidence";
import { citationKey, openedItem, turnKeys, type Evidence } from "./heroChat/evidence";
import { DOUBLE_CLICK_MS, clickThumb, type ThumbState } from "./heroChat/Feedback";
import type { FeedbackPick } from "./heroChat/hostSlots";
import { FEEDBACK_WORDS } from "./consoleWords";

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
  style: Record<string, unknown> = { setProperty() {}, removeProperty() {} };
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



const host: AgentHost = { name: "Made-up lead", role: "A made-up role", portrait: "made-up-face.png", colourToken: "--bot-made-up", composerPlaceholder: "A made-up hint", thinkingLine: "Made-up lead is thinking…" };

const source = (n: number): Evidence => ({
  id: "made-up-1",
  label: `Made-up source ${n}`,
  citation: { document: `Made-up document ${n}`, version: "v1", section: `Section ${n}`, page: `p. ${n}`, href: "https://example.org/made-up", full: "made up" },
  plainEnglish: `Plain words for source ${n}.`,
  passage: `Passage of source ${n}.`,
});
const agent = (text: string, evidence: Evidence[] = [], id?: string): Turn => ({ role: "agent", text, evidence, ...(id === undefined ? {} : { id }) });

let shared: ReturnType<typeof makeDom>;
beforeAll(() => {
  shared = makeDom();
  Object.assign(globalThis, { window: globalThis, document: shared.doc, HTMLIFrameElement: class {} });
});

/** A thread drawn into its own fake page, with a way to click what React drew. */
async function thread() {
  const React = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { default: Transcript } = await import("./heroChat/Transcript");
  const { HostSlotsContext } = await import("./heroChat/hostSlots");
  const heard: { turn: string; pick: FeedbackPick }[] = [];
  const container = new FakeNode("div", shared.doc);
  const root = createRoot(container as never);
  const draw = (turns: Turn[]) =>
    flushSync(() =>
      root.render(
        React.createElement(
          HostSlotsContext.Provider,
          { value: { onFeedback: (turn, _where, pick) => void heard.push({ turn: turn.text, pick }) } },
          React.createElement(Transcript, { host, turns, pending: false, error: null }),
        ),
      ),
    );
  const click = (node: FakeNode) => {
    const event = { type: "click", target: node, currentTarget: container, bubbles: true, cancelable: true, defaultPrevented: false, timeStamp: Date.now(), detail: 1, button: 0, preventDefault() {}, stopPropagation() {}, isTrusted: true };
    flushSync(() => { for (const fn of container.listeners.get("click") ?? []) (fn as (e: unknown) => void)(event); });
  };
  const all = (pred: (n: FakeNode) => boolean) => container.find(pred);
  const refs = () => all((n) => n.getAttribute("class") === "wb-cite-ref");
  const popup = () => all((n) => n.nodeName === "dialog")[0];
  const thumbs = (label: string) => all((n) => n.getAttribute("class") === "wb-feedback-thumb" && n.getAttribute("aria-label") === label);
  return { draw, click, refs, popup, thumbs, heard, all };
}

describe("an open pop-up belongs to its own cited item", () => {
  it("follows the evidence when the parent replaces it with the same source and new words, and shows nothing of another source", async () => {
    const t = await thread();
    t.draw([agent("An answer [[made-up-1]].", [source(1)], "a")]);
    t.click(t.refs()[0]!);
    expect(t.popup()?.textContent).toContain("Passage of source 1.");
    // The host fills the passage in later, handing back the same source in a new object: the open pop-up shows it.
    t.draw([agent("An answer [[made-up-1]].", [{ ...source(1), passage: "A passage the host fetched later." }], "a")]);
    expect(t.popup()?.textContent).toContain("A passage the host fetched later.");
    // The evidence is replaced by a different source that kept the same id: the pop-up closes and does not show its words.
    t.draw([agent("An answer [[made-up-1]].", [source(2)], "a")]);
    expect(t.popup()).toBeUndefined();
    expect(t.all((n) => n.textContent.includes("Passage of source 2."))).toEqual([]);
    // It stays closed: the old open state was cleared, so the other source's pop-up does not open by itself.
    t.draw([agent("An answer [[made-up-1]].", [source(2)], "a")]);
    expect(t.popup()).toBeUndefined();
  });
  it("closes when the item it points at is gone", async () => {
    const t = await thread();
    t.draw([agent("An answer [[made-up-1]].", [source(1)], "a")]);
    t.click(t.refs()[0]!);
    expect(t.popup()).toBeDefined();
    t.draw([agent("An answer.", [], "a")]);
    expect(t.popup()).toBeUndefined();
  });
  it("is tied to its turn: another turn's pop-up never opens when turns move", async () => {
    const t = await thread();
    const a = agent("First answer [[made-up-1]].", [source(1)], "a");
    const b = agent("Second answer [[made-up-1]].", [source(2)], "b");
    t.draw([a, b]);
    t.click(t.refs()[1]!);
    expect(t.popup()?.textContent).toContain("Passage of source 2.");
    // A turn is inserted before them: the open pop-up stays on the second answer's source.
    t.draw([agent("A new turn.", [], "c"), a, b]);
    expect(t.popup()?.textContent).toContain("Passage of source 2.");
    expect(t.all((n) => n.nodeName === "dialog")).toHaveLength(1);
  });
});

describe("a thumb belongs to its own answer, and one pick is sent once", () => {
  it("stays on its answer when a turn is inserted, removed or reordered", async () => {
    const t = await thread();
    const a = agent("Answer A.", [], "a");
    const b = agent("Answer B.", [], "b");
    t.draw([a, b]);
    t.click(t.thumbs(FEEDBACK_WORDS.up)[1]!);
    const pressed = () => t.thumbs(FEEDBACK_WORDS.up).map((n) => n.getAttribute("aria-pressed"));
    expect(pressed()).toEqual(["false", "true"]);
    t.draw([agent("A new answer.", [], "c"), a, b]);
    expect(pressed()).toEqual(["false", "false", "true"]);
    t.draw([b, agent("A new answer.", [], "c"), a]);
    expect(pressed()).toEqual(["true", "false", "false"]);
    t.draw([a, b]);
    expect(pressed()).toEqual(["false", "true"]);
    t.draw([a]);
    expect(pressed()).toEqual(["false"]);
    expect(t.heard).toEqual([{ turn: "Answer B.", pick: "up" }]);
  });
  it("sends a pick once on a double click, and a later click takes it back", async () => {
    const t = await thread();
    t.draw([agent("Answer A.", [], "a")]);
    const up = t.thumbs(FEEDBACK_WORDS.up)[0]!;
    t.click(up);
    t.click(up);
    expect(t.heard).toEqual([{ turn: "Answer A.", pick: "up" }]);
    expect(up.getAttribute("aria-pressed")).toBe("true");
  });
});

describe("the rules behind them", () => {
  it("a click on a thumb picks it, the same thumb again after the double-click window takes it back, and the other thumb moves the pick", () => {
    const none: ThumbState = { pick: null, last: null, at: 0 };
    const one = clickThumb(none, "up", 1000);
    expect(one).toMatchObject({ send: true, state: { pick: "up" } });
    expect(clickThumb(one.state, "up", 1000 + DOUBLE_CLICK_MS - 1).send).toBe(false);
    const back = clickThumb(one.state, "up", 1000 + DOUBLE_CLICK_MS);
    expect(back).toMatchObject({ send: true, state: { pick: null } });
    expect(clickThumb(one.state, "down", 1100)).toMatchObject({ send: true, state: { pick: "down" } });
  });
  it("turn keys are the turn's own id, else its words and its place among turns with the same words, never its place in the list", () => {
    const a = agent("Same words.");
    const b = agent("Same words.");
    const c = agent("Other words.");
    expect(turnKeys([a, b, c])).toEqual(["agent:Same words.#0", "agent:Same words.#1", "agent:Other words.#0"]);
    expect(turnKeys([c, a, b])).toEqual(["agent:Other words.#0", "agent:Same words.#0", "agent:Same words.#1"]);
    expect(turnKeys([agent("x", [], "k1"), agent("x", [], "k2")])).toEqual(["id:k1", "id:k2"]);
    expect(new Set(turnKeys([agent("1"), agent("2"), agent("3")])).size).toBe(3);
  });
  it("a cited item's key tells one source from another that shares its id, and ignores the words the host fills in", () => {
    expect(citationKey(source(1))).toBe(citationKey({ ...source(1), passage: "later", plainEnglish: "later" }));
    expect(citationKey(source(1))).not.toBe(citationKey(source(2)));
    expect(openedItem([source(2)], citationKey(source(1)))).toBeUndefined();
    expect(openedItem([source(1)], null)).toBeUndefined();
  });
});
