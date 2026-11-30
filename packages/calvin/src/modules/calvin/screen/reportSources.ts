/**
 * THE DOCUMENTS HIS REPORT POINTS TO, once each in the report's numbered list (shared console page, family 4, rule 47).
 * Each title, version, date and address is copied from this package's own index of public sources
 * (`src/sources/public-index.yaml`); a test holds the two together. Every short form is spelled out (rule 49).
 */
import { SOURCE_IDS, type ReportSource } from "@waterbots/core/report";
import type { Basis } from "./citations";

/** The carbon method, current and legacy. */
export const GS_V2: ReportSource = {
  id: SOURCE_IDS.carbonV2,
  title: "Emission Reductions from Safe Drinking Water Supply",
  detail: "Gold Standard for the Global Goals (GS4GG), Paris Agreement Aligned (PAA) methodology M400-12, version 2.0, 9 July 2026",
  link: "https://globalgoals.goldstandard.org/429-ee-sws-emission-reductions-from-safe-drinking-water-supply/",
};
export const GS_V1: ReportSource = {
  id: SOURCE_IDS.carbonV1,
  title: "Emission Reductions from Safe Drinking Water Supply",
  detail: "Gold Standard for the Global Goals (GS4GG), version 1.0, 3 May 2021",
  link: "https://globalgoals.goldstandard.org/standards/429_V1.0_EE_SWS_Emission-reductions-from-Safe-Drinking-Water-Supply.pdf",
};
export const DAF_TOOL: ReportSource = {
  id: "gs-457-daf",
  title: "Downward Adjustment Factor (DAF) Determination",
  detail: "Gold Standard for the Global Goals (GS4GG), Tool 05, version 1.0, 22 December 2025",
  link: "https://globalgoals.goldstandard.org/457_paa-ms_400_05_downward-adjustment-factor-determination/",
};
export const FNRB_TOOL: ReportSource = {
  id: "a64-amt-009-fnrb",
  title: "Fraction of non-renewable biomass (fNRB)",
  detail: "United Nations Framework Convention on Climate Change (UNFCCC), Article 6.4 Mechanism, A6.4-AMT-009, version 1.0, 21 May 2026",
  link: "https://unfccc.int/sites/default/files/resource/A6.4-AMT-009-v01.0_public.pdf",
};
export const CDM_TOOL33: ReportSource = {
  id: "cdm-tool33",
  title: "Default values for common parameters",
  detail: "United Nations Framework Convention on Climate Change (UNFCCC), Clean Development Mechanism (CDM), TOOL33, version 3.0, 12 June 2025",
  link: "https://cdm.unfccc.int/methodologies/PAmethodologies/tools/am-tool-33-v3.pdf",
};
export const MOFUSS_2024: ReportSource = {
  id: "mofuss-fnrb-2024",
  title: "Updated fNRB Values for Woodfuel Interventions",
  detail: "MoFuSS, 20 June 2024",
  link: "https://www.mofuss.unam.mx/mofuss/files/Report_on_Updated_fNRB_Values_20_June_2024.pdf",
};
export const UN_WPP: ReportSource = {
  id: "un-wpp-2024-pop-age1",
  title: "World Population Prospects 2024 — Total population by single age and sex (File POP/01-1), medium variant",
  detail: "United Nations, Department of Economic and Social Affairs, Population Division, 2024 revision",
  link: "https://population.un.org/wpp/downloads",
};
export const UN_HH: ReportSource = {
  id: "un-hh-size-2022",
  title: "Household Size and Composition 2022 — Average household size by country",
  detail: "United Nations, Department of Economic and Social Affairs, Population Division, 2022 update",
  link: "https://www.un.org/development/desa/pd/data/household-size-and-composition",
};

/** The method each version's working points to. */
export const CALVIN_SOURCE_OF: Record<Basis, string> = { paa: GS_V2.id, legacy: GS_V1.id };

/**
 * The documents this run's report points to, in the order his section names them. `mentions` is the run's source lines:
 * a document they name is listed, so every pointer has its number (rule 47).
 */
export function calvinSources(run: { v2: boolean; transition: boolean; ageSplit: boolean; householdSize: boolean }, mentions = ""): ReportSource[] {
  return [
    GS_V2,
    ...(run.transition || !run.v2 || /V1\.0 SDWS/.test(mentions) ? [GS_V1] : []),
    ...(run.v2 ? [DAF_TOOL, FNRB_TOOL] : []),
    ...(/TOOL33/.test(mentions) ? [CDM_TOOL33] : []),
    ...(/MoFuSS/.test(mentions) ? [MOFUSS_2024] : []),
    ...(run.ageSplit || /UN WPP 2024/.test(mentions) ? [UN_WPP] : []),
    ...(run.householdSize || /UN 2022/.test(mentions) ? [UN_HH] : []),
  ];
}

/** Every document above, for the test that holds them to the index. */
export const ALL_CALVIN_SOURCES: readonly ReportSource[] = [GS_V2, GS_V1, DAF_TOOL, FNRB_TOOL, CDM_TOOL33, MOFUSS_2024, UN_WPP, UN_HH];
