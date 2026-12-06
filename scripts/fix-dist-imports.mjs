// Gives every relative import in a built folder its file extension, so the built package loads under plain Node (and
// under Node's own module rules for types), not only under a bundler.
//
//   node ../../scripts/fix-dist-imports.mjs dist     (each package's build runs it, after `tsc`)
//
// The source writes `from "./record"`, as a bundler reads it. Plain Node does not: it needs `./record.js`, or
// `./folder/index.js` for a folder. This walks each `.js` and `.d.ts` file in the folder, finds each relative import,
// export-from and dynamic import with no extension, and writes the file it really is. Imports that already name a
// `.js`, `.json`, `.css`, `.mjs` or `.cjs` file are left alone. An import that matches no file is an error (exit 1), so
// a path that cannot load is found at build time. Running it twice changes nothing.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

const dir = resolve(process.argv[2] ?? "dist");
if (!existsSync(dir)) {
  console.error(`fix-dist-imports: no folder ${dir}`);
  process.exit(2);
}

/** Every `.js` and `.d.ts` file under the folder. */
function files(folder) {
  const out = [];
  for (const name of readdirSync(folder)) {
    const full = join(folder, name);
    if (statSync(full).isDirectory()) out.push(...files(full));
    else if (name.endsWith(".js") || name.endsWith(".d.ts")) out.push(full);
  }
  return out;
}

const HAS_EXTENSION = /\.(?:js|mjs|cjs|json|css)$/;
// `from "./x"`, `import "./x"`, `import("./x")`, and `export ... from "./x"`.
const SPECIFIER = /(\bfrom\s*|\bimport\s*\(?\s*)(["'])(\.{1,2}\/[^"']*|\.{1,2})\2/g;

let changed = 0;
const problems = [];
for (const file of files(dir)) {
  const isTypes = file.endsWith(".d.ts");
  const ext = isTypes ? ".d.ts" : ".js";
  const here = dirname(file);
  const before = readFileSync(file, "utf8");
  const after = before.replace(SPECIFIER, (whole, lead, quote, spec) => {
    if (HAS_EXTENSION.test(spec)) return whole;
    const base = resolve(here, spec);
    if (existsSync(base + ext) && statSync(base + ext).isFile()) return `${lead}${quote}${spec}.js${quote}`;
    if (existsSync(join(base, "index" + ext))) return `${lead}${quote}${spec.replace(/\/$/, "")}/index.js${quote}`;
    problems.push(`${file}: "${spec}" matches no file`);
    return whole;
  });
  if (after !== before) {
    writeFileSync(file, after);
    changed++;
  }
}
for (const p of problems) console.error(`fix-dist-imports: ${p}`);
console.log(`fix-dist-imports: ${dir}: ${changed} file(s) changed, ${problems.length} problem(s)`);
process.exit(problems.length > 0 ? 1 : 0);
