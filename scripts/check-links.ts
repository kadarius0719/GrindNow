// Checks that every plan given survives a trip through a plan link (both link formats).
import { readFileSync } from "node:fs";
import { deflateRawSync } from "node:zlib";
import { encodePlanFragment, decodePlanFragment } from "../src/plan/transport.ts";
import { parsePlan } from "../src/plan/schema.ts";

const sortKeys = (v: unknown): unknown =>
  Array.isArray(v) ? v.map(sortKeys)
  : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys((v as Record<string, unknown>)[k])]))
  : v;
const same = (a: object, b: object) => JSON.stringify(sortKeys({ ...a, $schema: undefined })) === JSON.stringify(sortKeys({ ...b, $schema: undefined }));
const b64 = (bytes: Uint8Array) => Buffer.from(bytes).toString("base64url");

let failed = false;
for (const f of process.argv.slice(2)) {
  const text = readFileSync(f, "utf8");
  const want = parsePlan(JSON.parse(text));
  if (!want.ok) { console.log(`SKIP ${f} (invalid plan)`); continue; }
  const z = await encodePlanFragment(text, (b) => deflateRawSync(b, { level: 9 }));
  const p = `#/import?p=${b64(deflateRawSync(JSON.stringify(JSON.parse(text))))}`;
  const gotZ = await decodePlanFragment(z), gotP = await decodePlanFragment(p);
  const ok = !!gotZ?.ok && !!gotP?.ok && same(want.plan, gotZ.plan) && same(want.plan, gotP.plan);
  console.log(`${ok ? "OK  " : "FAIL"} ${f}  link ${z.length} chars (was ${p.length})`);
  if (!ok) failed = true;
}
process.exit(failed ? 1 : 0);
