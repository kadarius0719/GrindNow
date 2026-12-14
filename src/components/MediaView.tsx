import { useState } from "react";
import { ExternalLink, PlayCircle, ImageOff } from "lucide-react";
import type { Media } from "../plan/schema.ts";
import { imageSrc } from "../lib/media.ts";

/** Swipeable photo strip for library/embedded images. */
export function Gallery({ media }: { media: Media[] }) {
  const images = media.filter((m) => m.kind !== "external");
  if (!images.length) return null;
  return (
    <div className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
      {images.map((m, i) => <Photo key={i} media={m} className={images.length > 1 ? "w-[82%]" : "w-full"} />)}
    </div>
  );
}

function Photo({ media, className }: { media: Media; className: string }) {
  const [broken, setBroken] = useState(false);
  const src = imageSrc(media);
  const alt = "alt" in media ? media.alt : "";
  return (
    <figure className={`shrink-0 snap-center overflow-hidden rounded-2xl bg-white ${className}`}>
      {src && !broken ? (
        <img src={src} alt={alt} loading="lazy" decoding="async" onError={() => setBroken(true)} className="aspect-[3/2] w-full object-cover" />
      ) : (
        <div className="flex aspect-[3/2] flex-col items-center justify-center gap-2 bg-surface text-muted">
          <ImageOff aria-hidden /> <span className="px-6 text-center text-sm">{alt}</span>
        </div>
      )}
    </figure>
  );
}

/** Tutorial links: only ever opened by a tap, and labelled as leaving the app. */
export function ExternalLinks({ media }: { media: Media[] }) {
  const links = media.filter((m): m is Extract<Media, { kind: "external" }> => m.kind === "external");
  if (!links.length) return null;
  return (
    <ul className="mt-4 space-y-2">
      {links.map((l) => (
        <li key={l.url}>
          <a href={l.url} target="_blank" rel="noreferrer noopener" className="flex items-center gap-3 rounded-xl border border-rule px-4 py-3">
            {l.type === "video" ? <PlayCircle size={22} aria-hidden /> : <ExternalLink size={20} aria-hidden />}
            <span className="flex-1 font-medium">{l.title}</span>
            <span className="text-sm text-muted">Opens the web</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
