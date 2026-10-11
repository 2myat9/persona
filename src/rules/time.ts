import { SLOT_START_HOURS, TIME_ZONE } from "@/config";
import type { Slot } from "@/domain/slots";

/** A calendar day as "YYYY-MM-DD". Days in this form sort chronologically. */
export type Day = string;

function toDay(year: number, month: number, dayOfMonth: number): Day {
  // Date.UTC normalises overflow, so day 0 is the last day of the month before.
  return new Date(Date.UTC(year, month - 1, dayOfMonth))
    .toISOString()
    .slice(0, 10);
}

export function isDay(value: string): value is Day {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const [year, month, dayOfMonth] = match.slice(1).map(Number);
  return toDay(year, month, dayOfMonth) === value;
}

/** The day and slot a timestamp falls in, read on the time zone's wall clock. */
export function dayAndSlotAt(
  timestamp: Date,
  timeZone: string = TIME_ZONE,
): { day: Day; slot: Slot } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
  }).formatToParts(timestamp);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value);

  const [year, month, dayOfMonth, hour] = [
    part("year"),
    part("month"),
    part("day"),
    part("hour"),
  ];

  if (hour < SLOT_START_HOURS.morning) {
    return { day: toDay(year, month, dayOfMonth - 1), slot: "evening" };
  }

  const day = toDay(year, month, dayOfMonth);
  if (hour < SLOT_START_HOURS.afternoon) return { day, slot: "morning" };
  if (hour < SLOT_START_HOURS.evening) return { day, slot: "afternoon" };
  return { day, slot: "evening" };
}
