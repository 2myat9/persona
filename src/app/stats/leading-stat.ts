import type { StatStanding } from "@/application";

/**
 * Splits the standings into the stat with the most points and the rest, in
 * the order given.
 */
export function splitLeading(stats: StatStanding[]): {
  leading: StatStanding;
  others: StatStanding[];
} {
  const leading = stats.reduce((best, standing) =>
    standing.points > best.points ? standing : best,
  );
  return { leading, others: stats.filter((standing) => standing !== leading) };
}
