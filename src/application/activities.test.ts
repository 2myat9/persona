import { beforeEach, describe, expect, it } from "vitest";
import { seedActivities } from "@/db/seed";
import { isActivityIcon } from "@/domain/icons";
import type { Stat } from "@/domain/stats";
import { resetDatabase, testDb } from "@/test/database";
import {
  createApplication,
  InvalidActivityError,
  UnknownActivityError,
  type Activity,
} from "./index";

// Wall-clock time in the configured time zone, Asia/Bangkok, which is UTC+7
// all year.
const app = createApplication({
  db: testDb(),
  clock: () => new Date("2026-10-11T09:00:00+07:00"),
});

const TODAY = "2026-10-11";
const YESTERDAY = "2026-10-10";

async function activityNamed(name: string): Promise<Activity> {
  const activity = (await app.listActivities()).find((a) => a.name === name);
  if (!activity) throw new Error(`No activity named ${name}`);
  return activity;
}

async function pickerNames(): Promise<string[]> {
  const groups = await app.listPickerActivities();
  return groups.flatMap((group) => group.activities.map((a) => a.name));
}

async function pointsOf(stat: Stat): Promise<number | undefined> {
  return (await app.getStats()).find((s) => s.stat === stat)?.points;
}

beforeEach(async () => {
  await resetDatabase();
  await seedActivities(testDb());
});

describe("create an activity", () => {
  it("adds an activity that awards the default points to its primary stat", async () => {
    const created = await app.createActivity({
      name: "Meditate",
      icon: "🧘",
      primaryStat: "guts",
      secondaryStat: null,
    });

    const expected = {
      id: expect.any(Number),
      name: "Meditate",
      icon: "🧘",
      primary: { stat: "guts", points: 3 },
      secondary: null,
      archived: false,
    };
    expect(created).toEqual(expected);
    expect(await app.listActivities()).toContainEqual(expected);
  });

  it("gives a secondary stat its own default points", async () => {
    const created = await app.createActivity({
      name: "Volunteer",
      icon: "🤝",
      primaryStat: "kindness",
      secondaryStat: "charm",
    });

    expect(created).toMatchObject({
      primary: { stat: "kindness", points: 3 },
      secondary: { stat: "charm", points: 1 },
    });
  });

  it("offers the new activity in the picker, under its primary stat", async () => {
    await app.createActivity({
      name: "Meditate",
      icon: "🧘",
      primaryStat: "guts",
      secondaryStat: null,
    });

    const guts = (await app.listPickerActivities()).find((g) => g.stat === "guts");
    expect(guts?.activities.map((a) => a.name)).toEqual([
      "Gym",
      "Run",
      "Try something scary",
      "Meditate",
    ]);
  });

  it("creates a neutral activity, which awards no points when logged", async () => {
    const commute = await app.createActivity({
      name: "Commute",
      icon: "🚌",
      primaryStat: null,
      secondaryStat: null,
    });
    expect(commute).toMatchObject({ primary: null, secondary: null });

    const logged = await app.logActivity({
      day: TODAY,
      slot: "morning",
      activityId: commute.id,
    });

    expect(logged).toMatchObject({ primary: null, secondary: null, rankUps: [] });
    expect((await app.getStats()).map((s) => s.points)).toEqual([0, 0, 0, 0, 0]);
  });

  it("trims the name", async () => {
    const created = await app.createActivity({
      name: "  Meditate ",
      icon: "🧘",
      primaryStat: "guts",
      secondaryStat: null,
    });

    expect(created.name).toBe("Meditate");
  });

  it.each([
    ["a blank name", { name: "   " }],
    ["an icon that is not one of the icons on offer", { icon: "nope" }],
    ["a secondary stat on a neutral activity", { primaryStat: null, secondaryStat: "charm" }],
    ["the same stat as primary and secondary", { secondaryStat: "guts" }],
  ] as const)("rejects %s", async (_case, change) => {
    const count = (await app.listActivities()).length;

    await expect(
      app.createActivity({
        name: "Meditate",
        icon: "🧘",
        primaryStat: "guts",
        secondaryStat: null,
        ...change,
      }),
    ).rejects.toThrow(InvalidActivityError);

    expect(await app.listActivities()).toHaveLength(count);
  });

  it("can give any seeded activity's icon", async () => {
    const seeded = await app.listActivities();

    expect(seeded.filter((a) => !isActivityIcon(a.icon))).toEqual([]);
  });
});

describe("edit an activity", () => {
  it("changes the name, icon, stats and points", async () => {
    const study = await activityNamed("Study");

    const edited = await app.editActivity(study.id, {
      name: "Deep study",
      icon: "🧠",
      primary: { stat: "proficiency", points: 5 },
      secondary: { stat: "knowledge", points: 2 },
    });

    const expected = {
      id: study.id,
      name: "Deep study",
      icon: "🧠",
      primary: { stat: "proficiency", points: 5 },
      secondary: { stat: "knowledge", points: 2 },
      archived: false,
    };
    expect(edited).toEqual(expected);
    expect(await app.listActivities()).toContainEqual(expected);
    expect(await app.listActivities()).toHaveLength(18);
  });

  it("leaves existing entries and totals unchanged, and affects the next log", async () => {
    const cook = await activityNamed("Cook");
    await app.logActivity({ day: YESTERDAY, slot: "morning", activityId: cook.id });

    await app.editActivity(cook.id, {
      name: cook.name,
      icon: cook.icon,
      primary: { stat: "proficiency", points: 7 },
      secondary: { stat: "kindness", points: 4 },
    });

    expect((await app.getDay(YESTERDAY)).slots[0].entry).toMatchObject({
      primary: { stat: "proficiency", points: 3 },
      secondary: { stat: "kindness", points: 1 },
    });
    expect(await pointsOf("proficiency")).toBe(3);
    expect(await pointsOf("kindness")).toBe(1);

    const next = await app.logActivity({
      day: TODAY,
      slot: "morning",
      activityId: cook.id,
    });

    expect(next).toMatchObject({
      primary: { stat: "proficiency", points: 7 },
      secondary: { stat: "kindness", points: 4 },
    });
    expect(await pointsOf("proficiency")).toBe(10);
    expect(await pointsOf("kindness")).toBe(5);
  });

  it("keeps the totals an entry earned when its activity becomes neutral", async () => {
    const gym = await activityNamed("Gym");
    await app.logActivity({ day: YESTERDAY, slot: "morning", activityId: gym.id });

    const edited = await app.editActivity(gym.id, {
      name: gym.name,
      icon: gym.icon,
      primary: null,
      secondary: null,
    });

    expect(edited).toMatchObject({ primary: null, secondary: null });
    expect(await pointsOf("guts")).toBe(3);
    expect(await pickerNames()).toContain("Gym");
  });

  it("shows a past entry under the activity's new name and icon", async () => {
    const gym = await activityNamed("Gym");
    await app.logActivity({ day: YESTERDAY, slot: "morning", activityId: gym.id });

    await app.editActivity(gym.id, { ...gym, name: "Weights", icon: "💪" });

    expect((await app.getDay(YESTERDAY)).slots[0].entry).toEqual({
      activity: { id: gym.id, name: "Weights", icon: "💪" },
      primary: { stat: "guts", points: 3 },
      secondary: null,
    });
  });

  it("leaves an archived activity archived", async () => {
    const gym = await activityNamed("Gym");
    await app.archiveActivity(gym.id);

    const edited = await app.editActivity(gym.id, { ...gym, name: "Weights" });

    expect(edited).toMatchObject({ name: "Weights", archived: true });
  });

  it.each([
    ["a blank name", { name: "" }],
    ["an icon that is not one of the icons on offer", { icon: "<b>" }],
    ["no points", { primary: { stat: "guts", points: 0 } }],
    ["negative points", { primary: { stat: "guts", points: -3 } }],
    ["fractional points", { primary: { stat: "guts", points: 1.5 } }],
    [
      "more points than an activity may award",
      { primary: { stat: "guts", points: 100 } },
    ],
    [
      "a secondary stat on a neutral activity",
      { primary: null, secondary: { stat: "charm", points: 1 } },
    ],
    [
      "the same stat as primary and secondary",
      { secondary: { stat: "guts", points: 1 } },
    ],
  ] as const)("rejects %s", async (_case, change) => {
    const gym = await activityNamed("Gym");

    await expect(app.editActivity(gym.id, { ...gym, ...change })).rejects.toThrow(
      InvalidActivityError,
    );

    expect(await activityNamed("Gym")).toEqual(gym);
  });

  it("rejects an activity that does not exist", async () => {
    const gym = await activityNamed("Gym");

    await expect(app.editActivity(9999, gym)).rejects.toThrow(UnknownActivityError);
  });
});

describe("archive an activity", () => {
  it("leaves the activity out of the picker and still lists it, as archived", async () => {
    const gym = await activityNamed("Gym");

    await app.archiveActivity(gym.id);

    expect(await pickerNames()).not.toContain("Gym");
    expect(await pickerNames()).toHaveLength(17);
    expect(await activityNamed("Gym")).toEqual({ ...gym, archived: true });
  });

  it("still shows the activity on the past days it was logged", async () => {
    const gym = await activityNamed("Gym");
    await app.logActivity({ day: YESTERDAY, slot: "evening", activityId: gym.id });

    await app.archiveActivity(gym.id);

    expect((await app.getDay(YESTERDAY)).slots[2].entry).toEqual({
      activity: { id: gym.id, name: "Gym", icon: gym.icon },
      primary: { stat: "guts", points: 3 },
      secondary: null,
    });
    expect((await app.getMonth("2026-10")).days[9].slots[2].entry).toMatchObject({
      activity: { name: "Gym" },
    });
    expect(await pointsOf("guts")).toBe(3);
  });

  it("does nothing to an activity that is already archived", async () => {
    const gym = await activityNamed("Gym");
    await app.archiveActivity(gym.id);

    await app.archiveActivity(gym.id);

    expect(await activityNamed("Gym")).toMatchObject({ archived: true });
  });

  it("rejects an activity that does not exist", async () => {
    await expect(app.archiveActivity(9999)).rejects.toThrow(UnknownActivityError);
  });
});

describe("restore an activity", () => {
  it("returns an archived activity to the picker", async () => {
    const gym = await activityNamed("Gym");
    await app.archiveActivity(gym.id);

    await app.restoreActivity(gym.id);

    expect(await activityNamed("Gym")).toEqual(gym);
    const guts = (await app.listPickerActivities()).find((g) => g.stat === "guts");
    expect(guts?.activities.map((a) => a.name)).toEqual([
      "Gym",
      "Run",
      "Try something scary",
    ]);
  });

  it("does nothing to an activity that is not archived", async () => {
    const gym = await activityNamed("Gym");

    await app.restoreActivity(gym.id);

    expect(await activityNamed("Gym")).toEqual(gym);
  });

  it("rejects an activity that does not exist", async () => {
    await expect(app.restoreActivity(9999)).rejects.toThrow(UnknownActivityError);
  });
});
