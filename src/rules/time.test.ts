import { describe, expect, it } from "vitest";
import { dayAndSlotAt, isDay } from "./time";

const TIME_ZONE = "Asia/Bangkok";

/** A wall-clock time in Asia/Bangkok, which is UTC+7 all year. */
function bangkok(wallClock: string): Date {
  return new Date(`${wallClock}:00+07:00`);
}

describe("day and slot of a timestamp", () => {
  it.each([
    ["2026-10-11T05:00", "2026-10-11", "morning"],
    ["2026-10-11T08:30", "2026-10-11", "morning"],
    ["2026-10-11T11:59", "2026-10-11", "morning"],
    ["2026-10-11T12:00", "2026-10-11", "afternoon"],
    ["2026-10-11T17:59", "2026-10-11", "afternoon"],
    ["2026-10-11T18:00", "2026-10-11", "evening"],
    ["2026-10-11T23:59", "2026-10-11", "evening"],
    ["2026-10-12T00:00", "2026-10-11", "evening"],
    ["2026-10-12T02:00", "2026-10-11", "evening"],
    ["2026-10-12T04:59", "2026-10-11", "evening"],
    ["2026-10-12T05:00", "2026-10-12", "morning"],
  ])("%s is %s %s", (wallClock, day, slot) => {
    expect(dayAndSlotAt(bangkok(wallClock), TIME_ZONE)).toEqual({ day, slot });
  });

  it.each([
    ["a month rollover", "2026-11-01T02:00", "2026-10-31"],
    ["a year rollover", "2027-01-01T02:00", "2026-12-31"],
    ["a leap day", "2028-03-01T02:00", "2028-02-29"],
    ["the end of February", "2027-03-01T04:59", "2027-02-28"],
  ])("late night across %s belongs to the previous day", (_, wallClock, day) => {
    expect(dayAndSlotAt(bangkok(wallClock), TIME_ZONE)).toEqual({
      day,
      slot: "evening",
    });
  });

  it("reads the wall clock in the given time zone, not in UTC", () => {
    // 22:30 UTC on the 10th is 05:30 on the 11th in Bangkok and 18:30 on the
    // 10th in New York.
    const instant = new Date("2026-10-10T22:30:00Z");

    expect(dayAndSlotAt(instant, "Asia/Bangkok")).toEqual({
      day: "2026-10-11",
      slot: "morning",
    });
    expect(dayAndSlotAt(instant, "America/New_York")).toEqual({
      day: "2026-10-10",
      slot: "evening",
    });
  });
});

describe("day validation", () => {
  it.each(["2026-10-11", "2028-02-29", "2026-12-31"])("accepts %s", (day) => {
    expect(isDay(day)).toBe(true);
  });

  it.each(["2026-02-30", "2027-02-29", "2026-13-01", "2026-1-1", "today", ""])(
    "rejects %j",
    (day) => {
      expect(isDay(day)).toBe(false);
    },
  );
});
