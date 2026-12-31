# How this repo works

This repo is public and licensed Apache 2.0. Anyone can read every file, commit and pull request.

The rules live in three pages at the root of this repo, and nowhere else in it:

- `RULINGS.md`: how the whole site behaves, and how the sessions work.
- `FAMILY_OPEN_CLOSE.md`: how each family of work opens and closes.
- `AGENT_RULES.md`: the foundational rules every agent reads, rules 1 to 21, and notes for builders.

Each module's own rules are in its `RULINGS.md`: `packages/calvin`, `packages/violet` and `packages/core`. Rules 1 to 21
reach the agents from one file, `packages/core/src/agent-rules.md`, which a test keeps the same as the page. Each
agent's own files, in `src/agents/<agent>/`, hold only what is different for that agent. Only the maintainer changes
any of these. The masters of the three root pages are in the handoff folder.

## The packages

- npm workspaces: `core`, `calvin`, `violet`, and two stubs, `phoebe` and `bridget`.
- Node 24.20.0 exactly, TypeScript 7.0.2, vitest 5.0.5.
- `npm ci`, then `npm run check`. It builds each package once, then typechecks and tests. `npm run typecheck`,
  `npm test` and `npm run build` still run one at a time. `npm test` also runs the package, seed, entry and
  paid-code checks in `scripts/`.
- Each session runs the checks its changed files touch, and the name scan before anything is posted. GitHub still runs
  everything (the maintainer, 5 Dec).
  - Docs only (lane 1): the name scan alone.
  - A change in a package's `src`: typecheck, build and test (`npm run check`). A change in core is a change for every
    package, because they build on it.
  - A change in `scripts/`, `.github/lanes/` or `SEEDS.md`: the tests of the script it changes, and the check that reads it.
  - Do not run locally the secret scans (the maintainer, 2 Dec). At a family close, step 5's secret scans are GitHub's
    latest runs on `main`: start no full-history gitleaks run.
- Strict typing is on. `tsconfig.base.json` sets `strict` and extra checks, and every package extends it.
  `packages/calvin/tsconfig.json` leaves two of the extra checks off until the seed's code is brought up to them.
- Every package is marked `private`. Nothing goes to npm yet. `scripts/check-packages.mjs` keeps each package
  private and licensed, with one copyright line and Node pinned.
- Seeded files keep their line endings (`.gitattributes`). `scripts/check-seed.mjs` proves the seed against the
  commit it landed in. `SEEDS.md` records the seed and each release's fingerprints.
- Source documents sit in `sources-local/`, which git ignores. They never enter the repo.

## The handoff folder

- The folder is `%USERPROFILE%\GitHub\handoff\`.
- Session C reads its pastes from `pastes\C.md`. It writes each report to `reports\C.md`, over the last one. It opens
  no other session's files there.
- A carry: check each file's SHA-256 fingerprint, run the name scan on what it carries, and log it in `BUILD_LOG.md`.
- A carried file keeps its words as it came. When one needs a fix, the maintainer may approve a one-line fix to the file
  itself, instead of a swap of its words at run time. Record the fix beside the file's fingerprint (its new one) and the
  maintainer's approval, in `BUILD_LOG.md`. The fix goes back to where the file was made, so the next carry brings it clean.

## The name scan

- `node scripts/check-names.mjs <folder>` scans a folder. It reads the private list through the `WB_NAMES_LIST`
  variable and stops if that is not set. It never prints the list.
- Check its exit code before posting anything. Do not pipe it into another command that hides the code.
- A report or a pull request's text: scan it with `--report`, which lets this repo's own GitHub address through.
  Never use `--report` on the repo's own files.
- In CI it runs on every pull request and on `main`. It reads the list from the `NAMES_TO_BLOCK` secret.

## Lanes

The lane label job picks each pull request's lane from its files. The rule is in `.github/lanes/lane-rule.mjs`.

- Lane 1: only `BUILD_PLAN.md`, `BUILD_LOG.md` and `docs/**/*.md`.
- Lane 2: `README.md`.
- Lane 3: every other file.
- A pull request takes the highest lane of any file it touches.

## Commits and pull requests

- Commit with the GitHub no-reply address only.
- Push a branch with `git push -q origin <branch>`, as a command of its own.
- When a force-push would be needed, push a new branch and open a new pull request. Say which one it replaces.
- A pull request's description starts with a block for the maintainer.
- Mark your own pull request ready for review (`gh pr ready`) when it is done. The maintainer still does every merge.
- Delete a branch, on this machine and on GitHub, once its pull request merged and the branch's tip matches that pull
  request's head. Keep every other branch.
- Each family in `BUILD_PLAN.md` keeps its own "Next free number" line, in its own section, and open questions keep one in
  the "Open questions" section. A pull request that files an item takes its number from its family's line and moves only
  that line on, so two pull requests in two families never touch the same line (the maintainer, 5 Dec).
- No stacked pull requests. Cut every branch from the current `main`, and target `main`. Wait for a pull request to merge
  before opening one that needs it (the maintainer, 5 Dec).

## Releases

1. Pack each package twice from the release branch, into the handoff folder. Both packs give the same fingerprints. Write
   `SHA256SUMS.txt`.
2. Unpack each packed file into an empty folder. Run the name scan on every file inside, `.map` files included.
3. GitHub's checks pass on the commit being released.
4. The release log goes inside the release's own pull request, not in one after it: the `BUILD_LOG.md` entry and the
   `SEEDS.md` row, with the fingerprints of the packs made from that branch (step 1). After it merges, pack again from
   `main` and confirm the same fingerprints before the tag. The log names the tags and the fingerprints; the commit is
   found from the tag (the maintainer, 5 Dec).
5. Make the annotated tag locally. After "release it", push that one tag by name, never all tags. Then publish the
   GitHub release with the packed files and `SHA256SUMS.txt`.

Core releases once per walk round, so small fixes don't each get a release. When substantial work is found, the
maintainer may say it ships as soon as it is ready. Core fixes collect in one open pull request until the walk round is closed. Before any release, ask the maintainer: is the walk round closed? Release only on her yes.

A package's version moves only when that package changes. Each agent is its own: Calvin and Violet no longer move
together. Give a new number only to the packages a pull request changes (the maintainer, 26 Nov 2026).

Core and Calvin pin `@waterbots/data` to its exact version, never a range, so both read the same household-size table. A new
version of the data package moves both pins in the same pull request, and core and Calvin release with it (the coach, 16 Dec).

## Waiting for the maintainer

These rules are not on the rulings page. They stay here until the maintainer places or drops them.

- Every commit ends with a `Grant:` line, above any attribution lines: `open` for the open modules (steps M1 to M9),
  `neither` for planning only, `paid` for paid-layer work, which does not belong here. A commit that mixes kinds of
  work is split in two.
- Every new design and build uses the approved core templates (the module frame, the chat page, the standard sizes); only the content is designed fresh (the maintainer, 31 Dec 2026).
- The engine does every sum. The screen computes nothing.
- Three kinds of value. Project facts come from the project record and are never guessed. Method defaults are
  filled in from cited sources, chosen by the project facts. Anticipated performance starts at a value labelled
  "assumed".
