// The builder's tests of Wellington filling the record, 26 Dec 2026 (twelve walks on the live free site). What core now does with her words.
import { describe, expect, test } from "vitest";
import { choiceNamed, correctedCount, nameAnswered, prefillForm, theirWords } from "./prefill.js";
import { newProjectRecord, startReached, addGivenFacts } from "./record.js";
import { whoGave } from "./recordRows.js";
import { changedSinceLines } from "./changes.js";

const words = (...lines: string[]) => theirWords(lines.map((text) => ({ role: "user", text })));

describe("the choice boxes she answered in words are worked out by core (F1.137)", () => {
  test("each answer from the walks fills its box when his answer leaves it out", () => {
    expect(choiceNamed("waterSource", "It had stopped working for two years and we are bringing it back.")).toBe("restored");
    expect(choiceNamed("waterSource", "It's an existing spring people already used, we just piped it to taps.")).toBe("existing");
    expect(choiceNamed("waterSource", "Brand new borehole.")).toBe("new");
    expect(choiceNamed("treatment", "We add chlorine at the pump where people collect water.")).toBe("central");
    expect(choiceNamed("treatment", "The water goes through a treatment plant at the reservoir.")).toBe("central");
    expect(choiceNamed("treatment", "No treatment, the water is pumped straight from the ground.")).toBe("none");
    expect(choiceNamed("treatment", "We put chlorine at the school taps for drinking water.")).toBe("central");
    expect(choiceNamed("treatment", "The water is filtered at a treatment tank before it goes to taps at people's homes.")).toBe("central");
    expect(choiceNamed("waterSource", "The schools already had taps from the town supply, we just treat it.")).toBe("existing");
  });
  test("words that fit two values fill neither, and an unasked 'not sure' fills nothing", () => {
    expect(choiceNamed("waterSource", "We repair a broken well and drill a new borehole.")).toBeNull();
    const r = prefillForm(newProjectRecord(), [], words("We might use solar or a hand pump, we are not sure yet."));
    expect(r.filled.map((f) => f.box)).not.toContain("homeUse");
    const asked = prefillForm(newProjectRecord(), [], words("Not sure."), { answer: { box: "homeUse", text: "Not sure." } });
    expect(asked.filled.map((f) => f.box)).toContain("homeUse");
  });
  test("his fill her words do not bear out gives way to core's reading", () => {
    const said = "We add chlorine at the pump where people collect water.";
    const r = prefillForm(newProjectRecord(), [{ box: "treatment", value: "community" }], words(said));
    expect(r.filled.find((f) => f.box === "treatment")?.value).toBe("central");
    const wrong = prefillForm(newProjectRecord(), [{ box: "treatment", value: "home" }], words(said));
    expect(wrong.filled.find((f) => f.box === "treatment")?.value).toBe("central");
  });
  test("a prefill from one message fills every box she named in it", () => {
    const said = "It is a new borehole, the water is chlorinated at the taps, and people will use it for drinking and cooking.";
    const r = prefillForm(newProjectRecord(), [], words(said));
    expect(Object.fromEntries(r.filled.map((f) => [f.box, f.value]))).toMatchObject({ waterSource: "new", treatment: "central", homeUse: "yes" });
  });
});

describe("what he heard in the chat is marked as from the chat (F1.136)", () => {
  test("a prefilled box says Wellington filled it in from what she said, never that she gave it on the record", () => {
    const r = prefillForm(newProjectRecord(), [], words("Brand new borehole."), { answer: { box: "waterSource", text: "Brand new borehole." } });
    const who = whoGave(r.record, "waterSource");
    expect(who?.mark).toBe("agent");
    expect(who?.help).toMatch(/^Wellington filled this in from what you said/);
  });
});

describe("her correction of the count replaces it (F1.138)", () => {
  test("900, not 600: the count she takes back is replaced", () => {
    expect(correctedCount(600, "Sorry, I was wrong, it's 900 people, not 600.")).toBe(900);
    const first = prefillForm(newProjectRecord(), [{ box: "population", value: "600", unit: "people" }], words("It will serve 600 people.")).record;
    expect(first.facts.population?.value.served).toBe(600);
    const fixed = prefillForm(first, [], words("It will serve 600 people.", "Sorry, I was wrong, it's 900 people, not 600."), { answer: { box: "waterSource", text: "Sorry, I was wrong, it's 900 people, not 600." } });
    expect(fixed.record.facts.population?.value.served).toBe(900);
  });
  test("a new number alone, with nothing taken back, never replaces the count", () => {
    expect(correctedCount(600, "It will serve 900 people.")).toBeNull();
  });
});

describe("her answer to the name drops the lead words (F1.126, widened)", () => {
  test("it's the …, this is the …", () => {
    expect(nameAnswered({ box: "name", text: "It's the Mbale Springs Scheme." })).toBe("Mbale Springs Scheme");
    expect(nameAnswered({ box: "name", text: "This is the Kitui Hope Well" })).toBe("Kitui Hope Well");
    expect(nameAnswered({ box: "name", text: "Kitui Hope Well" })).toBe("Kitui Hope Well");
    expect(nameAnswered({ box: "name", text: "Le projet s'appelle Forage de Thiès." })).toBe("Forage de Thiès");
  });
  test("a reply that gives no name fills nothing (F1.143)", () => {
    for (const text of ["I don't know the name yet.", "We have not decided yet", "No name yet", "We haven't named it"]) expect(nameAnswered({ box: "name", text }), text).toBeNull();
  });
});

describe("a start date still ahead is not a running project (F1.142)", () => {
  test("only a date already reached marks the stage as running", () => {
    const now = new Date(Date.UTC(2026, 11, 26));
    expect([startReached("2021-03", now), startReached("2026", now), startReached("2026-12", now)]).toEqual([true, true, true]);
    expect([startReached("2027-09", now), startReached("2027", now)]).toEqual([false, false]);
    const planned = addGivenFacts(newProjectRecord(), "wellington", { startDate: "2099-09" }).record;
    expect(planned.facts.stage).toBeUndefined();
    const running = addGivenFacts(newProjectRecord(), "wellington", { startDate: "2001-03" }).record;
    expect(running.facts.stage?.value).toBe("running");
  });
});

describe("what she told him in his own chat is not a change by someone else (F1.147)", () => {
  test("his block lists no change from his own chat, and still lists one from the record page", () => {
    const heard = prefillForm(newProjectRecord(), [], words("Brand new borehole."), { answer: { box: "waterSource", text: "Brand new borehole." } });
    expect(heard.log.entries.length).toBeGreaterThan(0);
    expect(changedSinceLines(heard.log, 0, "wellington")).toEqual([]);
    expect(changedSinceLines(heard.log, 0, "phoebe").length).toBeGreaterThan(0);
  });
});

describe("the third test round's misses (F1.148)", () => {
  test("a 'no' in one turn does not deny the next turn's 'yes drinking'", () => {
    const said = words("existing borehole that already works, we are adding solar", "no", "yes drinking");
    expect(choiceNamed("homeUse", said)).toBe("yes");
  });
  test("a bare answer to his question fills the box he asked", () => {
    const r = prefillForm(newProjectRecord(), [], words("no"), { answer: { box: "treatment", text: "no" } });
    expect(r.filled.find((f) => f.box === "treatment")?.value).toBe("none");
    const h = prefillForm(newProjectRecord(), [], words("Yes."), { answer: { box: "homeUse", text: "Yes." } });
    expect(h.filled.find((f) => f.box === "homeUse")?.value).toBe("yes");
    const unasked = prefillForm(newProjectRecord(), [], words("no"), { answer: { box: "name", text: "no" } });
    expect(unasked.filled.map((f) => f.box)).not.toContain("treatment");
  });
  test("rain nobody collected before is a new source", () => {
    expect(choiceNamed("waterSource", "Rain from the roof, which nobody collected before.")).toBe("new");
  });
  test("French: the count, no treatment, drinking and cooking", () => {
    const r = prefillForm(newProjectRecord(), [], words("Bonjour, nous voulons construire un nouveau forage au Sénégal.", "Environ 1500 personnes.", "Pas de traitement.", "Oui, pour boire et cuisiner."), { answer: { box: "homeUse", text: "Oui, pour boire et cuisiner." } });
    expect(Object.fromEntries(r.filled.map((f) => [f.box, f.value]))).toMatchObject({ waterSource: "new", treatment: "none", homeUse: "yes" });
    expect(choiceNamed("waterSource", "nouveau forage")).toBe("new");
  });
});
