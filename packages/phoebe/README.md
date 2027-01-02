# @waterbots/phoebe

Phoebe is the eligibility and feasibility agent. She finds which funding paths might suit a water project: volumetric
water benefits, carbon credits, both or neither, and what would change a "no". She works one question at a time on her
eligibility worksheet, from her two knowledge packs.

**Built here, not seeded.** This first package (0.1.0, J5) is built here from the open site's own Phoebe, at commit 0f16957,
from the carry of 25 Nov 2026. Her cards travel byte for byte.

## What is in it

- `src/agents/phoebe/`: her own instructions (`prompt.md`) and her settings (`config.yaml`). Rules 1 to 21 are not in
  them: a site adds core's `agent-rules.md` whole.
- `src/packs/`: her two knowledge packs, each with its cards, its tool file (`tool/eligibility-worksheet.yaml`) and its
  README. They are the carried files, byte for byte, and a test holds each to its fingerprint.
  - `vwba-2.0`: volumetric water benefits, from Volumetric Water Benefit Accounting 2.0 (World Resources Institute, 2025,
    https://doi.org/10.46830/wrigb.23.00112, CC BY 4.0).
  - `gs-paa-v2.0`: carbon credits, from the safe drinking water carbon method and the requirements it rests on.
    Its README lists every document it cites, with its version and link.
- `src/generated/`: the same files as code, so they run in Node and in a browser. `worksheet.generated.ts` and
  `tool.generated.ts` were made by the open site's generator from the two tool files; a test pins each pair together.
  `cards.generated.ts` and `prompt.generated.ts` are made here: `npm run generate`. A test holds them to their files.
- `instructions.ts`: her instructions for one door, the card sets each turn is given, and the shape of her answer.
- `turn.ts`: the blocks a site adds after her instructions on each call, and every check on her answer.
- `worksheet.ts`: the worksheet's state, her verdicts applied to it, and when her part is done.
- `reading.ts`: how each pathway's reading is worked out, and what she adds to the shared project record.
- `cards.ts`, `evidence.ts`: her cards, read from the card files, and the citation behind each card she names.
- `stream.ts`, `words.ts`: her reply read while it is written, and her reply's length and card words, measured.
- `EligibilityWorksheet.tsx`: her worksheet, in the middle of the console, at `@waterbots/phoebe/screen`. It needs React.

## What a site does

1. Build her instructions once per door with `phoebeInstructions({ door, agentRules, primer, statusSheet, plainWords,
   beforeAfter, siteLines })`. The site hands in the shared texts, as it does today, and its own lines in `siteLines`.
2. On each call, add `phoebeTurn(...).blocks` after them, in order. The first block is the cards: it can be cached on its
   own.
3. Read each answer with `readPhoebeAnswer`, then ask `phoebeNext(answer, { pass, followUps })` what comes next. "cards": ask
   the same question again with `nextSets`. "again": ask once more with `again: true`, counting it as a follow-up; core's
   one limit allows one for each message from the person (`FOLLOW_UP_LIMIT`). "send": show its `reply`, which has any promise
   left at the end taken off. "nothing to show": say so in the site's words. Three calls at most (`MAX_PASSES`); it is one answer
   to the visitor. On the opened turn, use `openedAnswer`.
4. Apply her verdicts with `applyUpdates`, write them to the record with `addPhoebeResults`, and read them back with
   `sheetFromRecord`. Show her citations with `evidenceFor`.
5. While a reply streams, show `showable(replySoFar(raw))`, and nothing of a pass whose `needCardsSoFar` names a set.
6. Draw her worksheet with `EligibilityWorksheet`, passing her portrait where the site has one.

**What a site removes:** its own copies of her instructions, her answer's shape and checks, the card stages, the worksheet
module and state, the card reader, the reading, the reply-stream reader and the card-word list. Its own call to the model,
its key, limits, streaming, buttons, chips on screen and saving stay.

**Lines that fit one site alone** are no longer in her instructions: the consulting page with no link yet, the team's box
beside the save button, the transition module on the paid site, the screen's own words for its parts, and the (ref)
markers. A site that wants one hands it in `siteLines`.

## Not in it

- The call to the model and its key (the model and effort it runs on are in `config.yaml`); the daily limits; the buttons; saving; the report; logging.
- Her rulings. The maintainer writes them.
- The packs' grader notes and logs: they are notes to the maintainer.

## Versions

- 0.11.5 (2 Jan 2027, sprint 2; core 0.12.28 with it): an easy turn (her hello, a turn while her check waits, a pick from her own chips) takes her config's `quick_effort`, and the real checking keeps `effort`; both sites read it from `phoebeEffort`, so neither keeps its own setting (F1.103). Nothing she asks or rules changed.
- 0.11.4 (31 Dec 2026; the builder's walk of the live free site; core 0.12.27 with it): no row keeps her "Phoebe is asking" mark once her check has ended (F1.177); her pathway dots ride a thin bar with the scale's words under it, so a dot never covers a word (F4.65); a question about what powers the pump sets `asking` to `pumpPower`, so the answer reaches the record for Calvin (F1.178).
- 0.11.1 (25 Dec 2026; core 0.12.6 with it): a project that crossed holds her saved ruling and no worked-out readings, so `fundingPaths` takes each path's reading from the ruling through core's `rulingReading`; the kept report on the paid site says exactly what she ruled (paid F10.19).
- 0.11.0 (the maintainer, 18 Dec 2026, how a free screening works; **not released**; core 0.12.0 with it): her turn takes `waits` (core's `taskWaits`). While her check waits on the record she says what she does and is not told to invite the person to begin; `waitingAnswer` keeps her words and her chips and drops every row, sort, fact and question.
- 0.10.9 (the fix batch after the walk of 15 Dec; the maintainer, 16 Dec 2026; **not released**; core 0.11.0 with it): a finished or started check opens with facts and never offers to begin again (`part` in her turn input); the worksheet's finished line takes `part`; what the person typed reaches her quoted, as data. The dependency on core moves to the 0.11 series (pin `~0.11.0`). After the attack on the pull request (16 Dec): `phoebeNext` says what comes after each answer. A card set still comes on the next pass; a reply that leaves the person waiting goes again once, under core's one limit (`afterReply`), then what there is is shown.
- 0.10.8 (one console, round 3; the maintainer, 14 Dec 2026; **not released**; core 0.10.0 with it): nothing she does changed. The dependency on core moves to the 0.10 series (pin `~0.10.0`).
- 0.10.7 (one console, round 1; the maintainer, 12 Dec 2026; **not released**; core 0.9.0 with it): nothing she does changed. The dependency on core moves to the 0.9 series (pin `~0.9.0`). Her module still writes some facts from her chat; the one-console sprint moves them to the record form in a later round (see core's `docs/who-writes-each-fact.md`).
- 0.10.6 (the walks of 11 Dec; the maintainer; **not released**; core 0.8.6 with it): what powers the pump is one of her facts (`HER_FACTS`, `context.pumpPower`). The person's words or the chip they chose go into the one record through the same guard as her other facts, with the person as the source (`addPhoebeFacts`). When she asked it (`asked: "pumpPower"`) and their last message names exactly one power, it is kept even when she left it out of her answer (core's `chosenIn`); never when she offered another value, asks it again, or the message is a question, a denial or names two. Her opening turn keeps `asking`; `openedAnswer` now keeps only her words, her chips and `asking`, and sets every other field to its empty value (Grok's attack on this round), so a chip tapped in answer to an opening question is tied to it. A "does this apply" row (water W1 and W2, carbon T1 to T3) takes only "Applies" or "Does not apply": a "Met" written on one, in her answer or on the worksheet, becomes "Applies", and a "Not met" becomes "Does not apply" (`applyStateOf`); the criteria count does not move.
- 0.10.5 (the walks of 10 Dec; the maintainer; **not released**; core 0.8.5 with it): her closing follows the read as it stands after her own changes that turn. `closesOnStaleRead` says when her answer's own verdicts end her check; the site applies them (`sheetAfter`) and asks her once more with `reread: true`, and that answer is the one shown. `readsAfter` gives each pathway's read after her changes. Her closing note now names the three reads, "more to learn" included. After the attack on this round: a site that passes `sheet` and `gsClass` to `readPhoebeAnswer` gets a stale answer with its reply, chips and citations withheld and `askAgain` set, so it cannot be shown; and a call with `reread: true` is final, whatever it changes.
- 0.10.4 (the free preview's walk of 8 Dec; the maintainer; **not released**; core 0.8.4 with it): she opens with a short hi; she answers the person first, with no stock line about the screen; her closing is her verdict only; **the rows done later are no longer part of the eligibility check** (the screen, her tool text and `worksheetToolKeys`), and stay in her packs and `shownGroups` for a later planning step; facts the person states outright are kept even when her answer leaves them out; American spelling also in the words shown while she writes.
- 0.10.3 (the paid preview's walk on core 0.8.2; the maintainer, 7 Dec 2026; **not released**; core 0.8.3 with it): (1) **What the visitor tells her goes into the one record.** Her answer has `context` (the stage, the source, the treatment, whether the source water is safe), `heard` (their own words for each) and `asking`, held by core's guard and written by `addPhoebeFacts` (core's `changeFacts`, the person as the source, `given to phoebe`). A site reads her answer with `readPhoebeAnswer(value, { asked, messages })`, puts `answer.context` on the record, and passes `answer.asking` back as `asked`. With no `messages`, nothing about the source, the treatment or its safety is kept; the stage is, as on Wellington's answer. Her opening message sets none of it. (2) **No self-introduction and no "welcome"**: her opening says what she will do, briefly, without her name, and `readPhoebeAnswer` takes a name, a role or a welcome off the start of any reply. (3) **American spelling** in her reply, chips, notes and topics, and "judgment" in her prompt. The carried packs' cards keep their words as they came (listed in the pull request). Added: she records a start date (`startDate`) and rules the started-within-a-year row (G12) from it without asking; her carried cards, README and worksheet text are in American spelling, by the maintainer's approval (the new fingerprints are in `BUILD_LOG.md` and `src/packs.test.ts`).
- 0.10.2 (the paid preview's walk on core 0.8.1; the maintainer, 6 Dec 2026; **not released**; core 0.8.2 with it): her answer has a `focus` field, the tool key of the row her question is about (`wb-row-<pack>-<id>`, carbon rows included), read by `readPhoebeAnswer` only when the worksheet really has the key (`worksheetToolKeys`), and her instructions and the worksheet block tell her to set it on every question about a criterion. `EligibilityWorksheet` takes `focusKey`, and the folded part that holds the row (the rows shown for later) opens for it; those rows now carry their key too. A site passes `answer.focus` to `EligibilityWorksheet` as `focusKey`, inside core's `ToolFocusFrame` with the same key. Her ruling is now saved when her check is done, not when every pathway has a reading. She says volumetric water benefits and never "the drinking-water side", and says where the water is treated as core's treatment wording does.
- 0.10.1 (the free site's gaps in 0.8.0; the maintainer, 6 Dec 2026; **released 6 Dec 2026**): the `@waterbots/phoebe` package entry and the `@waterbots/phoebe/screen` entry both export `rowToolKey` and `worksheetToolKeys` (they live in `toolKeys.ts`, with no React, so a site's server reads them too), so a site can check what she names with core's `readFocus` before the tool follows her. Nothing else changed. It takes core 0.8.x (pin `~0.8.0`).
- 0.10.0 (one record, the whole journey; the maintainer, 5 Dec 2026): it takes `@waterbots/core` 0.8.x (pin `~0.8.0`). **The tool follows her:** every row of the worksheet is marked with its key (`rowToolKey(pack, id)`, the same text as the row's `wb-row-...` id, set as `data-tool-key`), `worksheetToolKeys()` lists every key she may name, and a site checks what she names with core's `readFocus` before the tool scrolls to the row and marks it (`ToolFocusFrame`). **Her ruling carries the revision** she ruled at, and the map calls her once more, on her own, when a fact her ruling reads was changed by the person or by another agent (`rulingAgain`); her own writes never set her off. `toolWords` stays: the latest carried tool text still says "Tool tab of your screen".

- 0.9.0 (family 4, core's fifth round; the maintainer, 5 Dec): it still takes `@waterbots/core` 0.7.x (pin `~0.7.3`), and releases with core 0.7.5. **Her worksheet draws no
  "next stop" box:** `ReadyBanner` ("This pathway reads likely — next stop: Partners") and the "Open the map" button are gone, and so is the `onOpenMap` prop of `EligibilityWorksheet`;
  the next step lives in the chat. **Her "checking" note ends:** it says "Phoebe is checking your project against these criteria." only while her check runs, and "Phoebe has finished
  checking your project against these criteria." once it has ended (read from the sheet, or the optional `checkEnded` prop). **Her criteria total stays the same:**
  `eligibilityProgress` (and so `eligibilityLine` and `recordEligibilityLine`) counts every row she can ask on a pathway from the start; a row that does not apply to the facts so far
  counts as not yet checked, so only the number met moves. **Her words:** she says the eligibility check is "in the middle of the screen", not on a "Tool tab"
  (`toolWords`, in `instructions.ts`, puts the true place into the carried tool text, which still says Tool tab). **What a site must change:** stop passing `onOpenMap`; nothing else.
- 0.8.0 (family 4, core's third round; the maintainer, 4 Dec): it needs `@waterbots/core` 0.7.3 (pin `~0.7.3`). **Her check ends in one
  saved ruling.** `addPhoebeResults` runs core's fixed rule (`ruleOn`) once, when every pathway she reads has a reading, and saves the
  pathways and the method or methods on the record (`record.ruling`), with the facts she read and the version of the rule. This is the
  only place the rule runs; core, the rail, the map and both sites only read the ruling. Before her check has ended a ruling already
  saved stays as it was. A project saved earlier has no ruling until her check runs on it. Nothing she asks, reads or says changed.
- 0.7.0 (family 4, the new look, core's round): it needs `@waterbots/core` 0.7.1 (pin `~0.7.1`). **She declares what she
  brings to the rails:** `PHOEBE_BRINGS` (`./brings`, from the package entry): the eligibility check, a tool under
  Eligibility, on every project. **Removed:** `recordEligibilityLines` (the count left the rail). **Added:**
  `recordEligibilityLine(record)`, the one line "N of M criteria met" for the eligibility check's own card. A site gathers it
  with core's `gatherBrings({ phoebe: PHOEBE_BRINGS, … })` once and passes the result to `railView` as `options.brings`.
- 0.6.0 (family 4, the console's second pass, slice 1; the maintainer, 2 and 3 Dec): it needs `@waterbots/core` 0.7.0
  (pin `~0.7.0`). **Her progress is no longer a block for the left rail.** The rail is the journey, and her Eligibility
  item shows one state line, "N of M criteria met" (`eligibilityLine(progress)`, counted over every pathway she reads;
  `recordEligibilityLines(record)` gives it keyed by core's item id, ready for core's `railView` as `options.lines`). The
  criteria by name show only in her worksheet, in the centre (`EligibilityWorksheet`). **Removed:** the
  `EligibilityProgress` part (from `/screen`) and the heading word `PROGRESS_WORDS.heading`, "Eligibility progress".
  The data stays: `eligibilityProgress`, `recordEligibilityProgress`, `worksheetTally`, `PROGRESS_WORDS.marks`,
  `CRITERION_MARK`. **What a site should change:** stop drawing her progress in the rail, pass
  `recordEligibilityLines(record)` to core's rail, and keep her worksheet in the centre.
- 0.5.1 (family 4, core's next round): it still needs `@waterbots/core` 0.6.5 or later (pin `~0.6.5`). **Her
  eligibility progress** has no text under 14 pixels: the line "N of M criteria met" and each criterion are 14 pixels,
  like the pathway's name. This README names the first funding path volumetric water benefits.
- 0.5.0 (family 4, core's next change): it needs `@waterbots/core` 0.6.5 or later (pin `~0.6.5`). **Her eligibility
  progress for the rail** (rules 54 and 59): `eligibilityProgress(sheet, packs)` and `recordEligibilityProgress(record)`
  give each pathway its name, "N of M criteria met", and each criterion she will ask about, by name, marked met, open or
  not met (`PROGRESS_WORDS`, `CRITERION_MARK`). `EligibilityProgress`, from `/screen`, draws them under the heading
  "Eligibility progress" (removed in 0.6.0). **The pathway's name** (rule 53): `pathwayName` gives "Volumetric water benefits" and
  "Carbon credits" on her worksheet, her tally, her record note, her turn's block, her card set titles and the report's
  funding path. Her prompt names her two funding paths "volumetric water benefits" and "carbon credits" too (the
  maintainer, 1 Dec). Nothing is removed.
- 0.4.1 (family 4, after Session A's export of core 0.6.4): her text in the report spells out its
  short forms at first use (rule 49). It needs `@waterbots/core` 0.6.5 or later (pin `~0.6.5`).
- 0.4.0 (family 4, the walk of 29 Nov): it needs `@waterbots/core` 0.6.4 or later in the 0.6 series (pin `~0.6.4`). **The funding
  paths in core's one report** (rule 48): `fundingPaths` gives each path's name, her reading, and one line for each
  question she has settled, with the criterion, where the source states it, how the project meets it and the source
  for that part; for volumetric water benefits that is the guidebook's counting method, D-3 Volume Provided. On a carbon line the
  criterion's own source covers how the project meets it, so it shows once. Every page comes from
  her cards. The one question not asked yet is named, with why it matters. `phoebeReportPart` (from `/screen`) is her
  part for core's `ScreeningReport`. **Her readings are plain sentences**, with no "Finding out:" or "Fixing:". Her
  cards say "organization". Three card files differ from the carry by that one word; the open site's copies take the
  same change.
- 0.3.0 (family 4): it needs `@waterbots/core` in the 0.6 series. **Her tally is data for the left rail**
  (`worksheetTally`): each pathway with the states it holds, their counts, words and colours, and how many rows she has
  looked at. Progress sits in the rail, never in the chat, so `worksheetCaption`, the line a site showed under her
  turn, is gone. **What a site should change:** stop showing a line under her turns. (0.6.0: the left rail is the
  journey and shows one state line; it does not draw her tally.) Her card for the Agent Commons is `AGENT_CARD` and `VERSION`; her `config.yaml` version is
  the package's own now.
- 0.2.0: it needs `@waterbots/core` in the 0.5 series. When a fact her readings rest on changes, such as the source or
  the treatment, core takes the readings off and calls her again, and her turn tells her to work every reading out
  again. Pass the record with its `agents`. The door's plain facts reach her turn as `doorFacts`.
- 0.1.0: her first package. It needs `@waterbots/core` in the 0.4 series.
- Not published. Nothing in this repo goes to npm yet; the package is marked `private`.
- Apache License 2.0. See `LICENSE` and `NOTICE` in this folder.
