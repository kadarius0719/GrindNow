// Producer helper: `tsx scripts/make-link.ts plan.json [baseUrl]` prints the import link.
// For a built-in example (a file in examples/), it prints the short link by name.
import { readFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { deflateRawSync } from "node:zlib";
import { encodePlanFragment, decodePlanFragment } from "../src/plan/transport.ts";

const [file, base = "https://kadarius0719.github.io/GrindNow/"] = process.argv.slice(2);
if (!file) { console.error("usage: make-link <plan.json> [baseUrl]"); process.exit(2); }

if (resolve(dirname(file)) === resolve(import.meta.dirname, "../examples") && file.endsWith(".plan.json")) {
  const link = `${base}#/example/${basename(file, ".plan.json")}`;
  console.log(link);
  console.error(`link length: ${link.length} chars (built-in example, loads from the app itself)`);
  process.exit(0);
}

const frag = await encodePlanFragment(readFileSync(file, "utf8"), (b) => deflateRawSync(b, { level: 9 }));
const back = await decodePlanFragment(frag);
if (!back?.ok) { console.error("round-trip failed", back); process.exit(1); }
console.log(base + frag);
console.error(`link length: ${(base + frag).length} chars (round-trip OK)`);
