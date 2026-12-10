/**
 * AMERICAN SPELLING IN EVERY AGENT'S WORDS (the walk of 7 Dec 2026, item 4). The site's copy is American ("organization", not "organisation"),
 * and a model writes the other spelling now and then, whatever its instructions say ("Phoebe wrote 'organisation'"). So every agent's reply
 * goes through this one function on its way out. It changes the spelling of whole words and nothing else, keeps the case of the word it
 * changes, and reads no model.
 *
 * The lists are of stems that are certain: a general "ise" to "ize" rule would turn "otherwise" and "promise" into nonsense.
 */

/** Stems whose "-ise" forms are "-ize" forms in American. Each takes e, ed, es, ing, ation, ations, ational, ationally, able, er and ers. */
const IZE_STEMS = [
  "organ", "recogn", "real", "minim", "maxim", "summar", "priorit", "util", "categor", "standard", "author", "critic", "final", "optim", "mobil",
  "capital", "formal", "sensit", "familiar", "special", "general", "harmon", "monet", "character", "normal", "visual", "custom", "apolog", "legal",
  "stabil", "central", "decentral", "individual", "item", "local", "emphas", "fertil", "civil", "memor", "equal",
];

/** "-our" words: the American form drops the u. */
const OUR_STEMS = ["colo", "behavio", "favo", "neighbo", "labo", "hono", "harbo", "flavo", "humo", "rumo"];

/** Words with their own change. Keys are lower case; a plural or an "-ed" form has its own row. */
const WORDS: Readonly<Record<string, string>> = {
  centre: "center", centres: "centers", centred: "centered", centring: "centering",
  metre: "meter", metres: "meters",
  litre: "liter", litres: "liters",
  fibre: "fiber", fibres: "fibers",
  programme: "program", programmes: "programs",
  licence: "license", licences: "licenses",
  defence: "defense", defences: "defenses",
  offence: "offense",
  analyse: "analyze", analysed: "analyzed", analysing: "analyzing",
  judgement: "judgment", judgements: "judgments",
  grey: "gray",
  whilst: "while",
  amongst: "among",
  ageing: "aging",
  artefact: "artifact", artefacts: "artifacts",
  cancelled: "canceled", cancelling: "canceling",
  travelled: "traveled", travelling: "traveling",
  modelled: "modeled", modelling: "modeling",
  labelled: "labeled", labelling: "labeling",
  signalled: "signaled", signalling: "signaling",
  fulfil: "fulfill",
  catalogue: "catalog", catalogues: "catalogs",
};

const IZE = new RegExp(String.raw`\b(${IZE_STEMS.join("|")})is(e|ed|es|ing|ation|ations|ational|ationally|able|er|ers)\b`, "gi");
const OUR = new RegExp(String.raw`\b(${OUR_STEMS.join("|")})u(r|rs|red|ring|rful|rless|rable|rite|rites|rhood)\b`, "gi");
const WHOLE = new RegExp(String.raw`\b(${Object.keys(WORDS).join("|")})\b`, "gi");

/** Gives the changed word the case of the one it replaces: "Organisation" gives "Organization", "ORGANISE" gives "ORGANIZE". */
function likeCase(from: string, to: string): string {
  if (from.length > 1 && from === from.toUpperCase()) return to.toUpperCase();
  return from[0] === from[0]!.toUpperCase() && from[0] !== from[0]!.toLowerCase() ? to[0]!.toUpperCase() + to.slice(1) : to;
}

/**
 * WHAT IS LEFT AS IT IS (Grok's attack on 113, 7 Dec): only the agent's own words are rewritten. A quoted span (straight or curly quotes, double or single; an apostrophe inside a word opens none),
 * a citation block (a line that starts with ">"), a code span, an italic span (a published title is set in italics) and an official title
 * keep the spelling they were published with: "Programme of Activity Requirements and Procedures" stays as the registry prints it.
 */
const OFFICIAL_TITLES = ["Programme of Activity Requirements and Procedures", "Programme of Activities", "Programme of Activity"];
const KEPT = new RegExp(
  [
    String.raw`"[^"\n]*"`,
    String.raw`“[^”\n]*”`,
    String.raw`(?<![A-Za-zÀ-ÿ0-9])'(?=\S)(?:[^'\n]|'(?=[A-Za-zÀ-ÿ]))*(?<=\S)'(?![A-Za-zÀ-ÿ0-9])`,
    String.raw`‘(?:[^’\n]|’(?=[A-Za-zÀ-ÿ]))*’(?![A-Za-zÀ-ÿ0-9])`,
    String.raw`^>.*$`,
    String.raw`\`[^\`\n]*\``,
    String.raw`(?<![*\w])\*[^*\n]+\*(?![*\w])`,
    ...OFFICIAL_TITLES.map((t) => t.replace(/ /g, String.raw`\s+`)),
  ].join("|"),
  "gim",
);

/** The words with every British spelling in the lists turned to its American one, outside quoted spans, citation blocks and official titles. */
export function americanSpelling(text: string): string {
  let out = "";
  let at = 0;
  for (const m of text.matchAll(KEPT)) {
    const index = m.index ?? 0;
    out += spell(text.slice(at, index)) + m[0];
    at = index + m[0].length;
  }
  return out + spell(text.slice(at));
}

function spell(text: string): string {
  return text
    .replace(IZE, (m, stem: string, end: string) => likeCase(m, `${stem.toLowerCase()}iz${end.toLowerCase()}`))
    .replace(OUR, (m, stem: string, end: string) => likeCase(m, `${stem.toLowerCase()}${end.toLowerCase()}`))
    .replace(WHOLE, (m) => likeCase(m, WORDS[m.toLowerCase()]!));
}
