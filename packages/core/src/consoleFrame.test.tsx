// The console's shared frame: the width rule, top bar, agent head and panel, center, hero chat and dispatches (the new look of 3 and 4 Dec).
// Every name, sentence and project here is made up.
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AGENT_COLOURS, KEEPER_COLOUR, agentTint } from "./agentColours";
import { AgentHead, AgentPanel, AgentTile, CenterFrame, ConsoleShell, Dispatch, DispatchList, HeroChat, KEEPER_LOOK, TOP_BAR_KINDS, TopBar, agentLook, dedupeDispatches, type AgentPanelProps, type DispatchItem, type HeroChatProps } from "./ConsoleFrame";
import { BETA_NOTE, CITATION_WORDS, FEEDBACK_WORDS, FRAME_WORDS, KEEP_CHATTING } from "./consoleWords";
import type { AgentHost, Conversation } from "./ConsoleFrame";
import CitationPopup, { citationPlace } from "./heroChat/CitationPopup";
import { layoutAnswer, type Evidence } from "./heroChat/evidence";
import { AGENTS } from "./record";
import { LOOK, centerPx, rightRailPx, rightRailWidth } from "./look";

const noop = () => {};

/** The contrast ratio of two six-digit hex colours, as the normal contrast test reads it. */
function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

describe("the look's numbers (rules 1, 3 and 6)", () => {
  it("are the maintainer's: a 56 px bar, a 248 px left rail (the standard, 30 Dec), a right rail of 380 px and up (see the width rule), 12 px corners, 11 px labels", () => {
    expect(LOOK).toMatchObject({ barHeight: 56, leftRail: 248, rightRailMin: 380, rightRailMax: 420, measure: 880, cardRadius: 12, labelPx: 11, titlePx: 24, titleWeight: 600 });
    expect(LOOK.colours).toMatchObject({ blue: "#2B5BFF", navy: "#0F1B3D", underline: "#9DB6FF", rail: "#FBFBFE", page: "#F3F6FC", desk: "#EEF0F5", documentInk: "#1F2E6B" });
  });
  it("the quiet and pale inks pass the contrast test on the rail", () => {
    expect(contrast(LOOK.colours.quiet, LOOK.colours.rail)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(LOOK.colours.pale, LOOK.colours.rail)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(LOOK.colours.blue, LOOK.colours.rail)).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#FFFFFF", LOOK.colours.blue)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("the top bar, in three kinds (rule 1)", () => {
  it("is 56 px tall in every kind, with the word mark", () => {
    for (const kind of TOP_BAR_KINDS) {
      const html = renderToStaticMarkup(<TopBar kind={kind} />);
      expect(html).toContain(`data-top-bar="${kind}"`);
      expect(html).toContain("height:var(--wb-bar-height, 56px)");
      expect(html).toContain("WaterBots");
    }
  });
  it("public is white and marks the open link; the site's links and buttons are its own", () => {
    const html = renderToStaticMarkup(
      <TopBar kind="public" nav={[{ id: "a", label: "A made-up page", href: "/a" }, { id: "b", label: "Another made-up page", href: "/b" }]} open="b" right={<button type="button">Made-up button</button>} />,
    );
    expect(html).toContain("background:#FFFFFF");
    expect(html).toContain('href="/a"');
    expect(html).toContain("Made-up button");
    expect(html).not.toContain("Free screening");
  });
  it("free is white, with the label in blue, the site's links, Sign in and a blue Save and sign up (the console target of 12 Dec, change 1)", () => {
    const html = renderToStaticMarkup(<TopBar kind="free" nav={[{ id: "a", label: "A made-up page", href: "/a" }]} signIn={{ href: "/in" }} save={{ onClick: noop }} onRecord />);
    expect(html).toContain("background:#FFFFFF");
    expect(html).toMatch(/data-free-label=""[^>]*color:var\(--wb-blue/);
    expect(html).toContain(FRAME_WORDS.freeScreening);
    expect(html).toContain('href="/a"');
    expect(html).toContain(FRAME_WORDS.signIn);
    expect(html).toMatch(/data-save-and-sign-up=""[^>]*>Save and sign up</);
  });
  it("signed in is navy; inside a project it holds the six tabs with one open, at Home it holds none", () => {
    const inside = renderToStaticMarkup(<TopBar kind="signed-in" logo={<i data-made-up-logo="" />} tabs={{ open: "library", onTab: noop }} />);
    expect(inside).toContain("background:#0F1B3D");
    expect((inside.match(/data-tab="/g) ?? []).length).toBe(6);
    expect(inside).toMatch(/data-tab="library"[^>]*data-open=""/);
    expect(inside).toContain("border-bottom:3px solid #9DB6FF");
    expect(inside).toContain("data-made-up-logo");
    const home = renderToStaticMarkup(<TopBar kind="signed-in" />);
    expect(home).not.toContain("data-tab=");
  });
  it("holds no project name (rule 2): it takes none", () => {
    expect(renderToStaticMarkup(<TopBar kind="signed-in" tabs={{ open: null, onTab: noop }} />)).not.toMatch(/data-name|data-project-name/);
  });
});

describe("agent colours and the agent head (rule 5)", () => {
  it("each of core's five agents has one colour, and the team lead, eligibility and partners agents are Tide, Anemone and Surf (rule 10)", () => {
    expect(AGENT_COLOURS.wellington).toMatchObject({ name: "Tide", hex: "#2B5BFF" });
    expect(AGENT_COLOURS.phoebe).toMatchObject({ name: "Anemone" });
    expect(AGENT_COLOURS.bridget).toMatchObject({ name: "Surf" });
    for (const a of AGENTS) expect(AGENT_COLOURS[a]).not.toBeNull();
    expect(new Set(AGENTS.map((a) => AGENT_COLOURS[a]!.hex)).size).toBe(AGENTS.length);
  });
  it("the Library's keeper is plum, #5848A8, the registrar and librarian, and ships no chat", () => {
    expect(KEEPER_COLOUR).toMatchObject({ name: "Plum", hex: "#5848A8" });
    expect(contrast(KEEPER_COLOUR.hex, "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
    expect(KEEPER_LOOK).toEqual({ name: "Reggie", role: "Registrar and librarian", colour: "#5848A8" });
    const html = renderToStaticMarkup(<AgentHead look={KEEPER_LOOK} />);
    expect(html).toContain("border-top:3px solid #5848A8");
    expect(html).toContain("Registrar and librarian");
    expect(html).not.toMatch(/<input|<textarea/);
  });
  it("fills an agent's name and role from the crew list and its colour from the brand", () => {
    expect(agentLook("wellington")).toEqual({ name: "Wellington", role: "Team Lead", colour: "#2B5BFF" });
  });
  it("the head is one slim row: tile, name, role, About; with a 3 px line of the agent's colour along the top", () => {
    const html = renderToStaticMarkup(<AgentHead agent="phoebe" onAbout={noop} picture={<i data-made-up-face="" />} />);
    expect(html).toContain(`border-top:3px solid ${AGENT_COLOURS.phoebe!.hex}`);
    expect(html.indexOf("data-agent-tile")).toBeLessThan(html.indexOf("Phoebe"));
    expect(html.indexOf("Phoebe")).toBeLessThan(html.indexOf(FRAME_WORDS.about));
    expect(html).toContain("data-made-up-face");
    expect(renderToStaticMarkup(<AgentHead agent="phoebe" />)).not.toContain(FRAME_WORDS.about);
  });
  it("another agent is drawn from the name, role and colour the site passes", () => {
    const html = renderToStaticMarkup(<AgentHead look={{ name: "Made-up keeper", role: "A made-up role", colour: "#123456" }} />);
    expect(html).toContain("border-top:3px solid #123456");
    expect(html).toContain("Made-up keeper");
  });
  it("the tile is a soft tint of the agent's colour", () => {
    expect(agentTint("#A04E7E")).toBe("color-mix(in oklab, #A04E7E 12%, #ffffff)");
    expect(renderToStaticMarkup(<AgentTile colour="#A04E7E" />)).toContain("color-mix(in oklab, #A04E7E 12%, #ffffff)");
  });
});

describe("the center's frame (rule 3)", () => {
  it("is a page title, one quiet line, then one white card with a title row and one action", () => {
    const html = renderToStaticMarkup(<CenterFrame title="A made-up page" line="A made-up line." cardTitle="A made-up card" action={<button type="button">Made-up action</button>}>body</CenterFrame>);
    expect(html.indexOf("A made-up page")).toBeLessThan(html.indexOf("A made-up line."));
    expect(html.indexOf("A made-up line.")).toBeLessThan(html.indexOf("A made-up card"));
    expect(html.indexOf("A made-up card")).toBeLessThan(html.indexOf("Made-up action"));
    expect(html).toContain("font-size:var(--wb-title, 24px);font-weight:600");
    expect(html).toContain("border-radius:12px");
    expect((html.match(/<button/g) ?? []).length).toBe(1);
  });
  it("with no action, the title row has none (a tool that draws its own Save and Export keeps them)", () => {
    expect(renderToStaticMarkup(<CenterFrame title="T" cardTitle="C" />)).not.toContain("<button");
  });
});

describe("one width rule, set once in the frame (rulings section 12)", () => {
  const shell = (props: Record<string, unknown> = {}) =>
    renderToStaticMarkup(<ConsoleShell top={<i data-made-up-top="" />} left={<i data-made-up-left="" />} right={<i data-made-up-right="" />} {...props}><p data-made-up-page="">Made-up page</p></ConsoleShell>);
  // The four screens the maintainer's walk named: a laptop, a desktop, a large one and her 2,560 px one.
  const table: [number, number, number, number][] = [
    // [viewport, right rail, center column, center content]
    [1280, 380, 652, 652],
    [1440, 380, 812, 812],
    [1920, 397, 1275, 880],
    [2560, 420, 1892, 880],
  ];
  it.each(table)("at %i px the right rail is %i px, the center column %i px and its content %i px", (viewport, rail, column, content) => {
    expect(rightRailPx(viewport)).toBe(rail);
    expect(centerPx(viewport)).toEqual({ column, content });
    expect(LOOK.leftRail + rightRailPx(viewport) + centerPx(viewport).column).toBe(viewport);
  });
  it("the right rail grows with the screen, never below 380 px nor above 420 px, and the center has one measure for every page", () => {
    const widths = [800, 1280, 1440, 1600, 1920, 2240, 2560, 3840].map(rightRailPx);
    expect(widths).toEqual([...widths].sort((a, b) => a - b));
    expect(Math.min(...widths)).toBe(380);
    expect(Math.max(...widths)).toBe(420);
    expect(LOOK.measure).toBe(880);
  });
  it("base.css gives the same rule as look.ts, so the CSS and the numbers cannot drift", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync(new URL("./base.css", import.meta.url), "utf8");
    expect(css).toContain(`--wb-right-rail: ${rightRailWidth};`);
    expect(css).toContain(`--wb-measure: ${LOOK.measure}px;`);
    expect(css).toMatch(/@media \(min-width: 1280px\) \{\s*:where\(\[data-shell-body\]\) \{ grid-template-columns: var\(--shell-cols\); \}/);
    expect(css).toMatch(/:where\(\[data-shell-left\], \[data-shell-right\]\) \{ position: sticky;/);
  });
  it("the shell draws the bar, the rails and the center, the page inside the one measure, and sets no width of its own for a page", () => {
    const html = shell();
    expect(html.indexOf("data-made-up-top")).toBeLessThan(html.indexOf("data-shell-body"));
    expect(html.indexOf("data-shell-left")).toBeLessThan(html.indexOf("data-shell-center"));
    expect(html.indexOf("data-shell-center")).toBeLessThan(html.indexOf("data-shell-right"));
    expect(html).toContain("--shell-cols:var(--wb-left-rail, 248px) minmax(0, 1fr) var(--wb-right-rail, clamp(380px");
    expect(html).toMatch(/data-measure="" style="max-width:var\(--wb-measure, 880px\);width:100%;margin:0 auto"/);
    expect(html.indexOf("data-measure")).toBeLessThan(html.indexOf("data-made-up-page"));
  });
  it("with no left or no right rail, that column is not drawn", () => {
    expect(shell({ left: undefined })).not.toContain("data-shell-left");
    expect(shell({ left: undefined })).toContain("--shell-cols:minmax(0, 1fr) var(--wb-right-rail");
    expect(shell({ right: undefined })).not.toContain("data-shell-right");
    expect(shell({ left: undefined, right: undefined })).toContain("--shell-cols:minmax(0, 1fr)");
  });
});

const noopAsync = async () => {};
const host: AgentHost = { name: "Made-up lead", role: "A made-up role", portrait: "made-up-face.png", colourToken: "--bot-made-up", composerPlaceholder: "A made-up hint", thinkingLine: "Made-up lead is thinking…" };
const conversation = (extra: Partial<Conversation> = {}): Conversation => ({
  turns: [
    { role: "agent", text: "A made-up greeting.", evidence: [] },
    { role: "user", text: "A made-up question." },
  ],
  draft: "", setDraft: noop, pending: false, live: null, error: null, retry: null,
  send: noopAsync, sendText: async () => null, seed: noop, append: noop, askOpened: async () => null,
  ...extra,
});
const dispatch = (extra = {}): DispatchItem => ({ agent: "phoebe", project: "A made-up project", message: "A made-up ask.", onOpen: noop, ...extra }) as DispatchItem;

describe("the team lead's hero chat is the open site's own (rulings section 12)", () => {
  const hero = (props: Partial<HeroChatProps> = {}, chat: Conversation = conversation()) =>
    renderToStaticMarkup(<HeroChat host={host} chat={chat} composerId="made-up-chat" {...props} />);
  it("is his face and name once in the header, his first message, the conversation, the typing box, then the beta note", () => {
    const html = hero();
    const at = (s: string) => html.indexOf(s);
    expect((html.match(/<h1/g) ?? []).length).toBe(1);
    expect(at("Made-up lead")).toBeLessThan(at("A made-up greeting."));
    expect(at("A made-up greeting.")).toBeLessThan(at("A made-up question."));
    expect(at("A made-up question.")).toBeLessThan(at("<textarea"));
    expect(at("<textarea")).toBeLessThan(at(BETA_NOTE));
    expect(html).toContain('placeholder="A made-up hint"');
    expect(html).toContain('aria-label="Message Made-up lead"');
    expect(html).toContain('class="wb-turn wb-turn-host"');
    expect(html).toContain('class="wb-turn wb-turn-me"');
  });
  it("files his note about the dispatches right under his first message, in the same format, then the dispatches", () => {
    const html = hero({ dispatches: [dispatch()] });
    const at = (s: string) => html.indexOf(s);
    expect(at("A made-up greeting.")).toBeLessThan(at(FRAME_WORDS.dispatchesNote));
    expect(at(FRAME_WORDS.dispatchesNote)).toBeLessThan(at("data-dispatches"));
    expect(at("data-dispatches")).toBeLessThan(at("A made-up question."));
    expect((html.match(/wb-turn wb-turn-host/g) ?? []).length).toBe(2);
    expect(hero({ dispatches: [dispatch()], dispatchesNote: "A made-up note." })).toContain("A made-up note.");
  });
  it("shows neither a note nor a dispatch when there are none, and drops a repeat", () => {
    expect(hero()).not.toContain(FRAME_WORDS.dispatchesNote);
    expect(hero({ dispatches: [] })).not.toContain("data-dispatches");
    expect((hero({ dispatches: [dispatch(), dispatch()] }).match(/data-dispatch=""/g) ?? []).length).toBe(1);
  });
  it("draws the answer chips under his latest message, and the hand-off button beside them", () => {
    const chat = conversation({
      turns: [{ role: "agent", text: "A made-up question?", evidence: [], buttons: [
        { label: "A made-up answer", go: noop },
        { label: "A made-up suggestion", go: noop, primary: true },
        { label: KEEP_CHATTING, go: noop },
        { label: "Step 2: A made-up hand-off", go: noop, handoff: { token: "--bot-made-up", portrait: "made-up-face.png", name: "Made-up lead" } },
      ] }],
    });
    const html = hero({}, chat);
    expect(html).toContain('class="wb-chip">A made-up answer<');
    expect(html).toContain('class="wb-chip wb-chip-suggest">A made-up suggestion<');
    expect(html).toContain(`class="wb-chip">${KEEP_CHATTING}<`);
    expect(html).not.toContain("btn-primary");
    expect(html).toContain("wb-handoff");
  });
  it("shows the thinking line with his face while an answer is on its way, and the box waits", () => {
    const html = hero({}, conversation({ pending: true }));
    expect(html).toContain("wb-thinking");
    expect(html).toContain("Made-up lead is thinking…");
    expect(html).toMatch(/<textarea[^>]*disabled=""/);
    expect(html).toContain("Sending…");
  });
  it("names a failure in plain words and offers to try again", () => {
    const html = hero({}, conversation({ error: "A made-up failure.", retry: noop }));
    expect(html).toContain('role="alert"');
    expect(html).toContain("A made-up failure.");
    expect(html).toContain("Try again");
  });
  it("shows the way to his other tabs only when the site gives one", () => {
    expect(hero({ onAbout: noop })).toContain("About Made-up lead");
    expect(hero()).not.toContain("About Made-up lead");
  });

  it("draws a notice the site passes inside the chat page's own column (the chat page, 29 Dec 2026)", () => {
    const html = hero({ notice: <p>Signed in.</p> });
    expect(html).toContain('data-hero-notice=""');
    expect(html).toContain("Signed in.");
    expect(hero()).not.toContain("data-hero-notice");
  });
});

describe("the agent panel is the same chat in the right rail (rulings section 12)", () => {
  const panel = (props: Partial<AgentPanelProps> = {}, chat: Conversation = conversation()) =>
    renderToStaticMarkup(<AgentPanel host={host} chat={chat} composerId="made-up-panel" {...props} />);
  it("names the agent once, in the header, with no name label above its own messages", () => {
    const html = panel();
    expect((html.match(/<h1/g) ?? []).length).toBe(1);
    expect(html).not.toContain("wb-turn-who\">Made-up lead");
    expect(html).not.toMatch(/Made-up lead ·/);
  });
  it("has the conversation, then the typing box at the bottom with the beta note under it", () => {
    const html = panel();
    const at = (s: string) => html.indexOf(s);
    expect(at("A made-up greeting.")).toBeLessThan(at("<textarea"));
    expect(at("<textarea")).toBeLessThan(at(BETA_NOTE));
    expect(html).toMatch(/data-agent-panel="" aria-label="Made-up lead" class="wb-hero-chat" style="[^"]*height:100%/);
    expect(html).toContain('class="wb-beta-note"');
  });
  it("shows the way to the agent's other tabs only when the site gives one", () => {
    expect(panel({ onAbout: noop })).toContain("About Made-up lead");
    expect(panel()).not.toContain("About Made-up lead");
  });
  it("joins: after a hand-off the wait reads that the agent is joining, until she has spoken", () => {
    const html = panel({ waitingFor: { ...host, name: "Made-up other", thinkingLine: "Made-up other is thinking…" } }, conversation({ turns: [] }));
    expect(html).toContain("Made-up lead is joining…");
  });
});

describe("a dispatch is a message, not a chip (rulings section 12)", () => {
  const item = (extra = {}): DispatchItem => ({ agent: "phoebe", project: "A made-up project", message: "A made-up ask.", onOpen: noop, ...extra }) as DispatchItem;
  const one = (extra = {}) => renderToStaticMarkup(<ul><Dispatch {...item(extra)} /></ul>);
  it("carries the sending agent's face and name, the project and what needs to happen, and a place to open", () => {
    const html = one({ picture: <i data-made-up-face="" /> });
    expect(html).toContain("data-made-up-face");
    expect(html).toMatch(/data-dispatch-from="[^>]*>Phoebe</);
    expect(html).toContain("A made-up project");
    expect(html).toContain("A made-up ask.");
    expect(html).toMatch(/data-dispatch-open[^>]*>Open /);
  });
  it("is one control as wide as the chat: the whole message is the only button, a click anywhere opens it, and its name names the project and what it opens", () => {
    const html = one();
    expect((html.match(/<button/g) ?? []).length).toBe(1);
    expect((html.match(/<a /g) ?? []).length).toBe(0);
    expect(html.indexOf("<button")).toBeLessThan(html.indexOf("data-dispatch-open"));
    expect(html.indexOf("data-dispatch-open")).toBeLessThan(html.indexOf("</button>"));
    expect(html).toContain('aria-label="Open A made-up project: A made-up ask. (from Phoebe)"');
    expect(html).toMatch(/data-dispatch-button="" [^>]*style="[^"]*width:100%/);
    expect(one({ openLabel: "Meet" })).toContain('aria-label="Meet A made-up project:');
  });
  // The same dispatch never shows twice: same agent, same project, same ask (words are compared by their letters, not spacing or case).
  const repeats: [string, DispatchItem[], string[]][] = [
    ["an exact repeat", [item(), item()], ["A made-up ask."]],
    ["a repeat in other case and spacing", [item(), item({ project: "  a MADE-UP   project ", message: "a made-up ask." })], ["A made-up ask."]],
    ["another agent is kept", [item(), item({ agent: "calvin" })], ["A made-up ask.", "A made-up ask."]],
    ["another project is kept", [item(), item({ project: "Another made-up project" })], ["A made-up ask.", "A made-up ask."]],
    ["another ask is kept", [item(), item({ message: "Another made-up ask." })], ["A made-up ask.", "Another made-up ask."]],
    ["a look and an id are told apart", [item(), item({ agent: undefined, look: { name: "Phoebe", role: "x", colour: "#123456" } })], ["A made-up ask."]],
    ["the first of three stays, in order", [item({ message: "First." }), item({ message: "Second." }), item({ message: "First." })], ["First.", "Second."]],
  ];
  it.each(repeats)("drops a repeat: %s", (_name, list, asks) => {
    expect(dedupeDispatches(list).map((d) => d.message)).toEqual(asks);
    const html = renderToStaticMarkup(<DispatchList items={list} />);
    expect((html.match(/data-dispatch=""/g) ?? []).length).toBe(asks.length);
  });
  it("the list is one column, and no list is drawn when there is none", () => {
    expect(renderToStaticMarkup(<DispatchList items={[item()]} />)).toMatch(/data-dispatches="" style="[^"]*display:grid/);
    expect(renderToStaticMarkup(<DispatchList items={[]} />)).toBe("");
  });
  it("the bar's right end takes the bar's text colour, so an account name reads on the navy bar", () => {
    const html = renderToStaticMarkup(<TopBar kind="signed-in" logo="L" right={<button type="button">made-up account</button>} />);
    expect(html).toMatch(/data-bar-right="" style="[^"]*color:#FFFFFF/i);
  });
});

describe("the look's tokens", () => {
  it("base.css sets every --wb token core's pieces read, to the value look.ts gives as its default", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync(new URL("./base.css", import.meta.url), "utf8");
    const used = new Set<string>();
    for (const f of ["JourneyRail.tsx", "ConsoleFrame.tsx"]) for (const m of readFileSync(new URL(`./${f}`, import.meta.url), "utf8").matchAll(/token\("([a-z-]+)", ([^)]*)\)/g)) used.add(m[1]!);
    for (const name of used) expect(css, name).toContain(`--wb-${name}:`);
    const c = LOOK.colours;
    const value = (name: string) => new RegExp(`--wb-${name}: (#[0-9a-f]{6});`, "i").exec(css)?.[1]?.toLowerCase();
    expect([value("blue"), value("white"), value("rail"), value("page"), value("line"), value("ink"), value("quiet"), value("pale")]).toEqual(
      [c.blue, c.white, c.rail, c.page, c.line, c.ink, c.quiet, c.pale].map((x) => x.toLowerCase()),
    );
    expect(css).toContain(`--wb-label: ${LOOK.labelPx}px;`);
    expect(css).toContain(":where(.eyebrow) { font-family: var(--font-sans); font-size: var(--wb-label, 12px);");
    expect(css).toContain(`--wb-bar-height: ${LOOK.barHeight}px;`);
    expect(css).toContain(`--wb-left-rail: ${LOOK.leftRail}px;`);
  });
});

describe("unsafe link addresses draw no link (the second attack, finding 1)", () => {
  it.each(["javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,made-up", "vbscript:made-up", "//example.test/made-up", "java\nscript:alert(1)"])(
    "the top bar refuses %j",
    (bad) => {
      const html = renderToStaticMarkup(<TopBar kind="public" nav={[{ id: "a", label: "A made-up page", href: bad }]} />);
      expect(html).not.toContain("<a ");
      expect(html).not.toContain("href=");
      expect(html).toContain("A made-up page");
    },
  );
  it("a link marked newTab opens in a new tab; others do not", () => {
    const html = renderToStaticMarkup(<TopBar kind="public" nav={[{ id: "a", label: "Made-up", href: "https://example.test/a", newTab: true }, { id: "b", label: "Other", href: "/b" }]} />);
    expect(html.match(/target="_blank"/g)?.length).toBe(2);
    expect(html).toContain('rel="noreferrer"');
  });
  it("the public bar marks its open link as the page you are on", () => {
    const html = renderToStaticMarkup(<TopBar kind="public" nav={[{ id: "a", label: "Made-up", href: "/a" }, { id: "b", label: "Other", href: "/b" }]} open="b" />);
    expect(html.match(/aria-current="page"/g)?.length).toBe(1);
    expect(html).toMatch(/aria-current="page"[^>]*>Other</);
  });
  it("a refused address with a click handler is a button; without one, plain text", () => {
    expect(renderToStaticMarkup(<TopBar kind="public" nav={[{ id: "a", label: "Made-up", href: "javascript:x", onClick: noop }]} />)).toContain("<button");
    expect(renderToStaticMarkup(<TopBar kind="public" nav={[{ id: "a", label: "Made-up", href: "javascript:x" }]} />)).toContain("data-no-link");
  });
  it.each(["/made-up", "https://example.test/a", "http://example.test/a", "#made-up", "made-up/page"])("the top bar draws %j as a link", (good) => {
    expect(renderToStaticMarkup(<TopBar kind="public" nav={[{ id: "a", label: "Made-up", href: good }]} />)).toContain(`href="${good}"`);
  });
});

describe("one path to an agent, and one set of inputs to a bar (the second attack, finding 3)", () => {
  const look = { name: "Made-up agent", role: "A made-up role", colour: "#123456" };
  it("the types refuse an agent id with a look, and neither", () => {
    // @ts-expect-error an agent id and a look together
    const both = () => renderToStaticMarkup(<AgentHead agent="phoebe" look={look} />);
    // @ts-expect-error neither
    const neither = () => renderToStaticMarkup(<AgentHead />);
    // @ts-expect-error a partial look
    const partial = () => renderToStaticMarkup(<AgentHead look={{ name: "Made-up" }} />);
    // @ts-expect-error both, on a dispatch
    const dispatch = () => renderToStaticMarkup(<ul><Dispatch agent="phoebe" look={look} project="P" message="S" onOpen={noop} /></ul>);
    for (const f of [both, neither, dispatch]) expect(f).toThrow(/pass an agent id or a look/);
    expect(partial).toThrow();
  });
  it("each piece names itself in the error", () => {
    // @ts-expect-error
    expect(() => renderToStaticMarkup(<Dispatch project="P" message="S" onOpen={noop} />)).toThrow(/^Dispatch:/);
  });
  it("either path alone draws", () => {
    expect(renderToStaticMarkup(<AgentHead agent="phoebe" />)).toContain("Phoebe");
    expect(renderToStaticMarkup(<AgentHead look={look} />)).toContain("Made-up agent");
  });
  it("a bar takes only its own kind's parts: the types refuse the rest, and so does a plain-JavaScript site", () => {
    // @ts-expect-error tabs belong to the signed-in bar
    const a = () => renderToStaticMarkup(<TopBar kind="public" tabs={{ open: null, onTab: noop }} />);
    // @ts-expect-error nav belongs to the public bar
    const b = () => renderToStaticMarkup(<TopBar kind="signed-in" nav={[{ id: "a", label: "A" }]} />);
    // @ts-expect-error the free bar takes no logo
    const c = () => renderToStaticMarkup(<TopBar kind="free" logo={<i />} />);
    expect(a).toThrow('TopBar: "tabs" belongs to the signed-in bar, and this is the public bar.');
    expect(b).toThrow('TopBar: "nav" belongs to the public or free bar, and this is the signed-in bar.');
    expect(c).toThrow('TopBar: "logo" belongs to the signed-in bar, and this is the free bar.');
  });
});

describe("a citation in an answer is one small ref, and the one pop-up holds everything else (the maintainer, 5 Dec)", () => {
  const split = (extra: Record<string, unknown> = {}): Evidence => ({
    id: "made-up-1", label: "A made-up rule", plainEnglish: "A made-up rule in plain words.", passage: "A made-up passage, as the source words it.",
    citation: { document: "A made-up document", version: "Version 1", section: "Section 1", page: "p. 1", href: "https://example.org/a", full: "A made-up source line" },
    ...extra,
  }) as unknown as Evidence;
  const lined = (citation: object, extra: Record<string, unknown> = {}): Evidence => ({ id: "made-up-2", label: "A made-up line rule", plainEnglish: "A made-up rule in plain words.", citation, ...extra }) as unknown as Evidence;
  const answer = (evidence: Evidence[], text: string) => renderToStaticMarkup(<HeroChat host={host} chat={conversation({ turns: [{ role: "user", text: "A made-up question." }, { role: "agent", text, evidence }] })} composerId="made-up-chat" />);

  it("an answer shows a citation as one small ref beside its line, and no source box, no second copy of its words, no Source or See the passage", () => {
    for (const item of [split(), lined({ source: "A made-up guide - Appendix D", page: "p. 44", href: "https://example.org/a" })]) {
      const html = answer([item], `A made-up claim [[${item.id}]] and more.`);
      expect(html).toContain('class="wb-cite-ref"');
      expect(html).toMatch(/>ref<\/button>/);
      expect(html).not.toContain("<dialog");
      for (const gone of ["A made-up document", "A made-up guide", "p. 44", "Source", "See the passage", "In plain English", "wb-cite-marker", "ref1"]) expect(html).not.toContain(gone);
    }
  });
  it("with more than one reference the refs are numbered, and evidence the agent never marked still gets its ref", () => {
    const html = answer([split(), lined({ source: "A made-up guide" })], "A made-up claim [[made-up-1]].");
    expect(html).toContain(">ref 1</button>");
    expect(html).toContain(">ref 2</button>");
    expect(html).toContain("wb-cite-more");
  });
  it("the pop-up holds the name, the place, a link to the source, the plain English and the passage (split shape)", () => {
    const html = renderToStaticMarkup(<CitationPopup item={split()} onClose={noop} />);
    expect(html).toContain("A made-up rule");
    expect(html).toContain("A made-up document · Version 1 · Section 1 · p. 1");
    expect(html).toContain('href="https://example.org/a"');
    expect(html).toContain(CITATION_WORDS.openSource);
    expect(html).toContain("A made-up rule in plain words.");
    expect(html).toContain("A made-up passage, as the source words it.");
  });
  it("the one-line shape draws its line whole in the pop-up, then the page, with no version or section", () => {
    const html = renderToStaticMarkup(<CitationPopup item={lined({ source: "A made-up guide - Appendix D - part 2", page: "p. 44" })} onClose={noop} />);
    expect(html).toContain("A made-up guide - Appendix D - part 2 · p. 44");
    expect(html).not.toContain("<a ");
  });
  it("an empty or blank source line draws no place row, whatever else the citation holds", () => {
    for (const source of ["", "   ", "\n\t"]) {
      expect(citationPlace({ source, page: "" })).toEqual([]);
      const html = renderToStaticMarkup(<CitationPopup item={lined({ source })} onClose={noop} />);
      expect(html).not.toContain(CITATION_WORDS.where);
    }
    expect(citationPlace({ source: " A made-up guide ", page: "p. 2" })).toEqual(["A made-up guide", "p. 2"]);
  });
  it("an address that is not safe draws no link", () => {
    const html = renderToStaticMarkup(<CitationPopup item={split({ citation: { document: "A made-up document", version: "Version 1", section: "Section 1", page: "p. 1", href: "javascript:alert(1)", full: "x" } })} onClose={noop} />);
    expect(html).not.toContain("<a ");
    expect(html).toContain("A made-up document");
  });
  it("while the plain English is made the pop-up says so, if it cannot be made it says that, and it never shows stand-in words", () => {
    const making = renderToStaticMarkup(<CitationPopup item={split({ plainEnglish: "", plainEnglishStatus: "making" })} onClose={noop} />);
    expect(making).toContain(CITATION_WORDS.plainMaking);
    expect(making).not.toContain(CITATION_WORDS.plainFailed);
    for (const extra of [{ plainEnglish: "", plainEnglishStatus: "failed" }, { plainEnglish: "  " }]) {
      const failed = renderToStaticMarkup(<CitationPopup item={split(extra)} onClose={noop} />);
      expect(failed).toContain(CITATION_WORDS.plainFailed);
      expect(failed).not.toContain("Plain-English summary");
    }
  });
  it("empty text never looks finished: only \"making\" says it is being made, and every other empty case says it could not be", () => {
    // Statuses a host might send that core does not know (a loosely typed host, an old value) are not "making".
    for (const status of [undefined, "failed", "done", "ready", "", "MAKING", "pending", null]) {
      for (const words of ["", "   ", " \n\t "]) {
        const plain = renderToStaticMarkup(<CitationPopup item={split({ plainEnglish: words, plainEnglishStatus: status as never })} onClose={noop} />);
        expect(plain, `plain English, status ${String(status)}`).toContain(CITATION_WORDS.plainFailed);
        expect(plain).not.toContain(CITATION_WORDS.plainMaking);
        const passage = renderToStaticMarkup(<CitationPopup item={split({ passage: words, passageStatus: status as never })} onClose={noop} />);
        expect(passage, `passage, status ${String(status)}`).toContain(CITATION_WORDS.passageNone);
        expect(passage).not.toContain(CITATION_WORDS.passageMaking);
      }
    }
    // And only \"making\" says so.
    expect(renderToStaticMarkup(<CitationPopup item={split({ plainEnglish: "", plainEnglishStatus: "making" })} onClose={noop} />)).toContain(CITATION_WORDS.plainMaking);
  });
  it("the passage, too: being found, not available, or the words", () => {
    expect(renderToStaticMarkup(<CitationPopup item={split({ passage: undefined, passageStatus: "making" })} onClose={noop} />)).toContain(CITATION_WORDS.passageMaking);
    expect(renderToStaticMarkup(<CitationPopup item={split({ passage: undefined })} onClose={noop} />)).toContain(CITATION_WORDS.passageNone);
    expect(renderToStaticMarkup(<CitationPopup item={split({ passageStatus: "failed" })} onClose={noop} />)).toContain(CITATION_WORDS.passageNone);
  });
  it("a rule that rests on a table says to read it at the source, inside the pop-up", () => {
    expect(renderToStaticMarkup(<CitationPopup item={split({ isDataTable: true })} onClose={noop} />)).toContain(CITATION_WORDS.dataTable);
    expect(answer([split({ isDataTable: true })], "A made-up claim [[made-up-1]].")).not.toContain(CITATION_WORDS.dataTable);
  });
});

describe("a reply still arriving never shows the start of a marker", () => {
  it("drops a marker cut short at the end of the text, and keeps a whole one and ordinary brackets", () => {
    const item = { id: "made-up-1", label: "A made-up rule", plainEnglish: "x", citation: { source: "A made-up guide" } } as unknown as Evidence;
    const flat = (text: string) => layoutAnswer(text, [item]).paragraphs.flat().map((s) => (s.kind === "text" ? s.text : `<${s.ref}>`)).join("");
    expect(flat("A made-up claim [[made-up")).toBe("A made-up claim");
    expect(flat("A made-up claim [[")).toBe("A made-up claim");
    expect(flat("A made-up claim [")).toBe("A made-up claim");
    expect(flat("A made-up claim [[made-up-1]]")).toBe("A made-up claim <1>");
    expect(flat("A made-up claim [1] and more")).toBe("A made-up claim [1] and more");
  });
});

describe("the faint thumbs under an agent's answer (the maintainer, 5 Dec)", () => {
  const cited = { id: "made-up-3", label: "A made-up rule", plainEnglish: "A made-up rule.", citation: { source: "A made-up guide", page: "p. 2" } } as unknown as Evidence;
  const chat = conversation({ turns: [{ role: "user", text: "A made-up question." }, { role: "agent", text: "A made-up answer.", evidence: [cited] }, { role: "user", text: "Another." }, { role: "agent", text: "Another made-up answer.", evidence: [] }] });
  it("draws nothing of them when the host passes nothing", () => {
    expect(renderToStaticMarkup(<HeroChat host={host} chat={chat} composerId="made-up-chat" />)).not.toContain("wb-feedback");
  });
  it("draws two thumbs, with no words beside them, under each of the agent's answers when the host passes a way to hear the pick", () => {
    const html = renderToStaticMarkup(<AgentPanel host={host} chat={chat} composerId="made-up-panel" onFeedback={noop} />);
    expect((html.match(/class="wb-feedback"/g) ?? []).length).toBe(2);
    expect((html.match(/class="wb-feedback-thumb"/g) ?? []).length).toBe(4);
    expect(html).not.toContain("Give feedback");
    expect(html).toContain(`aria-label="${FEEDBACK_WORDS.up}"`);
    expect(html).toContain(`aria-label="${FEEDBACK_WORDS.down}"`);
  });
  it("never draws them for the team lead's note about the dispatches or a reply still arriving", () => {
    const html = renderToStaticMarkup(<HeroChat host={host} chat={conversation({ turns: [{ role: "agent", text: "A made-up greeting.", evidence: [] }], pending: true, live: "A reply on its way" })} composerId="made-up-chat" dispatches={[dispatch()]} onFeedback={noop} />);
    expect((html.match(/class="wb-feedback"/g) ?? []).length).toBe(1);
  });
  it("the old slot under an answer is gone: core draws the feedback itself", () => {
    // @ts-expect-error underAnswer no longer exists
    const props: AgentPanelProps = { host, chat, composerId: "made-up-panel", underAnswer: () => null };
    expect(renderToStaticMarkup(<AgentPanel {...props} />)).not.toContain("wb-answer-slot");
  });
});

describe("the free bar's label starts a fresh screening (the maintainer, 25 Dec 2026, free F4.12)", () => {
  it("with `fresh`, the blue Free screening label is a link; without it, plain words", () => {
    const linked = renderToStaticMarkup(<TopBar kind="free" fresh={{ href: "/" }} />);
    expect(linked).toMatch(new RegExp(`<a data-free-label="" href="/"[^>]*>${FRAME_WORDS.freeScreening}</a>`));
    const plain = renderToStaticMarkup(<TopBar kind="free" />);
    expect(plain).toMatch(new RegExp(`<span data-free-label=""[^>]*>${FRAME_WORDS.freeScreening}</span>`));
  });
  it("only the free bar takes it", () => {
    expect(() => renderToStaticMarkup(<TopBar kind="public" {...({ fresh: { href: "/" } } as object)} />)).toThrow(/"fresh" belongs to the free bar/);
  });
});
