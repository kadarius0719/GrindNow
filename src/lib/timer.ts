/**
 * Workout clocks. Time is measured from Date.now(), not by counting ticks,
 * so a timer stays right when the phone throttles a background tab.
 */
import { useCallback, useEffect, useRef, useState } from "react";

export function useStopwatch() {
  const [running, setRunning] = useState(false);
  const [, force] = useState(0);
  const base = useRef(0); // ms banked before the current run
  const since = useRef<number | null>(null);

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => force((n) => n + 1), 250);
    return () => clearInterval(t);
  }, [running]);

  const elapsedMs = base.current + (since.current === null ? 0 : Date.now() - since.current);
  const start = useCallback(() => { if (since.current === null) { since.current = Date.now(); setRunning(true); } }, []);
  const pause = useCallback(() => {
    if (since.current !== null) { base.current += Date.now() - since.current; since.current = null; }
    setRunning(false);
  }, []);
  const reset = useCallback(() => { base.current = 0; since.current = null; setRunning(false); force((n) => n + 1); }, []);
  return { elapsed: Math.floor(elapsedMs / 1000), elapsedMs, running, start, pause, reset };
}

/** Counts down `total` seconds; calls onDone once when it reaches zero. */
export function useCountdown(total: number, onDone?: () => void) {
  const sw = useStopwatch();
  const left = Math.max(0, total - sw.elapsed);
  const fired = useRef(false);
  useEffect(() => {
    if (sw.running && left === 0 && !fired.current) { fired.current = true; sw.pause(); onDone?.(); }
    if (left > 0) fired.current = false;
  }, [left, sw, onDone]);
  return { ...sw, left, done: left === 0 };
}

let audio: AudioContext | undefined;
/** Call from a tap first (browsers only allow sound after a user gesture). */
export function unlockSound() {
  try { audio ??= new AudioContext(); void audio.resume(); } catch { /* no audio: vibration only */ }
}
/** A short beep plus a buzz, for "switch now" and "time's up". */
export function cue(long = false) {
  navigator.vibrate?.(long ? [200, 80, 200] : 120);
  if (!audio || audio.state !== "running") return;
  const o = audio.createOscillator(), g = audio.createGain();
  o.frequency.value = long ? 660 : 880;
  g.gain.setValueAtTime(0.0001, audio.currentTime);
  g.gain.exponentialRampToValueAtTime(0.3, audio.currentTime + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + (long ? 0.6 : 0.25));
  o.connect(g).connect(audio.destination);
  o.start(); o.stop(audio.currentTime + (long ? 0.65 : 0.3));
}
