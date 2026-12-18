# @waterbots/bridget

Bridget looks after the basin map. She helps a visitor give a more exact place for their project, and says the water
stress reading where it is pinned. Built here, not seeded: from the open site's files of 25 November 2026 (J5, step 4).

**Her map is her tool under Partners** (`BRIDGET_BRINGS`, `src/brings.ts`): the rail lists "Map and basin" there. The rights
check on her data files is done (the maintainer, 26 Nov), but the map screen itself, and the files it draws (the basin
outlines, the water-stress readings and the country boxes), are not in this package yet. The site keeps its own map screen
and its data files, opens its screen when the person chooses "Map and basin", and hands her the basin and its reading.

## What it holds

- `src/agents/bridget/`: her own instructions (`prompt.md`) and settings (`config.yaml`). Rules 1 to 21 are not in them:
  they come only from `@waterbots/core/agent-rules.md`.
- `bridgetInstructions`: her whole instructions for one place, put together the same way on every site: her first line,
  which names her door; her voice; rules 1 to 21; her own text; the look-up rule; the roster part of the shared primer and
  the build status sheet, which the site hands in. Her chat runs on the Free site and the Paid site only.
- `pin.ts`: the checks on the pin (a pin whose level, area or label the map could not have made is refused whole), the
  GPS outcome, and the place she heard, kept only when it is in the visitor's own last words.
- `gps.ts`: GPS numbers read by code, never by a model (`readGps`). Finding the basin a point falls in needs the map data,
  so `basinContaining` takes the basins as an argument.
- `place.ts`: a more exact place goes in front of the country Wellington heard (`placedPlace`), and the one country a
  place names (`countryIsoFor`, with the site's own list of countries).
- `turn.ts`: the turns no visitor typed, the visit block, the record block (the record Phoebe reads), and the order of
  the blocks.
- `answer.ts`: the shape of her answer, the checks on every field, when a reply goes again (the look-up fix, two calls at
  most), and the fields settled in code: the place, the map chip and the hand-back.

## What a site must do

1. Read `@waterbots/bridget/prompt.md` and `@waterbots/core/agent-rules.md`, and pass them to `bridgetInstructions`, with
   its place, its own roster part of the primer (with its pack sentence filled in) and its status sheet.
2. Read GPS numbers in the visitor's message with `readGps` before she is asked. Find the basin with its own map data, and
   pass `found`, `outside` or `failed`.
3. Check the pin with `readPin`. A pinned turn with no pin that holds is not sent.
4. Build her turn with `chatForTurn`, `visitBlock`, `bridgetRecordBlock` and `turnBlocks`.
5. Read her answer with `readBridgetAnswer`, decide with `replyVerdict`, settle it with `settleBridgetAnswer`, and act on
   the fields only. Put the place she heard in front of the one held with `placedPlace`. Check it again where it is shown
   with `readBridgetAnswerAgain`.

**What a site removes:** its own copies of her instructions and answer shape, the pin checks, the GPS reader and the
checks on her answer.

**What stays with each site:** the call to the model and its key, the daily limits, the buttons, the map screen and its
data, and saving.

## Notes

- Version 0.6.0 (the maintainer, 18 Dec 2026, how a free screening works; **not released**; core 0.12.0 with it): `turnBlocks` takes `waits` (core's `taskWaits`). Opened before her part she says what she does and asks for no pin; the waiting block comes last, over her opening.
- Version 0.5.5 (the fix batch after the walk of 15 Dec; the maintainer, 16 Dec 2026; **not released**; core 0.11.0 with it): the page is "Map" on both sites, in her text and her prompt. Her opening says one short line on what is coming in Partners, from the status sheet's own list only, and offers "What's coming in Partners". A pinned basin is never asked for again. What the person typed reaches her quoted, as data. The dependency on core moves to the 0.11 series (pin `~0.11.0`). After the attack on the pull request (16 Dec): her follow-up for a waiting reply is under core's one limit (`afterReply`); on her second call `replyVerdict` sends what there is, and `settleBridgetAnswer` with `call` takes the promise off the end.
- Version 0.5.4 (one console, round 3; the maintainer, 14 Dec 2026; **not released**; core 0.10.0 with it): her text names the map's page as core does, "Map and basin", and no longer a Map tab, which is gone (the free site's walk of 14 Dec). Nothing else she does changed. The dependency on core moves to the 0.10 series (pin `~0.10.0`).
- Version 0.5.3 (one console, round 1; the maintainer, 12 Dec 2026; **not released**; core 0.9.0 with it): nothing she does changed. The dependency on core moves to the 0.9 series (pin `~0.9.0`).
- Version 0.5.2 (the paid preview's walk on core 0.8.2; the maintainer, 7 Dec 2026; **not released**; core 0.8.3 with it): her reply and chips are in American spelling. Nothing else she does changed.
- Version 0.5.1 (one record, the whole journey; the maintainer, 5 Dec 2026): nothing she does changed. The dependency on core moves to the 0.8 series (pin `~0.8.0`), and her report test no longer sets a region, because core's record has none. Her pin now carries its location (`Basin.point`), from which core works out the country: the site passes the point it already holds.

- Version 0.5.0 (family 4, core's third round; the maintainer, 4 Dec): **her map is declared as her tool under Partners**
  (`BRIDGET_BRINGS`, one tool, "Map and basin", `basin-map`), so the console's rail lists it and Partners is no longer
  empty. A site gathers it with `gatherBrings({ ..., bridget: BRIDGET_BRINGS })`. The notes that said her map waited for the
  rights check are out: the check was finished on 26 Nov. What is still not in this package: the map screen itself, and the
  files it draws (the basin outlines, the water-stress readings and the country boxes). A site passes its own screen, opens
  it when the person chooses `basin-map`, and gives `basinContaining` the basins it holds. She needs `@waterbots/core`
  0.7.1 (pin `~0.7.1`) for the shape of `AgentBrings`.
- Version 0.4.3 (family 4, the console's second pass, slice 1): nothing she does changed. Only the pin moved: she needs
  `@waterbots/core` 0.7.0 (pin `~0.7.0`).
- Version 0.4.2 (family 4, core's next change): nothing she does changed. The words "(not released yet)" are out of
  this README and her `config.yaml`.
- Version 0.4.1 (family 4, after Session A's export of core 0.6.4): **her report part reads the pin
  the site holds** (`bridgetReportPart(record, { pin })`, in the shape her turn reads, checked by `readPin`), so
  section 3 never says no basin is pinned when one is (rule 39). It needs `@waterbots/core` 0.6.5 or later (pin
  `~0.6.5`).
- Version 0.4.0 (family 4, after the report of 29 Nov): **her own part of core's one report**, section 3, partners and
  place (`bridgetReportPart`, from the new `@waterbots/bridget/screen` entry, which needs React; the main entry still
  does not). It holds the basin's details: the basin pinned on the map, its area, and the map's water-stress reading,
  word for word, with whether WRI published it or the site worked it out. The record's Location shows the region. She
  names no partner herself; a site passes its own. Her instructions say "organization". It needs `@waterbots/core`
  0.6.4 or later in the 0.6 series (pin `~0.6.4`).
- Version 0.3.0 (family 4): her card for the Agent Commons, `AGENT_CARD` and `VERSION`, from the main entry. Her
  `config.yaml` version is the package's own now (it said 0.1.0 in the 0.2.0 package). Nothing she says changed. It
  needs `@waterbots/core` in the 0.6 series.
- Version 0.2.0: the maintainer's words of 31 October are back, as the meaning she keeps when asked what else she does.
  `turnBlocks` takes the door's plain facts. It needs `@waterbots/core` in the 0.5 series.
- Version 0.1.0: her first release in this repo. Not published. Nothing in this repo goes to npm yet; the package is marked
  `private`.
- Her rulings are the maintainer's to write.
- Apache License 2.0. See `LICENSE` and `NOTICE` in this folder.
