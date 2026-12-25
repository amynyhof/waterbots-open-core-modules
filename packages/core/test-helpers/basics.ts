// FOR TESTS ONLY: a record with the basics Wellington gathers on every project (the name, a decent description, people served; F1.120),
// so a test about something else is not stopped at the record. Kept outside src, so it is never built into the package.
import type { ProjectRecord } from "../src/record.js";

export function withBasics(record: ProjectRecord): ProjectRecord {
  const source = { by: "person" as const, note: "test basics" };
  return {
    ...record,
    facts: {
      ...record.facts,
      name: record.facts.name ?? "A made-up project",
      does: record.facts.does ?? { value: "A made-up water project for these tests", source },
      population: record.facts.population ?? { value: { served: 1000, mode: "people" }, source },
    },
  };
}
