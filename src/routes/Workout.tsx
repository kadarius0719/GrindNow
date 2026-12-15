import { Link, useParams } from "react-router";
import { Play, PlayCircle } from "lucide-react";
import { useLoadedPlan } from "../lib/plan-context.tsx";
import { Screen, BackBar, PrimaryButton, Plate } from "../components/ui.tsx";
import { Md } from "../components/Md.tsx";
import { doseText, detailBits, FORMAT_LABEL } from "../components/Prescription.tsx";
import { cap, seconds } from "../lib/format.ts";
import { NotFound } from "./NotFound.tsx";
import { firstVideo } from "../components/MediaView.tsx";

export function WorkoutScreen() {
  const { id = "" } = useParams();
  const { plan, workout, exercise, plate } = useLoadedPlan();
  const w = workout(id);
  if (!w) return <NotFound />;
  const units = plan.profile.units;
  return (
    <Screen>
      <BackBar />
      <div className="flex items-start justify-between gap-4">
        <h1 className="font-display text-[52px] font-bold leading-[0.9]">{w.name}</h1>
        <Plate color={plate(w.id)} size={36} name={w.name} />
      </div>
      <p className="mt-3 text-[18px] text-muted">{w.focus}. About {w.estMinutes} minutes, {w.intensity} effort.</p>
      {w.notes && <Md text={w.notes} className="mt-4 rounded-xl bg-surface p-4 text-[16px]" />}

      <div className="mt-6"><PrimaryButton to={`/workout/${w.id}/go`}><Play aria-hidden fill="currentColor" size={20} /> Start workout</PrimaryButton></div>

      {w.blocks.map((b, bi) => (
        <section key={bi} className="mt-9">
          <div className="flex items-baseline justify-between gap-3 border-b-2 border-fg pb-2">
            <h2 className="font-display text-[26px] font-bold">{b.title}</h2>
            {b.rounds > 1 && <span className="font-display text-[20px] font-bold">{b.rounds} rounds</span>}
          </div>
          <p className="mt-2 text-[14px] text-muted">
            {FORMAT_LABEL[b.format]}
            {b.timeCapSec ? `, ${seconds(b.timeCapSec)}` : ""}
            {b.restBetweenRoundsSec ? `. Rest ${seconds(b.restBetweenRoundsSec)} between rounds.` : "."}
          </p>
          <ul>
            {b.items.map((it, ii) => {
              const e = exercise(it.exerciseId);
              return (
                <li key={ii} className="border-b border-rule">
                  <Link to={`/exercise/${it.exerciseId}`} className="flex items-center gap-4 py-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-[18px] font-semibold">
                        {e?.name ?? it.exerciseId}
                        {e && firstVideo(e.media) && <PlayCircle size={16} className="ml-1.5 inline align-[-2px] text-muted" aria-label="Has a video tutorial" />}
                      </p>
                      <p className="text-[15px] text-muted">{cap(detailBits(it, units).join(", "))}</p>
                      {it.note && <p className="mt-1 text-[15px]">{it.note}</p>}
                    </div>
                    <span className="numerals text-right text-[30px]">{doseText(it, units, { withSets: b.format === "straight" })}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </Screen>
  );
}
