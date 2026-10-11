import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { activities } from "@/db/schema";
import { seedActivities } from "@/db/seed";
import { resetDatabase, testDb } from "@/test/database";
import { createApplication, InvalidMonthError } from "./index";

// The tests read wall-clock times in the configured time zone, Asia/Bangkok,
// which is UTC+7 all year.
function appAt(wallClock: string) {
  const now = new Date(`${wallClock}:00+07:00`);
  return createApplication({ db: testDb(), clock: () => now });
}

async function activityId(name: string): Promise<number> {
  const all = await appAt("2026-10-11T09:00").listActivities();
  const activity = all.find((a) => a.name === name);
  if (!activity) throw new Error(`No activity named ${name}`);
  return activity.id;
}

// There is no archive command yet, so the activity is archived directly.
async function archive(name: string): Promise<void> {
  await testDb()
    .update(activities)
    .set({ archived: true })
    .where(eq(activities.name, name));
}

const EMPTY_SLOTS = [
  { slot: "morning", entry: null },
  { slot: "afternoon", entry: null },
  { slot: "evening", entry: null },
];

beforeEach(async () => {
  await resetDatabase();
  await seedActivities(testDb());
});

describe("get a calendar month", () => {
  it("shows every day of the month in order, each with three empty slots", async () => {
    const month = await appAt("2026-10-11T09:00").getMonth("2026-10");

    expect(month.month).toBe("2026-10");
    expect(month.days).toHaveLength(31);
    expect(month.days[0]).toEqual({ day: "2026-10-01", slots: EMPTY_SLOTS });
    expect(month.days[30]).toEqual({ day: "2026-10-31", slots: EMPTY_SLOTS });
  });

  it("shows each logged slot on its day, with the stat it raised", async () => {
    const app = appAt("2026-10-11T09:00");
    await app.logActivity({
      day: "2026-10-03",
      slot: "morning",
      activityId: await activityId("Study"),
    });
    await app.logActivity({
      day: "2026-10-03",
      slot: "evening",
      activityId: await activityId("Cook"),
    });
    await app.logActivity({
      day: "2026-10-11",
      slot: "afternoon",
      activityId: await activityId("Gym"),
    });

    const { days } = await app.getMonth("2026-10");

    expect(days[2]).toEqual({
      day: "2026-10-03",
      slots: [
        {
          slot: "morning",
          entry: {
            activity: { id: expect.any(Number), name: "Study", icon: "📚" },
            primary: { stat: "knowledge", points: 3 },
            secondary: null,
          },
        },
        { slot: "afternoon", entry: null },
        {
          slot: "evening",
          entry: {
            activity: { id: expect.any(Number), name: "Cook", icon: "🍳" },
            primary: { stat: "proficiency", points: 3 },
            secondary: { stat: "kindness", points: 1 },
          },
        },
      ],
    });
    expect(days[10].slots[1].entry).toMatchObject({
      activity: { name: "Gym" },
      primary: { stat: "guts", points: 3 },
    });
    expect(days[3].slots).toEqual(EMPTY_SLOTS);
  });

  it("shows a neutral activity as logged with no stat", async () => {
    const app = appAt("2026-10-11T09:00");
    await app.logActivity({
      day: "2026-10-05",
      slot: "morning",
      activityId: await activityId("Work"),
    });

    const { days } = await app.getMonth("2026-10");

    expect(days[4].slots[0].entry).toMatchObject({
      activity: { name: "Work" },
      primary: null,
      secondary: null,
    });
  });

  it("leaves out entries logged in the months either side", async () => {
    const app = appAt("2026-11-15T09:00");
    const study = await activityId("Study");
    await app.logActivity({ day: "2026-09-30", slot: "morning", activityId: study });
    await app.logActivity({ day: "2026-11-01", slot: "morning", activityId: study });

    const { days } = await app.getMonth("2026-10");

    expect(days.every(({ slots }) => slots.every(({ entry }) => entry === null))).toBe(
      true,
    );
  });

  it("includes entries on the first and last day of the month", async () => {
    const app = appAt("2026-11-15T09:00");
    const study = await activityId("Study");
    await app.logActivity({ day: "2026-10-01", slot: "morning", activityId: study });
    await app.logActivity({ day: "2026-10-31", slot: "evening", activityId: study });

    const { days } = await app.getMonth("2026-10");

    expect(days[0].slots[0].entry).toMatchObject({ activity: { name: "Study" } });
    expect(days[30].slots[2].entry).toMatchObject({ activity: { name: "Study" } });
  });

  it("still shows an archived activity on the day it was logged", async () => {
    const app = appAt("2026-10-11T09:00");
    await app.logActivity({
      day: "2026-10-03",
      slot: "morning",
      activityId: await activityId("Gym"),
    });

    await archive("Gym");

    const { days } = await app.getMonth("2026-10");
    expect(days[2].slots[0].entry).toEqual({
      activity: { id: expect.any(Number), name: "Gym", icon: "🏋️" },
      primary: { stat: "guts", points: 3 },
      secondary: null,
    });
  });

  it("names today and the months either side", async () => {
    const month = await appAt("2026-10-11T09:00").getMonth("2026-10");

    expect(month).toMatchObject({
      today: "2026-10-11",
      previousMonth: "2026-09",
      nextMonth: "2026-11",
    });
  });

  it.each([
    ["2026-12", "2026-11", "2027-01"],
    ["2027-01", "2026-12", "2027-02"],
  ])("moves from %s across the year boundary", async (requested, previous, next) => {
    const month = await appAt("2026-10-11T09:00").getMonth(requested);

    expect(month).toMatchObject({ previousMonth: previous, nextMonth: next });
  });

  it("with no month given, shows the month today is in", async () => {
    const month = await appAt("2026-10-11T09:00").getMonth();

    expect(month).toMatchObject({ month: "2026-10", today: "2026-10-11" });
  });

  it("at 02:00 on the 1st, today is still the last day of the month before", async () => {
    const month = await appAt("2026-11-01T02:00").getMonth();

    expect(month).toMatchObject({ month: "2026-10", today: "2026-10-31" });
  });

  it("shows a month other than the one today is in", async () => {
    const month = await appAt("2026-10-11T09:00").getMonth("2028-02");

    expect(month.today).toBe("2026-10-11");
    expect(month.days).toHaveLength(29);
  });

  it("rejects something that is not a month", async () => {
    await expect(appAt("2026-10-11T09:00").getMonth("2026-13")).rejects.toThrow(
      InvalidMonthError,
    );
  });
});
