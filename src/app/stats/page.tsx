import { Suspense } from "react";
import type { StatStanding } from "@/application";
import { RANK_THRESHOLDS } from "@/config";
import { STAT_NAMES } from "@/domain/stats";
import { getApplication } from "@/server/application";
import { SiteNav } from "../site-nav";
import { RadarChart } from "./radar-chart";

export default function StatsPage() {
  return (
    <main className="p-8">
      <SiteNav />

      <Suspense fallback={<p>Loading stats…</p>}>
        <Stats />
      </Suspense>
    </main>
  );
}

async function Stats() {
  const application = await getApplication();
  const stats = await application.getStats();

  return (
    <div className="mt-6 flex items-start gap-8">
      <RadarChart stats={stats} ranks={RANK_THRESHOLDS.length} />

      <ul className="flex flex-col gap-4">
        {stats.map((standing) => (
          <StatRow key={standing.stat} {...standing} />
        ))}
      </ul>
    </div>
  );
}

function StatRow({ stat, points, rank, rankName, progress }: StatStanding) {
  return (
    <li>
      <h2 className="font-bold">{STAT_NAMES[stat]}</h2>
      <p>
        Rank {rank}: {rankName}
      </p>
      <p>
        {points} {points === 1 ? "point" : "points"}
      </p>
      {progress ? (
        <p>
          <progress value={progress.earned} max={progress.needed} />{" "}
          {progress.earned} / {progress.needed} to {progress.nextRankName}
        </p>
      ) : (
        <p className="font-bold">Maxed</p>
      )}
    </li>
  );
}
