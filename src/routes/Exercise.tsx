import { Link, useParams } from "react-router";
import { useLoadedPlan } from "../lib/plan-context.tsx";
import { Screen, BackBar, Section } from "../components/ui.tsx";
import { Gallery, ExternalLinks, MotionDemo, VideoButton, firstVideo } from "../components/MediaView.tsx";
import { NotFound } from "./NotFound.tsx";
import { cap } from "../lib/format.ts";

const SWAP_LABEL = { easier: "Easier", harder: "Harder", "no-equipment": "No equipment", injury: "If it hurts", variety: "For variety" } as const;

export function ExerciseScreen() {
  const { id = "" } = useParams();
  const { exercise } = useLoadedPlan();
  const e = exercise(id);
  if (!e) return <NotFound />;
  return (
    <Screen>
      <BackBar />
      <h1 className="font-display text-[44px] font-bold leading-[0.95]">{e.name}</h1>
      {(e.primaryMuscles.length > 0 || e.equipment.length > 0) && (
        <p className="mt-2 text-[16px] text-muted">
          {cap([e.primaryMuscles.join(", "), e.equipment.length ? `with ${e.equipment.join(", ")}` : ""].filter(Boolean).join(", "))}
        </p>
      )}

      <div className="md:mt-6 md:grid md:grid-cols-2 md:items-start md:gap-10">
      <div>
      <MotionDemo media={e.media} className="mt-5 aspect-[3/2] md:mt-0" />
      <VideoButton media={e.media} className="mt-3" />
      </div>

      <ul className="mt-6 space-y-3 md:mt-0">
        {e.cues.map((c) => (
          <li key={c} className="flex gap-3 font-display text-[26px] font-semibold leading-tight">
            <span aria-hidden className="mt-3 h-1 w-4 shrink-0 rounded-full bg-accent" />
            {c}
          </li>
        ))}
      </ul>
      </div>

      {e.steps.length > 0 && (
        <Section title="How to do it">
          <ol className="space-y-3">
            {e.steps.map((s, i) => (
              <li key={i} className="grid grid-cols-[2rem_1fr] gap-2 text-[17px]">
                <span className="numerals pt-0.5 text-[22px] text-muted">{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
        </Section>
      )}

      {e.commonMistakes.length > 0 && (
        <Section title="Watch out for">
          <ul className="space-y-2">
            {e.commonMistakes.map((m) => (
              <li key={m} className="border-l-4 border-plate-red pl-3 text-[17px]">{m}</li>
            ))}
          </ul>
        </Section>
      )}

      {e.swaps.length > 0 && (
        <Section title="Swap it">
          <ul className="space-y-2">
            {e.swaps.map((s) => (
              <li key={s.exerciseId}>
                <Link to={`/exercise/${s.exerciseId}`} className="flex items-center justify-between rounded-xl bg-surface px-4 py-3">
                  <span><span className="text-muted">{SWAP_LABEL[s.reason]}: </span><strong>{exercise(s.exerciseId)?.name}</strong></span>
                  <span className="text-muted" aria-hidden>›</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {e.media.some((m) => m.kind === "embedded") && (
        <Section title="Visual guides">
          <Gallery media={e.media.filter((m) => m.kind === "embedded")} />
        </Section>
      )}

      <ExternalLinks media={e.media.filter((m) => m !== firstVideo(e.media))} />
    </Screen>
  );
}
