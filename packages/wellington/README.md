# @waterbots/wellington

Wellington, the Team Lead. He hosts the desk, sits beside the record form while the person fills it in, explains each field
and points to the one he is asking about, and introduces them to the colleague who helps next. He writes no fact. He leads from core's agent map. He has no tool.

**Built here, not seeded.** It comes from the open site's own files (J5, 2026-11-25), carried and checked.

## What it holds

- `src/agents/wellington/`: his own words. `prompt.md` is his instructions; `primer.md` is his own part of the primer;
  `free-site.md`, `paid-site.md`, `lobby-chat.md` and `home.md` are the few lines that fit one place only. `config.yaml` says what
  he reads. `npm run build:text` turns them into code; a test fails while the two differ.
- `wellingtonInstructions(place, shared)`: his instructions for his place, the same bytes every time. His first line
  names his real place, from core's `Place`. The site hands in rules 1 to 21 (core's `agent-rules.md`, whole), the
  roster part of the shared primer, the plain-words list and its examples, and the build status sheet. The colleagues
  he names come from core's crew list.
- `projectTypesText`: the twenty water stewardship activity types and "none of these", as he reads them. The words are
  core's one copy (`@waterbots/core/projectWords`).
- `readWellingtonAnswer` and `WELLINGTON_RESPONSE_SCHEMA`: his answer's shape and the checks on it. A route and the one
  field he is asking about (`asking`, a row of core's record form) are fields from closed lists; the site acts on them,
  never on his words. His answer carries no project fact.
- `mapNote`, `mapBlock`, `stepEndNote`, `stepEndRoute`, `guardRoute`, `saysAllDone`: how he reads core's map and hosts
  by step. `readMap` checks a map that came from the browser.
- `wellingtonBlocks` and `checkWellingtonTurn`: the blocks for one turn, in order, and what to do with his answer: show
  it, ask the same question once more, or say it could not be shown.

**No kind, no class, no type picked (decided 2026-11-25 and 12 Dec).** The person fills in where the water comes from,
whether it is treated and where, and whether people use it, on core's record form. Core works out the type and how the
project is counted. He never asks for a kind or a class.

## What a site must do

1. Build his instructions with `wellingtonInstructions(place, shared)`, for the place he is at. Hand in the status sheet
   as you hold it.
2. Run core's `agentMap` on the shared record and give him `mapNote(record, map)`. Give him what Phoebe found as
   `FoundPathway` lines, never her sentences.
3. Put `wellingtonBlocks(...)` after his instructions. Read his answer with `checkWellingtonTurn(...)`: show it, ask once
   more with `pass: 2`, or say it could not be shown.
   Pass `messages`, the visitor's own messages (read only to know whether he has spoken), and `door`, the door's plain facts.
4. Outline the field he names: pass `answer.asking` to core's `RecordForm` as `asking`. Write nothing from his answer.
5. Read his answer chips with core's `readChips` (already done in his answer) and draw them yourself.

**Remove:** your own copy of his instructions, his answer's checks, the project types and classes, the map's reading,
the step notes and the route guards; any question for a class, and the class field in his answer.

## Versions

- 0.12.8 (31 Dec 2026, sprint 2; core 0.12.27 with it): the record he sees takes core's own readings of her newest words (`prefillForm`, with no fills of his), so a stage or a start date she gave in that message is not listed as still blank, and he never says another agent will ask it (F1.182); his fill instructions name `placeWords` for a town, district or region she gives, so "near Kisumu" reaches the record (F1.183).
- 0.12.7 (29 Dec 2026, sprint 1; core 0.12.16 with it): his list of the record's facts says "where the project treats the water", her words of 29 Dec.
- 0.12.6 (26 Dec 2026, sprint 1; core 0.12.12 with it): from the builder's second test round, the record note no longer tells him to say he sees a box she filled; boxes filled from what she told him are not hers, and he says she changed one only when a block says so (F1.146).
- 0.12.5 (26 Dec 2026, sprint 1; core 0.12.11 with it; 0.12.4 was never released and ships here): from the builder's twelve test walks, he never says he noted or took a fact (core's line says what went in), never asks the same field three turns running, and points to Phoebe only when the record has what she needs (F1.139 to F1.141).
- 0.12.4 (26 Dec 2026, sprint 1; never released, shipped in 0.12.5): his hard rule 4 matches the ruling of 25 Dec. He asks in the chat, never asks the person to fill in the record or a box, and never says who filled a box, only what the record now holds (F1.135, F1.116).
- 0.12.3 (the maintainer's evening walk of 25 Dec 2026; core 0.12.8 with it): he asks in the chat and never asks for the record to be filled in; when the record opens, by a press or the person's first answer (`recordOpened`), he introduces it and says both ways once; scope only when a project falls outside it, and never beta; never the household size (F1.122 to F1.125, F1.134).
- 0.12.2 (the maintainer, 25 Dec 2026; core 0.12.7 with it): on every project, wherever it started, he gathers the name, a short description in the person's own words and how many people it serves before any hand-over. A word or two is not a description yet (F1.120).
- 0.12.1 (the maintainer's walk of 25 Dec 2026; core 0.12.6 with it): after a line carried in from the lobby, he fills a short description in the person's own words when the box is blank, and leaves it blank when their words say nothing about the project (F1.115).
- 0.12.0 (the maintainer's walk of the live free site, 24 Dec 2026; core 0.12.5 with it): no "Keep chatting" chip in the lobby, because chatting is all the lobby does (F1.109). A person's turn may carry `orient`: their line came in from the lobby and the record has just opened, so he orients them before he answers (`CARRIED_ORIENT_NOTE`, F1.112).
- 0.11.0 (the maintainer's walk of 23 and 24 Dec 2026; core 0.12.4 with it): one next step everywhere. On the record he names the one next step the map gives; once a colleague is ready he asks for no box and calls none "next". He says the person can tell him in the chat or fill a box in. The first time the screen splits (`{ at: "record", first: true }`) he orients them: the team uses tools to guide them through impact funding, and his is the Project record. Hosting, his words offer the way core draws (`hostNote` reads the map). On Dispatches he asks no field.
- 0.10.0 (the maintainer, 22 Dec 2026, his hello on landing; core 0.12.3 with it): `Opened` has `{ lands: "dispatches", visits }`. Each time the person opens his Dispatches he says what it is for and the one thing to do there; a later visit is one short line. The note is core's `landingNote`. He routes nowhere on it, because the next step's button is already on the page.
- 0.9.0 (the maintainer, 18 Dec 2026, how a free screening works; **not released**; core 0.12.0 with it): he hosts. `Opened` has `{ host }` in place of `{ handoff }`, and `hostNote` in place of `handoffNote`: on a colleague's page opened before its task is ready he says, in two or three short sentences, where the person is, the one thing needed next and the way back, and he routes nowhere. When he hosts, the map's block says the Project record is another page and he names one fact (`mapBlock`'s `away`).
- 0.8.1 (the walk of 16 Dec; **not released**; core 0.11.1 with it): the `fill` field says that a box sent there is filled in for the person and the site says what went in, so he asks for the next blank box and never for one he has just sent.
- 0.8.0 (the fix batch after the walk of 15 Dec; the maintainer, 16 Dec 2026; **not released**; core 0.11.0 with it): his facts never give a step total, and number the steps as core's button does, so "Step 2 of 3" is gone (his own file has said no total since 6 Dec, but the facts he reads every turn still wrote it). His hand-off is a short close: the step closed, no result restated, the next step named, and the next agent introduced in one sentence only when the person has not met it (`introduce` on his map note, from core's map). His own file's line on prefill is the maintainer's new wording (16 Dec). In the lobby he recommends the free screening first, does not lead with his limits, says "carbon credits" and "volumetric water benefits", and his chips end with "Keep chatting". His answer can carry `fill`, the boxes the person told him, for core's `prefillForm`. What the person typed reaches him quoted, as data. The dependency on core moves to the 0.11 series (pin `0.11.x`). After the attack on the pull request (16 Dec): a reply that leaves the person waiting goes again once, under core's one limit (`afterReply`); on the second call what there is is shown without the promise, or it is a fault when nothing is left.
- 0.7.0 (one console, round 3; the maintainer, 14 Dec 2026; **not released**; core 0.10.0 with it): when he asks about a field with a fixed list, his answer carries that field's own options as chips (`fieldChips`, core's words, each with its field and value), and his own `answers` are empty; a site writes a picked one through the form with core's `chipWrite`, never as chat. Asked about a name or a number, he shows no chips. He points to every row of the form but the type, the class and the basin (`HIS_ROWS`, which is core's `TEAM_LEAD_ROWS`). He is told the journey's steps are numbered and that he never states a total (the free site's walk of 14 Dec: he had said "step 1 of 2", then "step 2 of 3"). The dependency on core moves to the 0.10 series.
- 0.6.0 (the one-console sprint, round 1; the maintainer, 12 Dec 2026; **not released**; core 0.9.0 with it): for a project that is not a safe water supply he says plainly that today's pathways cover safe water supply (`NOT_WATER_LINE`). **He writes no fact.** He hosts,
  explains and points to the field on core's record form; the person fills it in there, and core writes it. His answer has no `context`
  and no heard words; `asking` is now a row of the record form (`RecordRowKey`), which the site outlines. The hand-off button follows
  core's one rule: it shows with his message whenever the map calls the next agent, and is held back only while a fact that agent needs is
  blank (the map's "gather facts"). Removed: `Learned`, `learnedFacts`, `addWellingtonFacts`, `readServed`, `Served`, `SERVED_UNITS`,
  `MAX_SERVED`, `HIS_KIND_FACTS`, `refusedCount`, `REFUSED_LINE`, `afterHomeUse`, `asksOpenFact`, `factsLeftToGather`, `endsOnQuestion`,
  `Known.type`, `Known.asked`, `Known.messages`, `Known.countries`, `TurnInput.asked`, and "type" from `MAP_FACTS`. His own files say he
  points to the field and writes nothing. Core's shared pieces that Phoebe still uses (`factGuard`, `factWords`, `saidIn`) stay in core.
- 0.5.4 (the walks of 10 Dec; the maintainer; **not released**; core 0.8.5 with it): a reply that asks the visitor a fact (`asking`) draws no hand-off button: its route is "none" until he has nothing left to ask. A route core sets itself, on a hand-off page or at the end of a step, stands. After the attack on this round: the button is hidden only while he asks for a fact still blank (an `asking` that names one, or a reply that ends on a question while the map still has him gather one). His final message keeps the button even when it ends on a question ("Ready to meet Phoebe?", the maintainer, 10 Dec). The open-items words are gone with core's open-items state.
- 0.5.3 (the free preview's walk of 8 Dec; the maintainer; **not released**; core 0.8.4 with it): the source, the treatment, the source's safety and community use the person states outright are kept even when his answer leaves them out (core's `saidIn`); nothing is kept where his answer disagrees with their words.
- 0.5.2 (the paid preview's walk on core 0.8.2; the maintainer, 7 Dec 2026; **not released**; core 0.8.3 with it): the safety of the source, said in the opening words ("the water isn't safe at the source"), is kept: it is read from the person's words and no longer taken only as the answer to a question. His reply and chips are in American spelling, and his own files say "organize" and "programs". Added: he asks whether the source water is safe, once, in plain words, when it decides whether Violet can count the project (the map's one next step, after Phoebe's part is ended), and sends nobody on until it is answered; he records a start date (`startDate`) and never asks the stage when the record shows a stage or a start date.
- 0.5.1 (the paid preview's walk on core 0.8.1; the maintainer, 6 Dec 2026; **not released**; core 0.8.2 with it): no chip repeats a lobby button, no self-introduction under his header, he says he saw a change, a country named exactly fills Country and a pin that disagrees is asked about, and home use is taken whenever said, asked as the guidebook asks it: for drinking, cooking or other household needs, wherever people collect the water (VWBA 2.0, D-3, p.45). When her check ends with open items (a pathway at "more to learn", none in play) he says some questions are still open, that we recommend signing up and that the WaterBots team helps, and never that there is no path (`MapNote.openItems`).
- 0.5.0 (one record, the whole journey; the maintainer, 5 Dec 2026): it takes `@waterbots/core` 0.8.x. **He asks only what he needs to hand the project over:** the type first, from core's list (`TYPE_ASK`), and, only for a safe drinking water project or a new or alternative supply, the source and the treatment. The project's name is a box on the save step and the country comes from the pin, so he asks neither. **`introduction` is gone** from his answer, its schema and its checks: a hand-off carries a pointer and the open question (core's `makeHandoff`), and the colleague reads the record. **The lobby is open chat, not an intake (the maintainer, 6 Dec 2026):** in the lobby he answers anything about water projects and funding and asks no project question. When what the visitor says sounds like a real project, he offers two ways forward and the visitor chooses: a free screening on the Free site, or signing up on the paid site. What the visitor has already said can carry into the screening; he does not go looking for more. The text is in `lobby-chat.md`, as facts and rules, with no lines to say. **He opens from facts:** a block `# How you open` (core's `openingFacts`) says whether the project is new or worked on, what changed since his last turn, and, once he has spoken, that he does not name himself again; he never says welcome back. Removed from his package: `MAX_INTRODUCTION_CHARS` and `WellingtonAnswer.introduction`.

- 0.4.0 (family 4, core's fourth round; the maintainer, 5 Dec): **he can speak on the signed-in Home.** A place for it (core's `HOME`), his own lines for it (`home.md`),
  a slot for what the person can see (`home`: their projects, where each opens and the asks waiting on each, in the order the site shows them), an
  answer shape with nothing to save (`wellingtonResponseSchema("home", ids)`: no context, no fact heard, no route; `openProject` only from the list). The list goes to him inside a fence, as data and never an instruction: every piece is made safe (control characters and `<`, `>` and quotes taken out, one line) and capped (20 projects, 5 asks each, 80 characters for a name, 240 for an ask), and a piece that was cut is shown as cut. He gathers no project fact, writes nothing, and points to the project for any figure,
  ruling or eligibility answer (his instructions say so; nothing checks his reply for it). He needs `@waterbots/core` 0.7.4 (his pin stays `0.7.x`, which the series check keeps; install core 0.7.4 first). Everywhere else he is as he was.
- 0.3.2 (family 4, the console's second pass, slice 1): nothing he does changed. Only the pin moved: he needs `@waterbots/core` 0.7.x.
- 0.3.1 (family 4, core's next change): **the pathway's name** in his map lines and in his route field's description
  is "Volumetric water benefits" (rule 53), as it is now in his prompt and his primer (the maintainer, 1 Dec). It
  still needs `@waterbots/core` in the 0.6 series.
- 0.3.0 (family 4): it needs `@waterbots/core` in the 0.6 series. His card for the Agent Commons, `AGENT_CARD` and
  `VERSION`, from the main entry. His `config.yaml` version is the package's own now (it said 0.1.0 in the 0.2.0
  package). Nothing he says changed.

### On the signed-in Home

Pass `place: "home"` and `home: { projects, makeOneAt }`; build his instructions with `wellingtonInstructions("home", shared)`; ask for the Home shape; call no
`addWellingtonFacts`; write no record. See core's README, 0.7.4, for the whole list.

## What stays with each site

The call to the model and its key, the daily limits, the buttons and chips on screen, saving, the report, logging and
streaming.

- Not published. Nothing in this repo goes to npm yet; the package is marked `private`.
- Apache License 2.0. See `LICENSE` and `NOTICE` in this folder.
