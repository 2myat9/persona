import { Suspense } from "react";
import type { StatStanding } from "@/application";
import { RANK_THRESHOLDS } from "@/config";
import { STAT_NAMES } from "@/domain/stats";
import { getApplication } from "@/server/application";
import { RansomHeading } from "../ransom-heading";
import { ScreenShell } from "../screen-shell";
import { accentStyle } from "../stat-colours";
import { RadarChart } from "./radar-chart";

export default function StatsPage() {
  return (
    <ScreenShell active="stats">
      <RansomHeading as="h1" text="Stats" className="origin-left -rotate-3 text-8xl" />

      <Suspense fallback={<p className="mt-12">Loading stats…</p>}>
        <Stats />
      </Suspense>
    </ScreenShell>
  );
}

async function Stats() {
  const application = await getApplication();
  const stats = await application.getStats();

  return (
    <div className="mt-12 flex flex-wrap items-start gap-12">
      <RadarChart stats={stats} ranks={RANK_THRESHOLDS.length} />

      <ul className="flex min-w-80 flex-1 flex-col gap-5">
        {stats.map((standing) => (
          <StatRow key={standing.stat} {...standing} />
        ))}
      </ul>
    </div>
  );
}

function StatRow({ stat, points, rank, rankName, progress }: StatStanding) {
  const total = `${points} ${points === 1 ? "point" : "points"}`;

  return (
    <li
      style={accentStyle(stat)}
      className="-skew-x-6 border-4 border-ink border-l-[1.5rem] border-l-(--accent) bg-ink px-6 py-3 shadow-[8px_8px_0_var(--color-paper)]"
    >
      <div className="skew-x-6">
        <div className="flex items-center justify-between gap-6">
          <RansomHeading as="h2" text={STAT_NAMES[stat]} className="text-3xl" />
          <p className="text-right font-display text-2xl text-(--accent) uppercase">
            Rank {rank}: {rankName}
          </p>
        </div>
        {progress ? (
          <>
            <progress
              value={progress.earned}
              max={progress.needed}
              className="stat-progress mt-3 block w-full"
            />
            <p className="mt-1 flex justify-between text-base">
              <span>{total}</span>
              <span>
                {progress.earned} / {progress.needed} to {progress.nextRankName}
              </span>
            </p>
          </>
        ) : (
          <p className="mt-1 flex items-baseline justify-between">
            <span>{total}</span>
            <span className="font-display text-3xl text-(--accent) uppercase">Maxed</span>
          </p>
        )}
      </div>
    </li>
  );
}
