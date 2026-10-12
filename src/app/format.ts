import type { LogEntry, StatGain } from "@/application";
import { STAT_NAMES } from "@/domain/stats";
import type { Day, Month } from "@/rules/time";

// A day has no time zone of its own, so it is formatted as UTC midnight.
function format(day: Day, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...options }).format(
    new Date(`${day}T00:00:00Z`),
  );
}

export function formatDay(day: Day, part: "weekday" | "date"): string {
  return format(
    day,
    part === "weekday"
      ? { weekday: "long" }
      : { day: "numeric", month: "long", year: "numeric" },
  );
}

export function formatMonth(month: Month): string {
  return format(`${month}-01`, { month: "long", year: "numeric" });
}

type Gains = Pick<LogEntry, "primary" | "secondary">;

/** The gains an activity or a log entry awards, primary first. None if it is neutral. */
export function gainsOf({ primary, secondary }: Gains): StatGain[] {
  return [primary, secondary].filter((gain) => gain !== null);
}

/** What an activity or a log entry awards, such as "Proficiency +3, Kindness +1". */
export function describeGains(entry: Gains): string {
  const gains = gainsOf(entry);
  return gains.length > 0 ? gains.map(describeGain).join(", ") : "Neutral";
}

export function describeGain({ stat, points }: StatGain): string {
  return `${STAT_NAMES[stat]} +${points}`;
}
