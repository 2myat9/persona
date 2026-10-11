import type { Day, Month } from "@/rules/time";

/** Which screen is showing a day: Today, or a day opened from the Calendar. */
export type Screen = "today" | "day";

/** A day opened from the Calendar, in the Today layout. */
export function dayHref(day: Day): string {
  return `/day/${day}`;
}

/** Where a screen showing a day lives: Today at the root, any other at its day. */
export function screenHref(screen: Screen, day: Day): string {
  return screen === "today" ? "/" : dayHref(day);
}

export function calendarHref(month: Month): string {
  return `/calendar?month=${month}`;
}
