import { RANK_THRESHOLDS } from "@/config";

export type Standing = {
  /** Counted from 1. */
  rank: number;
  /**
   * How far the stat is from this rank's threshold to the next one's. Null at
   * the top rank, which is maxed and has no next rank to progress towards.
   */
  progress: { earned: number; needed: number } | null;
};

/** The rank a stat total has reached, and its progress to the next rank. */
export function standingAt(
  points: number,
  thresholds: readonly number[] = RANK_THRESHOLDS,
): Standing {
  // Rank 1 starts at the first threshold, so a total is never below rank 1.
  const rank = Math.max(1, thresholds.findLastIndex((t) => points >= t) + 1);
  if (rank === thresholds.length) return { rank, progress: null };

  const reached = thresholds[rank - 1];
  return {
    rank,
    progress: { earned: points - reached, needed: thresholds[rank] - reached },
  };
}
