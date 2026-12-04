// The console's shared frame: top bar, agent head, center, hero and chip (the new look of 3 Dec, rules 1, 3, 5, 8 and 10).
// Every name, sentence and project here is made up.
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AGENT_COLOURS, KEEPER_COLOUR, PERSON_BUBBLE, agentTint } from "./agentColours";
import { AgentHead, AgentTile, BetaNote, CenterFrame, DispatchChip, HeroFrame, KEEPER_LOOK, TOP_BAR_KINDS, TopBar, agentLook } from "./ConsoleFrame";
import { BETA_NOTE, FRAME_WORDS } from "./consoleWords";
import { AGENTS } from "./record";
import { LOOK } from "./look";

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
  it("are the maintainer's: a 66 px bar, a 316 px left rail, a 352 px right rail, 14 px corners, 12 px labels", () => {
    expect(LOOK).toMatchObject({ barHeight: 66, leftRail: 316, rightRail: 352, cardRadius: 14, labelPx: 12, titlePx: 26, titleWeight: 600 });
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

describe("the hero and the dispatch chip (rule 8)", () => {
  const chip = (extra = {}) => <DispatchChip agent="phoebe" project="A made-up project" sentence="A made-up sentence." onOpen={noop} {...extra} />;
  it("a chip carries the agent's face and colour, the project's name, one sentence and a place to open", () => {
    const html = renderToStaticMarkup(<ul>{chip({ picture: <i data-made-up-face="" /> })}</ul>);
    expect(html).toContain(AGENT_COLOURS.phoebe!.hex);
    expect(html).toContain("data-made-up-face");
    expect(html).toContain("A made-up project");
    expect(html).toContain("A made-up sentence.");
    expect(html).toMatch(/data-chip-open[^>]*>Open /);
  });
  it("a chip is small and one control: the whole chip is the only button, and \"Open\" sits inside it", () => {
    const html = renderToStaticMarkup(<ul>{chip()}</ul>);
    expect((html.match(/<button/g) ?? []).length).toBe(1);
    expect((html.match(/<a /g) ?? []).length).toBe(0);
    expect(html.indexOf("<button")).toBeLessThan(html.indexOf("data-chip-open"));
    expect(html.indexOf("data-chip-open")).toBeLessThan(html.indexOf("</button>"));
    expect(html).toContain("max-width:380px");
    expect(html).toMatch(/border-radius:999px/);
    expect(html).not.toMatch(/width:100%/);
  });
  it("the hero is the agent's tile, his welcome and a row of chips; with no typing box it has none, and no beta note", () => {
    const html = renderToStaticMarkup(<HeroFrame agent="wellington" welcome="A made-up welcome." chips={chip()} />);
    expect(html).toContain("A made-up welcome.");
    expect(html).toContain("data-chips");
    expect(html).not.toContain("data-typing");
    expect(html).not.toContain(BETA_NOTE);
  });
  it("the hero's order is the welcome, then the dispatches, then the typing box, with the beta note under it", () => {
    const html = renderToStaticMarkup(<HeroFrame agent="wellington" welcome="A made-up welcome." chips={chip()} typing={<input aria-label="made-up" />} />);
    const at = (s: string) => html.indexOf(s);
    expect(at("A made-up welcome.")).toBeGreaterThan(-1);
    expect(at("A made-up welcome.")).toBeLessThan(at("data-chips"));
    expect(at("data-chips")).toBeLessThan(at("<input"));
    expect(at("<input")).toBeLessThan(at(BETA_NOTE));
  });
  it("the typing box sits at the bottom centre: sticky to the bottom, centred, with the beta note centred under it", () => {
    const html = renderToStaticMarkup(<HeroFrame agent="wellington" welcome="W" typing={<input aria-label="made-up" />} />);
    expect(html).toMatch(/data-typing="" style="[^"]*position:sticky;bottom:0;[^"]*margin:0 auto/);
    expect(html).toMatch(/data-beta-note="" style="[^"]*text-align:center/);
  });
  it("the typing box keeps its own room, so nothing sits under it: it is in the flow after the content, never fixed or absolute", () => {
    const html = renderToStaticMarkup(<HeroFrame agent="wellington" welcome="W" chips={chip()} typing={<input aria-label="made-up" />} />);
    // After the content in the document, so the page is always tall enough to scroll the last chip clear of the box.
    expect(html.indexOf("data-hero-content")).toBeLessThan(html.indexOf("data-typing"));
    expect(html.indexOf("data-chips")).toBeLessThan(html.indexOf("data-typing"));
    const typing = html.slice(html.indexOf("data-typing"));
    expect(typing).toContain("position:sticky");
    expect(typing).not.toMatch(/position:(fixed|absolute)/);
    // The content closes before the box opens, and carries its own bottom padding.
    expect(html.slice(html.indexOf("data-hero-content"), html.indexOf("data-typing"))).toMatch(/padding-bottom:16px/);
    expect(html).toMatch(/data-hero="" style="[^"]*display:flex;flex-direction:column/);
  });
  it("a chip's accessible name names its project and what it opens, leads with the visible Open, and the chip stays one control", () => {
    const html = renderToStaticMarkup(<ul>{chip()}</ul>);
    expect(html).toContain('aria-label="Open A made-up project: A made-up sentence. (from Phoebe)"');
    expect(html).toMatch(/data-chip-open[^>]*>Open /);
    expect((html.match(/<button/g) ?? []).length).toBe(1);
    expect(renderToStaticMarkup(<ul>{chip({ openLabel: "Meet" })}</ul>)).toContain('aria-label="Meet A made-up project:');
  });
  it("BetaNote is the one line, centred, for a site to put under the right rail's typing box", () => {
    const html = renderToStaticMarkup(<BetaNote />);
    expect(html).toContain(BETA_NOTE);
    expect(html).toContain("text-align:center");
  });
  it("the bar's right end takes the bar's text colour, so an account name reads on the navy bar", () => {
    const html = renderToStaticMarkup(<TopBar kind="signed-in" logo="L" right={<button type="button">made-up account</button>} />);
    expect(html).toMatch(/data-bar-right="" style="[^"]*color:#FFFFFF/i);
  });
  it("core ships no sample chip: with no chips passed, no row is drawn", () => {
    expect(renderToStaticMarkup(<HeroFrame agent="wellington" welcome="W" />)).not.toContain("data-chips");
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
    // @ts-expect-error both, on the chip
    const chip = () => renderToStaticMarkup(<ul><DispatchChip agent="phoebe" look={look} project="P" sentence="S" onOpen={noop} /></ul>);
    // @ts-expect-error both, on the hero
    const hero = () => renderToStaticMarkup(<HeroFrame agent="wellington" look={look} welcome="W" />);
    for (const f of [both, neither, chip, hero]) expect(f).toThrow(/pass an agent id or a look/);
    expect(partial).toThrow();
  });
  it("each piece names itself in the error", () => {
    // @ts-expect-error
    expect(() => renderToStaticMarkup(<HeroFrame welcome="W" />)).toThrow(/^HeroFrame:/);
    // @ts-expect-error
    expect(() => renderToStaticMarkup(<DispatchChip project="P" sentence="S" onOpen={noop} />)).toThrow(/^DispatchChip:/);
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
