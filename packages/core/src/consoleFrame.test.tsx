// The console's shared frame: the width rule, top bar, agent head and panel, center, hero chat and dispatches (the new look of 3 and 4 Dec).
// Every name, sentence and project here is made up.
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AGENT_COLOURS, KEEPER_COLOUR, PERSON_BUBBLE, agentTint } from "./agentColours";
import { AgentHead, AgentPanel, AgentTile, BetaNote, CenterFrame, ConsoleShell, Dispatch, DispatchList, HeroChat, KEEPER_LOOK, TOP_BAR_KINDS, TopBar, agentLook, dedupeDispatches, type DispatchItem } from "./ConsoleFrame";
import { BETA_NOTE, CHAT_WORDS, FRAME_WORDS } from "./consoleWords";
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
  it("are the maintainer's: a 66 px bar, a 316 px left rail, a right rail of 352 px and up (see the width rule), 14 px corners, 12 px labels", () => {
    expect(LOOK).toMatchObject({ barHeight: 66, leftRail: 316, rightRailMin: 352, rightRailMax: 450, measure: 960, cardRadius: 14, labelPx: 12, titlePx: 26, titleWeight: 600 });
    expect(LOOK.colours).toMatchObject({ blue: "#2B5BFF", navy: "#0F1B3D", underline: "#9DB6FF", rail: "#FBFBFE", page: "#F5F4FA" });
  });
  it("the quiet and pale inks pass the contrast test on the rail", () => {
    expect(contrast(LOOK.colours.quiet, LOOK.colours.rail)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(LOOK.colours.pale, LOOK.colours.rail)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(LOOK.colours.blue, LOOK.colours.rail)).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#FFFFFF", LOOK.colours.blue)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("the top bar, in three kinds (rule 1)", () => {
  it("is 66 px tall in every kind, with the word mark", () => {
    for (const kind of TOP_BAR_KINDS) {
      const html = renderToStaticMarkup(<TopBar kind={kind} />);
      expect(html).toContain(`data-top-bar="${kind}"`);
      expect(html).toContain("height:var(--wb-bar-height, 66px)");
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
  it("free is bright blue with white words and the label", () => {
    const html = renderToStaticMarkup(<TopBar kind="free" />);
    expect(html).toContain("background:#2B5BFF");
    expect(html).toContain(FRAME_WORDS.freeScreening);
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
  it("the tile is a soft tint of the agent's colour; the person's bubble is bright blue with white words", () => {
    expect(agentTint("#A04E7E")).toBe("color-mix(in oklab, #A04E7E 12%, #ffffff)");
    expect(renderToStaticMarkup(<AgentTile colour="#A04E7E" />)).toContain("color-mix(in oklab, #A04E7E 12%, #ffffff)");
    expect(PERSON_BUBBLE).toEqual({ background: "#2B5BFF", color: "#FFFFFF" });
  });
});

describe("the center's frame (rule 3)", () => {
  it("is a page title, one quiet line, then one white card with a title row and one action", () => {
    const html = renderToStaticMarkup(<CenterFrame title="A made-up page" line="A made-up line." cardTitle="A made-up card" action={<button type="button">Made-up action</button>}>body</CenterFrame>);
    expect(html.indexOf("A made-up page")).toBeLessThan(html.indexOf("A made-up line."));
    expect(html.indexOf("A made-up line.")).toBeLessThan(html.indexOf("A made-up card"));
    expect(html.indexOf("A made-up card")).toBeLessThan(html.indexOf("Made-up action"));
    expect(html).toContain("font-size:26px;font-weight:600");
    expect(html).toContain("border-radius:14px");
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
    [1280, 352, 612, 612],
    [1440, 364, 760, 760],
    [1920, 401, 1203, 960],
    [2560, 450, 1794, 960],
  ];
  it.each(table)("at %i px the right rail is %i px, the center column %i px and its content %i px", (viewport, rail, column, content) => {
    expect(rightRailPx(viewport)).toBe(rail);
    expect(centerPx(viewport)).toEqual({ column, content });
    expect(LOOK.leftRail + rightRailPx(viewport) + centerPx(viewport).column).toBe(viewport);
  });
  it("the right rail grows with the screen, never below 352 px nor above 450 px, and the center has one measure for every page", () => {
    const widths = [800, 1280, 1440, 1600, 1920, 2240, 2560, 3840].map(rightRailPx);
    expect(widths).toEqual([...widths].sort((a, b) => a - b));
    expect(Math.min(...widths)).toBe(352);
    expect(Math.max(...widths)).toBe(450);
    expect(LOOK.measure).toBe(960);
  });
  it("base.css gives the same rule as look.ts, so the CSS and the numbers cannot drift", async () => {
    const { readFileSync } = await import("node:fs");
    const css = readFileSync(new URL("./base.css", import.meta.url), "utf8");
    expect(css).toContain(`--wb-right-rail: ${rightRailWidth};`);
    expect(css).toContain(`--wb-measure: ${LOOK.measure}px;`);
    expect(css).toMatch(/@media \(min-width: 1280px\) \{\s*\[data-shell-body\] \{ grid-template-columns: var\(--shell-cols\); \}/);
    expect(css).toMatch(/\[data-shell-left\], \[data-shell-right\] \{ position: sticky;/);
  });
  it("the shell draws the bar, the rails and the center, the page inside the one measure, and sets no width of its own for a page", () => {
    const html = shell();
    expect(html.indexOf("data-made-up-top")).toBeLessThan(html.indexOf("data-shell-body"));
    expect(html.indexOf("data-shell-left")).toBeLessThan(html.indexOf("data-shell-center"));
    expect(html.indexOf("data-shell-center")).toBeLessThan(html.indexOf("data-shell-right"));
    expect(html).toContain("--shell-cols:var(--wb-left-rail, 316px) minmax(0, 1fr) var(--wb-right-rail, clamp(352px");
    expect(html).toMatch(/data-measure="" style="max-width:var\(--wb-measure, 960px\);width:100%;margin:0 auto"/);
    expect(html.indexOf("data-measure")).toBeLessThan(html.indexOf("data-made-up-page"));
  });
  it("with no left or no right rail, that column is not drawn", () => {
    expect(shell({ left: undefined })).not.toContain("data-shell-left");
    expect(shell({ left: undefined })).toContain("--shell-cols:minmax(0, 1fr) var(--wb-right-rail");
    expect(shell({ right: undefined })).not.toContain("data-shell-right");
    expect(shell({ left: undefined, right: undefined })).toContain("--shell-cols:minmax(0, 1fr)");
  });
  it("a page sets no width of its own: the centre frame and the hero chat are full width inside the measure, with no max-width and no side padding", () => {
    const frame = renderToStaticMarkup(<CenterFrame title="T" cardTitle="C" />);
    const hero = renderToStaticMarkup(<HeroChat agent="wellington" messages={[]} onSend={noop} />);
    for (const html of [frame, hero]) {
      const root = /^<[^>]*>/.exec(html)![0];
      expect(root).not.toMatch(/max-width|padding|margin:0 auto/);
      expect(root).toMatch(/style="[^"]*width:100%/);
    }
  });
});

describe("the team lead's hero chat (rulings section 12)", () => {
  const messages = [
    { id: "1", from: "agent", body: "A made-up greeting." },
    { id: "2", from: "person", body: "A made-up question." },
  ] as const;
  const item = (extra = {}) => ({ agent: "phoebe", project: "A made-up project", message: "A made-up ask.", onOpen: noop, ...extra }) as const;
  const hero = (extra = {}) => renderToStaticMarkup(<HeroChat agent="wellington" messages={messages} onSend={noop} {...extra} />);
  it("is his face and name once, then his greeting as his own message and the conversation, then the typing box with the beta note, then the dispatches", () => {
    const html = hero({ dispatches: [item()] });
    const at = (s: string) => html.indexOf(s);
    expect(at("data-agent-name")).toBeLessThan(at("A made-up greeting."));
    expect(at("A made-up greeting.")).toBeLessThan(at("A made-up question."));
    expect(at("A made-up question.")).toBeLessThan(at("<textarea"));
    expect(at("<textarea")).toBeLessThan(at(BETA_NOTE));
    expect(at(BETA_NOTE)).toBeLessThan(at("data-dispatches"));
    expect(html).toContain('data-message="agent"');
    expect((html.match(/data-agent-name/g) ?? []).length).toBe(1);
    expect(html).not.toContain("data-agent-head");
  });
  it("has no place for a bar, a banner or a count above his greeting, and no welcome slot: the types refuse them", () => {
    // @ts-expect-error there is no slot above his greeting
    renderToStaticMarkup(<HeroChat agent="wellington" messages={messages} onSend={noop} banner="A made-up bar" />);
    // @ts-expect-error the old welcome slot is gone
    renderToStaticMarkup(<HeroChat agent="wellington" messages={messages} onSend={noop} welcome="x" />);
    // @ts-expect-error nor a typing slot: core draws the typing box
    renderToStaticMarkup(<HeroChat agent="wellington" messages={messages} onSend={noop} typing={<input />} />);
    expect(hero()).not.toMatch(/data-banner|data-count/);
  });
  it("draws the typing box itself, so a site does not build its own: a labelled box and a send button that waits while he answers", () => {
    const html = hero();
    expect(html).toContain(`aria-label="${CHAT_WORDS.typingLabel}"`);
    expect(html).toContain(`>${CHAT_WORDS.send}<`);
    expect(html).toMatch(/<textarea[^>]*style="[^"]*font-size:16px/);
    expect(html).toMatch(/<button type="submit" disabled=""/);
    expect(hero({ placeholder: "A made-up hint" })).toContain('placeholder="A made-up hint"');
  });
  it("his messages and the dispatches share one left edge and one width: both are full width, in one column", () => {
    const html = hero({ dispatches: [item()] });
    expect(html).toMatch(/data-message="agent" style="[^"]*width:100%/);
    expect(html).toMatch(/data-dispatches="" style="[^"]*width:100%/);
    expect(html).toMatch(/<section data-hero="" aria-label="Wellington" style="[^"]*width:100%/);
  });
  it("the tiny answer buttons are the only chips: they need an answer handler, and say so", () => {
    const html = hero({ answers: ["A made-up answer"], onAnswer: noop });
    expect(html).toContain("data-answer-chip");
    expect(html).toContain("A made-up answer");
    expect(() => hero({ answers: ["A made-up answer"] })).toThrow(/needs onAnswer/);
  });
  it("one path to the agent: an id or a look, never both, and it names itself", () => {
    const look = { name: "Made-up agent", role: "A made-up role", colour: "#123456" };
    // @ts-expect-error both
    expect(() => renderToStaticMarkup(<HeroChat agent="wellington" look={look} messages={[]} onSend={noop} />)).toThrow(/^HeroChat: pass an agent id or a look/);
    expect(renderToStaticMarkup(<HeroChat look={look} messages={[]} onSend={noop} />)).toContain("Made-up agent");
  });
});

describe("the agent panel (rulings section 12)", () => {
  const messages = [{ id: "1", from: "agent", body: "A made-up reply." }, { id: "2", from: "person", body: "A made-up note." }] as const;
  const panel = (extra = {}) => renderToStaticMarkup(<AgentPanel agent="phoebe" messages={messages} onSend={noop} onAbout={noop} {...extra} />);
  it("names the agent once, in the header, with no name label above its messages", () => {
    const html = panel();
    expect((html.match(/Phoebe/g) ?? []).length).toBe(1);
    expect((html.match(/data-agent-name/g) ?? []).length).toBe(1);
    expect(html.indexOf("data-agent-head")).toBeLessThan(html.indexOf("data-thread"));
    const thread = html.slice(html.indexOf("data-thread"), html.indexOf("data-panel-foot"));
    expect(thread).not.toMatch(/data-agent-name|data-message-name|Phoebe/);
  });
  it("has plain full-width messages, the typing box at the bottom, and the beta line centred under it and never cut off", () => {
    const html = panel();
    expect(html).toMatch(/data-message="agent" style="[^"]*width:100%/);
    expect(html.indexOf("data-thread")).toBeLessThan(html.indexOf("data-panel-foot"));
    expect(html.indexOf("data-panel-foot")).toBeLessThan(html.indexOf("<textarea"));
    expect(html.indexOf("<textarea")).toBeLessThan(html.indexOf(BETA_NOTE));
    const beta = html.slice(html.indexOf("data-beta-note"));
    expect(beta).toContain("text-align:center");
    expect(beta).toContain("overflow-wrap:anywhere");
    expect(beta).not.toMatch(/white-space:nowrap|text-overflow|overflow:hidden/);
    expect(html).toMatch(/data-panel-thread="" style="[^"]*overflow-y:auto/);
    expect(html).toMatch(/data-agent-panel="" style="[^"]*height:100%/);
  });
  it("the person's message is bright blue with white words, the agent's a tint of its colour", () => {
    const html = panel();
    expect(html).toContain(`background:${PERSON_BUBBLE.background};color:${PERSON_BUBBLE.color}`);
    expect(html).toContain(agentTint(AGENT_COLOURS.phoebe!.hex));
  });
  it("takes a look for another agent, and refuses both paths", () => {
    const look = { name: "Made-up agent", role: "A made-up role", colour: "#123456" };
    expect(renderToStaticMarkup(<AgentPanel look={look} messages={[]} onSend={noop} />)).toContain("Made-up agent");
    // @ts-expect-error both
    expect(() => renderToStaticMarkup(<AgentPanel agent="phoebe" look={look} messages={[]} onSend={noop} />)).toThrow(/^AgentPanel: pass an agent id or a look/);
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
  it("is in no way called a chip: no name, word, attribute or test in core's frame says so; only the answer button is", async () => {
    const frame = await import("./ConsoleFrame");
    expect(Object.keys(frame).filter((k) => /chip/i.test(k))).toEqual([]);
    expect(Object.keys(FRAME_WORDS).filter((k) => /chip/i.test(k))).toEqual([]);
    expect(one()).not.toMatch(/chip/i);
    const { readFileSync } = await import("node:fs");
    const source = readFileSync(new URL("./ConsoleFrame.tsx", import.meta.url), "utf8");
    const named = source.split("\n").filter((l) => /chip/i.test(l));
    for (const l of named) expect(l, l).toMatch(/answer/i);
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
  it("BetaNote is the one line, centred, for a site to put under any other typing box", () => {
    const html = renderToStaticMarkup(<BetaNote />);
    expect(html).toContain(BETA_NOTE);
    expect(html).toContain("text-align:center");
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
    expect(css).toContain(".eyebrow { font-family: var(--font-sans); font-size: var(--wb-label, 12px);");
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
    // @ts-expect-error both, on the hero chat
    const hero = () => renderToStaticMarkup(<HeroChat agent="wellington" look={look} messages={[]} onSend={noop} />);
    for (const f of [both, neither, dispatch, hero]) expect(f).toThrow(/pass an agent id or a look/);
    expect(partial).toThrow();
  });
  it("each piece names itself in the error", () => {
    // @ts-expect-error
    expect(() => renderToStaticMarkup(<HeroChat messages={[]} onSend={noop} />)).toThrow(/^HeroChat:/);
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
    expect(b).toThrow('TopBar: "nav" belongs to the public bar, and this is the signed-in bar.');
    expect(c).toThrow('TopBar: "logo" belongs to the signed-in bar, and this is the free bar.');
  });
});
