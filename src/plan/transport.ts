/**
 * Moving a plan from the chat to the phone without any server seeing it.
 *
 * 1. Paste: the user copies the JSON block (or a plan link) from the chat and
 *    taps "Paste plan" in the app. Works everywhere, no tools needed, and on
 *    iPhone it's the way into the home-screen app (links open Safari, which
 *    keeps separate storage).
 * 2. Link: the part after `#` is never sent in an HTTP request, so the host
 *    only ever serves the generic app files. Three shapes:
 *      `#/example/<id>`          a built-in example, by name (about 60 chars)
 *      `#/import?z=<data>`       any plan: packPlan() + deflate-raw + base64url
 *      `#/import?p=<data>`       older links: plain JSON + deflate-raw + base64url
 * 3. File: a `.grindnow.json` file opened from Files / Downloads / AirDrop.
 *
 * All of them end in `parsePlan()`; the app then stores the plan in IndexedDB.
 * Uses only web-standard APIs (CompressionStream: Safari 16.4+, Chrome 80+),
 * and the same code runs in Node 18+ for the producer side.
 */
import { parsePlan } from "./schema.ts";
import { packPlan, unpackPlan } from "./compact.ts";

type ParseResult = ReturnType<typeof parsePlan>;

function toBase64Url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromBase64Url(s: string): Uint8Array {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
async function pipe(bytes: Uint8Array, t: CompressionStream | DecompressionStream) {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(t);
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
const deflate = (bytes: Uint8Array) => pipe(bytes, new CompressionStream("deflate-raw"));
const inflate = (bytes: Uint8Array) => pipe(bytes, new DecompressionStream("deflate-raw"));

/**
 * Plan (object or JSON text) → `#/import?z=…`. Pass a stronger `compress`
 * (e.g. Node's zlib level 9) to squeeze a few more bytes; any raw-deflate
 * stream decodes the same way.
 */
export async function encodePlanFragment(
  plan: unknown,
  compress: (bytes: Uint8Array) => Promise<Uint8Array> | Uint8Array = deflate,
): Promise<string> {
  const value = typeof plan === "string" ? JSON.parse(plan) : plan;
  const bytes = new TextEncoder().encode(JSON.stringify(packPlan(value)));
  return `#/import?z=${toBase64Url(await compress(bytes))}`;
}

/** `#/import?z=…` or the older `#/import?p=…` → parsed plan, or null if the hash has neither. */
export async function decodePlanFragment(hash: string): Promise<ParseResult | null> {
  const m = hash.match(/[#?&]([pz])=([A-Za-z0-9_-]+)/);
  if (!m) return null;
  const json = JSON.parse(new TextDecoder().decode(await inflate(fromBase64Url(m[2]))));
  return parsePlan(m[1] === "z" ? unpackPlan(json) : json);
}

/** A built-in example's id from a hash or link like `…#/example/<id>`. */
export function exampleIdFrom(text: string): string | null {
  return text.match(/#\/example\/([a-z0-9]+(?:-[a-z0-9]+)*)/)?.[1] ?? null;
}

/** Accepts pasted text that may be wrapped in a ```json fence or chat prose. */
export function parsePastedPlan(text: string): ParseResult {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  try {
    return parsePlan(JSON.parse(body));
  } catch {
    return { ok: false as const, errors: "That doesn't look like a GrindNow plan. Copy the whole plan block from the chat and try again." };
  }
}
