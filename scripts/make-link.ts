// Producer helper: `tsx scripts/make-link.ts plan.json [baseUrl]` prints the import link.
import { readFileSync } from "node:fs";
import { encodePlanFragment, decodePlanFragment } from "../src/plan/transport.ts";
const [file, base = "http://localhost:5173/"] = process.argv.slice(2);
const frag = await encodePlanFragment(JSON.stringify(JSON.parse(readFileSync(file, "utf8"))));
const back = await decodePlanFragment(frag);
if (!back?.ok) { console.error("round-trip failed", back); process.exit(1); }
console.log(base + frag);
console.error(`link length: ${(base + frag).length} chars (round-trip OK)`);
