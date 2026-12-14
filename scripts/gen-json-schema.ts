import { writeFileSync } from "node:fs";
import { z } from "zod";
import { PlanSchema, PLAN_SCHEMA_VERSION } from "../src/plan/schema.ts";
const schema = z.toJSONSchema(PlanSchema, { io: "input", unrepresentable: "any" });
writeFileSync(
  "schema/plan.schema.json",
  JSON.stringify({ title: `GrindNow Plan v${PLAN_SCHEMA_VERSION}`, ...schema }, null, 2),
);
console.log("wrote schema/plan.schema.json");
