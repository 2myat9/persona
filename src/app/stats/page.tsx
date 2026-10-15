import { Suspense } from "react";
import type { StatStanding } from "@/application";
import { RANK_THRESHOLDS } from "@/config";
import { STAT_NAMES } from "@/domain/stats";
import { getApplication } from "@/server/application";
import { RansomHeading } from "../ransom-heading";
import { ScreenShell } from "../screen-shell";
import { accentStyle } from "../stat-colours";
import { splitLeading } from "./leading-stat";
import { RadarChart } from "./radar-chart";

// How each note in the bottom row is pinned up, by its place in the row: its
// tilt, how far it drops below its neighbours, and where its tape lies. The
// drop only applies once the notes sit side by side.
type Pin = { tilt: string; drop: string; tape: string };

const PINS: Pin[] = [
  { tilt: "-rotate-2", drop: "@4xl:mt-2", tape: "left-[28%] -rotate-3" },
  { tilt: "rotate-1", drop: "@4xl:mt-12", tape: "left-[36%] rotate-2" },
  { tilt: "-rotate-1", drop: "@4xl:mt-0", tape: "left-[32%] rotate-1" },
  { tilt: "rotate-2", drop: "@4xl:mt-8", tape: "left-[38%] rotate-3" },
];

export default function StatsPage() {
  // Side by side, the radar chart sits beside both the heading and the
  // leading note, with the other notes in a row underneath. Narrower, it all
  // stacks in one column.
  return (
    <ScreenShell active="stats">
      <div className="@container">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-12 @4xl:grid-cols-2">
          <RansomHeading as="h1" text="Stats" className="origin-left -rotate-3 text-8xl" />

          <Suspense fallback={<p>Loading stats…</p>}>
            <Stats />
          </Suspense>
        </div>
      </div>
    </ScreenShell>
  );
}

async function Stats() {
  const application = await getApplication();
  const stats = await application.getStats();
  const { leading, others } = splitLeading(stats);

  return (
    <>
      <LeadingNote {...leading} />

      <div className="justify-self-center self-center @4xl:col-start-2 @4xl:row-span-2 @4xl:row-start-1">
        <RadarChart stats={stats} ranks={RANK_THRESHOLDS.length} />
      </div>

      <ul className="grid items-start gap-x-8 gap-y-12 pt-4 @xl:grid-cols-2 @4xl:col-span-2 @4xl:grid-cols-4">
        {others.map((standing, place) => (
          <StatNote key={standing.stat} {...standing} pin={PINS[place]} />
        ))}
      </ul>
    </>
  );
}

/** The stat with the most points, on a large note of its own. */
function LeadingNote({ stat, points, rank, rankName, progress }: StatStanding) {
  return (
    <div
      style={accentStyle(stat)}
      className="note max-w-2xl -rotate-1 px-6 pt-8 pb-9 @md:px-8 @4xl:col-start-1"
    >
      <span aria-hidden className="tape left-[36%] w-36 -rotate-2" />

      <RansomHeading as="h2" text={STAT_NAMES[stat]} className="text-3xl @md:text-4xl" />

      <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6">
        <p className="flex items-baseline gap-2 font-display uppercase">
          <span className="text-9xl leading-none">{points}</span>
          <span className="text-3xl">{pointsUnit(points)}</span>
        </p>
        <p className="mb-4 bg-(--accent) px-4 py-1 text-right font-display text-3xl leading-tight uppercase">
          Rank {rank}
          <br />
          {rankName}
        </p>
      </div>

      <div className="mt-4">{progress ? <ProgressBar {...progress} /> : <Maxed />}</div>

      <p className="mt-2 flex items-baseline justify-between gap-4 font-semibold">
        <span className="text-sm tracking-[0.25em] uppercase">Leading stat</span>
        {progress && <ToNextRank {...progress} />}
      </p>
    </div>
  );
}

/** One of the other stats, on a small note in the row. */
function StatNote({
  stat,
  points,
  rank,
  rankName,
  progress,
  pin,
}: StatStanding & { pin: Pin }) {
  return (
    <li style={accentStyle(stat)} className={`note px-5 pt-6 pb-7 ${pin.tilt} ${pin.drop}`}>
      <span aria-hidden className={`tape w-24 ${pin.tape}`} />

      <RansomHeading as="h2" text={STAT_NAMES[stat]} className="text-lg" />

      <p className="mt-3">
        <span className="bg-(--accent) px-2 font-display text-lg uppercase">
          Rank {rank}: {rankName}
        </span>
      </p>

      <div className="mt-3">{progress ? <ProgressBar {...progress} /> : <Maxed />}</div>

      <p className="mt-1 flex items-baseline justify-between gap-4 text-base font-semibold">
        <span>
          {points} {pointsUnit(points)}
        </span>
        {progress && <ToNextRank {...progress} />}
      </p>
    </li>
  );
}

function pointsUnit(points: number): string {
  return points === 1 ? "pt" : "pts";
}

type Progress = NonNullable<StatStanding["progress"]>;

function ProgressBar({ earned, needed }: Progress) {
  return <progress value={earned} max={needed} className="note-progress" />;
}

function ToNextRank({ earned, needed, nextRankName }: Progress) {
  return (
    <span className="text-right">
      {earned} / {needed} to {nextRankName}
    </span>
  );
}

/** In place of the progress bar, for a stat at the top rank. */
function Maxed() {
  return (
    <p className="border-2 border-ink bg-(--accent) text-center font-display text-xl tracking-widest uppercase">
      Maxed
    </p>
  );
}
