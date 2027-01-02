# Seeds

A seed is a one-time copy of finished code, carried into this repo by the maintainer. Each seed gets one row here. Rows are only ever added. Never rewrite a row.

Before a seed lands, Session C checks this file. If the module already has a row, the seed is refused.

## The ledger

| Module | Packages | Seal tag | Commit | Date | Fingerprint of `carry-hashes.sha256` |
|---|---|---|---|---|---|
| calvin | `calvin`, `core` | `calculator-seal-2026-10-25` | `c94ccc1` | 2026-10-25 | `c334ec8988ed3ecb23c87d67862d5d10b559f227733309b9f2e4b7d3c0d41aac` |

A seal tag is a permanent, named marker on one commit in the private repo. It says which version may be carried. The tag covers both the engine (gs4gg-carbon, version 0.19.0) and the module.

A fingerprint is a scrambled code that changes if even one byte of the file changes. The seed came with a list of 67 of them, one per file. That list is kept here, exactly as it arrived, in `seeds/calvin/carry-hashes.sha256`.

## Calvin: what was checked

Seed built by Session A on 2026-10-25. It was read from the handoff folder and nothing was written there.

| # | Check | Result | Where |
|---|---|---|---|
| 1 | Seal check: the tag exists and holds the engine and the module | Cited, not rerun. The tag is on the private side. Session A: pass. | Session A's `checks/1-seal-check-and-match.log` |
| 2 | Ledger check: calvin was not already listed in this file | Pass. There was no `SEEDS.md` before this one. | This pull request |
| 3 | Number gate | **Not run here. Known gap.** Session A: pass. | `checks/3-number-gate.log` |
| 4 | Name scan | Pass. 75 files, 38 entries, no finding. Session A: pass. The script finds the private list through the `WB_NAMES_LIST` variable and stops if it is unset. | `scripts/check-names.mjs`; `checks/4-name-scan.log` |
| 5 | Copied-text check | **Not run here. Known gap.** Session A: pass. | `checks/5-copied-text.log` |
| 6 | Paid-code scan | Pass. 68 files, no finding. Session A: pass. | `scripts/check-paid-code.mjs`; `checks/6-paid-code.log` |
| 7 | File fingerprints | Pass. 67 of 67 files match the list. The folder holds exactly the 68 files `MANIFEST.md` lists, no more and no fewer. | `checks/7-hashes.log` |
| 8 | Rights check | Pass. See below. | `checks/8-rights.log` |

Rights, as read here: none of the 12 sources in the filtered index is `permission-required` or `undetermined`, and every source a data file cites has a row. The table of fallback factors holds exactly 6 rows. The baseline-mix file is the labelled stub with no country data.

Proving the numbers, under TypeScript 7.0.2, vitest 5.0.5 and Node 24.20.0:

| Proof | Result |
|---|---|
| Typecheck | Passes |
| The seed's own tests | 13 files, 84 tests, all pass |
| Prove the numbers: re-run every case in `expected-outputs.json` | 48 of 48 match |

This shows nothing broke. It does **not** show the numbers match real filings. That check runs privately, outside this repo.

Session A's output for checks 1 and 3 to 8 sits in the `checks/` folder of the seed, in the handoff folder. It is cited here, not copied.

## Known gaps

1. **Number gate and copied-text check were not run here.** Both need inputs that never leave the private side (the private reference cases, and the standards PDFs). These two rest on Session A's results.
2. **Session A's logs hold counts, not fingerprints.** They say "67 files" and "all 67 hashes OK". They name no digest. That the same bytes were checked is shown by the matching counts and by the one fingerprint of the list, not by a digest in the log.
3. **Typecheck settings are looser for `calvin`.** The seed was typechecked with `strict` only. Two of this repo's extra checks (unchecked indexed access, exact optional properties) flag 95 places in the seed's code, so they are off in `packages/calvin/tsconfig.json`. `core` keeps all of them. Seed files were not edited to fit when the seed landed. **To be fixed here,** in this repo, by a normal pull request: Session C brings the code up to both checks, then turns them back on for `calvin`. There is no new seal and no new seed.
4. **No reviewed-version ledger came with the seed.** The folder held no such file. The seal tag above is the only version record. If one exists on the private side, the maintainer hands it over and it is added as it arrives.
5. **Some comments in the seed use words the repo's word rules restrict** (see `RULINGS.md`, "Words"). They are in comments, not in names. They were left as they came when the seed landed. They can be changed here by a normal pull request: the seed check reads the seed commit, not today's files. The maintainer decides whether they are fixed.

## What is not byte for byte

Of the 67 files on the seed's list, 65 are installed, and all 65 match the list. `README.md` and `MANIFEST.md` were written for the person carrying the seed and are not installed.

Added by this repo, not part of the seed: six small files in `packages/calvin/src/modules/core/` that pass the seed's shared imports on to `@waterbots/core`; `prove-expected-outputs.test.ts` (the test printed in the seed's README); the package entries and manifests; and the `.gitattributes` that keeps line endings as they are.

## After the seed: Calvin's home is this repo

Since the seed landed, Calvin's home is this repo, as `packages/calvin/RULINGS.md` says.

The seed landed on `main` in commit `09f6ad15a7e211e1d834c36c56d73ede9a6837ac` (pull request #5). That commit is the lasting record of what arrived.

`scripts/check-seed.mjs` runs on every `npm test`. It proves the record, and leaves later changes free:

- The seed commit must be in the branch's history.
- Every installed file, as it stood in that commit, must match its fingerprint on the list.
- The list must be unchanged, and its fingerprint must be the one in the ledger above.

It also counts how many seeded files later pull requests have changed. That count is information, not a failure.

## Releases from this repo

A release is not a seed. It is a set of packed files built here and attached to a GitHub release, for the sites to
pin. Each release gets one row. Rows are only ever added. Never rewrite a row.

| Release | Tag | Commit | Date | SHA-256 of `waterbots-calvin-0.1.0.tgz` | SHA-256 of `waterbots-core-0.1.0.tgz` |
|---|---|---|---|---|---|
| Calvin 0.1.0 | `calvin-v0.1.0` | `3020ee7` | 2026-11-05 | `3d8585973a9178987f31f39a1966cf8fd4876aa6b43c33c7fcf9f7a8c931a63e` | `beff9f45cc2aae2b705fe399ff62c55a3b150e582016d8773948295b9672aa1b` |

Calvin 0.1.0 holds both views: the ex-ante view with sliders, and the full ex-post view. The engine is version
0.19.0, and every made-up test case gives the same answer as when the seed landed. The release carries the two packed
files, `SHA256SUMS.txt` and its release notes. The release notes say what was checked before release.

### Release of 2026-12-03 (the console's second pass, slice 1; #92 and #95)

All six on commit `31648df`, packed twice with the same result, every file of every package scanned for names.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.7.0 | `core-v0.7.0` | `baacc9f5c53f49da7b2bbe14806f4a0b126dbc3310b59f570e0c09e067d1f606` |
| Calvin 0.12.0 | `calvin-v0.12.0` | `4c08e5a05f992dbeb07df3c54fc2b392b770e7c062957bda158acff6c02d9fb2` |
| Phoebe 0.6.0 | `phoebe-v0.6.0` | `ae74d35c8044502c2d31d051854421c3814d00a26d9847558c08be9269599a8e` |
| Violet 0.12.3 | `violet-v0.12.3` | `28c5974cd363696173de165f13d47d0e0abff8c62359ea79d71d05c5897402d3` |
| Bridget 0.4.3 | `bridget-v0.4.3` | `23a3a840b035af97ca8d1c35f40eb0993b801edf7fff125a9de82a118c5def28` |
| Wellington 0.3.2 | `wellington-v0.3.2` | `49570b69dd4a8b302c4535cd3eca1791427c2e6d5b2a0d16dd94346ebe594cfe` |

### Release of 2026-12-04 (the new look, core's round; #97)

Four packages on commit `aec5365`, packed twice with the same result, every file of every package scanned for names. Bridget 0.4.3 and Wellington 0.3.2 are unchanged and were not released again.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.7.1 | `core-v0.7.1` | `9105c809052638407165cb9e8de774a214e6650d036e24d7f91d4dca2ed98b56` |
| Calvin 0.13.0 | `calvin-v0.13.0` | `29c63bd34d0e6665dc64fcbc2d66b2677ead1e21cd8174be6bdaf9a9506ab25f` |
| Phoebe 0.7.0 | `phoebe-v0.7.0` | `aae6d532c1be63d9d9965aa73a8ee661d67ba2a6c20b7abc2d6234ab327c6acf` |
| Violet 0.13.0 | `violet-v0.13.0` | `1db14af8c71b2548cd02bcd232d1fac62031bf90c18ffb9c4e9b5145984c928e` |

### Release of 2026-12-04, later (the new look, core's second round; #99)

One package on commit `bbd55e3`, packed twice with the same result, every file scanned for names. Calvin, Violet, Phoebe, Bridget and Wellington are unchanged and were not released again.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.7.2 | `core-v0.7.2` | `b63942bab2d55f0eb033ca469ed7b2692d4d485c40079366e989c71d611878a6` |

### Release of 2026-12-04, last (the new look, core's third round; #100)

Three packages on commit `03bb043`, packed twice with the same result, every file of every package scanned for names. Calvin, Violet and Wellington are unchanged and were not released again.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.7.3 | `core-v0.7.3` | `9ce2c2f61f5dcf0509e7f78d5b05cbc1efdfe048683e4630058ce48d3cdd3ded` |
| Phoebe 0.8.0 | `phoebe-v0.8.0` | `b8a3afc6d18df250bb5155d73ff74082b06b131dd9a6935e3313f6af0405d00d` |
| Bridget 0.5.0 | `bridget-v0.5.0` | `15553198858c62c0b6dad54ae552f8f0b84e27779e8143e60df7c1ade5e79639` |

### Release of 2026-12-05 (the new look, core's fourth round; #101)

Two packages on commit `1c64b43`, packed twice with the same result, every file of both packages scanned for names. Calvin, Violet, Phoebe and Bridget are unchanged and were not released again.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.7.4 | `core-v0.7.4` | `21140d5b54de609b7901ded07f30a4af6abf1dc756f7988f37f95913b714341c` |
| Wellington 0.4.0 | `wellington-v0.4.0` | `18c8d02a241a6ee0718b8aa234a41cc209ad546795bf4dc14f5b8fcb0883c900` |

### Release of 2026-12-05 (the new look, core's fifth round; #103)

Two packages on commit `813dafb`, packed twice with the same result, every file of both packages scanned for names. Calvin, Violet, Wellington and Bridget are unchanged and were not released again.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.7.5 | `core-v0.7.5` | `bd9b4a47e8501354b41d97b30300ea948b2ffc51a3fd0199dcd5cbb7491b4d2d` |
| Phoebe 0.9.0 | `phoebe-v0.9.0` | `e9f31715846f3eb1869b1fcc8405495c9ffb71ec93f04afd48e2dfc28264fbfa` |

### Release of 2026-12-06 (one record, the whole journey; #107)

Six packages on commit `26e62b8`, packed twice with the same result, every file of every package scanned for names. All six move together; none is left at an older version.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.8.0 | `core-v0.8.0` | `ce69544b0273ff733524e447272c9cfb434edae0f429b9f7590d71483b9def5b` |
| Wellington 0.5.0 | `wellington-v0.5.0` | `e21198dd28b50567964fb8aa6d5e129b9891659e6bd1671e8e8cff595f586074` |
| Phoebe 0.10.0 | `phoebe-v0.10.0` | `3f6b0fa2df7b0d93781ed58284af9225a33da165bc7c6ace5957021dd31d64c0` |
| Calvin 0.14.0 | `calvin-v0.14.0` | `be9aee742483432f8797627c2cce7cd516b0385c22a210f526ae71fca8c03af8` |
| Violet 0.13.1 | `violet-v0.13.1` | `31ebbf2689b570ae7f3bf4fc55a8ca6c96ffc375f326083767926013fa239030` |
| Bridget 0.5.1 | `bridget-v0.5.1` | `bbb609a9cfa23849eb2efe42ab6e9e51a9c7275e9b2287c7486b4c02d11af85f` |

### Release of 2026-12-06 (both sites' gaps in core 0.8.0; #109)

Three packages on commit `e668a74`. Wellington, Violet and Bridget are unchanged and were not released again. The fingerprints are those of the packs in the handoff folder, and match the digests GitHub shows for the uploaded files.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.8.1 | `core-v0.8.1` | `e4695f01c05d98a1c6e36a31e7814ffd11eb7e135570e5c95407b44fa2cd4242` |
| Phoebe 0.10.1 | `phoebe-v0.10.1` | `c3eb4a3f162b2ab51967d26b80dd2819fc7a56e0ab8cb028dca0da1e60b70368` |
| Calvin 0.14.1 | `calvin-v0.14.1` | `74a2095028ede435965e1e793e1e0b40a3e34369bfedec2711aba38ed7a2645a` |

### Release of 2026-12-06 (the paid preview's walk; #111)

Five packages from `main` after #111, packed twice with the same result, every file of every package scanned for names. Bridget 0.5.1 does not move and was not released again.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.8.2 | `core-v0.8.2` | `266ef57df93c33572f57734f8de44d61a4e95f8b2e5adf934b4d58c40d277052` |
| Wellington 0.5.1 | `wellington-v0.5.1` | `37a0a55245ef72de81842757d756b72d108dd7fa801fa8841cc5903578364d13` |
| Phoebe 0.10.2 | `phoebe-v0.10.2` | `bfa8a228a361d9f7f6df161105c8ddb7b1aa5588fc52299fc2fdd4b5e73f1224` |
| Violet 0.13.2 | `violet-v0.13.2` | `53deb4b4f380d99e04e0594f4cb58a70043c493ea2a4f3d57409ebf9b934eb7a` |
| Calvin 0.14.2 | `calvin-v0.14.2` | `f59b7eea55b0bc1d8f3ad9677fb6a313fd07242e737258d503f3ecc364db25e7` |

### Release of 2026-12-07 (the paid preview's walk on core 0.8.2; #113)

Six packages from `main` after #113, packed twice with the same result, every file of every package scanned for names.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.8.3 | `core-v0.8.3` | `86d6f90c9d1d6d8b2ccef0d3f91b9e8970bd63cfb3b2561470493ff09476b59b` |
| Wellington 0.5.2 | `wellington-v0.5.2` | `5e356cf2dda6f39ef30d3883e7ef3472222cc9f070c45cd187d9a15f041a9d23` |
| Phoebe 0.10.3 | `phoebe-v0.10.3` | `7acdfc9e15d969d3872a5893c10229dffea59d5fc4aef397120e0571ec521b89` |
| Violet 0.13.3 | `violet-v0.13.3` | `617b7d491f2ed8dadb1f47e363fe4f8d8577b35d96f9fb782efa59ec9457c70f` |
| Calvin 0.14.3 | `calvin-v0.14.3` | `65b3d224f7cdb557964824dcc8e5fa9838d9973564691f63983d79e459792461` |
| Bridget 0.5.2 | `bridget-v0.5.2` | `9cae558e36b93966de3794ca9bc74fbc7d9e1720adcefde4aed7f56262ab88b4` |

### Release of 2026-12-10 (the free preview's walk on core 0.8.3; #115)

Three packages from `main` after #115, packed twice with the same result, every file of every package scanned for names. Violet, Calvin and Bridget are unchanged and were not released again.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.8.4 | `core-v0.8.4` | `ae81026153e23c19e592b126e623908266e1eb71342aecb6031a24bbd3683910` |
| Wellington 0.5.3 | `wellington-v0.5.3` | `6334f06e790da82188ac011e5f056725c64dd028d0093c6a830c5765ff7845cf` |
| Phoebe 0.10.4 | `phoebe-v0.10.4` | `3770d7c4f959bf09d8e877eecf778e5801cd4677c106e9a6e5e5aaa91b9a2efb` |

### Release of 2026-12-10 (the walks of 10 Dec on core 0.8.4; #117)

Three packages from `main` after #117, packed twice with the same result, every file of every package scanned for names. Violet, Calvin and Bridget are unchanged and were not released again.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.8.5 | `core-v0.8.5` | `b678d91a56ba12ecf7e086fef8c0ca85672a4ae8e6af20becd32a299420238ef` |
| Wellington 0.5.4 | `wellington-v0.5.4` | `6639fc47d694f87b89e87923aeceeb0e6099d948cce09335f78036414c5cc24f` |
| Phoebe 0.10.5 | `phoebe-v0.10.5` | `9c5ca3061a1d326566ac20975c30e4fb2ee1fc4739bd8106f8a0745c2c444dcb` |

### Release of 2026-12-11 (the walks of 11 Dec on core 0.8.5; #119)

Two packages from `main` after #119, packed twice with the same result, every file of every package scanned for names. Violet, Calvin, Wellington and Bridget are unchanged and were not released again.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.8.6 | `core-v0.8.6` | `056d087fff4b665a9fe7c56b979e3b933947365cb68e341127b0c651558b8740` |
| Phoebe 0.10.6 | `phoebe-v0.10.6` | `6451fbb8e52decbf36d8a02fa874aec4ffd56d0033a6efbc5fe29795954bb145` |

### Release of 2026-12-13 (one console, round 1; #121)

Six packages from `main` after #121, packed twice with the same result, every file of every package scanned for names. Every package whose number moved in #121 is released.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.9.0 | `core-v0.9.0` | `7c77cd657d8eda59eed853ab498e8c769d6c0e69d6cb796ff1ae186f29494235` |
| Wellington 0.6.0 | `wellington-v0.6.0` | `43bcb67171fe335dab5c66238717c58f6cf636ac983349b1f8f2add3112abdb5` |
| Calvin 0.14.4 | `calvin-v0.14.4` | `30e184bc0319cc9bc117249c153ac628bc0fef6ed6a1bc4e6d30f71258b0681d` |
| Violet 0.13.4 | `violet-v0.13.4` | `b7495ef37bea6ec4d538774592eb2a6fff73bdef57c0433e27667f3e6f9f9cfc` |
| Phoebe 0.10.7 | `phoebe-v0.10.7` | `ac2ae11d8598195ec0637b399321d7e7326ea6f8849123f5ab00ffb97ce39976` |
| Bridget 0.5.3 | `bridget-v0.5.3` | `c30c6ff4abb4dba030020ecbe1a00b3699a25c7b6906fb8806698dfc77cae86b` |

### Release of 2026-12-14 (one console, round 3; #123)

Six packages from the round-3 branch at `80a4fc5` (after the attack on #123 and the free site's walk), packed twice with the same result, every file of every package scanned for names. To be packed again from `main` after the pull request merges; the fingerprints must match before any tag.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.10.0 | `core-v0.10.0` | `27896fb7950b371b49ddbf98642b8524568a1694ee6c0278391695f7dcfe87bb` |
| Wellington 0.7.0 | `wellington-v0.7.0` | `c5f4a4406228d242b969b065126575622f6dce8730ac188a9f3c2179efb9ebaf` |
| Calvin 0.14.5 | `calvin-v0.14.5` | `beffb906103b8fb0c62fc59eccedd25a73d6368380a07def9b71f6cb0587ac89` |
| Violet 0.13.5 | `violet-v0.13.5` | `fb8ee6c78241eee2e0b38f368f0f99ed68e29be356dc300b374ae3528109be1d` |
| Phoebe 0.10.8 | `phoebe-v0.10.8` | `9a140de1a679440da009e0a834f8c0a13e8a3387c22d7995d8469b023c648ebe` |
| Bridget 0.5.4 | `bridget-v0.5.4` | `ee684ac04a88faffaa454e012384320336493ee5d6d896bd4963070963aed4eb` |

Bridget's row is the pack from `main` at `00353c0` (14 Dec, the maintainer's yes). The branch pack had `2ca4b0f7…585658`: the same words, but its copy of `prompt.md` had LF line endings where a clean checkout has CRLF (F8.5). The other five matched the branch.

### Release of 2026-12-16 (the fix batch after the walk of 15 Dec; #125)

Seven packages from the release branch, cut from `main` at `126df46` after #125, packed twice with the same result, every file of every package scanned for names. Every package whose number moved in #125 is released, the new data package included. To be packed again from `main` after this pull request merges; the fingerprints must match before any tag.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.11.0 | `core-v0.11.0` | `8a7368f6434675c53137686ba73aa38a4c341d1ee3153634444e8faef2063f78` |
| Data 0.1.0 | `data-v0.1.0` | `f65e2dff3ac4730bcc36511f3ad6506582c103f191f7ffee8f690e60104deeea` |
| Wellington 0.8.0 | `wellington-v0.8.0` | `22f47516ff6ef67c949764a93912a26d25d8d8fb4609c8e210197674fbd28f7e` |
| Calvin 0.14.6 | `calvin-v0.14.6` | `f085b489529d0495d5930b9b94a3f77c7f6b69a53394cfa97d441c4bb7dc4ef0` |
| Violet 0.13.6 | `violet-v0.13.6` | `fc19f33fbe93178189b357abbc22eee1b854f3ddc4e6cf90f11827c477d745e9` |
| Phoebe 0.10.9 | `phoebe-v0.10.9` | `e1d82dbaf94b063954ed34b243fc397081c0baa44cf94afa4d1f4d376b45cba8` |
| Bridget 0.5.5 | `bridget-v0.5.5` | `3987ec21c0e1dc270f9ed6a0108667e43668bad2fa1210c93ba7a4f52b94d7b5` |

### Release of 2026-12-17 (three fixes from the walk of 16 Dec; #127)

Two packages from the pull request's branch, packed twice with the same result. Only core and Wellington moved, so only they are released. The packed files were not scanned against the private name list, which is on the maintainer's computer only: on her word of 17 Dec, GitHub's name scan of the same source files on #127 stands for this release. No packed text file has CRLF line endings, and each pack holds the same list of files as the release before it. To be packed again from `main` after #127 merges, and the fingerprints must match before the tags.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.11.1 | `core-v0.11.1` | `7ab2921078e73c552f3be8e63878d14c8592d36f8ebfb07d603177d0e05504f2` |
| Wellington 0.8.1 | `wellington-v0.8.1` | `6cf65d8cde163c4609c586750673f099f3d2f38147ae0b6418ba3ed1d5db0ac8` |

### Built on 2026-12-18, not released (no early hand-offs; Wellington hosts; F1.81)

Six packages from the pull request's branch, packed twice with the same result. Data did not move. The packed files were not scanned against the private name list, which is on the maintainer's computer only; GitHub's name scan of the same source files on the pull request stands in for it, as on 17 Dec.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.0 | `core-v0.12.0` | `078bcf031ae9f9ed8dc62ad50fc96230b69471ba57c6a611286b1509efe2cd78` |
| Wellington 0.9.0 | `wellington-v0.9.0` | `f16b948800a0a2d3e342ea0121461d54c6475b36486e5c5d3e81d171ea58bb21` |
| Phoebe 0.11.0 | `phoebe-v0.11.0` | `9ba3968fd2f0810c4db486652cd9682bec1634f490a256723e0745962bc0532b` |
| Bridget 0.6.0 | `bridget-v0.6.0` | `100664bf54be30c32944793ddf4b5d3891e15b7c602df1e25fca224ad159053f` |
| Calvin 0.14.7 | `calvin-v0.14.7` | `5ef8c7d9e50fbce51ebd398663e9954b3fc2ebec1172e2d9a80c02b7ae21601c` |
| Violet 0.13.7 | `violet-v0.13.7` | `e9c36139501c63462fccd233bd9c3688ed2a45e1249d65c521e1d1b0325f37c8` |

### Core 0.12.1 (the maintainer's walk of 19 Dec: chips and the left panel; F4.24 to F4.27, F1.95)

Core alone, packed twice from the pull request's branch with the same result. No other package moved: each accepts any core in the 0.12 series. The packed file was not scanned against the private name list, which is on the maintainer's computer only; GitHub's name scan of the same source files on the pull request stands in for it, as on 18 Dec.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.1 | `core-v0.12.1` | `74ff853ac61d5d5d9b8db8820e55d07541b03bedb4841397d4baabe4efa3eb29` |

### Core 0.12.2 (the maintainer's rulings of 20 and 21 Dec: the folding lists and no preview on the paid site; F4.29, F4.30)

Core alone, packed twice from the pull request's branch with the same result. No other package moved: each accepts any core in the 0.12 series. The packed file was not scanned against the private name list, which is on the maintainer's computer only; GitHub's name scan of the same source files on the pull request stands in for it.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.2 | `core-v0.12.2` | `5beb6d5366a163dc2cbc79cf781c1b925796ae99e8745f26b38669b4f0f30d16` |

### Core 0.12.3 and Wellington 0.10.0 (the maintainer, 22 Dec: his message on each landing on Dispatches; F1.97)

Packed twice from the pull request's branch with the same result. No other package moved: each accepts any core in the 0.12 series. The packed files were not scanned against the private name list, which is on the maintainer's computer only; GitHub's name scan of the same source files on the pull request stands in for it.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.3 | `core-v0.12.3` | `5c8f28033afc716bc85e3450ecc79279bf173c6ae2720d2bc94e648172d90f50` |
| Wellington 0.10.0 | `wellington-v0.10.0` | `e6302b177a29ea2623640557b010ba2508580ed8dfdd2a51e5fedf41b19d1b04` |

### Core 0.12.4 and Wellington 0.11.0 (the maintainer's walk of 23 and 24 Dec: one next step, the typed description, the Library entry; F1.98 to F1.102, F1.108, F4.36, F4.37)

Packed twice from the pull request's branch with the same result. No other package moved: each accepts any core in the 0.12 series. The packed files were not scanned against the private name list, which is on the maintainer's computer only; GitHub's name scan of the same source files on the pull request stands in for it.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.4 | `core-v0.12.4` | `74d98e69d3cd19d63e5047e73fc62dcd1fd9145e30044dc2e0f24a0e39b18f0e` |
| Wellington 0.11.0 | `wellington-v0.11.0` | `565ec66a303b161317c7a1d921b49b14cde4dd7f61ed94ba45d7e64d229843f4` |

### Core 0.12.5 and Wellington 0.12.0 (the maintainer's walk of the live free site, 24 Dec: Done only when he has what he needs, the named country, his orientation after the lobby, no "Keep chatting" in the lobby; F1.109 to F1.112)

Packed twice from the pull request's branch with the same result. No other package moved: each accepts any core in the 0.12 series. The packed files were not scanned against the private name list, which is on the maintainer's computer only; GitHub's name scan of the same source files on the pull request stands in for it.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.5 | `core-v0.12.5` | `4c4203b80a26cc04a2308403cd74aee3eccb3ed6e4ac99636bdf237fa640dcd5` |
| Wellington 0.12.0 | `wellington-v0.12.0` | `efe864495e44b993bb79be983014dd573ba908186c477bc3346d26c7ce864cee` |

### Core 0.12.6, Wellington 0.12.1 and Calvin 0.14.8 (the maintainer's walk of 25 Dec: the box his form line names is his ask, with its chips; a kept report shows in report-preview; his description from the lobby line; the free bar's label starts a fresh screening; F1.113 to F1.115, F4.39, F4.40)

Packed twice from the pull request's branch with the same result. Calvin moves only for his built stylesheet, which carries core's report frame (F4.40); nothing he computes or says changed. No other package moved. The packed files were not scanned against the private name list, which is on the maintainer's computer only; GitHub's name scan of the same source files on the pull request stands in for it.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.6 | `core-v0.12.6` | `50949a56f0c1c769c9dc2e791a91ac2c86557182e6935c91c8b90ee7692bd2bb` |
| Wellington 0.12.1 | `wellington-v0.12.1` | `c01e06a208d75db962efe85b6844addf058f684bd1659a9ca4c00f42db7ce708` |
| Calvin 0.14.8 | `calvin-v0.14.8` | `8686cfc389c7e4d6865d7c8e8f870389cab2eb4cc75efe53a4d93bf0199306c6` |

### Core 0.12.7, Wellington 0.12.2 and Phoebe 0.11.1 (F1.120: the record's basics gathered on every project; F1.121 and paid F10.19: a kept report shows the reading she ruled)

Packed twice from the pull request's branch with the same result. No other package moved. The packed file was not scanned against the private name list, which is on the maintainer's computer only; GitHub's name scan of the same source files on the pull request stands in for it.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.7 | `core-v0.12.7` | `1d547ecf74a0a4447a1b357d5f60b51809dd7a356c08e898df16319667720fa7` |
| Wellington 0.12.2 | `wellington-v0.12.2` | `8d6815c2e2c608c0061e466be64fb932e302b0d03be2af9c489417331920cae8` |
| Phoebe 0.11.1 | `phoebe-v0.11.1` | `1598b572a80c696a333d5e706c06d05c33af63586b85b12c5e37c047b4ca2bed` |

### Core 0.12.8, Wellington 0.12.3 and Violet 0.13.8 (the maintainer's evening walk of 25 Dec: F1.122 to F1.129, F1.133, F1.134; no draft label on Violet)

Packed twice from the pull request's branch with the same result. No other package moved. The packed files were not scanned against the private name list, which is on the maintainer's computer only; GitHub's name scan of the same source files on the pull request stands in for it.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.8 | `core-v0.12.8` | `6d70c9b2ec5db8d42254993f747b3210802da6e35a15059b52a74859c863832a` |
| Wellington 0.12.3 | `wellington-v0.12.3` | `6cbba585badd7a88ecf35086651403f55d6ed62cf13ed15d7f35778c6bff8cf8` |
| Violet 0.13.8 | `violet-v0.13.8` | `12078add19107f21ffa7403f0f877c0883a1d398330490ea2804652f214cb76d` |

### Core 0.12.28 and Phoebe 0.11.5 (sprint 2: Phoebe thinks less on easy turns, F1.103)

Packed twice from the pull request's branch with the same result. Calvin, Violet, Wellington and Bridget are unchanged.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.28 | `core-v0.12.28` | `ae12ae94149e239f12fc0c58454a5f931ba792facbb9dba8023e5b9d4016fcdd` |
| Phoebe 0.11.5 | `phoebe-v0.11.5` | `1e557e8f9073105c8c7f234d344cfa254d7c49cc4c7c7fbb51a0980f2a5cb478` |

### Core 0.12.27, Phoebe 0.11.4, Violet 0.14.1 and Wellington 0.12.8 (sprint 2: the builder's walks of 31 Dec)

Packed twice from the pull request's branch with the same result, after the READMEs' version lines were in. Calvin is unchanged.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.27 | `core-v0.12.27` | `3cf5eeb0f1691adc64de557a5510d8b6a7c387b6d60d5fd14bba05f2b612f81c` |
| Phoebe 0.11.4 | `phoebe-v0.11.4` | `582749c10be1c6edc9f7894fdf97514614de59e7dc94d0c88c2c04b348549bfd` |
| Violet 0.14.1 | `violet-v0.14.1` | `3e9b98dbb935e35425cf14f7594c3a063b9e47482d7b5f58b053c8e624565951` |
| Wellington 0.12.8 | `wellington-v0.12.8` | `78c0fe203d558936d5cb220831309093402780afb5ae6ce16a125bd52a776f65` |

### Core 0.12.26, Calvin 0.15.0 and Violet 0.14.0 (sprint 2: one calculator screen in three questions, the maintainer's CalcCalvin and CalcViolet boards of 31 Dec)

Packed twice from the pull request's branch with the same result, after the READMEs' version lines were in. Calvin's engine and data are unchanged: only his screen moved.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.26 | `core-v0.12.26` | `60c2691ba1c9683e3f41de928e66ce41974df7fafde57b849a39b1857d40101f` |
| Calvin 0.15.0 | `calvin-v0.15.0` | `924cf7c06ae1784b13678e521d239b0823c17557aefde0a8c0c667b7bc9f9930` |
| Violet 0.14.0 | `violet-v0.14.0` | `1728eeb81d8a0caa62644043aebb77b47fd2678c2566d14ccd6eb6ff6f234304` |

### Core 0.12.25 (sprint 2: the chat's shell one screen high, F4.62, and the bar's links behind the menu under 1024 px, F4.63; core only)

Packed twice from the pull request's branch with the same result, after the README's version line was in. No other package moved; Calvin is unchanged.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.25 | `core-v0.12.25` | `817a1d11adc6502fc5fbbff4e15044e44bb0d952664ef44c8170a0c263bc514d` |

### Core 0.12.24 (sprint 2: the typing box at the bottom on every screen, F4.61; core only)

Packed twice from the pull request's branch with the same result, after the README's version line was in. No other package moved; Calvin is unchanged.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.24 | `core-v0.12.24` | `a0268603af33664de995f10edbf329f6dcc050629b43578be8b9f9bbf0946436` |

### Phoebe 0.11.3 (sprint 2: her page in five categories of questions, F4.60; Phoebe only)

Packed twice from the pull request's branch with the same result. No other package moved; Calvin is unchanged.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Phoebe 0.11.3 | `phoebe-v0.11.3` | `958ba9c641f17c8c4cedf31595e607d3aa9f94f1383b59d535cc14118ef22bb9` |

### Core 0.12.23 (sprint 2: the phone chat's typing box at the bottom, F4.59; core only)

Packed twice from the pull request's branch with the same result, after the README's version line was in. No other package moved; Calvin is unchanged.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.23 | `core-v0.12.23` | `61fa9202b64d5a04becc9ecd2bd7950876c8badebaec646a3eedae427209e5be` |

### Core 0.12.22 (sprint 2: one chat page, F4.57, and the standard on every screen size, F4.58; core only)

Packed twice from the pull request's branch with the same result, after the README's version line was in. No other package moved; Calvin is unchanged.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.22 | `core-v0.12.22` | `a2d05181a5ffe1f06004f77d168818922b684a306553723774f5703574898541` |

### Core 0.12.21 (sprint 2: the frame's second look round; core only)

Packed twice from the pull request's branch with the same result, after the README's version line was in. No other package moved; Calvin is unchanged.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.21 | `core-v0.12.21` | `bb29f0a4ab26b642afab40e629e8d5a7b6368c9834678d5834980a245091b671` |

### Core 0.12.20, Calvin 0.14.9, Violet 0.13.10, Phoebe 0.11.2 (sprint 2, step 1: the module frame; F1.171)

Packed twice from the pull request's branch with the same result. Nothing Calvin computes changed: his engine, his calculators and their data are untouched; only his screen's notes moved behind the frame's switch. GitHub's name scan of the same source files on the pull request stands in for the private list.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.20 | `core-v0.12.20` | `2e9fd1668b4c1f0a2f4b99164fd67140d27e09b9490befe321447ef880bf7eba` |
| Calvin 0.14.9 | `calvin-v0.14.9` | `6b86b1e392250114c8a3b1d013f5b4af78512b389cdeaa679dedf62776729f70` |
| Violet 0.13.10 | `violet-v0.13.10` | `b04da66318ea66cec4b1176223e8c4dbda373427fbb19ca6c2e275a582f529e1` |
| Phoebe 0.11.2 | `phoebe-v0.11.2` | `2b3e4989c02c6ae8c63a06001e591bf9889ab5075703796185234257e72cd509` |

### Core 0.12.19 (sprint 1's close: a one-word unit he did not ask for; F1.169; core only)

Packed twice from the pull request's branch with the same result. No other package moved; Calvin is unchanged. GitHub's name scan of the same source files on the pull request stands in for the private list.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.19 | `core-v0.12.19` | `9d9481285da9ec8933aa96cd7ffc8cd38d3d2abd1f32c084fa6cb241b924b349` |

### Core 0.12.18 (sprint 1: the builder's walks of 0.12.17; F1.167, F1.168; core only)

Packed twice from the pull request's branch with the same result. No other package moved; Calvin is unchanged. GitHub's name scan of the same source files on the pull request stands in for the private list.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.18 | `core-v0.12.18` | `0402bea9941d2bd798fb04c8fe4256caa2f20e48126fbd11e9627469cf32a972` |

### Core 0.12.17 (sprint 1: the builder's walks of 0.12.16; F1.162 to F1.165; core only)

Packed twice from the pull request's branch with the same result. No other package moved; Calvin is unchanged. GitHub's name scan of the same source files on the pull request stands in for the private list.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.17 | `core-v0.12.17` | `2251bba8cafb79f1e507d2f1f7b636e1541fec3f4bb0f137f1a6653c5296cb7f` |

### Core 0.12.16 and Wellington 0.12.7 (sprint 1: the maintainer's walk of 29 Dec; F1.156 to F1.158)

Packed twice from the pull request's branch with the same result. No other package moved; Calvin is unchanged. GitHub's name scan of the same source files on the pull request stands in for the private list.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.16 | `core-v0.12.16` | `42230c3cd06f0d2327a3e7bbfde8a07abb64a17d0651c844ec2e744e2dfa3e7c` |
| Wellington 0.12.7 | `wellington-v0.12.7` | `0e0dcc7f0299cab0d060cc03b841db25d853697c26776874806a45b82a501d1d` |

### Core 0.12.15 (sprint 1: her readings cross with their reasons; core only)

Packed twice from the pull request's branch with the same result. No other package moved; Calvin is unchanged. GitHub's name scan of the same source files on the pull request stands in for the private list.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.15 | `core-v0.12.15` | `51b1a0a9d969727904367c6c679954a51182b3cdd92f0c229cadb6ec8d6aac2b` |

### Core 0.12.14 (sprint 1: Bridget only on the Partners step; the place box's short name; core only)

Packed twice from the pull request's branch with the same result. No other package moved; Calvin is unchanged. GitHub's name scan of the same source files on the pull request stands in for the private list.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.14 | `core-v0.12.14` | `d45c21e9fe7f8333650683aecf4255331de01de0d57afe2ad573e140082be333` |

### Core 0.12.13 (sprint 1: the builder's third test round; core only)

Packed twice from the pull request's branch with the same result, and again from main after the merge before the tag. No other package moved; Calvin is unchanged. GitHub's name scan of the same source files on the pull request stands in for the private list.

A note on core 0.12.12: its released file was packed one edit before the branch's last commit, so main's README carries one sentence (on reading "filtered at a treatment tank") that the released package's README does not; the code is the same. Packed from main, 0.12.12 gives `e9e1c7d8fb8ddd09becb446ace72a0be61fb05f292c9818937ee9f4a0c2df6c2`; the released file stands as recorded below. This release carries the sentence.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.13 | `core-v0.12.13` | `48e551a01ba732e0c290e6f5ae8889f7df5c13e8e48d43d8d86baed4ea71e76c` |

### Core 0.12.12 and Wellington 0.12.6 (sprint 1: the builder's second test round of Wellington filling the record)

Packed twice from the pull request's branch with the same result. No other package moved; Calvin is unchanged. The packed files were not scanned against the private name list, which is on the maintainer's computer only; GitHub's name scan of the same source files on the pull request stands in for it.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.12 | `core-v0.12.12` | `1a3bec3db5b13e72b05609586b18dca9aadaa590cca38e46bbe9b6824689f7c8` |
| Wellington 0.12.6 | `wellington-v0.12.6` | `eb9ce688c811ecb57a6d0fdf05954ed79a97b8a2ef6081080833f0ff4485899c` |

### Core 0.12.11 and Wellington 0.12.5 (sprint 1: the builder's twelve test walks of Wellington filling the record; 0.12.10 and 0.12.4 were never released and ship here)

Packed twice from the pull request's branch with the same result. No other package moved; Calvin is unchanged. The packed files were not scanned against the private name list, which is on the maintainer's computer only; GitHub's name scan of the same source files on the pull request stands in for it.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.11 | `core-v0.12.11` | `5e43e74eb1f4fa6c4c4f9836e142b34697abc94735c76ad488fa32504f5ff6b6` |
| Wellington 0.12.5 | `wellington-v0.12.5` | `7ab503f192989b19ffbedb1feb84d98ad16e0c48794b98f3a4ceeb710a954416` |

### Core 0.12.10 and Wellington 0.12.4 (never released; shipped in core 0.12.11 and Wellington 0.12.5) (sprint 1: the pin is the next step while the countries disagree; his rule 4 matches the ruling of 25 Dec)

Packed twice from the pull request's branch with the same result. No other package moved; Calvin is unchanged. The packed files were not scanned against the private name list, which is on the maintainer's computer only; GitHub's name scan of the same source files on the pull request stands in for it.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.10 | `core-v0.12.10` | `b1ec18db0b6d2322e9a3d0591b72be9b427ed942cd19935dc2bd6c277b6e41e2` |
| Wellington 0.12.4 | `wellington-v0.12.4` | `8ae12d2fd3f64393f5321868824d2ebdc2fd2811d53ca961624d8b53df653a0d` |

### Core 0.12.9 and Violet 0.13.9 (F4.41: the one calculator frame; Violet drawn from it)

Packed twice from the pull request's branch with the same result. No other package moved; Calvin is unchanged. The packed files were not scanned against the private name list, which is on the maintainer's computer only; GitHub's name scan of the same source files on the pull request stands in for it.

| Release | Tag | SHA-256 of the packed file |
|---|---|---|
| Core 0.12.9 | `core-v0.12.9` | `9af057c5a3246f720b2bf00aab23da5102fba46e8bc3bb7fc897d169ac650487` |
| Violet 0.13.9 | `violet-v0.13.9` | `7671251efcf0a78d9c3a4edd865029d48270d8013ca19efc027d428a8577b8f6` |
