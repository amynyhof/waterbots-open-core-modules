# @waterbots/violet

Violet is the volumetric water benefits agent. Her colour is Orchid (`#A457D4`).
She counts the water a project provides, by the methods in Volumetric Water Benefit Accounting 2.0 (VWBA 2.0).
VWBA is a way to count the water a project gives back.

**Built here, not seeded.** Session C builds Violet in this repo, step by step (plan steps V7 and V8).

## What is in it

- `src/d3/`: D-3, the Volume Provided method, for household or community water supply. The engine does every sum.
  Every value says where it came from, and every step cites the guidebook by section and page.
- `src/screen/`: the D-3 screen. Before the project runs, it shows sliders. After it runs, it shows typed boxes for
  monitoring data. It computes nothing.
- `src/agents/violet/`: Violet's prompt, settings and knowledge notes.
- `src/agent/`: her calculator tool. The tool calls the engine; Violet does no sums.
- `src/record.ts`: how Violet reads the shared project record, and adds the facts she asked for and her results (J3).
- `src/doors.ts`: where Violet works. It gives way to core's places and the agent map (J2).

## Entries

- `@waterbots/violet/engine`: the maths alone. No React.
- `@waterbots/violet/screen`: the screen. Needs React.
- `@waterbots/violet`: everything.
- `@waterbots/violet/styles.css`: her screen's styles (0.5.1). A site imports it, with `@waterbots/core/base.css` when
  the site has no WaterBots design system of its own.

## Water and carbon

The water and carbon calculators sit side by side. They are never added together. Whether one project may claim
both is an open question (N14 in `BUILD_PLAN.md`).

## Changes in 0.14.1

The builder's walk of the live free site, 31 Dec 2026 (core 0.12.27 with it). Her two choices, how the volume is worked out and full or limited access, carry the asked mark the module frame's way, as her boxes do (F4.66). Nothing she computes changed.

## Changes in 0.14.0

The maintainer's CalcViolet board, 31 Dec 2026 (core 0.12.26 with it). Nothing she computes changed. Her screen reads as Calvin's, from core's shared parts: what we are calculating (water provided to people, in million litres a year, from her engine's m³), the record's facts (and "Open the record" when the site passes `onOpenRecord`), the expected project performance (her slider, or her typed box on the paid site), and how it is worked out (one plain line, its steps folded under it from her engine's own values). `asking`, her chat's last asked key, marks the box it names the module frame's way. Her smaller figures, her step rows and what must be true for the method are her working, shown with Show notes. `violetProgress` gives the frame's count of her performance values given. Her old tile and its styles are gone.

## Changes in 0.13.9

The maintainer, 25 Dec 2026 (F4.41): her screen is drawn from core's one calculator frame, laid out as Calvin's templates. Her own title and card are gone; her slider and her paid typed box have Calvin's line (label, tag, box, unit); her tags are his; her step-by-step is his fold-open rows, each with its note on the paid site. Nothing she computes changed.

## Changes in 0.13.8

The maintainer, 25 Dec 2026: no "Draft — pending expert review" anywhere. `D3_STATUS` and the result's `status` are gone; her screen, her report and her page context say nothing about a draft or an outside expert. Nothing she computes changed.

## Changes in 0.13.7

The maintainer, 18 Dec 2026, how a free screening works; **not released**; core 0.12.0 with it. Nothing she computes changed. Her turn takes `waits` (core's `taskWaits`): opened before her part she says what she does and asks for no value.

## Changes in 0.13.6

The fix batch after the walk of 15 Dec (the maintainer, 16 Dec 2026; **not released**; core 0.11.0 with it). A households count with no size of its own is turned into people with the country's default from the carbon calculator's table, and the people source says it is a default; she asks for the size only where the country has none, and then never guesses it. Her turn takes the part's state (`part`). The dependency on core moves to the 0.11 series (pin `~0.11.0`). After the attack on the pull request (16 Dec): the project's name reaches her prompt quoted, on one line and cut at 280 characters, marked as data (core's `personText`). The site makes her calls: it uses core's `answerWithin` for the follow-up to a waiting reply.

## Changes in 0.13.5

One console, round 3 (the maintainer, 14 Dec 2026; **not released**; core 0.10.0 with it): nothing she computes changed. Her own seal pack reads back into her inputs (`violetPackInputs`), and her screen opens with them (`carried`, on `D3Screen` and `useD3State`). A number outside the range its own box takes is left out (`D3_RANGES`), since the pack comes from a seal a visitor sent. Only inputs cross; the people served and the access level stay the record's. The dependency on core moves to the 0.10 series (pin `~0.10.0`).

## Changes in 0.13.4

One console, round 1 (the maintainer, 12 Dec 2026; **not released**; core 0.9.0 with it): nothing she does changed. The dependency on core moves to the 0.9 series (pin `~0.9.0`). A new test (V14) proves that a project filled in on core's record form gives her the same inputs and the same figure after the crossing, on core's made-up projects (`@waterbots/core/sameNumbers`). She writes her own seal pack (`violetPack`, from `@waterbots/violet/screen`).

## Changes in 0.13.3

(The walk of 7 Dec 2026; **not released**; core 0.8.3 with it.) A safety of the source the visitor states in ordinary conversation is kept (core's guard reads the words), her reply and chips are in American spelling, and her prompt and knowledge say "liters". No sum changed. Added: when the source is treated at one point and its safety is not said, her screen waits and asks it (no figure, no "held for now"); the screens' own text is in American spelling ("liters", "meters").

## Changes in 0.13.2

The walk of 6 Dec 2026, F1.70 (the maintainer's ruling; **not released**; core 0.8.2 with it). Her calculator counts an existing water source that is not safe before treatment, where the project treats the water (for example chlorine where people collect it): the safe water provided without the project is zero, so the whole treated volume is the volume provided. It is the maintainer's reading of VWBA 2.0, Appendix D, D-3, p.45, adopted 6 Dec 2026, to be reviewed in the VWBA work. When the source is safe, or its safety is not given, it stays not covered yet. Water people collect at a public or community point counts the same as water used at home (D-3, p.45): home use is asked as drinking, cooking or other household needs, wherever they collect it, and only "no" (not used for those needs at all) is another kind of project. Her notes and the D-3 spec say so.

## Changes in 0.13.1

One record, the whole journey (the maintainer, 5 Dec 2026). Nothing she does changed. Only the dependency on core moves, to the 0.8 series (pin `~0.8.0`), because core 0.8.0 removes the region and changes who asks for each fact. Home use stays with the team lead.

## Changes in 0.13.0

Family 4, the new look, core's round (the maintainer, 3 Dec). It needs core 0.7.1 (pin `~0.7.1`). **She declares what she
brings to the rails:** `VIOLET_BRINGS` (from the package entry): the volumetric water benefits calculator, a tool under
Quantify, on a project where the D-3 method applies (`methods: ["vwba-d3"]`). A site gathers it with core's `gatherBrings({ violet: VIOLET_BRINGS, … })` once and passes the result to `railView` as
`options.brings`. No sum, no screen and no prompt changed.

## Changes in 0.12.3

Family 4, the console's second pass, slice 1 (the maintainer, 3 Dec). It needs core 0.7.0 (pin `~0.7.0`). Only the pin
moved: no sum, no screen and no prompt changed. **Checked for a rail part and found none**: her `D3Screen` is one centre
screen, so the move of Calvin's controls out of the rail (Calvin 0.12.0) has no match here.

## Changes in 0.12.2

Family 4, core's next round (the maintainer, 1 Dec). Words only: no sum, no screen and no prompt changed. It still
needs core 0.6.6 or later in the 0.6 series (pin `~0.6.6`).

- **Her own words.** Her code comments and this README call her figure a volumetric water benefit. Her package entry
  and the top of her `config.yaml` call her the volumetric water benefits agent.

## Changes in 0.12.1

Family 4, core's next change (rule 53). It needs core 0.6.6 or later in the 0.6 series (pin `~0.6.6`), whose report
names her section "Volumetric water benefits estimate". No sum changed.

- **The pathway's name.** Her pill reads "Volumetric water benefits". Her figure is "Volumetric water benefit" on her
  headline, under her tiles, in her screen's labels and in her notes. Her report part's title is "Volumetric water
  benefit report", and her assumed values are "listed with the volumetric water benefits estimate". Her chat's block
  names it the same way.
- **Her own words** (the maintainer, 1 Dec). Her prompt, this README, her rulings page and her package's description
  call her the volumetric water benefits agent.

## Changes in 0.12.0

From Session A's export of core 0.6.4 (family 4, rules 45 to 49). It ships as soon as it is ready (the maintainer, 30 Nov). It needs
core 0.6.5 or later in the 0.6 series (pin `~0.6.5`). No sum changed.

- **Her rows point to the numbered sources** wherever a line cites the guidebook, at its start or inside it (rule 47).
- **One unit form**: "a year" (`unitWords`).
- **Her own Export** shows the full record when the site passes it, by `record` or in her state, and takes the same
  footer lines as every report (`reportFooter`: `kept`, `contact`).
- **Each thing once** (rule 47): an assumed value, such as the days of access in a year, shows once, in her assumed
  list; her working and her notes point to it.
- **Her own words and number style are exported** (`D3_OPTION_WORDS`, `D3_VIEW_WORDS`, `d3Shown`), and her report part
  takes them when a site passes none, so no site holds her words.
- **Her chat's block only from her screen's run** (`violetRunContext(d3.run, turn)`), so her chat, her screen and her
  report give one figure (the coach, 29 Nov). With no screen open, pass `recordD3Run(record)`.
- **Removed: `violetChatContext`.** It took any input and result, so a site could give her chat a figure that differs
  from her screen and her report (the outside review of 30 Nov). It is gone, as Calvin's old tools were; that is why the
  number is 0.12.0.

**What a site should change.** Install core 0.6.5 with it. Replace each `violetChatContext({ ...turn, input, result })`
with `violetRunContext(d3.run, turn)`, or `violetRunContext(recordD3Run(record), turn)` where no screen is open.
The paid site passes `reportFooter={{ kept: null, contact }}`.

## Changes in 0.11.0

From the walk of 29 Nov (family 4, rules 43 and 45 to 52). It needs core 0.6.4 or later in the 0.6 series. No sum
changed.

- **Her part of core's one report** (`violetReportPart`): her section (the water estimate), and her full working for
  the appendix at the same depth as Calvin's: her inputs with where each came from and its source, her steps, her notes,
  and what must be true for the method. Each guidebook line points to the guidebook by its number and page. Her
  version and her D-3 engine's are in the one table. `D3Report`, her own Export, is the same frame with the project
  record and her part only. The masthead's day is the day of the export.
- **One calculator run** (the maintainer, 29 Nov), as Calvin's. Her chat reads the same run as her screen:
  `violetRunTools(() => d3.run)` on a site with her screen, `violetRecordTools(record)` with a record and no screen,
  and `violetFactsTool` (`VIOLET_TOOLS`) with only what the person gave, put on her screen's starting input with the
  same fill her chat uses. `computeD3Tool` and `violetToolsFor` are kept, deprecated.
- **Her answers carry chips** (rule 43), as every other agent's do.
- **Her pin** on core is `~0.6.4`.

**What a site should change.** Install core 0.6.4 with it. Register her tools from `violetRunTools(() => d3.run)`
where her screen is open, `violetRecordTools(record)` where it is not, and `VIOLET_TOOLS` with no record. A screening report takes her part from
`violetReportPart` and gives it to core's `ScreeningReport`. Show the chips in her answer.

## Changes in 0.10.2

Family 4, 28 Nov. It works with any core in the 0.6 series. No sum changed.

- **In print, her closing sections stay with the footer** (core's report frame, which her stylesheet carries).

**What a site should change.** Nothing. Install core 0.6.2 with it.

## Changes in 0.10.1

From both sites' walk of 0.10.0 (family 4, 28 Nov). It works with any core in the 0.6 series; core 0.6.1 brings the
tab mode. No sum changed, and her printed report is unchanged.

- **Export on a small or built-in screen** (shared rule 22). A site running in a browser built into an app passes
  `exportMode="tab"`, and her Export opens the report in its own tab, with no print window. With no mode, a screen
  under 600 pixels does the same. The line beside the button says which it will do, in core's words.
- **Readable text** (shared rule 21). Her body text is 16 pixels, and no text is under 14: her figure tile's tags were
  8. A box's text is 16, so a phone does not zoom in. No text uses the faintest grey, which can fail the contrast test,
  and her tile's figure reads as a darker shade of Orchid (`--agent-text`).
- **Big enough to tap at every width** (shared rule 20), not only on a phone: her buttons, boxes and folds are at least
  44 pixels.

**What a site should change.** Install core 0.6.1 with it. Pass `exportMode="tab"` when the site runs in a browser
built into an app.

## Changes in 0.10.0

Family 4, Console and surfaces. It needs `@waterbots/core` in the 0.6 series. No sum changed.

- **Her report is on core's one report frame**, with the same header, sections, notes table and footer as Calvin's. Her
  words in each section are unchanged; the frame adds its shared section names ("Project details", "How these figures
  were produced", "On the use of these figures") and a result section, "Volumetric water benefit — result".
- **Her export prints in full inside any console**, through core's print part. Before, inside a console, it printed
  shifted, clipped and cut off after the first page. When no print window opens, the report opens in its own tab, and
  her screen says so.
- **One Export:** "Export report (PDF)", with the line that says to choose "Save as PDF" (`SCREEN_WORDS.export` is
  core's word now).
- **One time stamp:** core's `reportStamp`, in place of a UTC time code. It is set before a site's own `onExport`
  too; before, that export had no date.
- **Every note the person wrote** is in her export, as in Calvin's: a note on a value her report no longer shows is kept,
  named by the label the note kept.
- **Her colour** is set from core's colour list (Orchid, `#A457D4`) on her screen's root. Her own `--orchid` token is
  gone; her stylesheet reads `var(--agent)`.
- **Big enough to tap:** on a phone, her buttons, boxes and folds are at least 44 pixels (they were 36).
- **Her card** for the Agent Commons: `AGENT_CARD` and `VERSION` from the main entry. Her `config.yaml` version is
  the package's own now.

**What a site should change.** Install core 0.6.0 with it. Keep importing `@waterbots/violet/styles.css`: it now
carries core's report frame and print rules at its top. Remove any print or export workaround of your own. A site that
set `--orchid` sets nothing now; her colour comes from core's list.

## Changes in 0.9.0

Violet needs `@waterbots/core` in the 0.5 series.

- **A fact is filled only when the visitor gave it (2026-11-26).** `guardVioletReply` now checks her facts as well as her
  numbers, with core's guard on facts: the source, the treatment, the yes-or-no facts, home use, the unit of the count
  and the access level. A fact she asks about in the same reply is refused. One that fails is taken out and stays blank.
  Her answer has two new fields, `asking` and `heard`.
- **The door's plain facts** reach her chat (`door` on `violetRunContext`). A site's own values are read instead of hers.
  `talkedBefore` says whether the visitor has talked with her before in this visit, so her first turn never greets
  them as someone she has met.
- **A site with no Project Record page** passes `recordPage={false}` to `D3Screen`. The screen then never points to one.
- No sum changed.

**What a site should change.** Pass `asked` to `guardVioletReply` as the `asking` of her last answer, and `facts` as the
record's facts. Pass `door` and `talkedBefore` to `violetRunContext`, and `recordPage` to her screen.

## Changes in 0.8.0

Violet accepts any `@waterbots/core` in the 0.4 series.

- **The kind of project is worked out from its facts (decided 2026-11-25).** Core's one table says what is counted. She asks for
  one plain fact at a time, and nobody is asked for a kind.
- **A restored source is its own answer,** and takes off the water before the project. When the source changes, that water is
  asked again.
- **A project she does not count** shows the maintainer's one sentence. A blank fact shows no figure, and what is said
  meanwhile still fills her screen.
- **Her tool takes the project's facts, not a technology.** Where a site has a record, `violetToolsFor(facts)`: the record
  decides, never the model. `VIOLET_TOOLS` are for a place with no record.
- **The guards on her numbers:** `guardVioletReply`. `addVioletFacts` also changes a fact the visitor changes, and says which
  figures came off.
- A project that already exists keeps its answer. No sum changed.

**What a site should change.** Register `violetToolsFor(record.facts)`. In the Agent Commons, start her temporary record with
core's `newProjectRecord` and pass it as `record`: until the source and the treatment are on it, no figure shows. Call
`state.fill(reply.values, reply.facts)`, so a source that changes clears the water before the project. Call
`guardVioletReply` on each answer; send `returned` back once, then show `told`.

## Changes in 0.7.0

Violet accepts any `@waterbots/core` in the 0.3 series, so she can be released on her own.

- **Her chat (J5).** The package gives what a site needs to run it:
  - `VIOLET_OPENED`, the turn that opens it, so she speaks first; `VIOLET_CHAT`, the model and how long a reply may be.
  - `violetAsks`: what is still missing, in order, project facts only. `violetKept`: the values at their default or their
    assumed start.
  - `VIOLET_ANSWER_SCHEMA` and `readVioletAnswer`: the shape of her answer, and its reader.
  - `violetRunContext`: the block for one turn, from her screen's run. It says what to do when her part is done at each place.
- **Filling her screen from an answer.** `useD3State` (`@waterbots/violet/screen`) holds her state, as Calvin's hook does.
  A site calls it, passes it to `D3Screen` as `state`, and calls `state.fill(answer)`: her way of counting, days, litres,
  flow and hours. A number outside its range is refused with its message. Without it, her screen works as before.
- **What she can see of her screen:** `state.pageContext()`, or `violetPageContext`.
- **Her files ship:** `@waterbots/violet/prompt.md`, `knowledge.md` and `config.yaml`.
- **Value ranges (ruled 2026-11-23).** A number outside a value's range is refused where it is typed, with a message that
  names the value and the range. After the project runs, 400 days gets the message and no figure; before, the sum used
  365. Her tool refuses the same numbers in the same words, and `d3Refusals` lists them for a host. Her engine still holds
  days and hours at a year's end, as a last guard; nothing in this package sends it such a number.
- **On a phone** her tile stays at the top of the screen. The parts inside a fold have space between them.
- No sum changed.

**Which projects call her.** Core's map calls her for the kinds of project that give people water. It does not call her for
treatment, which is not covered yet, or for another kind of project. A new or alternative supply calls her only where
people use the water at home.

**She refuses the same projects at every door** (`d3Stop`). Her tool now asks for the `technology`, and for `homeUse` when it
is a new or alternative supply. It refuses treatment, as Calvin's tools do. In the Agent Commons her chat asks for the kind of
project first. A site keeps her temporary record there, adds `reply.facts` to it with `addVioletFacts`, and passes it as
`record`. Her screen then shows a sentence in place of the calculator for a project she does not count.

**What a site should change.** Install core 0.3 with it. A site that shows her when its own rule says so can read her call on
core's map instead: she is called once Bridget has finished.

## Changes in 0.6.0

From 0.6.0 Calvin and Violet each have their own release. Violet needs `@waterbots/core` 0.2.0.

- **The shared project record (J3).** `d3InputFromRecord` reads people served as entered, the access level and the
  water before the project. `violetNeeds` lists what the record still lacks. `addVioletFacts` adds what the person
  gave her, and `addVioletResults` writes her input and her figure, with its status. Her screen takes `record` in
  place of `project`.
- **Her place (J2).** `readsProjectRecord` and `handsBackTo` take core's `Place`. `violetCall` reads her call on
  core's agent map. An unlikely water pathway's calculator is not called (W2). The old door names, `carbonShowsBeside`
  and `WATER_ALWAYS_SHOWS` still work, so a site keeps working until it moves. Nothing in this package uses them.
- **One calculator screen (J5).** Her screen now matches Calvin's.
  - **The header card** stays at the top. It holds her volumetric water benefit in a tile like Calvin's, with her draft
    label on it, three smaller figures and a source line. Under it: the project facts, the anticipated performance, the
    calculation step by step (each sum folds open to show its formula) and what must be true for the method. Each
    part folds.
  - **Sliders or typed boxes**, as on Calvin's screens: the Free site keeps sliders; the Paid site gets typed boxes
    before the project runs. `exAnteSliders` lets a site choose.
  - **Notes on values.** On the Paid site every value takes the person's note, from `record.agents.violet.notes` (or
    `notes`), and `onNotesChange` hands them back. Her report on the Paid site, the Free site and in the Agent Commons
    carries her own notes on the values still blank or assumed (`violetAgentNoteLines`). The Paid site's report
    shows both kinds of note, each under its own label. The Free site and the Agent Commons have no note box.
  - **Her tool says which values are blank or assumed.** Its output gains `blankOrAssumed`: a key, a name and "blank"
    or "assumed" for each, as facts. At MCP there is no export, so the visitor's own AI says them.
  - **Her report.** "Export (PDF)" prints her report alone, as Calvin's does. `hideExportButton` and `onExport` work
    as his do.
  - **Her colour, Orchid,** on the header card, through the shared `--agent` name. A site with a fixed top bar sets
    `--wb-pin-top`.
  - Her engine's own note on a value now sits under its source.
- No sum changed.

**What a site should change (J5).** Install `@waterbots/core` 0.2.0 with it. Pass `place`. A site with its own export
passes `hideExportButton`, as it does for Calvin, and puts her notes (`violetAgentNoteLines`) in it under
`agentNotesLabel("Violet")`, from `@waterbots/core/notes`. The Paid site keeps the person's notes on the record.

## Changes in 0.5.1

With Calvin 0.5.1, for both sites. No sum changed.

- **"Calculated".** A value worked out from other values is tagged `calculated`, as in Calvin. The four tags are
  `entered`, `default`, `calculated` and `assumed`. `Origin` changes from `"derived"` to `"calculated"`, and
  D-3's engine version is 0.1.1.
- **A missing value is a blank box, with no label.** On the screen, a value still awaited shows blank in its box, in
  the table and in its tag and note cells. A blank never counts as zero: the benefit shows only when every value it
  needs is given. The engine still marks an awaited value with `AWAITING` in its notes, for the agent; the screen
  never shows it.
- **"More to learn".** `CarbonReading` is `"likely"`, `"more to learn"` or `"unlikely"`. `"not enough known"` is
  gone.
- **A stylesheet.** `@waterbots/violet/styles.css` styles her screen with the same tokens, spacing and table style as
  Calvin's, and Orchid as her accent (`--orchid`, which a site may set). Every rule sits under `.violet-d3`.
- **The agent rules come from core.** Violet reads the foundational agent rules, rules 1 to 21, from
  `@waterbots/core/agent-rules.md`. The copy in `agents/_base-rules.md` is gone. Violet's prompt and notes now hold only
  what is different for her, in a warmer voice.
- **The tool's words.** The descriptions of her tool's inputs say what each fact is. They no longer list what
  the agent must not do; the agent rules cover that.
- **Core 0.1.2.** Violet needs `@waterbots/core` 0.1.2, which ships the agent rules file.
- Old pointers in code comments are cleaned up. No code changed for them.

**What a site should change.** A site that loads Violet's agent loads the rules from
`@waterbots/core/agent-rules.md`, where it loaded `agents/_base-rules.md` before. Import
`@waterbots/violet/styles.css`. Read `"calculated"` where it read `"derived"`, and pass `"more to learn"` where it passed `"not enough known"`. No exported name changed.

## Changes in 0.5.0

Violet's first release, with Calvin 0.5.0, for both sites. No sum changed.

- **People served come from the project record, the way Calvin takes them.** Only a count above zero counts, with
  whether it counts people or households, and people per household when the record has them. When the record's
  count arrives or changes after the screen opens, the screen follows it. When it is missing, the screen names
  what is missing and says to fill it in on the project record. The screen has no box of its own for it.
- **"Draft — pending expert review".** The screen shows this label under its title. Every D-3 result carries it as
  `status`, so a report or answer built from a result shows it too. Violet's prompt tells her to say so.
- New on the screen entry: `recordPopulation`, `followRecord` and `missingPopulationFacts`.

## Checks

D-3 is tested on invented projects worked out by hand, each step cited. An outside expert checks the module once
the prototype is up. The spec is in `docs/vwba-d3-spec.md`.

Not published. Apache License 2.0. See `LICENSE` and `NOTICE` in this folder.
