/**
 * Moving a plan from the chat to the phone without any server seeing it.
 *
 * 1. Paste: the user copies the JSON block from the chat and taps
 *    "Paste plan" in the app. Works everywhere, no tools needed.
 * 2. Link: `https://<app>/#/import?p=<deflate-raw + base64url>`. The part after `#`
 *    is never sent in an HTTP request, so the host only ever serves the
 *    generic app files. Used when the chat can run code to build the link.
 * 3. File: a `.grindnow.json` file opened from Files / Downloads / AirDrop.
 *
 * All three end in `parsePlan()`; the app then stores the plan in IndexedDB.
 * Uses only web-standard APIs (CompressionStream: Safari 16.4+, Chrome 80+),
 * and the same code runs in Node 18+ for the producer side.
 */
import { parsePlan } from "./schema.ts";

const FRAGMENT_KEY = "p";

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

export async function encodePlanFragment(planJson: string): Promise<string> {
  const packed = await pipe(new TextEncoder().encode(planJson), new CompressionStream("deflate-raw"));
  return `#/import?${FRAGMENT_KEY}=${toBase64Url(packed)}`;
}

export async function decodePlanFragment(hash: string) {
  const m = hash.match(new RegExp(`[#?&]${FRAGMENT_KEY}=([A-Za-z0-9_-]+)`))?.[1];
  if (!m) return null;
  const raw = await pipe(fromBase64Url(m), new DecompressionStream("deflate-raw"));
  return parsePlan(JSON.parse(new TextDecoder().decode(raw)));
}

/** Accepts pasted text that may be wrapped in a ```json fence or chat prose. */
export function parsePastedPlan(text: string) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  try {
    return parsePlan(JSON.parse(body));
  } catch {
    return { ok: false as const, errors: "That doesn't look like a GrindNow plan. Copy the whole plan block from the chat and try again." };
  }
}
