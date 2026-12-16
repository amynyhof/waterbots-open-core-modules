import { expect, test } from "vitest";
import { HOUSEHOLD_SIZE_DATA } from "@waterbots/core/householdSize.data";
import table from "./calculators/data/household-size/countries.json" with { type: "json" };

// ONE TABLE, TWO HOMES (the walk of 15 Dec, findings 10 and 24): his engine must load with no core installed, so it keeps its own file; core,
// the record form and the volumetric water benefits calculator read core's copy. The two are the same table, value for value.
test("core's household-size table is the carbon calculator's, unchanged", () => {
  expect(HOUSEHOLD_SIZE_DATA).toEqual(table);
});
