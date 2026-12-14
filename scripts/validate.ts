import { readFileSync } from "node:fs";
import { parsePlan } from "../src/plan/schema.ts";
let failed = false;
for (const f of process.argv.slice(2)) {
  const r = parsePlan(JSON.parse(readFileSync(f, "utf8")));
  console.log(r.ok ? `OK   ${f}` : `FAIL ${f}\n${r.errors}`);
  if (!r.ok) failed = true;
}
process.exit(failed ? 1 : 0);
