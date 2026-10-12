import type { Logged, RankUp } from "@/application";
import { isSlot, type Slot } from "@/domain/slots";
import { isStat, RANK_NAMES } from "@/domain/stats";
import type { Day } from "@/rules/time";

// What a log just did travels to the screen showing the day in the URL, as the day and
// slot it filled and the rank-ups it caused. The gains are read back from the
// slot. The screen plays it as the note animation and the rank-up splash.

export type LogNotice = { day: Day; slot: Slot; rankUps: RankUp[] };

type SearchParam = string | string[] | undefined;

/**
 * Where to send the owner after logging, so that the screen at this href
 * shows the notice.
 */
export function logNoticeHref(
  href: string,
  { day, slot }: { day: Day; slot: Slot },
  { rankUps }: Logged,
): string {
  const params = new URLSearchParams({ day, logged: slot });
  for (const { stat, rank } of rankUps) params.append("rankUp", `${stat}:${rank}`);
  return `${href}?${params}`;
}

export function readLogNotice(searchParams: {
  day?: SearchParam;
  logged?: SearchParam;
  rankUp?: SearchParam;
}): LogNotice | null {
  const { day, logged, rankUp = [] } = searchParams;
  if (typeof day !== "string" || !isSlot(logged)) return null;

  return {
    day,
    slot: logged,
    rankUps: [rankUp].flat().flatMap((value) => {
      const [stat, rankText] = value.split(":");
      const rank = Number(rankText);
      // A rank-up never lands on rank 1, which every stat starts at.
      const rankName = isStat(stat) && rank > 1 ? RANK_NAMES[stat][rank - 1] : undefined;
      return isStat(stat) && rankName ? [{ stat, rank, rankName }] : [];
    }),
  };
}
