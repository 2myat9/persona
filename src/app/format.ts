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
