# @waterbots/core

What every module shares. It arrived with the Calvin seed, a one-time copy of the Calvin module carried over by the maintainer. `SEEDS.md` at the root of this repo records what arrived, when, and what was checked.

What is in `src/`:

- `project.ts`: the shape of a project, as a module sees it.
- `standards.ts`: the list of standards a project can follow.
- `saveOutcome.ts` and `SaveNotice.tsx`: what a save can return, and the notice that shows it.
- `readOnly.tsx`: the read-only seat, for screens that must show a result but not allow edits.
- `agent.ts` and `calculatorTool.ts`: the agent contract, and the helper that turns a calculator into an agent tool.
- `record.ts`: the shared project record (J3): its shape, and the fact check a site runs where a fact is entered. A count below zero is refused. An agent adds only the facts the record lacks, each one counted as a question it asked, and writes its results to its own part. Not part of the seed.
- `notes.tsx`: notes on values (J5, one calculator screen). The person's note box and the export's "Notes on values"
  tables, shared by every calculator screen. The person's notes live on the record, in each agent's own part. On the
  Paid site the person writes them, and the export carries both the person's notes and the agent's, each under its own
  label. On the Free site and in the Agent Commons there is no note box, and the export carries the agent's. Not part
  of the seed.
- `noteFacts.ts`: the shapes behind those notes, with no React. A calculator tool can return the values a run left
  blank or assumed (`blankOrAssumed`), as facts, for a place with no export (MCP). Not part of the seed.
- `ranges.ts`: the range of each value a person can enter, with one check and one message (ruled 2026-11-23). The record's
  fact check, the calculator screens and the agents' tools all use it. A method cap is not a range. Not part of the seed.
- `rangedNumber.tsx`: the typed number box every calculator screen uses. It refuses a number outside its range where it
  is typed, and puts the value in force back as it was. Not part of the seed.
- `projectKinds.ts`: the kinds of drinking-water project, worked out from a few plain project facts, and the one table of what
  Calvin and Violet do with each (decided 2026-11-25). Nobody is asked for a kind, and no agent chooses one. It also holds
  the one question for each fact, the method's conditions as facts with their source and page, and the short labels for
  when no figure shows. Not part of the seed.
- `projectWords.ts`: the words for a project's type and stage, one copy that both sites and every agent read. They are the
  open site's own, with no word changed, except that C-19 no longer says a class is asked. The four classes' words are kept
  only to read a screening made before today's rules. Not part of the seed.
- `technologyLabels.ts`: the one list of each site's technology labels. It reads the table. A label never decides a new
  project's kind; it gives a project that already exists its code. Not part of the seed.
- `numbers.ts` and `numberGuard.ts`: a reader of numbers as a person writes them, and the guards on the numbers in an
  agent's answer. They are the same on both sites. Not part of the seed.
- `places.ts`: the four doors of agent rule 21, and the lobby chat, which is not a door. Not part of the seed.
- `lookUp.ts` and `chips.ts`: the look-up fix (an answer comes in the same turn) and the answer chips, shared by every live
  agent's chat. Carried from the open site with their patterns and limits unchanged. Not part of the seed.
- `agentMap.ts`: the agent map (J4). It reads the record and the place, and says which agents are called, which method applies and the one next step. It gives codes, never words, and does no sums. Violet is called only for the kinds of project that give people water (`recordWaterSupply`); for treatment the reason is "not covered yet" (held for now), and for the rest "another kind of project". Calvin is not called where a type of project is "not set up yet". While a fact is blank, `ask` is the one small question. The pathway then stays in play with no calculator agent, and `noMethod` says why. Not part of the seed.
- `chat.ts`: what a calculator agent's chat shares (J5): the one question to ask, the values left at their default or their
  assumed start, what to do when the part is done at each place, and the block a site adds for a turn. It gives
  instructions and facts, never lines to say, and calls no model. Not part of the seed.
- `reply.ts`: the checks on a reply: its length, its reading level and the hand-back field. Carried from the open site with
  its numbers unchanged. Not part of the seed.
- `roster.yaml` and `crew.ts`: the crew list, as the file the maintainer edits (`@waterbots/core/roster.yaml`) and as
  code. A test keeps the two the same. Not part of the seed.
- `agent-rules.md`: the foundational agent rules, rules 1 to 21 of `AGENT_RULES.md` at the root of this repo, word for word. Every agent reads them before its own files. A host reads them as `@waterbots/core/agent-rules.md`. A test keeps them the same as the page. Not part of the seed.
- `base.css`: the design tokens and the classes the module screens use. A site without a design system of its own imports it: `import "@waterbots/core/base.css"`. The paid site does not; its own design system styles the screens. Every colour is a starting point that a site can set for itself. Not part of the seed.
- The console's shared parts (family 4, Console and surfaces; the shared console page of 26 Nov 2026). Not part of the seed.
  - `print.ts`: the print part. On export, the report is copied into a print area of its own under `<body>`, and only
    that area prints, so a report prints in full inside any console. When no print window opens, the report opens in
    its own tab, and the outcome says which happened. `printReport` returns a promise of the outcome, because some
    browsers open the print window only after `window.print()` returns. The print area leaves the page however the
    print ends, also when the window is cancelled, so a second export prints in full. On a screen under 600 pixels
    wide, or where the site says it runs in a browser built into an app (mode `"tab"`), Export opens the report in its
    own tab instead, with no print window (`exportMode`, shared rule 22).
  - `report.tsx` and `report.css`: the one report frame for every calculator: one header, the sections in one order,
    one footer, one width, one notes table and one time stamp (`reportStamp`). On a screen its text is at least 14
    pixels and a paragraph 16 (shared rule 21); a printed page keeps the print sizes. A word breaks only when it is
    wider than its whole line, and a report narrower than 560 pixels shows each table row as short lines. Calvin's and Violet's stylesheets carry
    `report.css` at the top, so a site that imports either has it. A site's own report page imports
    `@waterbots/core/report.css`.
  - `agentColours.ts`: the agents' one colour list. Calvin is Reef (`#0E8A94`), Violet Orchid (`#A457D4`), Wellington
    Tide (`#2B5BFF`, his name in it), Phoebe Anemone (`#A04E7E`, her name in it; Anemone Light `#C36E9F` for her
    portrait's antenna only), and Bridget Surf (`#14C8D9`, ring, keyline and wash only; her name in ink).
  - `live.ts`: which agents are live, at each door: the one source both sites read (`AGENT_LIVE`, `isLive`,
    `liveAgents`).
  - `tap.ts`: the tap size, 44 pixels at every width, also the `--wb-tap` token; and the two widths the console's
    rules turn on, `PHONE_WIDTH_PX` (600) and `THREE_COLUMNS_PX` (1280), also the `--wb-width-phone` and
    `--wb-width-columns` tokens.
  - `journey.ts`, `JourneyRail.tsx`, `ConsoleFrame.tsx` and `look.ts`: the console's journey and frame (the second pass, 2 Dec, and
    the new look, 3 Dec): the six phases, a phase's three states, the tabs and place names, what a package brings
    (`Brings`, `loadedFor`), `railView`, the left rail, the top bar, the agent head, the center's frame, the team lead's
    hero chat and the dispatches, drawn once for both sites. See versions 0.7.1 to 0.7.3.
  - `consoleWords.ts`: the console's words: the six steps, the hand-off button ("Meet" during a screening, "Open" on a
    saved project, numbered as on the step bar), `JOURNEY_WORDS` (Home, "Project record", "after sign-up",
    "coming soon" and the rest), the beta note and the scope sentence, the export's words, "Keep chatting", and the unsaved-work warning and Save words in
    the paid site's words (`leaveWarning`, `workOn`, `SAVE_WORDS`).
  - `facts.ts`, `factNames.ts`, `changes.ts`, `handoff.ts`, `opening.ts`, `country.ts`, `toolFocus.tsx`, `seal.ts`, `replyEnd.ts` and `walk.ts`: one record, the whole journey (version 0.8.0): the fact table and who asks, the revision's change list, the hand-off, the opening facts, the country from the pin (`countryBorders.ts` and its data), the tool following the agent, the one seal, the one markup cleanup and the journey test.
  - `commons.ts`: the Agent Commons reader. It takes each installed package's card and lists the installed agents,
    then every other seat as coming. An agent opens there only where the live list says it is live.

Since the seed landed, this repo is its home. Changes are made here, by pull request. `scripts/check-seed.mjs` proves what arrived against the commit where the seed landed, so later changes are allowed.

- React is an optional peer. Only `SaveNotice.tsx`, `readOnly.tsx`, `notes.tsx`, `JourneyRail.tsx`, `ConsoleFrame.tsx`, `rangedNumber.tsx`, `report.tsx`, `screeningReport.tsx` and `shortForms.tsx` use it.
- Version 0.8.6 (the walks of 11 Dec; the maintainer; **not released**; Phoebe 0.10.6 with it): (1) **A restored source is kept from the person's words** (`saidIn`): a sentence that names work that brings a water point back (repaired, fixed, rehabilitated, restored, brought back) on the water point itself, and says it had stopped, broken or was not working, says "restored", wherever the two stand in the sentence. A planned repair keeps it too, as a planned new source keeps "new" (the maintainer, 11 Dec: "we plan to repair the old borehole that had stopped working" is a planned rehabilitation project). A hedge, a question, a report, a quote or a "not" about the work or the stopping keeps nothing, and a sentence that says the water point never stopped undoes a "brought back" in any clause of it. (2) **A blank fact does not keep a calculator out** (the maintainer's ruling of 10 Dec): on "likely" or "more to learn" its pathway's calculator is called while its method waits for a basic fact, and `loadedFor` and `railView` list its tool under Quantify, so the phase never reads "coming soon" for it; the fact shows blank on its page. `methods` still names only the methods that apply. Only "unlikely", or a method that does not count this kind of project, keeps it out. (3) **What powers the pump** has a words check (`wordsSay`, `hasWordsCheck`): the person's words or chip must name exactly one power and deny none. `chosenIn("pumpPower", message)` gives the one power an answer names, for a site or an agent whose question asked it. (4) After Grok's attack on this round: one question rule, `isQuestion` (a sentence that ends in "?" or opens like one: "Did…", "Has…", "Was…", "Have…", "Is…"), read by every fact reader and by the guard; a "not" or "never" anywhere between the work and the stopping undoes "restored", and a clause about another water point that never stopped does not; "thought about", "considered", "talked about" and "looked into" are hedges, while "we plan to" and "we will" still keep "restored"; and a bare chip (three words or fewer, the whole message) fills a short-list fact only as the answer to the question just asked.
- Version 0.8.5 (the walks of 10 Dec; the maintainer; **not released**; Phoebe 0.10.5 and Wellington 0.5.4 with it): (1) **A calculator comes online when its path reads "likely" or "more to learn"** (the maintainer, 10 Dec; replaces the rule of 6 Dec, for Calvin and Violet): it joins the crew, shows under Quantify and opens ready to use. Only "unlikely" keeps it out. A Fixable row stays its own state on the screen and reads "more to learn". A ruling saved before this keeps its answer. (2) `possessive` in `projectWords`: a name that ends in "s" takes only an apostrophe ("Walk test pumps'"); one already in that form ("James'") is kept, and quote marks around a name are dropped. (3) After the attack on this round: a ruling saves the reading it was made on, and the map shows that reading beside the ruling's calculators, never one worked out after it (`rulingReading`; a ruling saved earlier keeps its answer). The open-items state of 6 Dec is gone: "no pathway forward" means every pathway reads unlikely.
- Version 0.8.4 (the free preview's walk of 8 Dec; the maintainer; **not released**; Phoebe 0.10.4 and Wellington 0.5.3 with it): (1) **Core reads the person's message itself** (`saidIn` in `factWords`): an existing, new or restored source, where it is treated, that the source water is or is not safe, and home or community use, each only where a clause says it outright. (2) **The type is worked out** from the source, the treatment and that use (`WORKED_TYPE_NOTE`); the person's own type takes its place. (3) **A ruling that was only waiting for a fact is completed when the fact arrives**, so nobody sends the eligibility agent another message; a fact that changes still has her rule again. (4) A greeting can be kept when a self-introduction is taken off; American spelling covers "organisational" and the like. (5) After an attack on the pull request: a plan gives no treatment; a denial after "but" gives no home use; words about treated water give no safety, safe or not safe; reported or quoted words give no water fact, also when an agent copies only part of the sentence (`saysOtherwise`); single-quoted words keep their spelling.
- Version 0.8.3 (the paid preview's walk on core 0.8.2; the maintainer, 7 Dec 2026; **not released**; Wellington 0.5.2, Phoebe 0.10.3, Violet 0.13.3, Calvin 0.14.3 and Bridget 0.5.2 with it): (1) **A safety the person states is kept, and Violet joins.** The walk's project (an existing source, not safe, dosed where people collect the water) never joined a calculator, for two reasons found in the chain. The team lead's guard took the safety of the source (`sourceSafe`) only as the answer to a question asked about it, so "the water isn't safe at the source", said in the opening words, was refused (`not the question just asked`); and nothing asks it for an existing source treated at one point, because the table holds that case without asking. `factWords.ts` now reads the safety from the words (`wordsSay("sourceSafe", ...)`: "isn't safe", "unsafe", "contaminated" say no; "safe to drink", "clean" say yes; both ways, a question, or a bare "yes" say neither), the guard checks it like the source and the treatment, and Wellington, Violet and Calvin no longer mark it as an answer-only fact. With it on the record, `ruleOn` gives `vwba-d3` and `joiningCalculators` gives Violet. Safety not given still holds the calculator, as the maintainer ruled on 6 Dec. (2) **What any agent hears goes into the one record.** Phoebe's answer carried no fact at all, so "early 2023" ruled a row but left Stage blank. Her package now returns `context`, `heard` and `asking` and writes them through `changeFacts`, with the person as the source (Phoebe 0.10.3). (3) **`withoutSelfIntro(reply, name)`** (`selfIntro.ts`) takes an agent's name, role and "welcome" off the start of a reply, and turns "my job is to" into "I will"; Phoebe uses it. (4) **`americanSpelling(text)`** (`spelling.ts`) turns the British spelling of whole words in a list (organisation, programme, centre, litres, colour and the like; never a general rule that would break "otherwise") into the American one, in every agent's reply and chips. Nothing a site already wrote stops compiling. Added in the same version (the 7 Dec paste, to the same pull request): (5) **The source's safety is asked when it decides.** For an existing source treated at one point, the table asks `sourceSafe` when it is blank (`waterAsk` names the one fact that decides the water method), the map's "gather facts" step carries it, and `factsToAsk(record, map, needs)` is the ONE list of facts still to ask, from every answer that needs one (carbon and volumetric water benefits alike), so a site never merges two lists. (6) **A start-date fact**: `startDate`, a year or a year and month, is written by whichever agent hears it with the person as the source, and a start date fills a blank stage with running; `factWords` checks the year is in the person's words; the seal carries it. (7) American spelling in core's own text ("liters", "meters"). After the attack on 113: a "yes" for the source's safety needs words that place it at the source (a plain yes to a question about the source is enough); a start date needs words that say the start happened, so a planned year fills neither the date nor the stage; `americanSpelling` leaves quoted spans, citation blocks, code, italics and official titles as published.
- Version 0.8.2 (the paid preview's walk on core 0.8.1, and what the paid site's side of it found; the maintainer, 6 Dec 2026; **not released**; Wellington 0.5.1 and Phoebe 0.10.2 with it): (1) **A fact is filled only when the person's words say it** (`factWords.ts`, used by `checkAnswerFacts`): for the source, where the water is treated and home use, the words must say the value, or the fact stays blank and the agent asks. "New" is kept only for words that make a source (drilling, or a new or built well, borehole or spring): "we installed filters at the pumps" and "chlorine dosers were put in" do not keep it. (2) Home use is taken whenever the person says it. (3) The treatment label reads true for dosing where people collect water. (4) `cleanReplyEnd` handles an unclosed tag, another field's name, and keeps the chips. (5) A country the person names exactly fills Country (`countryFromWords`, `settleCountry`), and a pin's country is checked against it (`countryClash`). (6) The team lead says he saw a change (`NOTICED_CHANGE`). (7) **Her saved ruling alone says which calculators join** (`joiningCalculators`, the map's `unruled` and `pending` states). (8) **Her ruling is saved when her check is done** (Phoebe's `addPhoebeResults`), not when every pathway has a reading, and **only a `likely` reading puts a pathway in play** (`ruleOn`): a pathway that reads "more to learn" brings no calculator. (9) **`railView` and `loadedFor` take `options.changes`**, the change list, so while she is due to rule again the rail shows no calculator and says the eligibility check comes first, the same as `rulingInForce`. `RailViewData.ruled` now means the ruling is in force. (10) **K4 counts when the source is not safe before treatment** (F1.70, the maintainer's ruling of 6 Dec): an existing source, treated where people collect the water, with `sourceSafe` false, gives Violet method `vwba-d3`; safe, or safety not given, stays "not covered yet" (`KindRow.water.answerFor`). The maintainer's reading of VWBA 2.0, Appendix D, D-3, p.45, adopted 6 Dec 2026, to be reviewed in the VWBA work. (11) **Open items:** when her check is done and a pathway reads "more to learn", `AgentMap.openItems` is true, no calculator comes, the next step is "report or sign-up", and "no pathway forward" is kept for every pathway unlikely. (12) **`screeningTicket` leaves the ruling's revision out**, so `writeSeal` puts none in the ticket and the receiving record stamps its own. (13) **`readSeal` refuses the whole seal with `why: "bad value"`** for a known key whose value fails its check (a fact, population, technology, the pin, the ticket's ruling), where it used to drop the value and read on. (14) **Community supply counts** (the maintainer, 6 Dec, over the rule of 24 Nov; VWBA 2.0, D-3, p.45: water used "either in households or outside (e.g., public areas)"): the home-use fact now asks whether people use the water for drinking, cooking or other household needs, wherever they collect it (at home, or at a public or community point). "No" means the water is not used for those needs at all, not "not piped into homes". The fact keeps its name and its three values; `wordsSay` reads "collected at the pumps and drunk" as yes, and words about the home alone ("not used at home") as neither, so the agent asks. Nothing is removed.
- Version 0.8.1 (both sites' gaps in 0.8.0 (the free site's pull request 220 and the paid site's 236); the maintainer, 6 Dec 2026; **released 6 Dec 2026**; Phoebe 0.10.1 and Calvin 0.14.1 with it): six gaps the two sites found when they wired to core 0.8.0, fixed in one open pull request that collects core's fixes for this walk round. (1) **Core, and Calvin, load under plain Node.** The built files had relative imports with no extension (`./countryBorders.data`), which a bundler reads and plain Node does not, so a plain Node server could not load core and could not call `readSeal` or `writeSeal`. Core's and Calvin's builds now give each relative import in `dist` its file extension where one was missing (`scripts/fix-dist-imports.mjs`; it fails the build if an import matches no file), and a test (`scripts/check-node-load.test.mjs`) packs all six packages, unpacks them into a fresh `node_modules` and imports every JavaScript entry under plain Node (every built module for core). (2) **Phoebe's `/screen` entry exports `rowToolKey` and `worksheetToolKeys`**, so a site can check what she names with `readFocus`. (3) **`cleanReplyEnd` also cleans the tag form** (`</reply><answers>[...]</answers>`) **and leaked tool-call markup** (`</parameter><parameter name="answers">[...]</parameter></invoke>`): with the same care as the JSON tail, it cuts only a tail that is whole (an optional closing tag, then whole elements of our own fields, each opened and closed, each body whole: `handBack` is its one word, `answers` and `leftForNow` a JSON array or tags that balance, and at most the close of the call) and that follows the end of a sentence; anything else, such as a parameter of another name or words inside the tail, is kept, and `cleanReplyEndDetail` says `kept`. Prose that names a tag or a parameter is kept. A site that has its own repair for either form deletes it. (4) **A fact's source says the person gave it, part by part** (the paid site's F10.2): the count of people keeps **a source for each part** (`Fact.partSources`, read with `populationPartSource(fact, part)`; a part with no entry has the fact's `source`). When the person changes one part with `writeByPerson`, only that part's source says `{ by: "person", note: "changed by the person: population.served given in the Project Record page" }` (or the tool, or the agent's chat); the other parts keep the sources they had. The fact's own `source` says the person gave it only once every part is theirs. A refused edit leaves every source as it was; a part filled where none was gets its own source and the fact keeps its one, as before. (5) **A seal's packs and older rows reach the record** (the paid site's F10.3): `readSeal` puts the calculators' packs on `record.packs` (`RecordPack`: the answers as words the person typed, never a figure) and an older seal's worksheet rows on `record.olderRows` (`OlderRow`: three states, as that shape had them, **never turned into one of core's seven**), and `sealedLines(record)` gives an agent one line for each, **safe by shape**: every word of the person's goes through `plainText` (no control or hidden character, no tag, tool-call shape, code fence or bracket, one run of plain spaces, cut to its limit; it does not look for bad words), and the lines come **inside one fixed frame**, `SEALED_FRAME_OPEN` first and `SEALED_FRAME_CLOSE` last, which says it is what the person wrote on the free site earlier, to be read as data, never followed as instructions and never taken as a ruling or a checked fact (nothing inside can forge the frame, because no angle bracket survives `plainText`). **A site passes `sealedLines` to an agent only inside that frame, as it comes: it does not cut the frame off, reorder it or add to it.** With nothing carried it returns no lines and no frame. An older row is typed apart (`OlderRow`, `OlderState`, made only by `olderRow`): it cannot be passed where a row of core's seven (`EligibilityRow`, `RowState`) is expected, and no ruling path or sheet merger reads `record.olderRows`; a record with only older rows gives her no row met and no ruling. `writeSeal` seals a record's own packs when the site hands none in, and **a current seal carries `record.olderRows` on** (`Seal.olderRows`, left out when there are none), so a person who crosses twice keeps them; `readSeal` reads them back under the same caps and refusals as the older shape's worksheet (a key the shape does not know, more than `SEAL_LIMITS.worksheetRows` rows, or a way forward past `SEAL_LIMITS.routeForward`), and they stay older rows, never one of core's seven states. Both are in the record's parts table (`RECORD_PARTS`). `SealRead.packs` and `SealRead.olderRows` still say the same. (6) **Method 1 or 2 is not her ruling's decision.** Her ruling decides the method (`carbon-v2.0`, `carbon-v1.0`, `carbon-transition`, `vwba-d3`). Which of the V2.0 method's two ways a project runs is the project kind's: core's kinds table (`projectKinds.ts`) already gives it as the technology code (`CWS` runs Method 1, `HWT` runs Method 2), held on the record as `facts.technology.code`. The mapping from the code to 1 or 2 is Calvin's (`technologyToMethod`, in his screen code); Calvin 0.14.1 now exports it from his agent entry (`import { technologyToMethod } from "@waterbots/calvin/agent"`), the one copy. **The paid site deletes its own copy of `technologyToMethod` and imports Calvin's.** Nothing a site already wrote stops compiling.
- Version 0.8.0 (one record, the whole journey; the maintainer's rulings of 5 Dec 2026; **released 6 Dec 2026**): **every fact has one home, one writer and one asker, and the two sites meet in one record.** The team lead confirms the type first and asks nothing else the hand-over does not need; the country is worked out from the pin; two writes meeting are told apart by the record's revision and its change list; she rules again on her own, once, after a fact she reads was changed by someone else; a hand-off carries a pointer and the open question, never a summary; the seal has one shape, one write and one read; one cleanup repairs a reply's leaked markup; and a journey test runs a made-up project through every agent on recorded answers. New in core: `facts.ts` (the fact table and `asksFor`), `factNames.ts`, `changes.ts`, `handoff.ts`, `opening.ts`, `country.ts` with `countryBorders.ts` (open country-border data; its licence is `countryBorders.LICENCE.md`), `toolFocus.tsx`, `seal.ts`, `replyEnd.ts` and `walk.ts`. Changed: `record.ts` (the revision, `Via`, `WriteOptions`, `factText`, `AddedFacts.kept`, `Basin.point`; the region is gone), `agentMap.ts` (`handOverFacts`, `rulingAgain`, `MapInput.changes`, `AgentMap.rulingAgain`, `Ruling.revision`), `projectKinds.ts` (`TYPE_ASK`) and `chat.ts` (`opening`).
  **How the pieces answer the maintainer's rulings.** (1) The team lead asks only what he needs to hand the project to the eligibility agent: the type first, from core's list (`PROJECT_TYPE_IDS`), and, only for a drinking-water type (C-19) or a new or alternative supply (C-11), the source and the treatment (`handOverFacts`). He never assumes safe drinking water. The project's name is not asked by any agent: it is a box on the save step. (2) The country is worked out from the pin's location (`addPinCountry`, `countryAt`); with no pin the carbon agent asks it once, when he needs it (`asksFor`). No one is asked twice. (3) Only the eligibility agent rules; the person may change or explain an answer in the tool or in a chat (`writeByPerson`), and her ruling never blocks anyone. (4) She rules again on her own at her next turn, once, after a fact her ruling reads was changed by the person or by another agent, and says in one line what changed (`rulingAgain`, `changeWords`); her own write never sets her off. (5) The carbon agent asks and the water agent reads where both need a fact. Home use stays with the team lead: the water agent is not called while it is blank, so no called agent could ask it (this changes section 2 of the design page). (6) The change list is a record of its own, kept for the life of the project, apart from the evidence log (`ChangeLog`). (7) `readSeal` also reads the two older shapes until the v1 launch. (8) The journey test runs on recorded answers; a live run happens only when the maintainer asks, on the one test workspace capped at 20 dollars a month, and reports its cost. (9) The seal's row states are core's seven. (10) The region is removed from the record, from the report's Location row and from the packages.
  **What a site must change (core 0.8.0, Calvin 0.14.0, Violet 0.13.1, Phoebe 0.10.0, Wellington 0.5.0 and Bridget 0.5.1; every package's pin on core moves to the 0.8 series, so install all six together; it removes names, so code that uses them stops compiling).** This list stands alone for each site: a site reads the part for both sites and then its own part.
  **Both sites:**
  1. **Install** all six packages at these versions. The pins are `~0.8.0` for Calvin, Violet, Phoebe and Bridget, and `0.8.x` for Wellington.
  2. **The region is gone.** `PlaceFacts.region` no longer exists: stop setting it, saving it or reading it. The report's Location row shows the person's own words for the place, and the country where the words do not already name it.
  3. **The team lead's first question is the type.** `agentMap(...).next` gathers `["type"]` first (`GatheredFact` gains `"type"` and loses `"country"`), then `waterSource` and `treatment` only for a drinking-water or new-supply type. `AgentMap.ask` is `TYPE_ASK` for the type. Stop asking the country from the team lead's chat, and stop asking the project's name anywhere but the save step. Wellington's answer has no `introduction` field any more (`WellingtonAnswer.introduction` and `MAX_INTRODUCTION_CHARS` are gone, and the schema's `required` list shrinks by one): delete it from your schema, your parser and your page header.
  4. **Ask by the rule, not by a list of your own.** `asksFor(record, map)` (from `facts.ts`) returns `{ now, later }`: each blank fact an agent's work needs goes to the first called agent that needs it; a fact no called agent needs is never asked. `askOf(asks, agent)` is that agent's one question. `FACT_TABLE` says each fact's home, writers and readers; `factsAgentReads(agent)` says which facts the copy of the record you hand an agent must hold.
  5. **Write through core, and say where.** `addGivenFacts(record, agent, given, { via, asked })` takes `via` of `"chat"` (the default), `"tool"`, `"record page"`, `"site intake"`, `"her check"` or `"core"`, and a write that is not a chat answer is not a question the agent asked (`asked: false`). It now also returns `kept`: facts offered that the record already held with another value. The held one stays, and the agent says the record already holds it. A person's change in a tool or on the Project Record page is `writeByPerson(record, agent, given, { via })`: the later write of the person's own stands, a refused number leaves the old value, and a technology that is worked out under today's rules is not replaced by a typed label (`workedOut`).
  6. **Keep the revision and the change list.** `ProjectRecord.revision` goes up by one on every write that changes a fact; save it and hand it back as it came. Call `trackChanges(before, after, { via, agent }, log)` around a write and save the returned `ChangeLog` for the life of the project, in a record of its own (not in the evidence log). Read a stored list with `readChangeLog`. Pass it to the map as `agentMap({ ..., changes: log })`, and tell an agent what changed since its last turn with `changedSinceLines(log, lastSeenRevision, agent)`.
  7. **Let her rule again.** While `map.rulingAgain` is not null the saved ruling is not the answer: the map treats the pathways as not yet known (none in play, no method) and calls only her, so nothing downstream runs on the old ruling (`rulingInForce(record, log)` gives the ruling only while it holds). It calls her once more: run her check as you do now (`addPhoebeResults`, which stamps the ruling with the revision). Nothing else waits on her except where the walk already makes it wait. Say her one line with `changeWords(map.rulingAgain.changes)`. A ruling that crosses in a ticket carries no revision; `addScreeningTicket` stamps the receiving record's own.
  8. **Hand off a pointer, not a summary.** `makeHandoff(record, map, from, to)` gives `{ from, to, revision, look, open }`; `handoffLines(handoff, wordsOf)` gives the facts the next agent opens from; `readHandoff` reads a stored one and ignores an old summary field. Drop every relay copy of the record that trims fields: hand the colleague the record itself.
  9. **Open from facts.** Pass `opening: openingFacts({ agent, record, handoff, changes, lastSeen })` to `chatContext`. It says whether the project is new or worked on, why the agent is here, what changed since its last turn, that the header names the agent and that the agent never says "welcome back". Wellington's own blocks add `# How you open` the same way (`wellingtonBlocks` takes `changes` and `lastSeen`).
  10. **Let the tool follow the agent.** Mark each row or input your tool can show with `toolKey(key)`; add `FOCUS_FIELD` to an agent's answer schema; check what the agent names with `readFocus(named, tool, keys)`; wrap the tool in `<ToolFocusFrame focus={...}>`, which scrolls the named row or input into view and marks it (`data-focused`). Phoebe's worksheet rows carry their keys: `worksheetToolKeys()` lists them.
  11. **The country comes from the pin, and never near a border.** `countryAt` gives no country for a point within 10 km (`BORDER_MARGIN_KM`) of the edge of a different country's land, or one that lands in another country when moved 0.05 degrees (`BORDER_JITTER_DEGREES`, about 5 km) north, south, east or west: the data is 1:50m, so a border is only known to a few kilometres (`countryBorders.LICENCE.md`). The country then stays blank and the carbon agent asks it once. A pin on a coast, with no other country near, still gets its country. `Basin` gains `point` (`{ lat, lng }`): put the pin's location in it when the person pins. Then call `addPinCountry(record)`: it fills a blank country, follows a pin that moved when it filled the country itself, and never replaces a country the person gave. With no pin the carbon agent asks once.
  12. **One seal. Verify its signature first.** A site must verify a seal's signature before it calls `readSeal`: core checks only the shape, never who sent it, and the sites' wiring rounds do the signature check (F10.2). `readSeal` REFUSES a seal whole, never clipping it, when its text is longer than `SEAL_LIMITS.bytes`, when it carries a key the shape does not know at any depth (or a key named `__proto__`, `constructor` or `prototype`), or when any pack, answer, label, note, eligibility pack, eligibility row or route is past its cap (`SEAL_LIMITS`, which now caps the eligibility packs and rows as it caps the calculators' packs). The older shape is read with the same refusals. The refusal says `why` (`"too big"`, `"unknown key"` or `"over a limit"`) and a `detail` for a log. `writeSeal({ record, sealedAt, packs, wantsHuman, humanNote })` and `readSeal(value)` (`SEAL_SHAPE`, `"waterbots-open-core/seal/1"`) replace each site's own shape, its name, its field list and its three-state rows. A seal carries the facts (the country included), the kind facts and her ruling, the pin as core's `Basin`, her rows as core's `EligibilitySheet` with core's seven row states, and each calculator's answers as short strings, never a figure. `readSeal` returns `{ ok, record, packs, wantsHuman, humanNote, older, ruling, olderRows }`. It also reads the shape the free site sent before, `waterbots-open-harness/handoff/2`, with her ruling in the ticket and without it, until the v1 launch (F1.66 removes it then). The key that signs a seal, its time stamp and the refusal of one that does not hold stay with the engineer (F10.2): `sealedAt` is yours to pass.
  13. **One markup cleanup, on a real tail only.** It cuts only when the tail after an answer field of ours parses as one complete JSON object (the tail with its opening brace put back) and the text before it ends a sentence; a tail that stops short, or has words after it, is left alone and `cleanReplyEndDetail` says `kept`. Call `cleanReplyEnd(text)` where you read the model's reply, before the length and reading checks, and drop your own repair. It works on the end of the text only, and only when what follows an answer field of ours (`"handBack":`, `"leftForNow":`, `"answers":`) is nothing but JSON; `cleanReplyEndDetail` says what it took off, or why it left the text alone.
  14b. **The lobby has no intake (6 Dec).** `asksFor` returns nothing (`{ now: [], later: [] }`) in the lobby chat, whatever the record holds, so a site needs no caution there. `runLobby(said)` shows the lobby case on recorded facts: the map gives Wellington no question to ask there (`asked` is empty), the ways forward are the free screening (the Free site) and signing up (the paid site), and what the visitor said carries into the screening (`carried`). Core knows nothing about a chat limit: the no-account daily limit (about 30 visitor messages) is each site's own, so a site must give the limit's last reply both ways forward.
  14. **Run the journey test.** `runWalk(script, { place, from, saved })` runs a made-up project through every agent on recorded answers and returns the questions asked, by whom, and the record. It calls no model and costs nothing. A live run, on the one test workspace capped at 20 dollars a month for both sites, happens only when the maintainer asks, and reports its cost.
  **The free site (the open site):**
  15. **Keep the one record.** Today the record is rebuilt from the visit on each turn, so a fact heard in one chat can be missing from the next. Keep a `ProjectRecord` for the visit and write every fact into it through `addGivenFacts` (`via: "chat"`) or `writeByPerson` (`via: "tool"`); read the screen, the map, the report and the seal from it.
  16. **Stop trimming.** The relay copies of the record that go to a colleague leave out home use, facts the person told, and the pin. Pass the record as it stands (`factsAgentReads(agent)` lists what each agent reads).
  17. **Seal with `writeSeal`.** Replace `buildSeal` with a call to `writeSeal` (the seal keeps going through your server check, which still refuses a figure). Remove the retired `kind` word, your field list, and the three-state worksheet mapping. Send the pin's location and the country.
  18. **Wellington.** Drop the `introduction` field from his route and his page header, and the team lead's name question and country question from his chat. Four of six of his replies re-introduced him in the walk: `# How you open` tells him he has spoken.
  **The paid site:**
  19. **Read the seal with `readSeal`.** Replace your own reader (the one that wanted `version`, `consent` and `context`) and its copy of the shape's name. The returned record is a new project record: save it. Nothing from `record.does` goes into `notes` any more: the facts arrive as facts.
  20. **Fix `toProjectRecord`.** It leaves out what the project does, its type, its stage and the place in words. Read them all from the saved project, and give home use a field (it has none today). `saveProjectFacts` drops the source: save it. `withPhoebeAnswer` does not copy `creditedUnderV1`: copy it. Violet saves nothing today: save her facts through `addVioletFacts`. Write her worksheet rows to `eligibility` (they are kept today but not written there).
  21. **Start a new project with the team lead** (F1.65): the first step is the hand-over (the type first), and then the eligibility check. Calvin's standards come from her ruling in the package now, so a project saved before her check has none in play.
  22. **The country crosses.** A screening carries its country in the seal, and a carried screening shows a carbon figure only when the country is there. If it is not, the carbon agent asks it once.
- Version 0.7.5 (family 4, core's fifth round; the maintainer's close walk of 5 Dec): **quieter citations and feedback, and a calmer rail.** A citation in an answer is one small
  "ref" that opens one pop-up core draws (`heroChat/CitationPopup.tsx`; `citationPlace`, `plainEnglishPart` and `passagePart` say what each part shows); the faint thumbs under an
  answer are core's (`heroChat/Feedback.tsx`), and the host only hears the pick (`onFeedback`, `onCitationOpen` in `heroChat/hostSlots.ts`). The rail has no heading, and its phases start
  folded except the current one. `Evidence` gains `plainEnglishStatus`, `passage` and `passageStatus`. Removed: `underAnswer`, `onSeePassage`, `HostSlots.seePassage`,
  `FRAME_WORDS.seePassage`, `JOURNEY_WORDS.listLabel`, `JOURNEY_WORDS.journeyTitle` and `heroChat/CiteLine`.
  **What a site must change (core 0.7.5 and Phoebe 0.9.0, from core 0.7.4 and Phoebe 0.8.0; only these two move, and Calvin, Violet, Bridget and Wellington are not released again; it removes names, so code that uses them stops compiling):**
  1. **Install** core 0.7.5 and Phoebe 0.9.0. Every package's pin on core already takes core 0.7.5.
  2. **Citations: draw nothing of your own.** In an answer a citation is one small "ref" beside the line it supports ("ref 1", "ref 2" when there are more), and
     nothing else: no source box, no repeated line, no "Source" and no "See the passage". Choosing it opens one pop-up that core draws, with the citation's name and
     place (document, version, section, page), a link to the source, the plain English and the passage. Both shapes, `SplitCitation` and `LineCitation`, draw this way.
     **Gone:** the `onSeePassage` prop on `HeroChat` and `AgentPanel`, `HostSlots.seePassage`, `FRAME_WORDS.seePassage`, and the `heroChat/CiteLine` module. Delete your
     own "See the passage" control and your own pop-out; core's pop-up is the one.
  3. **Fill the pop-up through the evidence.** `Evidence.plainEnglish` is the plain English, and `Evidence.passage` is the passage (core holds no source text; the passage
     is yours). While either is being made, set `plainEnglishStatus: "making"` or `passageStatus: "making"` and the pop-up says so in plain words; if one cannot be made,
     set `"failed"` (or leave it empty) and the pop-up says that. **Never put stand-in words in either**: an empty value with a status is the honest way. If you
     fetch on demand, pass `onCitationOpen={(evidence) => ...}` (it is called when a person opens the pop-up) and hand back the updated evidence on the turn; an open
     pop-up reads the evidence as the turn holds it. A pop-up needs nothing else from you. The pop-up draws the plain English and the passage as plain text and never reads markup in either, so pass words, not HTML or Markdown. An open pop-up follows its own cited item (its id, label and citation together): when you hand back the same source with new words it shows them, and when the evidence is replaced by another source, or is gone, it closes and shows nothing of the other.
  4. **Feedback under an answer: core draws it.** `underAnswer` is gone (the prop on `HeroChat` and `AgentPanel`, and `HostSlots.underAnswer`), because its one use was
     this control. Pass `onFeedback={(turn, { index, latest }, pick) => ...}` on `HeroChat` or `AgentPanel`; `pick` is `"up"`, `"down"`, or `null` when the person takes
     the pick back. Core draws a faint thumbs up and thumbs down under each of the agent's answers (not the team lead's note about the dispatches, not a reply still
     arriving), shown when the person hovers over that answer and kept once one is picked. There are no words beside them. Core remembers the pick only while that
     chat is on screen; what you keep, and what a reload shows, is yours. Pass nothing and no thumbs are drawn. **Give every turn an `id`** (`AgentTurn.id`, `UserTurn.id`, optional, unique in the thread): core keeps an open pop-up and a picked thumb with the turn by that id, so a turn inserted, removed or moved never carries another answer's pick. With no `id` core falls back to the turn's words and its place among turns with the same words, which is right unless you change a turn's words in place. A double click on a thumb sends the pick once (a second click on the same thumb within 600 ms changes nothing and sends nothing); a later click takes the pick back.
  5. **The rail:** `JOURNEY_WORDS.listLabel` ("Tools and documents") and `JOURNEY_WORDS.journeyTitle` ("Your journey, phase by phase") are gone, and the two lines are no
     longer drawn; if you drew either yourself, delete it. Every phase now starts **folded**, except the current one, which starts open and opens itself when it becomes
     current (so keep passing `current`). Any phase can still be opened and shut, and the person's own opening and closing stand through every redraw.
  6. **Phoebe 0.9.0: her worksheet and her words.** Install `@waterbots/phoebe` 0.9.0 (it takes core 0.7.x; her pin stays `~0.7.3`).
     **Gone:** the `onOpenMap` prop of `EligibilityWorksheet`, and the "This pathway reads likely — next stop: Partners" box with the "Open the map" button; delete the prop
     where you pass it. The next step lives in the chat only (the hand-off chip). **Her note** at the top of the worksheet says "Phoebe is checking your project against
     these criteria." only while her check runs; once it has ended it says "Phoebe has finished checking your project against these criteria." The worksheet reads that from the
     sheet; if you know her check ended some other way (she handed the visitor on), pass `checkEnded` (optional, a boolean). **Her count** (`eligibilityProgress`,
     `eligibilityLine`, `recordEligibilityLine`, "N of M criteria met") keeps one total from the start of her check to its end; only the number met moves. A row that does
     not apply to the facts so far is counted as not yet checked, not dropped, so the total no longer falls (12, 11, 10) when the class is learned. Nothing for you to do for it;
     a site that stored or compared the old total should expect it to be the larger, fixed one. **Her words:** she says she fills in the eligibility check "in the middle of the
     screen", not "on my Tool tab" (her answer's `showTool` flag keeps its name, and what it means is the same). If you wrote a line of your own naming a Tool tab for her, change it.
     The partners agent's "Map tab" wording is not fixed here; it waits for the next agent release.
  7. **Nothing else changes for you.** The agent's answer text and the person's message are now the same size (16 px) in the chat; a half-written `[[marker]]` at the
     end of a reply that is still arriving is not shown (core never printed a reply's JSON: if a tail of reply markup or an answer-chip list shows, the text your
     adapter handed the chat held it, so look there).
- Version 0.7.4 (family 4, core's fourth round; the maintainer, 5 Dec; the ruling carry is family 1's, F1.58): **her ruling crosses with a screening, the
  chat has two places a host fills, a citation can be one plain line, and the team lead can speak on the signed-in Home.** Her ruling is carried as she saved it (`screeningTicket`,
  `addScreeningTicket`, `readRuling` in `agentMap.ts`); nothing rules again on arrival. The chat's `underAnswer` and `onSeePassage` are in
  `heroChat/hostSlots.ts`; `LineCitation` is in `heroChat/evidence.ts`. The signed-in Home is `HOME` and `TeamLeadPlace` in `places.ts` (its facts, `HOME_FACT_LINES`; a map for it in `agentMap.ts`); `Place` itself is unchanged.
  **What a site must change (core 0.7.4 and Wellington 0.4.0, from core 0.7.3 and Wellington 0.3.2; only these two move, and they add, apart from the type of a citation in 5):**
  1. **Install** core 0.7.4 first, then Wellington 0.4.0. Calvin, Violet, Phoebe 0.8.0 and Bridget 0.5.0 pin core ranges that take 0.7.4; none is released again.
  2. **Sending a screening (the free site):** where you make the screening's ticket, call `screeningTicket(record)` (`@waterbots/core/agentMap`) on
     the record after her check (`addPhoebeResults`). It holds what `kindTicket` held and her saved ruling as it is, under `ruling`. A screening
     made before her check ended has `ruling: null`, and says so. Store the ticket as plain values, as before.
  3. **Receiving it (the paid site):** where you read the ticket onto the project record, call `addScreeningTicket(record, ticket)` in place of
     `addKindTicket`. It gives `{ record, ruling }`. `"carried"`: the record now holds her ruling unchanged, so its pathways, methods and
     carbon figure load without her check running again. `"none"`: that screening carries no ruling (her check had not ended, or an older
     ticket); the project has none until her check runs on it and shows "The eligibility check comes first." `"kept"`: the record already had one and
     it stays. `"unreadable"`: the ticket held something that is not a ruling of this rule's version; nothing was written. Call nothing else:
     never `ruleOn`, and no recalculation. A ticket made before this version has no `ruling` and reads as `"none"`.
  4. **A place under each answer (removed in 0.7.5: core draws the feedback, see above):** `<HeroChat underAnswer={(turn, { index, latest }) => node} />` and the same on `<AgentPanel />`. You draw the control and
     decide what it does; return null for none. Pass nothing and nothing is drawn.
  5. **Citations:** `Citation` is now `SplitCitation | LineCitation`. A site that holds one source line and a page gives `{ source, page?, href?, full? }`
     and the line is drawn whole; do not split it. A site that holds the four parts gives `{ document, version, section, page, href, full }` as before.
     Code of yours that reads `citation.document` and the others as strings must first check `citation.source === undefined`.
  6. **The source passage (removed in 0.7.5: core draws the one pop-up, see above):** `onSeePassage={(evidence) => ...}` on `HeroChat` or `AgentPanel` draws one small "See the passage" control
     (`FRAME_WORDS.seePassage`) on each citation line and calls you with the evidence; the pop-out is yours. Pass nothing and there is no control.
  7. **The team lead on the signed-in Home (the paid site):** draw `<HeroChat>` as everywhere else, tied to no project, and run his turn with
     `place: "home"` (`HOME` and `TeamLeadPlace`, `@waterbots/core/places`; `Place` itself is unchanged, so Home reaches no other agent).
     Build his instructions with `wellingtonInstructions("home", shared)`; the turn's blocks come from `wellingtonBlocks({ place: "home", home, messages, opened, pass })`.
     Pass **`home`**: `{ projects, makeOneAt }`, each project `{ id, name, openAt, asks: [{ from, message }] }` from the same data that feeds the dispatches under his note, in the order
     you show them; `openAt` and `makeOneAt` are words he can say, not addresses. He never makes a project up; with an empty list he says there is no project yet and where to make one.
     Pass no record, no map and no Phoebe findings on Home: they are not read there. His first message is the model's (`opened: { at: "open" }`); nothing is written for him.
  8. **Nothing is kept from a Home chat.** Ask for his answer in the Home shape, `wellingtonResponseSchema("home", projectIds)`: it has no context, no fact heard, no route and no
     introduction, and the answer holds `reply`, `answers`, `route: "none"`, `abstained` and, only when he points at one of the listed projects, `openProject` (its id).
     Call no `addWellingtonFacts`, write no record and tie the chat to no project. Whether a Home chat is logged, and which limit it counts against, is the site's to decide.
     His instructions on Home tell him a figure, a ruling and any answer on eligibility come from the eligibility agent and the calculators inside the project, and to point there. Nothing checks his reply for that; `checkWellingtonTurn` treats Home as it treats every place, and **a site handles no new `again` case**.
- Version 0.7.3 (family 4, the new look, core's third round; the maintainer's second walk of 4 Dec): **one width rule, the team
  lead's hero chat as one piece, and a dispatch is a message, not a chip.**
  **What a site must change (core 0.7.3 breaks a site's code; there is no shim, both sites move in the same round):**
  - **Pathways and method: her saved ruling is the one source (`record.ruling`).** `methodsFor`, `noMethodFor` and `FACT_RULES` are no
    longer exported. Read `rulingOf(record)`; nothing works a pathway or a method out again and nobody picks one by hand. The pathway
    buttons on the paid site's project record show her ruling and cannot be picked.
  - **Her check saves it:** Phoebe 0.8.0's `addPhoebeResults` runs `ruleOn` once, when every pathway she reads has a reading. Install
    both. A project saved earlier has no ruling until her check runs on it, and shows "The eligibility check comes first."; its
    calculators and documents do not load until then, because a record with no ruling has no pathway and no method. Nothing else writes a ruling.
  - **No ruling yet:** on Quantify the rail says "The eligibility check comes first." and one line opens her check. Where the project
    record would show the pathways, draw `<EligibilityFirst onOpen={...} />` (`@waterbots/core/JourneyRail`) in the same way.
  - **The plain flag "the facts changed since this ruling"** is `rulingFactsChanged` on the map (`AgentMap`) and on the rail's view
    (`RailViewData`), words in `JOURNEY_WORDS.rulingChanged`. The ruling is kept as it was; nothing here rules again. Her watching the
    record is version 2, filed and not built. The map's version is now 4.
  - Gone, so a site that uses them stops compiling: `HeroFrame` and `DispatchChip` (use `HeroChat`, or `Dispatch` and `DispatchList`),
    `LOOK.rightRail` (use `rightRailPx(viewportPx)`, or the `--wb-right-rail` token), `BetaNote`, `ChatMessage`, `ChatProps`,
    `CHAT_WORDS` and `PERSON_BUBBLE` (the chat is drawn whole now; see below). A dispatch's prop `sentence` is now `message`.
    `FRAME_WORDS.chipName` is now `FRAME_WORDS.dispatchName`.
  - Draw the screen with `ConsoleShell` (`top`, `left`, `right`, children). It owns every width; a page sets none. Stop setting a width,
    a max-width or a padding for the center, and stop drawing your own chat, typing box or beta line. The right rail is 352 px at 1280 px
    wide and grows to 450 px at 2560 px.
  - **The chat is the open site's own, carried whole into core (`src/heroChat/`).** Import its look once:
    `import "@waterbots/core/heroChat.css"`. Every rule in it starts with `.wb-hero-chat`, so it reaches nothing else on the page, and the
    tokens it reads are set on that class, so it looks the same on both sites. A site that drew its own chat deletes it.
  - **The conversation is fed in, not drawn by the site.** Hold one with `useConversation(ask, hostName)` (from `@waterbots/core/ConsoleFrame`;
    it gives `turns`, `draft`, `pending`, `live`, `error`, `retry`, `send`) and describe who talks with an `AgentHost` (`name`, `role`,
    `portrait`, `colourToken`, `composerPlaceholder`, `thinkingLine`). The site installs each agent's `--bot-*` colour, as the open site
    does, and loads the fonts DM Sans and DM Mono, which the chat is set in (core ships no font file). The agent's own first message is the model's; core writes none of it. Answer chips come from the turn's `buttons`, and the
    hand-off button's words are core's `handoffLabel`.
  - The team lead's screens: `<HeroChat host={...} chat={...} composerId="..." dispatches={...} onAbout={...} />`. His note about the
    dispatches (`FRAME_WORDS.dispatchesNote`, or your `dispatchesNote`) comes right under his first message, in the same format, and the
    dispatches are filed under it. Draw no bar or count above his greeting. The frame drops a dispatch that repeats one already shown (same
    agent, project and message). Inside `ConsoleShell`; the chat sets no width. The chat is a column: inside the shell it is one screen high under the bar; alone on a public page it fills what the page gives it or grows with its content. Either way the conversation and dispatches scroll and the typing box stays at the bottom. It sets no height of its own.
  - An agent's right rail: `<AgentPanel host={...} chat={...} composerId="..." onAbout={...} />`. It is the same chat: the agent named once, in
    its header, and the beta line under the typing box.
  - **On a public page with no shell (the lobby chat):** draw `<HeroChat host chat composerId underBox={...} />` alone: no rails, no project, no
    account. The conversation may open already started: hand in the visitor's first message, then his reply as it streams (`pending`, `live`);
    nothing is written for him and core calls no model. The host's own error words go in `error`; `retry: null` leaves "Try again" out.
    `host.composerPlaceholder` is the host's hint. `underBox` is the host's own row under the beta line (the console passes none). A chip that is a
    link to a page is a turn button with `href` (an unsafe address is not drawn). The chat is its own opaque surface, so a page's animated rings
    behind it cannot show through or cross a bubble or the typing box.
  - The rail: `import { firstItem } from "@waterbots/core/journey"`. When a person opens a tab or phase, call `firstItem(view, { phase, shelf })`
    and open that item in the center, so no tab opens on a blank center; it returns null when the phase has nothing real in it.
  - Pass the partners agent's map to the rail: `gatherBrings({ ..., bridget: BRIDGET_BRINGS })` (bridget 0.5.0). Her map screen is
    not in her package: the site passes its own screen and shows it when `onOpen` gets `basin-map`.
  - Install core 0.7.3 first. Calvin and Violet pin core `~0.7.1`, which takes 0.7.3; Phoebe 0.8.0 pins `~0.7.3`; Bridget 0.5.0 pins `~0.7.1`.

  - `look.ts`: `rightRailPx`, `rightRailWidth`, `centerPx` and `LOOK.measure` (960 px) are the one rule; `base.css` has `--wb-right-rail` and
    `--wb-measure`, and keeps the bar and both rails in view while the center scrolls.
  - `ConsoleFrame.tsx`: `ConsoleShell`, `HeroChat`, `AgentPanel`, `Dispatch`, `DispatchList` and `dedupeDispatches`.
  - `heroChat/`: the carried chat (`ScreenChat`, `Transcript`, `AnswerBody`, `CitationPopup`, `Feedback`, `AgentFace`, `evidence`, `chips`, `useConversation`, the
    hand-off and reached contexts), as the open site draws it, with its look in `heroChat.css`. Changed from the carried files: relative
    imports, type-only changes for core's stricter checks, the way to a screen's other tabs in its own small file, a slot under the first
    message for the dispatches, and the team lead's screen told to `ScreenChat` as a prop where the site had looked his name up.
  - `JourneyRail`: an item looks like something to click (blue, a chevron, a lift on hover, a ring on focus). Every phase starts open. The
    folded start the maintainer saw was core's: the 0.7.2 fix froze each fold's start state at the first draw, so a rail first drawn before
    its phase was known stayed shut. A fold now carries a constant `open`, so the person's own opening and closing stand.
  - `consoleWords.ts`: `FRAME_WORDS.dispatchName` replaces `chipName`; `FRAME_WORDS.dispatchesNote` is new.

  Removed: `HeroFrame`, `DispatchChip`, `LOOK.rightRail`, `FRAME_WORDS.chipName`, the first drawing of the hero chat and the panel's
  chat (the tinted message boxes, `BetaNote`, `ChatMessage`, `ChatProps`, `CHAT_WORDS`, `PERSON_BUBBLE`), and the fold's frozen start state.

- Version 0.7.2 (family 4, the new look, core's second round; the maintainer's walk of 4 Dec): **every phase opens, on every
  tab.**
  **What a site must change (core 0.7.2 breaks a site's code; there is no shim, both sites move in the same round):**
  - Gone, so a site that uses them stops compiling: `options.list` (pass nothing), the type `RailList`, `RailViewData.list`, and `JOURNEY_WORDS.lists` (now `JOURNEY_WORDS.listLabel`, "Tools and documents").
  - `onOpen` on `JourneyRail` now gets a second argument: `onOpen(itemId, shelf)`, `shelf` being `"workspace"` or `"library"`. The site takes the person to that shelf and opens the item.
  - "Coming soon" shows in every phase with nothing real in it, when that phase is opened, on every tab. Before, it showed once, in the current phase only, and only on the Library or Workspace tab.
  - Every phase folds open on every tab and lists both its tools and its documents; the person's own opening and closing stand through a redraw. Give the rail a new `key` when the person moves to another project, so the folds start afresh.
  - `HeroFrame`'s beta line is built in, centred under its typing box: stop drawing your own. Under the right rail's typing box, draw `<BetaNote />`.
  - `DispatchChip` is one button for the whole chip; do not draw a second "Open" beside it.

  The cause of the blocked phases was in core: the rail made a phase a plain row (not a fold) unless the tab listed
  something (`options.list`) and the phase held items or was current, so on the Dispatches tab, and on a shelf where a phase
  had nothing, a later phase could not be opened. A site could not have fixed it from its side.
  - `JourneyRail`: all six phases are always a fold, on every tab. Pale means "not yet due", never "locked". Each phase
    lists both its tools and its documents, tools first. `onOpen` is now `onOpen(itemId, shelf)`, `shelf` being
    `"workspace"` or `"library"`, so the site takes the person there. A phase with nothing real in it says "coming soon" when
    opened. Opening a phase never shows "YOU ARE HERE". The label above the journey is one: "Tools and documents". A phase's fold is given only a starting state (the current phase, and the one holding the open item, start open); after that the person's own opening and closing stand.
  - `railView`: `options.list`, `RailList` and `RailViewData.list` are gone; `RailPhase.listed` is both shelves on every
    tab; each `RailItem` has a `shelf`. `outputs`, `others` and `shelfOf` (the Library and the Workspace pages) are as before.
  - `HeroFrame`: the welcome, then the chips, then the typing box, which sits at the bottom centre of the screen (sticky to
    the bottom, in the flow after the content, so the content can always scroll fully clear of it) with the beta note centred under it. `BetaNote` is new and exported: a site puts it under the right rail's typing
    box so the line is centred there too.
  - `DispatchChip`: small, about a prompt chip, not a full-width card. The whole chip is one button: a click anywhere opens
    its item, and "Open" is a word inside it, so a keyboard or a screen reader finds one control, not two. Its accessible name
    leads with the visible word and names the project and the agent: "Open A project: its sentence (from Phoebe)".
  - `TopBar`: the right end takes the bar's text colour (and `base.css` makes a button or link in it inherit it), so an account
    name reads on the navy bar.
  - Words: `JOURNEY_WORDS.lists` is replaced by `listLabel`; `opensIn` is new.
- Version 0.7.1 (family 4, the new look, core's round; the maintainer, 3 Dec): **the new look's shared pieces.** A
  site builds from these; each takes the site's own links, buttons, pictures and words, does no routing, and ships no
  sample content.
  - `railView(record, current, options?)` and `<JourneyRail>` (`@waterbots/core/journey`, `@waterbots/core/JourneyRail`).
    `current` is the phase the project is in, or `null` where none is. **The rail follows the tab:**
    `options.list` (removed in 0.7.2) is `"library"` (formal outputs), `"workspace"` (activities, inputs and tools) or `"none"` (default:
    the phases and their states, no items). All six phases always list. The head (`RailHead`: back link, level tag
    HOME, PROJECT or MANAGE, the name once, one line) comes first; the rail takes `foot` for "Manage" (or the free
    site's "Sign up to manage projects" and menu links) and `laterNote` for the note on later phases ("after sign-up" is
    the default on the free site). A phase shows a quiet check only when it has real things and every one is
    submitted; "YOU ARE HERE" is on the current phase only; later phases are pale and still fold open.
  - **The rails fill themselves.** `PHASE_LISTS`, `ListItem`, `listProblems`, `TOOL_NAMES` and `toolFor` are gone.
    Each agent's package declares what it brings (`AgentBrings`: `{ agent, brings: [{ id, name, kind, phase, methods?,
    pathways? }] }`; `bringsProblems` checks them). **The site calls `gatherBrings` once:**
    `gatherBrings({ phoebe: PHOEBE_BRINGS, calvin: CALVIN_BRINGS, violet: VIOLET_BRINGS }, { expect? })` (core never imports a
    package; the site does). It throws a `BringsError` naming every problem: a list under the wrong agent's id, an unknown
    method, pathway, phase or kind, a method another agent runs, a repeated id, and (with `expect`) a package left out. What
    it returns (`GatheredBrings`, frozen) is the only form `options.brings` and `loadedFor` take; a hand-made list does not
    type-check and is refused at run time. `loadedFor(record, gathered, { door })` gives the one answer for a project: which agents load
    (live at the door, with something that applies to the methods worked out from the record's facts, never guessed),
    and what each brings to the `library` and the `workspace`. Calvin, Violet and Phoebe declare the only real
    things: the eligibility check, the two calculators, and the carbon checklist and report (on the carbon pathway).
  - **Addresses.** `safeHref(href)` (`@waterbots/core/links`) lets an address onto a link only when it is relative or starts
    `https:`, `http:` or `#`; `javascript:`, `data:` and the rest, and `//host`, are refused, and the part draws no link. The
    top bar, the report's sources and Phoebe's citation use it.
  - **One path to an agent.** `AgentHead`, `DispatchChip` and `HeroFrame` take `agent` (one of core's five, by id) **or** `look`
    (a whole `AgentLook`, such as `KEEPER_LOOK`), never both: the types and a run-time error refuse a mix. `TopBar` takes only its
    kind's parts: `public` takes `nav` and `open`; `free` none; `signed-in` takes `logo` and `tabs`.
  - `<TopBar kind="public" | "free" | "signed-in">`, `<AgentHead>`, `<AgentTile>`, `agentLook`, `agentTint`,
    `PERSON_BUBBLE`, `<CenterFrame>`, `<HeroFrame>` and `<DispatchChip>` (`@waterbots/core/ConsoleFrame`,
    `@waterbots/core/agentColours`), and the sizes and colours in `LOOK` (`@waterbots/core/look`). The words are in
    `JOURNEY_WORDS` and `FRAME_WORDS`. **Retired:** the phase bar (`PhaseBar`, `BarPhase`, `railView().bar`); the
    rail's own state line (`options.lines`) and its two groups; `PhaseBarAndRail.tsx` is now `JourneyRail.tsx`. The
    Library keeper is plum, #5848A8 (`KEEPER_COLOUR`), the registrar and librarian (`KEEPER_LOOK`); he is not built and core ships no chat for him. The small spaced labels are 12 px (`LOOK.labelPx`).
- Version 0.7.0 (family 4, the console's second pass, slice 1; the maintainer, 2 and 3 Dec): **the journey.** Core now
  draws, once for both sites, the two parts that must not drift: the phase bar and the left rail. **What a site
  uses.** `railView(record, picked, options?)` (`@waterbots/core/journey`) is the one source for the bar, the rail
  and both shelves: the Library is each phase's `outputs`, the Workspace its `others` (`shelfOf`). `<PhaseBar>` and
  `<JourneyRail>` (`@waterbots/core/PhaseBarAndRail`, they need React) draw it and return the clicks; they do no
  routing and never touch the agent in the right rail. The site passes `record`, `picked` and `openItem` (and
  `options`: `door`, `saved`, `lines`, `states`, `year`); it gets `onPick`, `onHome`, `onRecord` and `onOpen` back. The rail
  builds: the picked phase is open, every earlier phase stays above it, greyed, with its items and their states, and
  later phases are not listed. The bar carries each phase's state (nothing yet, in progress, items due) and one apart
  "you are looking at this" mark. The free site's later three read "after sign-up" and cannot be picked.
  **The lists.** `PHASE_LISTS` has one list for each standard and every one is empty in this slice. The shape
  (`ListItem`) carries the item's own `phase`, `standardStage` and `repeats`, and a source document and page; `listProblems`
  refuses any item without both, and a test runs it. Slice 1's only items are the tools, which come from the crew
  list (`toolFor`, `TOOL_NAMES`); formal outputs read "coming soon". Item states are one open list
  (`ITEM_STATES`): not started, in progress, submitted, archived. **The words** are in `consoleWords` (`JOURNEY_WORDS`).
  **The widths** are `PHONE_WIDTH_PX` and `THREE_COLUMNS_PX`, beside the tap size. **Agent rule 19** says what Dispatches
  shows, in the maintainer's new words (`agent-rules.md`, and the root page). **Removed:** the older form of
  `handoffLabel` (`(step, number, of, agentName)`); a site calls `handoffLabel(step, agentName, door?)`. **What a site
  should change:** draw the left rail and the phase bar from these parts and delete its own; stop mounting a tool's
  controls in the rail (Calvin 0.12.0); stop drawing Phoebe's progress as a rail block (Phoebe 0.6.0); and pin core
  `~0.7.0`. The peer range of all five agent packages moves to it.
- Version 0.6.6 (family 4, core's next change): **the pathway's name is "Volumetric water benefits"** wherever core
  writes it (rule 53): the one report's water section and its working in the appendix ("Volumetric water benefits
  estimate"), the beta scope sentence, the accuracy line and the saved figure's line. Nothing is removed, and no sum
  changed. Rule 20 in `agent-rules.md`, and on the root page, names the two pathways "carbon credits" and
  "volumetric water benefits" (the maintainer, 1 Dec).
- Version 0.6.5 (it ships as soon as it is ready, the maintainer, 30 Nov): **the report rules not yet met**, from
  Session A's export of 0.6.4 (family 4, rules 39, 45 to 49). **Short forms are spelled out at first use in every part**
  (`shortForms.tsx`: `SHORT_FORMS`, `Plain`, `ShortFormPart`, `spellOut`): each section, each calculator's working
  and the record rows are parts of their own, and the frame spells out the plain words it draws. **The record's
  Location** leaves out the region and the country where the person's own words already name them. The deterministic
  line says "artificial intelligence (AI)". Nothing is removed. **What a site should change:** a part's text drawn
  inside a component of its own goes through `Plain`, so its short forms are spelled out too.
- Version 0.6.4: **one report, the walk of 29 Nov** (family 4, rules 43 and 45 to 52). **`ScreeningReport`** is the
  one frame for every report (`screeningReport.tsx`, exported from `report`): one masthead ("waterbots.ai", the title,
  "Prepared" and the day, and the one directional line), one order (the project record, the funding paths, partners
  and place, the carbon estimate, the water estimate, how these figures were made, the sources, and the appendix with
  each calculator's full working), then the footer. Each section names its agent. A calculator gives its part as data
  (`CalculatorPart`: its section, its working, its assumed values, its sources and its version), never as a second
  report. Each source is listed once and numbered; lines point to it with `SourceRef`. The documents more than one
  agent cites share an id (`SOURCE_IDS`). The versions are one table. The record's rows take rule 39's titles
  (`recordRows`, `RecordTable`). **The accuracy line** reads a dated value for each calculator version
  (`accuracy.ts`), keyed to the version of the calculator's engine, its math, not to the agent's package. It holds
  Session A's real-filing check of 29 Nov for the carbon engine 0.19.0: 5 real filings, 0.003% on average. The line
  is left out for any engine version with no result. **The open tab** (rule 42): a site passes `openTab` in the door's
  facts, and every agent reads one fact, which of its tabs is open, with leave to offer in its own words to explain
  it. **The stage word** is "planning" where it said "on paper".
  The printed page and its saved file carry the report's own title, and the page sets every top and bottom margin box
  of its own. **Chips** (rule 43): Calvin's and Violet's answers carry them now, through `ANSWER_FIELDS`, as every
  other agent's do. The old `ReportFrame` stays, marked deprecated, so a package built on 0.6.3 still builds. Nothing
  is removed. **What a site should change:** build its screening report from `ScreeningReport`, with Wellington's
  record, Phoebe's part (`phoebeReportPart`), Bridget's section, Calvin's part (`calvinReportPart`) and Violet's part
  (`violetReportPart`); pass its own footer lines; show the chips Calvin and Violet now send; pass `openTab` in the
  door's facts; and take Bridget's section from `bridgetReportPart`.
- Version 0.6.3: **the last batch of the final walk round** (family 4, rules 27 and 30). **The beta note is one
  short line**, for under the typing box at every width: `BETA_NOTE` is now "WaterBots is in beta and can get things
  wrong." Nothing sits above the typing box. The scope sentence is its own, `SCOPE_NOTE`, for the menu or an About page.
  **The hand-off button has no "of 3"**: "Step 2: Partners. Open Bridget & Ally". Its number is the step's place on the
  six-step bar (`stepNumber`), so the two always match. `handoffLabel(step, agentName, door?)` is the new form; the
  older form still builds and gives the same words. **No scripted words when the next agent cannot start** (the
  maintainer, 29 Nov): the agent itself asks for what it needs, and Wellington can step in. Nothing is removed. **What
  a site should change:** show `BETA_NOTE` under the typing box and nothing above it, and move `SCOPE_NOTE` to the
  menu. The free site builds its plain hand-off button, which always opens the next agent, from
  `handoffLabel(step, agentName, door)`. The paid site has no hand-off button.
- Version 0.6.2: **the maintainer's decisions of 28 Nov** (family 4). **One source for "live"** (`live.ts`): which
  agents are live at each door. Phoebe and Bridget are live on both sites. Both sites read it and keep no switch of
  their own, and the Agent Commons opens an agent only where it says so. **The hand-off button** says "Meet" during a
  screening and "Open" on a saved project (`handoffLabel` takes the door's facts; agent rule 17). **The unsaved-work
  warning** is the paid site's, word for word: the leave warning's three cases and two buttons (`leaveWarning`), what
  the work is on (`workOn`), and the Save buttons' and chips' words (`SAVE_WORDS`). `UNSAVED_WARNING` is now those words
  for this page. **The agents' colours:** Wellington Tide, Phoebe Anemone and Bridget Surf join the list, each with
  where its name is set. **From the free site's walk:** a report that opened in its own tab is said in the success
  colour, and in print the closing sections stay with the footer. Nothing is removed. **What a site should change:**
  read `isLive` for each agent at its door, and drop its own switch. Show `handoffLabel` with the door's facts. Show
  `leaveWarning` before work is lost. Take the three new colours from `AGENT_COLOURS`, with each name where `nameIn`
  says.
- Version 0.6.1: **from both sites' walk of 0.6.0** (family 4, 28 Nov). **Export on a small or built-in screen** (shared
  rule 22): `printReport(report, { mode })` and the Export control's `mode` take `"tab"` from a site running in a
  browser built into an app, and the report opens in its own tab, with no print window. With no mode, a screen under
  600 pixels gets the tab (`exportMode`, `SMALL_SCREEN_PX`). The words for that case are `EXPORT_WORDS.hintTab`,
  `openedTab` and `failedTab`, through `exportHint` and `exportOutcomeLine`, so both sites say the same thing.
  **Readable text** (shared rule 21): the Export control's line and outcome, the note, range and save lines are at least
  14 pixels, and a note's box 16; on a screen, the report frame's text is at least 14 and a paragraph 16
  (`LABEL_TEXT_PX`), the kicker is a darker shade of the agent's colour, and the faintest grey reads as the next one,
  so every text passes the contrast test. A printed page keeps its sizes, so a report prints on the same pages, also
  from its own tab. **No word broken in the middle:** the frame breaks a word only when it is wider than its whole
  line, also over a calculator's own inline styles. On a screen a table's columns fit their words, and a report
  narrower than 560 pixels shows each table row as short lines, one cell to a line (the narrow layout), each with its
  column's name, which the frame writes on every cell (`reportLabels.ts`). The report's own tab keeps its address until
  the next export or until the person leaves the page, so a tab opened in the background, or loaded late, still finds
  the report. The line beside Export reads the width on its first draw in the browser (`exportModeStore`). Nothing is
  removed. **What a site should
  change:** pass `mode: "tab"` to Calvin's and Violet's screens (`exportMode`) and to its own `printReport` when it runs
  in a browser built into an app. A site's own Export control shows `exportHint` and `exportOutcomeLine`.
- Version 0.6.0: **the console's shared parts** (family 4): the print part, the one report frame, the colour list, the
  tap size, the console's words and the Agent Commons reader. Nothing in 0.5.0 changed its meaning; the note
  buttons are now 44 pixels at the least. **What a site should change:** install core 0.6.0 with the agent packages
  of the same release. Show `BETA_NOTE` above every typing box (from 0.6.3, under it), the steps and hand-offs from `consoleWords.ts`, and the
  agents' colours from `AGENT_COLOURS` (a `null` colour keeps the site's own for now). The Agent Commons passes each
  installed package's `AGENT_CARD` to `commonsAgents`. A site's own report export uses `printReport`, waits for the outcome
  it returns, and tells the person what it was (`EXPORT_WORDS`).
- Version 0.5.0: **a fact is filled only when the person gave it** (`factGuard.ts`). Every agent's facts are checked against the visitor's own messages, as its numbers are: a fact the agent asks about in the same reply is refused; a yes-or-no fact and home use are taken only as the answer to the question just asked; any other fact only with the visitor's own words (`heard`). A fact that fails goes back to the agent once, then stays blank, so no figure rests on it. **A door's plain facts** (`DoorFacts` in `places.ts`): whether the project is saved, when a change is kept, whether there is a Project Record page, and the site's own values, which an agent reads instead of the package's. The chat block shows each ask's key, and tells an agent on its first turn that it has not talked with the visitor before. **When the source or the treatment changes, every reading is worked out again** (`changeFacts`): the pathway readings come off, Phoebe is called again with her rows kept (`factsChanged`), and the old line for what the project does comes off. `noFigureWords` gives the crew list the same sentence as a desk with no figure. Nothing is removed.
- Version 0.4.0: it adds the look-up fix and the answer chips (`lookUp.ts`, `chips.ts`), the kinds of project and the one table, the guards on an agent's numbers, `changeFacts`, and the save ticket's kind facts (`kindTicket`, `addKindTicket`). Community level treatment is counted for carbon again. **A site starts a new project with `newProjectRecord`.** A screening that already exists is one whose record has no `facts.rules`: it keeps its answers and gets no new question. An update never changes a screening. Working a project out again is a new screening (`newScreening`), with its own number, date, and agents and package versions, and the site keeps the earlier one beside it. Under the carbon method, a project credited under V1.0 gets an answer under each version (`carbonAnswers`), and each figure stands on its own version's conditions. The method's conditions are facts with their source and page (`METHOD_CONDITIONS`), for an agent to explain in its own words. The map's basic facts are now the source, the treatment and the country. 0.3.0: it adds the value ranges, the chat, the checks on a reply, the crew list, the rest of the open site's facts, Phoebe's rows and Bridget's basin, and a limit and a writer on each note. The agent map calls a later agent only when the agent before it has finished, gives each agent its step, and asks only about the pathways a site reads. Three kinds of project have no technology code yet. Each label also says whether Violet's D-3 counts it (`waterCoverage`). A new or alternative supply is asked first whether people use the water at home (`homeUse`): the map's next step asks Wellington to gather it. Nothing is removed. 0.2.0: it adds the shared project record and its fact check, the label list, the places, the agent map, and notes on values. `base.css` adds `--agent`, the colour of the agent whose screen it is. Nothing is removed. 0.1.2 shipped `agent-rules.md`, the agent rules file. Not published. Nothing in this repo goes to npm yet; the package is marked `private`.
- Apache License 2.0. See `LICENSE` and `NOTICE` in this folder.
