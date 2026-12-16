// Every packed package loads under plain Node, not only under a bundler.
//
//   node --test scripts/check-node-load.test.mjs     (after a build)
//
// A site's server (plain Node, no bundler) calls core's `readSeal` and `writeSeal`, so the built files must name every
// relative import with its extension. This packs each package the way a release does (`npm pack`), unpacks the packed
// files into a fresh `node_modules` outside the repo, links only React beside them, and has a plain Node process import
// every JavaScript entry in each package's `exports`, and, for core, every built module (core's exports end in a
// wildcard). It fails with Node's own error (for example `ERR_MODULE_NOT_FOUND`) when a file cannot load. It also checks
// that no packed file has a relative import with no extension.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const PACKAGES = ["core", "calvin", "violet", "phoebe", "bridget", "wellington"];
// Data only, with no code to load: installed beside the others, because core and Calvin read its table through its exports.
const DATA_ONLY = ["data"];
const NPM = process.platform === "win32" ? "npm.cmd" : "npm";

const work = mkdtempSync(join(tmpdir(), "wb-node-load-"));
const site = join(work, "site");
const packs = join(work, "packs");
mkdirSync(join(site, "node_modules", "@waterbots"), { recursive: true });
mkdirSync(packs);

/** Packs a package and unpacks the packed file into the fresh site's node_modules; returns its package.json. */
function install(name) {
  const dir = join(root, "packages", name);
  if (!DATA_ONLY.includes(name)) assert.ok(existsSync(join(dir, "dist")), `packages/${name} is not built: run the build first`);
  const out = execFileSync(NPM, ["pack", "--pack-destination", packs, "--silent"], { cwd: dir, encoding: "utf8", shell: process.platform === "win32" });
  const file = out.trim().split(/\r?\n/).pop();
  const target = join(site, "node_modules", "@waterbots", name);
  mkdirSync(target, { recursive: true });
  cpSync(join(packs, file), join(target, file));
  execFileSync("tar", ["-xzf", file, "--strip-components=1"], { cwd: target });
  rmSync(join(target, file));
  return JSON.parse(readFileSync(join(target, "package.json"), "utf8"));
}

const manifests = Object.fromEntries([...PACKAGES, ...DATA_ONLY].map((name) => [name, install(name)]));
cpSync(join(root, "node_modules", "react"), join(site, "node_modules", "react"), { recursive: true });
try {
  symlinkSync(join(root, "node_modules", "react-dom"), join(site, "node_modules", "react-dom"), "junction");
} catch {
  // React DOM is not needed to load any package.
}

/** The module names to import for a package: its JavaScript exports, and for a wildcard export every built module. */
function entries(name) {
  const out = [];
  for (const [key, value] of Object.entries(manifests[name].exports)) {
    if (key.includes("*")) {
      const dist = join(site, "node_modules", "@waterbots", name, "dist");
      for (const f of readdirSync(dist)) if (f.endsWith(".js")) out.push(`@waterbots/${name}/${f.slice(0, -3)}`);
    } else if (typeof value === "object" && value !== null && String(value.default).endsWith(".js")) {
      out.push(key === "." ? `@waterbots/${name}` : `@waterbots/${name}/${key.slice(2)}`);
    }
  }
  return out;
}

for (const name of PACKAGES) {
  test(`@waterbots/${name} loads under plain Node from its packed files`, () => {
    const modules = entries(name);
    assert.ok(modules.length > 0, "no JavaScript entry found");
    const script = `const failed = [];
for (const m of ${JSON.stringify(modules)}) {
  try { await import(m); } catch (e) { failed.push(m + ": " + (e && e.code ? e.code + " " : "") + (e && e.message ? e.message.split("\\n")[0] : e)); }
}
if (failed.length) { console.error(failed.join("\\n")); process.exit(1); }`;
    try {
      execFileSync(process.execPath, ["--input-type=module", "-e", script], { cwd: site, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    } catch (e) {
      assert.fail(`${name} does not load under plain Node:\n${e.stderr ?? e.message}`);
    }
  });
}

test("no packed file has a relative import with no extension", () => {
  const bare = /(?:\bfrom\s*|\bimport\s*\(?\s*)(["'])(\.{1,2}\/[^"']*)\1/g;
  const found = [];
  const walk = (folder) => {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      const full = join(folder, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".js") || entry.name.endsWith(".d.ts")) {
        const text = readFileSync(full, "utf8");
        for (const m of text.matchAll(bare)) if (!/\.(?:js|mjs|cjs|json|css)$/.test(m[2])) found.push(`${full.slice(site.length)}: ${m[2]}`);
      }
    }
  };
  for (const name of PACKAGES) walk(join(site, "node_modules", "@waterbots", name, "dist"));
  assert.deepEqual(found.slice(0, 10), []);
});

test.after(() => rmSync(work, { recursive: true, force: true }));
