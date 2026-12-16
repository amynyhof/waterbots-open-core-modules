# @waterbots/data

Tables that core and the calculators read from one place. Data only: no code.

**Built here, not seeded.** This first package (0.1.0, 16 Dec 2026) is built here on the maintainer's ruling of 16 Dec: one
household-size table that every instance reads, in place of a copy kept in step by a test. Its one file came from the
Calvin seed, byte for byte (`calculators/data/household-size/countries.json`, recorded in `SEEDS.md`).

## What is in it

- `household-size.json`: the UN 2022 national average household size, by country (version 1.1.0 of the dataset). Core
  reads it (`householdSize.ts`: the record form, prefill and the volumetric water benefits calculator through core), and
  the carbon calculator's engine reads it directly; its build folds the table into the engine file, so the engine still
  imports nothing from core and loads with no core installed. A project's own figure always wins.

## Its version

Core and Calvin each pin this package to its exact version (`0.1.0`), never a range, so a site never has two copies of
the table giving two defaults. A new version moves both pins in the same pull request.

## Changes

- 0.1.0 (16 Dec 2026; **not released**; core 0.11.0 and Calvin 0.14.6 with it): the household-size table.
