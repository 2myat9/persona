import type { StatStanding } from "@/application";
import { STAT_NAMES } from "@/domain/stats";
import { STAT_COLOURS } from "../stat-colours";

const RADIUS = 100;
const LABEL_RADIUS = 124;

/** The point on a stat's axis, the first axis pointing straight up. */
function pointOn(axis: number, axes: number, distance: number): [number, number] {
  const angle = (axis / axes) * 2 * Math.PI - Math.PI / 2;
  return [distance * Math.cos(angle), distance * Math.sin(angle)];
}

function polygon(distances: number[]): string {
  return distances
    .map((distance, axis) =>
      pointOn(axis, distances.length, distance)
        .map((coordinate) => coordinate.toFixed(1))
        .join(","),
    )
    .join(" ");
}

/**
 * How far along its axis a stat reaches, from 0 to 1. Each ring is a rank, so
 * a stat sits on its rank's ring plus its progress towards the next one, and
 * only a maxed stat touches the outer edge.
 */
function reach({ rank, progress }: StatStanding, ranks: number): number {
  return (rank + (progress ? progress.earned / progress.needed : 0)) / ranks;
}

export function RadarChart({
  stats,
  ranks,
}: {
  stats: StatStanding[];
  /** The number of ranks a stat has, which is the number of rings. */
  ranks: number;
}) {
  const rings = Array.from({ length: ranks }, (_, ring) => (ring + 1) / ranks);

  return (
    <svg
      viewBox="-170 -145 340 290"
      className="w-[30rem] max-w-full shrink-0 -rotate-2 border-4 border-paper bg-ink shadow-[10px_10px_0_var(--color-ink)]"
      role="img"
      aria-label={`Radar chart of the five stats: ${stats
        .map(({ stat, points, rankName }) => `${STAT_NAMES[stat]} ${rankName}, ${points} points`)
        .join("; ")}`}
    >
      {rings.map((ring) => (
        <polygon
          key={ring}
          points={polygon(stats.map(() => ring * RADIUS))}
          className="fill-none stroke-paper/40"
        />
      ))}
      {stats.map(({ stat }, axis) => {
        const [x, y] = pointOn(axis, stats.length, RADIUS);
        return <line key={stat} x2={x} y2={y} stroke={STAT_COLOURS[stat]} />;
      })}

      <polygon
        points={polygon(stats.map((stat) => reach(stat, ranks) * RADIUS))}
        className="fill-crimson/60 stroke-paper stroke-2"
      />

      {stats.map((standing, axis) => {
        const [x, y] = pointOn(axis, stats.length, reach(standing, ranks) * RADIUS);
        return (
          <circle
            key={standing.stat}
            cx={x.toFixed(1)}
            cy={y.toFixed(1)}
            r="5"
            fill={STAT_COLOURS[standing.stat]}
            className="stroke-ink stroke-2"
          />
        );
      })}

      {stats.map(({ stat }, axis) => {
        const [x, y] = pointOn(axis, stats.length, LABEL_RADIUS);
        return (
          <text
            key={stat}
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="middle"
            fill={STAT_COLOURS[stat]}
            className="font-display text-sm uppercase"
          >
            {STAT_NAMES[stat]}
          </text>
        );
      })}
    </svg>
  );
}
