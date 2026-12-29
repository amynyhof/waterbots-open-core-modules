/**
 * EVERY PROJECT FACT IN PLAIN WORDS, as a sentence names it. A leaf file: the change list, the agent map and the fact table all
 * read it, and it reads nothing but the key's type. The fact table (`facts.ts`) holds the rest of each fact's owners.
 */
import type { FactKey } from "./record.js";

export const FACT_NAMES: Record<FactKey, string> = {
  name: "the project's name",
  does: "what the project does",
  type: "the project type",
  creditedUnderV1: "whether the project is credited under the carbon method's V1.0",
  withoutProjectM3PerYear: "the water before the project, in cubic meters a year",
  technologyClass: "the drinking-water class",
  stage: "the stage",
  startDate: "when the project started running",
  waterSource: "the water source",
  treatment: "where the project treats the water",
  sourceSafe: "whether the source's water is safe to drink",
  outThreeMonths: "whether the source was out of action for three months",
  repairPlanned: "whether a repair was already planned",
  noRepairThreeMonths: "whether no repair was planned for three months",
  publicPiped: "whether the supply is public piped water",
  pipedShownUnsafe: "whether the piped water was shown not to be safe",
  homeUse: "whether people use the water",
  technology: "the old project's technology label",
  "population.served": "the people served",
  "population.mode": "whether the count is people or households",
  "population.householdSize": "the people per household",
  lpcd: "the liters per person a day",
  pumpPower: "what powers the pump",
  accessLevel: "the access level",
  country: "the country",
  placeWords: "where the project is, in words",
  basin: "the pinned basin",
};
