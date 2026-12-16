/**
 * THE HOUSEHOLD-SIZE TABLE, FROM ONE PLACE (the maintainer's ruling of 16 Dec): the UN 2022 national average household size, by country, read
 * from `@waterbots/data`, the data-only package that the carbon calculator's engine reads too. There is no copy here and no test keeping two in
 * step. Use `householdSizeDefault` (`householdSize.ts`); a project's own figure always wins.
 */
import table from "@waterbots/data/household-size.json" with { type: "json" };

export const HOUSEHOLD_SIZE_DATA = table;
