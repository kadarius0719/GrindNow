// Downloads the public-domain free-exercise-db photos into public/exercises/
// so the app can serve them from its own origin (never hot-linked).
// Runs in CI before `vite build`; run once locally with `npm run fetch-library`.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";

const REPO = "https://github.com/yuhonas/free-exercise-db.git";
// Pinned so every build serves the same photos. Bump deliberately.
const COMMIT = process.env.FEDB_COMMIT ?? "f07b30eb0bfc52cc77112c4e1827d2f57c7b64dd";
const cache = join(".cache", "free-exercise-db");
const out = join("public", "exercises");

if (!existsSync(cache)) {
  mkdirSync(".cache", { recursive: true });
  execFileSync("git", ["init", "-q", cache]);
  execFileSync("git", ["-C", cache, "fetch", "-q", "--depth", "1", REPO, COMMIT], { stdio: "inherit" });
  execFileSync("git", ["-C", cache, "checkout", "-q", "FETCH_HEAD"], { stdio: "inherit" });
}
rmSync(out, { recursive: true, force: true });
cpSync(join(cache, "exercises"), out, { recursive: true, filter: (src) => !src.endsWith(".json") });
console.log(`exercise photos copied to ${out}`);
