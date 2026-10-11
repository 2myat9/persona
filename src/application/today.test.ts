import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { activities } from "@/db/schema";
import { seedActivities } from "@/db/seed";
import { resetDatabase, testDb } from "@/test/database";
import {
  createApplication,
  FutureDayError,
  InvalidDayError,
  UnknownActivityError,
} from "./index";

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

beforeEach(async () => {
  await resetDatabase();
  await seedActivities(testDb());
});

describe("get a day", () => {
  it("shows today as three empty slots, in order", async () => {
    const today = await appAt("2026-10-11T09:00").getDay();

    expect(today).toEqual({
      day: "2026-10-11",
      currentSlot: "morning",
      writable: true,
      slots: [
        { slot: "morning", entry: null },
        { slot: "afternoon", entry: null },
        { slot: "evening", entry: null },
      ],
    });
  });

  it.each([
    ["2026-10-11T05:00", "morning"],
    ["2026-10-11T12:00", "afternoon"],
    ["2026-10-11T18:00", "evening"],
  ])("at %s the current slot is %s", async (wallClock, slot) => {
    const today = await appAt(wallClock).getDay();

    expect(today).toMatchObject({ day: "2026-10-11", currentSlot: slot });
  });

  it("at 02:00 treats the previous calendar day as today, in its Evening", async () => {
    const today = await appAt("2026-10-12T02:00").getDay();

    expect(today).toMatchObject({ day: "2026-10-11", currentSlot: "evening" });
  });

  it("has no current slot on a day other than today", async () => {
    const yesterday = await appAt("2026-10-11T09:00").getDay("2026-10-10");

    expect(yesterday).toMatchObject({ day: "2026-10-10", currentSlot: null });
  });

  it("rejects something that is not a calendar day", async () => {
    await expect(appAt("2026-10-11T09:00").getDay("2026-02-30")).rejects.toThrow(
      InvalidDayError,
    );
  });

  it("shows a past day's entries and lets it be written to", async () => {
    const app = appAt("2026-10-11T09:00");
    await app.logActivity({
      day: "2026-09-20",
      slot: "afternoon",
      activityId: await activityId("Run"),
    });

    const day = await app.getDay("2026-09-20");

    expect(day).toMatchObject({
      day: "2026-09-20",
      currentSlot: null,
      writable: true,
    });
    expect(day.slots[1].entry).toMatchObject({ activity: { name: "Run" } });
  });

  it("still shows an archived activity on a past day", async () => {
    const app = appAt("2026-10-11T09:00");
    await app.logActivity({
      day: "2026-10-03",
      slot: "morning",
      activityId: await activityId("Gym"),
    });

    await archive("Gym");

    expect((await app.getDay("2026-10-03")).slots[0].entry).toEqual({
      activity: { id: expect.any(Number), name: "Gym", icon: "🏋️" },
      primary: { stat: "guts", points: 3 },
      secondary: null,
    });
  });

  it("lets today be written to", async () => {
    expect(await appAt("2026-10-11T09:00").getDay()).toMatchObject({
      writable: true,
    });
  });

  it("shows a future day as view-only", async () => {
    const day = await appAt("2026-10-11T09:00").getDay("2026-10-12");

    expect(day).toEqual({
      day: "2026-10-12",
      currentSlot: null,
      writable: false,
      slots: [
        { slot: "morning", entry: null },
        { slot: "afternoon", entry: null },
        { slot: "evening", entry: null },
      ],
    });
  });

  it("at 02:00 shows the new calendar day as view-only, as it is still the future", async () => {
    const day = await appAt("2026-10-12T02:00").getDay("2026-10-12");

    expect(day).toMatchObject({ writable: false, currentSlot: null });
  });
});

describe("log an activity to a slot", () => {
  it("fills the slot with the activity's name and icon", async () => {
    const app = appAt("2026-10-11T09:00");

    await app.logActivity({
      day: "2026-10-11",
      slot: "morning",
      activityId: await activityId("Study"),
    });

    const { slots } = await app.getDay();
    expect(slots).toEqual([
      {
        slot: "morning",
        entry: {
          activity: { id: expect.any(Number), name: "Study", icon: "📚" },
          primary: { stat: "knowledge", points: 3 },
          secondary: null,
        },
      },
      { slot: "afternoon", entry: null },
      { slot: "evening", entry: null },
    ]);
  });

  it("awards the primary stat only", async () => {
    const entry = await appAt("2026-10-11T09:00").logActivity({
      day: "2026-10-11",
      slot: "morning",
      activityId: await activityId("Gym"),
    });

    expect(entry).toMatchObject({
      primary: { stat: "guts", points: 3 },
      secondary: null,
    });
  });

  it("awards the secondary stat alongside the primary one", async () => {
    const app = appAt("2026-10-11T09:00");

    const entry = await app.logActivity({
      day: "2026-10-11",
      slot: "morning",
      activityId: await activityId("Cook"),
    });

    const awarded = {
      primary: { stat: "proficiency", points: 3 },
      secondary: { stat: "kindness", points: 1 },
    };
    expect(entry).toMatchObject(awarded);
    expect((await app.getDay()).slots[0].entry).toMatchObject(awarded);
  });

  it("awards nothing for a neutral activity", async () => {
    const app = appAt("2026-10-11T09:00");

    const entry = await app.logActivity({
      day: "2026-10-11",
      slot: "morning",
      activityId: await activityId("Work"),
    });

    const awarded = { primary: null, secondary: null };
    expect(entry).toMatchObject({ activity: { name: "Work" }, ...awarded });
    expect((await app.getDay()).slots[0].entry).toMatchObject(awarded);
  });

  it("keeps the points awarded when the activity is edited afterwards", async () => {
    const app = appAt("2026-10-11T09:00");
    const cook = await activityId("Cook");
    await app.logActivity({ day: "2026-10-11", slot: "morning", activityId: cook });

    // There is no edit command yet, so the activity is edited directly.
    await testDb()
      .update(activities)
      .set({ primaryStat: "charm", primaryPoints: 9, secondaryPoints: 5 })
      .where(eq(activities.id, cook));

    expect((await app.getDay()).slots[0].entry).toMatchObject({
      primary: { stat: "proficiency", points: 3 },
      secondary: { stat: "kindness", points: 1 },
    });
  });

  it("logs a later slot of today ahead of time", async () => {
    const app = appAt("2026-10-11T09:00");

    await app.logActivity({
      day: "2026-10-11",
      slot: "evening",
      activityId: await activityId("Rest"),
    });

    const { slots, currentSlot } = await app.getDay();
    expect(currentSlot).toBe("morning");
    expect(slots[2].entry).toMatchObject({ activity: { name: "Rest" } });
  });

  it("at 02:00 logs to the previous calendar day, which is still today", async () => {
    const app = appAt("2026-10-12T02:00");

    await app.logActivity({
      day: "2026-10-11",
      slot: "evening",
      activityId: await activityId("Read a book"),
    });

    expect((await app.getDay()).slots[2].entry).toMatchObject({
      activity: { name: "Read a book" },
    });
  });

  it("rejects a future day", async () => {
    const app = appAt("2026-10-11T09:00");

    await expect(
      app.logActivity({
        day: "2026-10-12",
        slot: "morning",
        activityId: await activityId("Study"),
      }),
    ).rejects.toThrow(FutureDayError);

    expect((await app.getDay("2026-10-12")).slots[0].entry).toBeNull();
  });

  it("at 02:00 rejects the new calendar day as still in the future", async () => {
    const app = appAt("2026-10-12T02:00");

    await expect(
      app.logActivity({
        day: "2026-10-12",
        slot: "morning",
        activityId: await activityId("Study"),
      }),
    ).rejects.toThrow(FutureDayError);
  });

  it("rejects an activity that does not exist", async () => {
    await expect(
      appAt("2026-10-11T09:00").logActivity({
        day: "2026-10-11",
        slot: "morning",
        activityId: 9999,
      }),
    ).rejects.toThrow(UnknownActivityError);
  });

  it("never holds more than one entry in a slot", async () => {
    const app = appAt("2026-10-11T09:00");
    const slot = { day: "2026-10-11", slot: "morning" } as const;

    await app.logActivity({ ...slot, activityId: await activityId("Study") });
    await app.logActivity({ ...slot, activityId: await activityId("Cook") });

    expect((await app.getDay()).slots).toEqual([
      {
        slot: "morning",
        entry: {
          activity: { id: expect.any(Number), name: "Cook", icon: "🍳" },
          primary: { stat: "proficiency", points: 3 },
          secondary: { stat: "kindness", points: 1 },
        },
      },
      { slot: "afternoon", entry: null },
      { slot: "evening", entry: null },
    ]);
  });
});

describe("change a filled slot", () => {
  it("replaces the entry rather than adding a second one", async () => {
    const app = appAt("2026-10-11T09:00");
    const slot = { day: "2026-10-11", slot: "afternoon" } as const;
    await app.logActivity({ ...slot, activityId: await activityId("Cook") });

    await app.logActivity({ ...slot, activityId: await activityId("Gym") });

    expect((await app.getDay()).slots).toEqual([
      { slot: "morning", entry: null },
      {
        slot: "afternoon",
        entry: {
          activity: { id: expect.any(Number), name: "Gym", icon: "🏋️" },
          primary: { stat: "guts", points: 3 },
          secondary: null,
        },
      },
      { slot: "evening", entry: null },
    ]);
  });

  it("snapshots the newly chosen activity as it is now", async () => {
    const app = appAt("2026-10-11T09:00");
    const slot = { day: "2026-10-11", slot: "morning" } as const;
    const study = await activityId("Study");
    await app.logActivity({ ...slot, activityId: study });
    await app.logActivity({ ...slot, activityId: await activityId("Cook") });

    // There is no edit command yet, so the activity is edited directly.
    await testDb()
      .update(activities)
      .set({ primaryPoints: 5, secondaryStat: "charm", secondaryPoints: 2 })
      .where(eq(activities.id, study));
    const entry = await app.logActivity({ ...slot, activityId: study });

    const awarded = {
      activity: { name: "Study" },
      primary: { stat: "knowledge", points: 5 },
      secondary: { stat: "charm", points: 2 },
    };
    expect(entry).toMatchObject(awarded);
    expect((await app.getDay()).slots[0].entry).toMatchObject(awarded);
  });

  it("drops the old snapshot when the new activity is neutral", async () => {
    const app = appAt("2026-10-11T09:00");
    const slot = { day: "2026-10-11", slot: "morning" } as const;
    await app.logActivity({ ...slot, activityId: await activityId("Cook") });

    await app.logActivity({ ...slot, activityId: await activityId("Rest") });

    expect((await app.getDay()).slots[0].entry).toMatchObject({
      activity: { name: "Rest" },
      primary: null,
      secondary: null,
    });
  });

  it("leaves the day's other slots as they were", async () => {
    const app = appAt("2026-10-11T09:00");
    const day = "2026-10-11";
    await app.logActivity({ day, slot: "morning", activityId: await activityId("Study") });
    await app.logActivity({ day, slot: "evening", activityId: await activityId("Cook") });

    await app.logActivity({ day, slot: "morning", activityId: await activityId("Gym") });

    expect((await app.getDay()).slots).toMatchObject([
      { slot: "morning", entry: { activity: { name: "Gym" } } },
      { slot: "afternoon", entry: null },
      {
        slot: "evening",
        entry: {
          activity: { name: "Cook" },
          primary: { stat: "proficiency", points: 3 },
          secondary: { stat: "kindness", points: 1 },
        },
      },
    ]);
  });
});

describe("clear a slot", () => {
  it("returns a filled slot to empty", async () => {
    const app = appAt("2026-10-11T09:00");
    const slot = { day: "2026-10-11", slot: "morning" } as const;
    await app.logActivity({ ...slot, activityId: await activityId("Cook") });

    await app.clearSlot(slot);

    expect((await app.getDay()).slots).toEqual([
      { slot: "morning", entry: null },
      { slot: "afternoon", entry: null },
      { slot: "evening", entry: null },
    ]);
  });

  it("leaves the day's other slots and other days as they were", async () => {
    const app = appAt("2026-10-11T09:00");
    const cook = await activityId("Cook");
    await app.logActivity({ day: "2026-10-11", slot: "morning", activityId: cook });
    await app.logActivity({ day: "2026-10-11", slot: "evening", activityId: cook });
    await app.logActivity({ day: "2026-10-10", slot: "morning", activityId: cook });

    await app.clearSlot({ day: "2026-10-11", slot: "morning" });

    const kept = {
      activity: { name: "Cook" },
      primary: { stat: "proficiency", points: 3 },
      secondary: { stat: "kindness", points: 1 },
    };
    expect((await app.getDay()).slots).toMatchObject([
      { slot: "morning", entry: null },
      { slot: "afternoon", entry: null },
      { slot: "evening", entry: kept },
    ]);
    expect((await app.getDay("2026-10-10")).slots[0].entry).toMatchObject(kept);
  });

  it("takes a fresh snapshot when the slot is logged again", async () => {
    const app = appAt("2026-10-11T09:00");
    const slot = { day: "2026-10-11", slot: "morning" } as const;
    const cook = await activityId("Cook");
    await app.logActivity({ ...slot, activityId: cook });
    await app.clearSlot(slot);

    // There is no edit command yet, so the activity is edited directly.
    await testDb()
      .update(activities)
      .set({ primaryPoints: 4, secondaryStat: null, secondaryPoints: null })
      .where(eq(activities.id, cook));
    await app.logActivity({ ...slot, activityId: cook });

    expect((await app.getDay()).slots).toEqual([
      {
        slot: "morning",
        entry: {
          activity: { id: cook, name: "Cook", icon: "🍳" },
          primary: { stat: "proficiency", points: 4 },
          secondary: null,
        },
      },
      { slot: "afternoon", entry: null },
      { slot: "evening", entry: null },
    ]);
  });

  it("clears a slot of a past day", async () => {
    const app = appAt("2026-10-11T09:00");
    const slot = { day: "2026-10-09", slot: "evening" } as const;
    await app.logActivity({ ...slot, activityId: await activityId("Run") });

    await app.clearSlot(slot);

    expect((await app.getDay("2026-10-09")).slots[2].entry).toBeNull();
  });

  it("does nothing to a slot that is already empty", async () => {
    const app = appAt("2026-10-11T09:00");

    await app.clearSlot({ day: "2026-10-11", slot: "morning" });

    expect((await app.getDay()).slots[0].entry).toBeNull();
  });

  it("rejects a future day", async () => {
    await expect(
      appAt("2026-10-11T09:00").clearSlot({ day: "2026-10-12", slot: "morning" }),
    ).rejects.toThrow(FutureDayError);
  });

  it("rejects something that is not a calendar day", async () => {
    await expect(
      appAt("2026-10-11T09:00").clearSlot({ day: "yesterday", slot: "morning" }),
    ).rejects.toThrow(InvalidDayError);
  });
});

describe("activity picker", () => {
  it("groups activities by stat, with neutral activities in their own group", async () => {
    const groups = await appAt("2026-10-11T09:00").listPickerActivities();

    expect(
      groups.map(({ stat, activities }) => [stat, activities.map((a) => a.name)]),
    ).toEqual([
      ["knowledge", ["Study", "Read a book", "Take a course"]],
      ["guts", ["Gym", "Run", "Try something scary"]],
      ["proficiency", ["Side project", "Practise a skill", "Cook"]],
      ["kindness", ["Time with family", "Help someone", "Call a friend"]],
      ["charm", ["Social outing", "Grooming and style", "Public speaking"]],
      [null, ["Work", "Rest", "Errands"]],
    ]);
  });

  it("shows the gain each activity would give", async () => {
    const groups = await appAt("2026-10-11T09:00").listPickerActivities();

    const cook = groups
      .flatMap((group) => group.activities)
      .find((a) => a.name === "Cook");
    expect(cook).toMatchObject({
      primary: { stat: "proficiency", points: 3 },
      secondary: { stat: "kindness", points: 1 },
    });
  });

  it("leaves out archived activities, and groups left empty by them", async () => {
    // There is no archive command yet, so activities are archived directly.
    await testDb()
      .update(activities)
      .set({ archived: true })
      .where(eq(activities.name, "Gym"));
    await testDb()
      .update(activities)
      .set({ archived: true })
      .where(eq(activities.primaryStat, "charm"));

    const groups = await appAt("2026-10-11T09:00").listPickerActivities();

    expect(groups.map((group) => group.stat)).toEqual([
      "knowledge",
      "guts",
      "proficiency",
      "kindness",
      null,
    ]);
    expect(groups[1].activities.map((a) => a.name)).toEqual([
      "Run",
      "Try something scary",
    ]);
  });
});
