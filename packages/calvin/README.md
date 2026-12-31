# @waterbots/calvin

Calvin is the module that quantifies: the carbon calculator. It arrived as a seed, a one-time copy carried over by the maintainer. `SEEDS.md` at the root of this repo records what arrived, when, and what was checked.

What is in `src/`:

- `calculators/gs4gg-carbon/`: the engine, with its tests on made-up cases. The engine does every sum.
- `calculators/data/`: the engine's data files, each citing its sources, and a test for each.
- `modules/calvin/`: the screens and their state, the notes and tools the agent reads, and `engine.ts`, the one door to the engine. The screens compute nothing.
- `modules/core/`: six small files that pass the seed's shared imports on to `@waterbots/core`. They are not part of the seed.
- `agents/`: Calvin's prompt, tool list and notes. The rules every agent follows come from `@waterbots/core` (`agent-rules.md`).
- `sources/public-index.yaml`: the sources the data cites: titles, publishers, links and rights words only.
- `expected-outputs.json` and `prove-expected-outputs.test.ts`: the engine's results on made-up cases, and the test that re-runs them.
- `engine.ts`: the engine-only entry (see below). It is not part of the seed.
- `screen.ts`: the screen entry (see below). It is not part of the seed.

Two data files are cut down on purpose. The table of fallback factors holds six rows only, and the baseline mix is a labelled stub with no country data. The reason is in `SEEDS.md`.

## The engine on its own

`@waterbots/calvin/engine` is the calculator's math and its data, with no screens. It needs neither React nor `@waterbots/core`. A site or tool can use it alone:

```js
import { computeScenario, GS4GG_CALCULATOR_VERSION } from "@waterbots/calvin/engine";
```

The build bundles it into one plain file, `dist/engine.js`, that runs in Node or a browser. React is an optional peer: install it only to use the screens.

Two checks run on every `npm test`. `test/engine-entry.test.mjs` checks that the entry imports nothing but the engine and gives the same answers as `expected-outputs.json`. `scripts/check-engine-entry.mjs`, at the repo root, builds the entry, installs it alone in a folder with no React, and checks the same 48 answers there.

## The screens

`@waterbots/calvin/screen` is what a site needs to mount Calvin's screens: the state hook, the centre screen (the work, with its Save and Export), the report and the version tabs, with their types.

```jsx
import { useCalculatorState, CalculatorWork } from "@waterbots/calvin/screen";
import "@waterbots/calvin/styles.css"; // every site: the report's print rules
import "@waterbots/core/base.css"; // only a site without a design system of its own

function Seat({ project }) {
  const calc = useCalculatorState(project, { exAnteOnly: true });
  return (
    <CalculatorWork calc={calc} project={project} appVersion="0.4.0" tab="calculator" />
  );
}
```

There are two views:
- **The ex-ante view**, for a project that has not run yet. With `exAnteSliders` on, the values a project can only anticipate are set on sliders.
- **The ex-post view**, for a project that has run, with its measured values in typed boxes.

A site that shows both (the paid site) offers its own switch between them. A site that shows only the ex-ante view (the open site's screening) passes `exAnteOnly: true`. Then every run is ex-ante, a saved ex-post analysis opens as ex-ante, and the sliders are on.

### New projects and transitioning projects

Each project also says whether it was already credited under the V1.0 methodology. The site passes it on the project as `creditedUnderV1`, from its own intake:

- **`creditedUnderV1: true`**: a transitioning project. The screens show both versions and the transition: how the credits move from V1.0 to V2.0. They ask for the project's filed V1.0 fNRB (the share of firewood counted as unsustainably harvested) before they show the comparison.
- **`false`, or left out**: a new project, on paper or newly built. The screens show V2.0 only. There is no V1.0 figure, no transition, and no ask for a V1.0 filing the project does not have.

Left out means V2.0 only because the V2.0 figure is true for every project. Only the comparison needs a V1.0 filing.

```jsx
const project = { name: "Invented project", standards: [], technology: "CWS", country: "LSO", creditedUnderV1: true };
```

The build bundles the entry into one file, `dist/screen.js`. React and `@waterbots/core` stay outside it, so a site has one copy of each. `scripts/check-screen-entry.mjs`, at the repo root, packs both packages, installs them alone with React, and renders the ex-ante view, the ex-post view and its report, a new project's V2.0-only view and report, and a transitioning project's view and report from the packed files.

## The agent

`@waterbots/calvin/agent` is what a host needs to run Calvin as an agent, at any door, with no React:

- his tools, which read the one calculator run his screen shows and never run the engine on a value the model typed: `calvinRunTools(() => calc.run)` on a site with his screen, `calvinRecordTools(record)` with a record and no screen, and `calvinFactsTool` (`GS4GG_CARBON_TOOLS`) with only the facts the person gave;
- the shared project record (J3): `calvinProjectFromRecord` reads it, `calvinNeeds` lists the facts it still lacks,
  `addCalvinFacts` adds what the person gave him, and `addCalvinResults` writes his inputs and his V2.0 figure;
- his two choices in the Agent Commons, `CALVIN_COMMONS_CHOICES`. Each sets `creditedUnderV1`. Their words wait for
  the maintainer's ruling, so none are shipped yet;
- `calculatorPageContext`, what he can see of his screen.

A site tells the screens where Calvin is working with `place` (`"free-site"`, `"paid-site"`, `"agent-commons"` or
`"mcp"`, from `@waterbots/core/places`). Left out, it is a site with a project record, as before.

The build bundles the entry into `dist/agent.js`, beside the screen. The two share one copy of the engine and its data, in `dist/chunks/`. `@waterbots/core` stays outside them.
`scripts/check-screen-entry.mjs` loads it from the packed files and runs his tool there.

## Changes in 0.14.3

(The walk of 7 Dec 2026; **not released**; core 0.8.3 with it.) A safety of the source the visitor states in ordinary conversation is kept (core's guard reads the words), his reply and chips are in American spelling, and his knowledge says "liters". No sum changed, and every test case gives the same answer. Added: the screens' own text is in American spelling ("liters", "meters").

## Changes in 0.14.2

(The walk of 6 Dec 2026; **not released**; core 0.8.2 with it.) Nothing in his sums changed. Home use, which he writes when the visitor says it, is now the question the guidebook asks (VWBA 2.0, D-3, p.45): whether people use the water for drinking, cooking or other household needs, wherever they collect it, at home or at a public or community point. His tool and chat descriptions say so.

## Changes in 0.14.1

(The free site's gaps in core 0.8.0; the maintainer, 6 Dec 2026; **released 6 Dec 2026**.) Nothing he does changed. His built files had relative imports with no extension, which plain Node cannot load; the build now gives each one its extension (`scripts/fix-dist-imports.mjs`), and a test loads the packed package under plain Node. **`technologyToMethod` is exported from his agent entry** (`@waterbots/calvin/agent`): CWS is Method 1, HWT is Method 2, anything else none. It is the one copy; a site deletes its own and imports his.

## Changes in 0.14.0

One record, the whole journey (the maintainer, 5 Dec 2026). It needs core 0.8.0 (pin `~0.8.0`). **The pathways in play are her saved ruling:** `calvinProjectFromRecord` reads `record.ruling` (the eligibility agent's one ruling), never the raw readings, so a project the rule puts in play from the project's facts is no longer missed (F1.57). A record with no ruling has no pathway in play. **The region is gone:** the record no longer holds one and nothing read it. **The country:** core works it out from the pin; with no pin he asks it once, when he needs it. No sum, no screen and no prompt changed.

## Changes in 0.13.0

Family 4, the new look, core's round (the maintainer, 3 Dec). It needs core 0.7.1 (pin `~0.7.1`). **He declares what he
brings to the rails:** `CALVIN_BRINGS` (from the package entry): the carbon credits calculator, a tool under Quantify, on a
project where one of the carbon methods applies; and two formal outputs for the Library, the carbon checklist (the paid
site's transition checklist) and the carbon report, under Quantify, shown only on a project on the carbon pathway. A site
gathers it with core's `gatherBrings({ calvin: CALVIN_BRINGS, … })` once and passes the result to `railView` as `options.brings`. No sum, no screen and no prompt changed.

## Changes in 0.12.0

Family 4, the console's second pass, slice 1 (the maintainer, 2 and 3 Dec). It needs core 0.7.0 (pin `~0.7.0`). No sum
changed, and his engine is unchanged (0.19.0).

- **A tool is the centre, never a rail slot** (the shared page's B2 and B9). `CalculatorLens`, the part a site mounted
  in the left rail, is **removed**. Its controls (the host's own header, Save, the "modified · unsaved" tag, the save
  notice and Export) are now drawn by `CalculatorWork`, the one centre screen, after the work on every tab.
- **What a site should change:** mount `CalculatorWork` alone, and pass it `header` and `readOnlyReason` where it
  passed them to `CalculatorLens`. Delete the rail slot. The left rail is the journey, drawn by core's `JourneyRail`.
- Nothing else is removed. Violet's screen was already one centre screen and needed no change.

## Changes in 0.11.2

From Session A's export of core 0.6.5 (family 4, rules 47 and 49). It needs core 0.6.5 or later in the 0.6 series (pin
`~0.6.5`). No sum changed, and his engine is unchanged (0.19.0).

- **The DAF floor's row points to the DAF tool's own number.** A country with no row in the DAF table takes the tool's
  floor, cited "457 §5.7.1(b), PDF p.8". That section now points to the DAF tool, such as "[2] §5.7.1(b), PDF p.8",
  never to the method's number.
- **The transition's Paris Agreement Aligned sentence spells out PAA once.**
- **What people use and what the system produces, side by side** (the maintainer, 1 Dec). For a community system
  before it runs, his sliders show the litres and days ("What people use") beside the system's production, which is
  now its own slider ("What the system produces"). Credits follow the smaller of the two (Eq.4). The side that sets
  the figure is marked "Sets the figure". Beside the other, one line says it will not change the figure until it drops
  below the first. Production stays blank until somebody gives it: its slider then has no thumb and reads "Not given
  yet", so it never looks set. With the sliders on, the equation row points to it.
  The words are `WATER_SIDE_WORDS`, with `limitingSide` and `hasWaterSides`. What he reads of his screen says which side
  sets the figure.
- **The water produced is filled only when the person gives it.** His chat fills it only as the answer to his own
  question for it, from the person's last message. A number given for something else, such as the people served, or a
  "none", leaves it blank. He is told so once (`PRODUCTION_NOT_GIVEN`).

## Changes in 0.11.1

From Session A's export of core 0.6.4 (family 4, rules 45 to 49). It ships as soon as it is ready (the maintainer, 30 Nov). It needs
core 0.6.5 or later in the 0.6 series (pin `~0.6.5`). No sum changed, and his engine is unchanged (0.19.0).

- **His rows point to the numbered sources** (rule 47): a source line's documents show as their number and place,
  such as "[1] SDWS 29" (`SourceText`). The lines keep their own words for their tags.
- **Each thing once** (rule 47): an assumed value is in the one list with his estimate, and its equation names it,
  never again as a row, and his notes point to the list instead of repeating it. The stoves and fuels are listed once.
  One unit form: "tCO₂e a year".
- **Short forms spelled out** at first use in his section and in his working (rule 49). The method reads "Method 1,
  community water supply (CWS)".
- **His own Export takes the site's record and footer lines** (`ReportSlots`: `record`, `kept`, `contact`).
- **His report's documents are exported** (`GS_V2`, `CALVIN_SOURCE_OF`, `calvinSources` and the rest), so a site's
  own rows, such as its crediting period, point to the same numbered list with core's `SourceRef`.

**What a site should change.** Install core 0.6.5 with it. The paid site passes `kept: null` and its contact line in
`report`, and its record as `report.record`; its crediting-period rows use `<SourceRef id={GS_V2.id} at="§…" />`.

## Changes in 0.11.0

From the walk of 29 Nov (family 4, rules 43 and 45 to 52). It needs core 0.6.4 or later in the 0.6 series. No sum
changed.

- **His part of core's one report** (`calvinReportPart`): his section (the carbon estimate, in plain words, every
  short form spelled out), his full working for the appendix, his assumed values in one short list, his sources and his
  version. `ReportView`, his own Export, is the same frame with the project record and his part only. The project's
  details are said once, in the record. Each value is said once, in the working: the parameters table holds only the
  stoves and fuels the project replaces. His equations point to his method by number, with the section and the
  method's version. The build-check sentence is gone ("never made-up test cases", rule 50). The masthead's day is the
  day of the export (`printAt` holds the day now, YYYY-MM-DD).
- **A value nobody gave never says "entered"** (the walk of 29 Nov). A slider moved back to where it started keeps
  the word it had. A saved analysis's litres alone no longer make the litres "entered"; the saved flag or the record's
  own figure does. A metered volume nobody gave says so and carries no tag.
- **One calculator run** (the maintainer, 29 Nov). He never works out a number; he only reads the calculator. His
  screen, his chat and his report read one run (`screen/run.ts`: `calculatorRun`, `screenSeed`, `projectRun`), so
  the same inputs give the same figure in all three. His chat's tools take no value the model typed:
  - `calvinRunTools(() => calc.run)` reads the screen's own run, on a site with his screen;
  - `calvinRecordTools(record)` reads the run his screen would start from, with a record and no screen open;
  - `calvinFactsTool` (`GS4GG_CARBON_TOOLS`) runs only the facts the person gave, where there is no record.
  The old `computeScenarioTool` and `transitionWaterfallTool` are gone; `calvinToolsFor` is kept, deprecated.
- **His answers carry chips** (rule 43), as every other agent's do.
- **His pin** on core is `~0.6.4`: core 0.6.4 or later in the 0.6 series.

**What a site should change.** Install core 0.6.4 with it. Register his tools from `calvinRunTools(() => calc.run)`
where his screen is open, `calvinRecordTools(record)` where it is not, and `GS4GG_CARBON_TOOLS` with no record. A screening report takes his part from
`calvinReportPart` and gives it to core's `ScreeningReport`. Show the chips in his answer.

## Changes in 0.10.2

From the free site's walk of 0.10.1 (family 4, 28 Nov). It works with any core in the 0.6 series. No sum changed.

- **His status boxes** ("The calculator can't run yet", "Pump emissions needed", and the refusals) are 16 pixels, the
  size of body text. They were 14.
- **In print, his closing sections stay with the footer** (core's report frame, which his stylesheet carries). How many
  pages his report takes follows the project's facts. With household treatment it is 7 pages, and the closing sections
  and the footer then share the last page whole.

**What a site should change.** Nothing. Install core 0.6.2 with it.

## Changes in 0.10.1

From both sites' walk of 0.10.0 (family 4, 28 Nov). It works with any core in the 0.6 series; core 0.6.1 brings the
tab mode. No sum changed, and his printed report is unchanged.

- **Export on a small or built-in screen** (shared rule 22). A site running in a browser built into an app passes
  `exportMode: "tab"`, and both of his Export buttons open the report in its own tab, with no print window. With no
  mode, a screen under 600 pixels does the same. The line beside each button says which it will do, in core's words.
- **Readable text** (shared rule 21). No text on his screens is under 14 pixels: his labels were 12, his tags 8. Body
  text is 16, and a box's text is 16, so a phone does not zoom in. The caption, label and body classes are sized under
  his own root, so a site's design system cannot make them smaller there, and his buttons take his screen's size, not
  a browser's 13.3 pixels. The faintest grey, which can fail the contrast test, reads as the next one on his screens,
  and a figure in his colour reads as a darker shade of Reef (`--agent-text`).
- **No word broken in the middle** (the sites' walk: "Technology" at about 550 pixels). His report's cells no longer
  break a word to narrow a column, and on a narrow screen his report takes core's narrow layout.
- **Big enough to tap at every width** (shared rule 20), not only on a phone: his rows, buttons, boxes, tabs and folds
  are at least 44 pixels.

**What a site should change.** Install core 0.6.1 with it. Pass `exportMode: "tab"` when the site runs in a browser
built into an app.

## Changes in 0.10.0

Family 4, Console and surfaces. It needs `@waterbots/core` in the 0.6 series. No sum changed.

- **His report is on core's one report frame.** The same header, the same sections in the same order, the same notes
  table and footer as every calculator's report. His words in each section are unchanged. The report now fits the page:
  before, about one character of its right edge was cut on every page. His notes table prints in the report's font.
- **Both exports print in full inside any console.** Export prints through core's print part, from a print area of its
  own under `<body>`, so a console's fixed-height, scrolling panel can no longer clip it. Before, inside a console, the
  calculator tab's export printed blank pages and the report tab's printed shifted, clipped and cut off after about a
  page. When no print window opens, the report opens in its own tab, and the screen says so (`calc.exportOutcome`).
- **One Export.** Both buttons read "Export report (PDF)", with the line that says to choose "Save as PDF".
- **One time stamp:** core's `reportStamp`, such as "26 Nov 2026, 19:24 GMT-5".
- **M5.4: Reef.** His colour is Reef (`#0E8A94`), set from core's colour list on the root of each of his screens. Every
  colour on his screens reads `var(--agent)`; none reads Tide any more.
- **M5.3: big enough to tap.** On a phone, his rows, buttons, boxes, tabs and folds are at least 44 pixels.
- **His card** for the Agent Commons: `AGENT_CARD` and `VERSION` from the main entry.

**What a site should change.** Install core 0.6.0 with it. Keep importing `@waterbots/calvin/styles.css`: it now
carries core's report frame and print rules at its top. Remove any print or export workaround of your own. Read
`calc.exportOutcome` only if you draw your own Export; core's control already says what happened. A site with its own
`onExport` keeps it; the time stamp is set first.

## Changes in 0.9.0

Calvin needs `@waterbots/core` in the 0.5 series.

- **A fact is filled only when the visitor gave it (2026-11-26).** `guardCalvinReply` now checks his facts as well as his
  numbers, with core's guard on facts: the source, the treatment, the yes-or-no facts, home use, the country, the unit of
  the count and what powers the pump. A fact he asks about in the same reply is refused. One that fails is taken out and
  stays blank, so no figure rests on it. His answer has two new fields: `asking`, the key of the one thing the reply asks
  for, and `heard`, the visitor's own words for each fact he fills.
- **The door's plain facts** reach his chat (`door` on `calvinChatContext`). A site's own values are read instead of his.
  `talkedBefore` says whether the visitor has talked with him before in this visit.
- **A site with no Project Record page** passes `recordPage: false` on his project. The screen then never points to one.
- **One copy of the engine's data.** The agent and the screen are built together and share one copy of the engine and
  its data (`dist/chunks/`). A site that uses his screen and his record reader loads the data once. The engine entry is
  still one file of its own.
- No sum changed.

**What a site should change.** Pass `asked` to `guardCalvinReply` as the `asking` of his last answer, and `facts` as the
record's facts. Pass `door` and `talkedBefore` to `calvinChatContext`, and `recordPage` on his project.

## Changes in 0.8.0

Calvin accepts any `@waterbots/core` in the 0.4 series.

- **The kind of project is worked out from its facts (decided 2026-11-25).** Core's one table says what is counted. He asks for
  one plain fact at a time, and nobody is asked for a kind. A project under today's rules has `answer` (core's
  `carbonAnswer`); its `technology` is set only where the table counts it.
- **Community level treatment is counted again, treatment only included.** Institutional treatment is not set up yet.
- **A restored source** is counted once its version's conditions, and whether the water is safe, are on the record. A
  project credited under V1.0 gets an answer under each version (`answer` and `answerV1`), and each figure stands on its
  own version's conditions: while the V1.0 side waits, the seat shows V2.0 on its own, under a short label.
- **The method's conditions are facts with their source and page.** He reads them and explains them in his own words. The
  screen shows a short label where one is not met.
- **A screening that already exists keeps its answer,** with no new question. An update never changes it.
- **His tools take the project's facts, not a technology.** Where a site has a record, `calvinToolsFor(facts)`: the record
  decides, never the model. `GS4GG_CARBON_TOOLS` are for a place with no record.
- **The guards on his numbers:** `guardCalvinReply`. `addCalvinFacts` also changes a fact the visitor changes, and says which
  figures came off.
- No sum changed.

**What a site should change.** Register `calvinToolsFor(record.facts)`. Build his project with `calvinProjectFromRecord`, in the
Agent Commons too. Pass `facts`, `answer` and `answerV1` to `calvinChatContext`. Call `guardCalvinReply` on each answer; send
`returned` back once, then show `told`.

## Changes in 0.7.0

Calvin accepts any `@waterbots/core` in the 0.3 series, so he can be released on his own.

- **His chat (J5).** `@waterbots/calvin/agent` gives what a site needs to run it:
  - `CALVIN_OPENED`, the turn that opens it, so he speaks first; `CALVIN_CHAT`, the model and how long a reply may be.
  - `calvinAsks`: what is still missing, in order, project facts only. `calvinKept`: the values at their default or their
    assumed start. Both are also on the seat, as `calc.asks` and `calc.kept`.
  - `CALVIN_ANSWER_SCHEMA` and `readCalvinAnswer`: the shape of his answer, and its reader. `calc.fill(answer)` fills the
    seat; a number outside its range is refused with its message. Project facts go to the record (`addCalvinFacts`).
  - `calvinChatContext`: the block for one turn. It says what to do when his part is done at each place.
- **His files ship:** `@waterbots/calvin/prompt.md`, `knowledge.md` and `config.yaml`.
- **Value ranges (ruled 2026-11-23).** A number outside a value's range is refused where it is typed, with a message that
  names the value and the range. It is never used: the value in force goes back to what it was. A number from the
  record or an older save that is outside its range is shown with its message, and no figures show until it is put
  right. His tools refuse the same numbers in the same words. The 5.5 litres stays a method cap: a higher figure is
  kept, and the credit is capped.
- **Two top ends with no source are gone.** Litres a day has no top. Stove efficiency runs up to 100%.
- **Not covered yet.** His tools now ask for the `technology`, and the method follows it. They refuse community level
  and institutional treatment. A project whose label is not covered yet gets a sentence that says so (`notCoveredYet`
  on the project; `calvinProjectFromRecord` sets it).
- **A box in an asking panel waits** for Enter, for the person to leave it, or for a short pause. Before, the panel closed
  on the first digit.
- No sum changed.

**What a site should change.** A site that calls his tools itself passes `technology`. A site with its own chat for him
puts together core's agent rules, his three files and `calvinChatContext`, makes the call with its own key, and hands the
answer to `readCalvinAnswer`, the record and `calc.fill`. Messages for refused numbers go in `refused` on the next turn.

## Changes in 0.6.0

From 0.6.0 Calvin and Violet each have their own release. Calvin needs `@waterbots/core` 0.2.0.

- **The shared project record (J3).** Calvin reads the record and adds what he asked for and his results. People
  served keep the way they were entered.
- **His place (J2).** The `place` option, and the agent entry above. In the Agent Commons and at MCP he is told there
  is no record.
- **A count below zero on the record (W1).** Calvin is told it is wrong, not missing. The screen's words are unchanged.
- **One calculator screen (J5).** Calvin's screen and Violet's now match.
  - **Notes on values.** On the Paid site (`place: "paid-site"`) every value row and equation row takes the person's
    note, and the report lists them under "Notes on values". A read-only seat sees them and cannot write. The site
    passes `notes` (the record's `agents.calvin.notes`) and `onNotesChange`, and saves the notes with the record.
  - **Calvin's own notes.** The report on the Paid site, the Free site and in the Agent Commons carries his notes on
    the values still blank or assumed. They follow the tags the screen shows. The Paid site's report shows both kinds
    of note, each under its own label. The Free site and the Agent Commons have no note box.
  - **His tools say which values are blank or assumed.** Each tool's output gains `blankOrAssumed`: a key, a name and
    "blank" or "assumed" for each, as facts. At MCP there is no export, so the visitor's own AI says them.
  - **His colour** on the header card, through the shared `--agent` name: Tide for now.
- No sum changed.

**What a site should change (J5).** Install `@waterbots/core` 0.2.0 with it. Pass `place`. The Paid site passes `notes`
and `onNotesChange`, and keeps the notes on the record. A site with its own export puts `calc.noteLines` in it, the
person's lines (`by: "person"`) and Calvin's (`by: "agent"`) each under its own label (`NOTE_WORDS.byPerson` and
`agentNotesLabel("Calvin")`, from `@waterbots/core/notes`).

## Changes in 0.5.1

With Violet 0.5.1, for both sites. No sum changed, and every test case gives the same answer.

- **A missing value is a blank box, with no label.** In the ex-post ask, a monitoring value not yet entered has a
  blank box, its highlight and red dot, and nothing written under it. In the report's tables and on the equations, a
  value that is not there shows blank, in its value and its source cells, where it used to show "—" or
  "Not entered". A blank never counts as zero: with a monitoring value missing, no figures show.
- Where a sentence says what the sum did without a value, it stays, without the "Not entered" label. For example:
  "Eq.6 could not run; people-basis aggregate used".
- **The agent rules come from core.** Calvin reads the foundational agent rules, rules 1 to 21, from
  `@waterbots/core/agent-rules.md`. The copy in `agents/_base-rules.md` is gone. Calvin's prompt and notes now hold only
  what is different for him, in a warmer voice.
- **The tool's words.** The descriptions of his tool's inputs, and the messages the tool hands back to the agent,
  say what each fact is. They no longer list what the agent must not do; the agent rules cover that.
- **Core 0.1.2.** Calvin needs `@waterbots/core` 0.1.2, which ships the agent rules file.
- Old pointers in code comments are cleaned up. No code changed for them.

**What a site should change.** A site that loads Calvin's agent loads the rules from
`@waterbots/core/agent-rules.md`, where it loaded `agents/_base-rules.md` before. No exported name changed.

## Changes in 0.5.0

Released with Violet 0.5.0, for both sites. No sum changed, and every test case gives the same answer.

**A pinned header.** The main credit figures stay at the top while the reader scrolls: the PAA v2.0 tile in tCO₂e a
year, and for a project credited under V1.0 the Legacy V1.0 tile and the transition delta too. The smaller figures
sit right under them. Everything below can collapse: the sliders and the calculation each have a title that opens
and closes them. Both start open.

- `unpinFigureBlock` still works. Left out, the smaller figures stay pinned with the tiles. Set to `true`, the tiles
  stay pinned and the smaller figures scroll away with the page.
- On a phone (narrower than 640 pixels), only the tiles stay pinned, so the header never fills the screen.
- The pin lives in Calvin's stylesheet, `@waterbots/calvin/styles.css`, which every site already imports.

**What a site should change.**

- Keep importing `@waterbots/calvin/styles.css`. The pinned header, the phone layout and the parts that collapse are
  in it.
- The header pins to the top of the area that scrolls. A site with a fixed bar of its own at the top sets
  `--calvin-pin-top` to that bar's height, for example `--calvin-pin-top: 56px`. A site whose page colour is not
  `--card` can set `--calvin-pin-bg`.
- Nothing between the work surface and the area that scrolls may clip its overflow (`overflow: hidden` or `auto`).
  If something does, the header cannot pin.
- A site that set `unpinFigureBlock: true` can keep it: the tiles stay pinned either way. A site that wants the
  smaller figures pinned too leaves it out.
- The controls panel now holds only what the site passes in `header`, and Calvin's buttons. A site that puts an
  introduction of its own in `header` and no longer wants it there takes it out.
- `referenceCaseCount` is no longer shown. It is still accepted, so a site that passes it keeps working.
- `VersionTabs` takes `showNote`. Left out, it shows the sentence under its tiles, as before.

**What a visitor sees.**

- The controls panel holds only the site's own top and Calvin's buttons.
- The work surface ends with the calculation.
- The report's paragraph "How these figures were produced" is one sentence shorter.
- On a phone, nothing is squeezed: when a value's label would get too narrow, its tags and box move to a line of
  their own. The line about the pencil wraps as plain text.

## Changes in 0.4.1

Monitoring values are labelled by the analysis basis. No sum changed, and every test case gives the same answer. Only what the screens say, and when they show figures, changed.

**Which values the rule covers.** The maintainer is asked to confirm this list.

- The operating days: DO for a community system, DP (days the device is in the home) for a household device.
- The share of water tests that pass, M_q.
- The usage rate, U_p. Household devices only.
- The share still boiling the safe water, X_cleanboil.

**Not covered:** the metered volume, Q_m. It is a cap, and it stays optional. Left blank, no cap applies, as before. The baseline values (C_b and the stove and fuel mix) are not monitoring data, so they keep their own labels.

**Ex-ante (before the project runs).** Each value starts at its starting value and is labelled "Assumed", on the screen and in the report. The operating days start at a full year on the typed boxes, and at 347 days on the sliders. A value the person changes is their planned figure. It is still labelled assumed, and the label says where the figure will come from after the project runs.

**Ex-post (after it runs).** Each value comes from the operation log or monitoring, and is labelled so: for example, "From the operation log or sensor (V2.0 SDWS 32)". Until it is entered, its box is blank. There is no starting value and no fallback. The box has a light highlight and a small red dot. No figures are shown until every value is entered.

**Moving from ex-ante to ex-post asks again.** A figure entered ex-ante is a planned figure, not a monitored one. So a change of the run to ex-post clears the "entered" marks, and the screen asks for each value. Moving back to ex-ante keeps them.

**The "entered" flags are saved.** The analysis now saves four flags: `operationalDaysEntered`, `mQualityEntered`, `usageRateEntered` and `xCleanboilEntered`. A save never turns an entered value back into an assumed one, or the reverse.

- A saved flag is read as it stands.
- A save made before 0.4.1 has no flags. A value other than a starting value reads as entered. A starting value reads as assumed, so an older ex-post analysis may ask again for a value it holds.
- `slidersEntered` is still read from older saves, and is no longer written. The four flags replace it.

**For a site.** `CalculatorState` has a new field, `missingMonitoring`: the values an ex-post run still needs. It is empty on an ex-ante run. The agent's page context tells Calvin there are no figures, and not to offer a stand-in.

## Changes in 0.4.0

From the maintainer's walk of the open site (2026-11-16). No sum changed, and every test case gives the same answer.

**Two new settings on `useCalculatorState`.** Both are off by default, so a site that passes neither sees no change.

- `unpinFigureBlock: true` lets the block of headline figures above the equations scroll away with the page. By default it stays pinned at the top.
- `hideExportButton: true` hides Calvin's two export buttons: "Export report (PDF)" in the controls panel and "Export (PDF)" on the report tab. The report itself still shows.

**A new project fact, `pumpPower`.** The site passes what powers the pump: `"hand"`, `"gravity"`, `"solar"`, `"diesel"` or `"grid"`. For diesel or grid power, the screens ask for the pump's yearly emissions (tCO₂e) and show no figures until they are entered. Left out, the activity emissions stay zero, and the screens say when zero is right. The entered figure is saved in the analysis as `activityEmissions`.

**What a visitor sees.**

- The fNRB source is named ("A6.4-AMT-009 Table 3 (national default)"), and the screens say its values come from MoFuSS.
- The tag key sits behind an info icon, in four plain lines. The "derived" tag is now "calculated". Visitor text says "methodology" throughout.
- A value entered now that monitoring or a baseline survey must prove later shows both marks, for example "ENTERED · MONITORING", with one plain line.
- The sliders read "Assumed: [value], a cautious estimate.", with one line on which way credits move. Their citations sit behind an info icon. The drinking-water slider says how a project claims more: a Water Consumption Field Test, up to the 5.50-liter cap (V2.0 SDWS 29, p.65; Annex 2, p.89).
- Planned production stays blank until given, and is asked in plain words.
- On the screening view (`exAnteOnly`), C_b is shown, not typed. V2.0 sets no default for it (SDWS 12, p.53), so the screen says 0% is the most generous value and that the baseline survey sets it later.
- The DAF row opens to show its working: the tool and its version, the inputs, Table 03 and the country's row. BAU_y is listed under "where".
- Starting values follow project details that arrive after the calculator opens. A value the person changed stays.
- Long symbols no longer run into their titles, notes wrap, and every equation number uses one small style.
- The Beta footer is just the word "Beta".

## Changes in 0.3.0

**Before you upgrade, a site that shows the transition must pass `creditedUnderV1: true` on every project credited under V1.0.** From 0.3.0, a project without it gets the V2.0-only view. Its transition, and the ask for its filed V1.0 fNRB, stop showing.

- New: the V2.0-only view for a new project, on the work surface and in the report (see "New projects and transitioning projects" above).
- `ReportView`: `legacyER` and `waterfall` may be left out. The report then covers V2.0 only.
- `CalculatorState` has `transition`: true when the screens show the transition.
- Fixed: Calvin's chat context no longer fails while a transitioning project's filed V1.0 fNRB is missing.
- Fixed: the figure tiles fit the width of their panel and no longer overlap at laptop width.
- Calvin needs `@waterbots/core` 0.1.1. Core's only change is its package file, which no longer has a `url` line.

No sum changed. The engine version and every test case stay as they are.

## Notes

Since the seed landed, this repo is Calvin's home. Changes are made here, by pull request. `scripts/check-seed.mjs` proves what arrived against the commit where the seed landed, so later changes are allowed.

- Version 0.15.0 (the maintainer's CalcCalvin board of 31 Dec 2026; core 0.12.26 with it). Nothing he computes changed. His centre screen answers three questions, in the same order as Violet's, from core's shared parts: what we are calculating (his yearly credit in tonnes, pinned at the top; a project credited under V1.0 keeps its two version tiles there), where the project information lives (the record's facts, and "Open the record" when the site passes `onOpenRecord`), and how it is worked out (one plain line, its steps folded under it from his engine's own result, V2.0's ER = (BE_CB − PE) − LE). The sliders are the expected project performance. `asking`, his chat's last asked key, marks the box it names the module frame's way (the water the system makes, `meteredVolumeL`). With sliders on, the smaller figures, the key to the tags and the equations are the method's working, shown with Show notes; with sliders off (the paid site, an ex-post run) the equations stay in view, since the values are typed there. `calvinProgress` gives the frame's count of his performance values given. `unpinFigureBlock` is still accepted and no longer used; the V2.0-only tile and its sentence are gone (the hero says the method).
- Version 0.14.8 (the maintainer's walk of 25 Dec 2026; core 0.12.6 with it). Nothing he computes or says changed. His built stylesheet carries core's report frame as of 0.12.6, whose rule shows a report inside `report-preview` whatever order the stylesheets land in, so the paid Library's kept report opens (core F4.40).
- Version 0.14.7 (the maintainer, 18 Dec 2026, how a free screening works; **not released**; core 0.12.0 with it). Nothing he computes changed. His turn takes `waits` (core's `taskWaits`): opened before his part he says what he does and asks for no value.
- Version 0.14.6 (the fix batch after the walk of 15 Dec; the maintainer, 16 Dec 2026; **not released**; core 0.11.0 with it): nothing he computes changed. A households count with no size of its own is turned into people with the country's default from his table, said as a default, never asked. The table now lives in one place, the data-only package `@waterbots/data` (0.1.0; the maintainer's ruling of 16 Dec), which core reads too: there is no copy and no test keeping two in step. His engine's build folds the table into the engine file, so the engine still imports nothing from core and loads with no core installed. His turn takes the part's state (`part`), so a finished part opens with facts. The dependency on core moves to the 0.11 series (pin `~0.11.0`). After the attack on the pull request (16 Dec): the project's name reaches his prompt quoted, on one line and cut at 280 characters, marked as data (core's `personText`), and his dependency on `@waterbots/data` is pinned to `0.1.0` exactly. The site makes his calls: it uses core's `answerWithin` for the follow-up to a waiting reply.
- Version 0.14.5 (one console, round 3; the maintainer, 14 Dec 2026; **not released**; core 0.10.0 with it): nothing he computes changed. His own seal pack reads back into his inputs (`calvinPackInputs(pack, project)` gives the saved analysis his screen opens with, and the names of the inputs carried), so a site opens his calculator with the screening's inputs. A number outside the range its own box takes is left out, since the pack comes from a seal a visitor sent. Only inputs cross; the facts the record owns stay the record's. The dependency on core moves to the 0.10 series (pin `~0.10.0`).
- Version 0.14.4 (one console, round 1; the maintainer, 12 Dec 2026; **not released**; core 0.9.0 with it): nothing he computes changed. The dependency on core moves to the 0.9 series (pin `~0.9.0`). His inputs are handed out (`useCalculatorState`'s `onInputsChange`) and he writes his own seal pack (`calvinPack`, from `@waterbots/calvin/screen`), so his inputs cross from the free site as Violet's do. V14 runs core's made-up projects (`@waterbots/core/sameNumbers`).
- Version 0.6.0. Not published. Nothing in this repo goes to npm yet; the package is marked `private`.
- The build writes plain files for a bundler to pick up. Apart from `dist/engine.js` and `dist/screen.js`, they do not run on their own in Node.
- Apache License 2.0. See `LICENSE` and `NOTICE` in this folder.
