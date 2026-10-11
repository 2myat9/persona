import { describe, expect, it } from "vitest";
import { addMonths, dayAndSlotAt, daysOfMonth, isDay, isMonth, monthOf } from "./time";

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

describe("month validation", () => {
  it.each(["2026-10", "2026-01", "2026-12"])("accepts %s", (month) => {
    expect(isMonth(month)).toBe(true);
  });

  it.each(["2026-00", "2026-13", "2026-1", "2026-10-11", "October", ""])(
    "rejects %j",
    (month) => {
      expect(isMonth(month)).toBe(false);
    },
  );
});

describe("month of a day", () => {
  it.each([
    ["2026-10-11", "2026-10"],
    ["2026-12-31", "2026-12"],
    ["2027-01-01", "2027-01"],
  ])("%s is in %s", (day, month) => {
    expect(monthOf(day)).toBe(month);
  });
});

describe("days of a month", () => {
  it.each([
    ["2026-10", 31],
    ["2026-11", 30],
    ["2027-02", 28],
    ["2028-02", 29],
  ])("%s has %i days", (month, count) => {
    const days = daysOfMonth(month);

    expect(days).toHaveLength(count);
    expect(days[0]).toBe(`${month}-01`);
    expect(days.at(-1)).toBe(`${month}-${count}`);
  });

  it("lists the days in order", () => {
    expect(daysOfMonth("2027-02").slice(0, 3)).toEqual([
      "2027-02-01",
      "2027-02-02",
      "2027-02-03",
    ]);
  });
});

describe("moving between months", () => {
  it.each([
    ["2026-10", 1, "2026-11"],
    ["2026-10", -1, "2026-09"],
    ["2026-12", 1, "2027-01"],
    ["2027-01", -1, "2026-12"],
    ["2026-10", 0, "2026-10"],
  ])("%s moved by %i is %s", (month, by, moved) => {
    expect(addMonths(month, by)).toBe(moved);
  });
});
