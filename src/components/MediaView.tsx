import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { ExternalLink, PlayCircle, ImageOff, Pause, Play } from "lucide-react";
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
        <img src={src} alt={alt} loading="lazy" decoding="async" onError={() => setBroken(true)} className={`aspect-[3/2] w-full ${media.kind === "embedded" ? "object-contain p-2" : "object-cover"}`} />
      ) : (
        <div className="flex aspect-[3/2] flex-col items-center justify-center gap-2 bg-surface text-muted">
          <ImageOff aria-hidden /> <span className="px-6 text-center text-sm">{alt}</span>
        </div>
      )}
      {media.kind === "embedded" && media.credit && <figcaption className="bg-white px-3 pb-2 text-[12px] text-steel">{media.credit}</figcaption>}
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

/** First tutorial video for an exercise, if the plan has one. */
export const firstVideo = (media: Media[]) =>
  media.find((m): m is Extract<Media, { kind: "external" }> => m.kind === "external" && m.type === "video");

/**
 * Shows the whole movement offline: the library's start and end photos play
 * as a slow loop, so a beginner sees the path, not a single frozen pose.
 * Falls back to one still image. With reduced motion it starts paused.
 */
export function MotionDemo({ media, className = "" }: { media: Media[]; className?: string }) {
  const frames = media.filter((m) => m.kind === "library");
  const still = media.find((m) => m.kind !== "external");
  const reduce = useReducedMotion();
  const [playing, setPlaying] = useState(!reduce);
  const [frame, setFrame] = useState(0);
  const animated = frames.length >= 2;

  useEffect(() => {
    if (!animated || !playing) return;
    const t = setInterval(() => setFrame((f) => (f + 1) % frames.length), 1100);
    return () => clearInterval(t);
  }, [animated, playing, frames.length]);

  if (!still) return null;
  if (!animated) {
    const src = imageSrc(still);
    return src ? (
      <img src={src} alt={"alt" in still ? still.alt : ""} className={`w-full rounded-2xl bg-white ${still.kind === "embedded" ? "object-contain p-2" : "object-cover"} ${className}`} />
    ) : null;
  }
  const label = frame === 0 ? "Start" : frame === frames.length - 1 ? "Finish" : "Middle";
  return (
    <div className={`relative overflow-hidden rounded-2xl bg-white ${className}`}>
      {frames.map((m, i) => (
        <img
          key={i}
          src={imageSrc(m)!}
          alt={i === 0 ? `${"alt" in m ? m.alt : ""}. Plays start to finish.` : ""}
          aria-hidden={i !== 0}
          className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ease-in-out"
          style={{ opacity: i === frame ? 1 : 0 }}
        />
      ))}
      <span className="absolute bottom-2 left-2 rounded-full bg-ink/80 px-3 py-1 text-[13px] font-semibold text-white" aria-live="off">{label}</span>
      <button
        onClick={() => setPlaying((p) => !p)}
        aria-label={playing ? "Pause the movement" : "Play the movement"}
        className="absolute right-2 bottom-2 rounded-full bg-ink/80 p-2 text-white"
      >
        {playing ? <Pause size={16} /> : <Play size={16} />}
      </button>
      {!playing && (
        <button onClick={() => setFrame((f) => (f + 1) % frames.length)} className="absolute inset-0" aria-label="Show the next position" />
      )}
    </div>
  );
}

/** One tap to the full-motion tutorial; clearly leaves the app. */
export function VideoButton({ media, className = "" }: { media: Media[]; className?: string }) {
  const v = firstVideo(media);
  if (!v) return null;
  return (
    <a href={v.url} target="_blank" rel="noreferrer noopener" className={`flex items-center gap-2 self-start rounded-full border border-rule px-4 py-2 text-[15px] font-semibold ${className}`}>
      <PlayCircle size={18} aria-hidden /> Watch the full movement <span className="font-normal text-muted">opens the web</span>
    </a>
  );
}
