import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { activities } from "@/db/schema";
import { seedActivities } from "@/db/seed";
import type { Stat } from "@/domain/stats";
import { resetDatabase, testDb } from "@/test/database";
import { createApplication } from "./index";

// Wall-clock time in the configured time zone, Asia/Bangkok, which is UTC+7
// all year.
const app = createApplication({
  db: testDb(),
  clock: () => new Date("2026-10-11T09:00:00+07:00"),
});

const TODAY = "2026-10-11";
const YESTERDAY = "2026-10-10";

async function activityId(name: string): Promise<number> {
  const activity = (await app.listActivities()).find((a) => a.name === name);
  if (!activity) throw new Error(`No activity named ${name}`);
  return activity.id;
}

// The points are set directly, as the edit command caps them well below what
// it takes to cross the higher ranks in a log or two.
async function setPoints(
  name: string,
  points: { primaryPoints?: number; secondaryPoints?: number },
): Promise<void> {
  await testDb().update(activities).set(points).where(eq(activities.name, name));
}

async function pointsByStat(): Promise<Record<Stat, number>> {
  const stats = await app.getStats();
  return Object.fromEntries(
    stats.map(({ stat, points }) => [stat, points]),
  ) as Record<Stat, number>;
}

async function standingOf(stat: Stat) {
  return (await app.getStats()).find((s) => s.stat === stat);
}

beforeEach(async () => {
  await resetDatabase();
  await seedActivities(testDb());
});

describe("get stats", () => {
  it("starts every stat at its first rank with no points", async () => {
    expect(await app.getStats()).toEqual([
      {
        stat: "knowledge",
        points: 0,
        rank: 1,
        rankName: "Oblivious",
        progress: { earned: 0, needed: 30, nextRankName: "Learned" },
      },
      {
        stat: "guts",
        points: 0,
        rank: 1,
        rankName: "Milquetoast",
        progress: { earned: 0, needed: 30, nextRankName: "Bold" },
      },
      {
        stat: "proficiency",
        points: 0,
        rank: 1,
        rankName: "Bumbling",
        progress: { earned: 0, needed: 30, nextRankName: "Decent" },
      },
      {
        stat: "kindness",
        points: 0,
        rank: 1,
        rankName: "Inoffensive",
        progress: { earned: 0, needed: 30, nextRankName: "Considerate" },
      },
      {
        stat: "charm",
        points: 0,
        rank: 1,
        rankName: "Existent",
        progress: { earned: 0, needed: 30, nextRankName: "Head-turning" },
      },
    ]);
  });

  it("totals the gains of every log entry, across slots and days", async () => {
    const cook = await activityId("Cook");
    await app.logActivity({ day: TODAY, slot: "morning", activityId: await activityId("Study") });
    await app.logActivity({ day: TODAY, slot: "afternoon", activityId: cook });
    await app.logActivity({ day: YESTERDAY, slot: "evening", activityId: cook });

    expect(await pointsByStat()).toEqual({
      knowledge: 3,
      guts: 0,
      proficiency: 6,
      kindness: 2,
      charm: 0,
    });
  });

  it("counts a stat that is primary in one entry and secondary in another", async () => {
    await app.logActivity({ day: TODAY, slot: "morning", activityId: await activityId("Gym") });
    await app.logActivity({
      day: TODAY,
      slot: "afternoon",
      activityId: await activityId("Public speaking"),
    });

    expect(await pointsByStat()).toMatchObject({ guts: 4, charm: 3 });
  });

  it("adds nothing for a neutral activity", async () => {
    await app.logActivity({ day: TODAY, slot: "morning", activityId: await activityId("Work") });

    expect(await pointsByStat()).toEqual({
      knowledge: 0,
      guts: 0,
      proficiency: 0,
      kindness: 0,
      charm: 0,
    });
  });

  it("shows progress from the rank reached towards the next one", async () => {
    await setPoints("Study", { primaryPoints: 45 });
    await app.logActivity({ day: TODAY, slot: "morning", activityId: await activityId("Study") });

    expect(await standingOf("knowledge")).toEqual({
      stat: "knowledge",
      points: 45,
      rank: 2,
      rankName: "Learned",
      progress: { earned: 15, needed: 60, nextRankName: "Scholarly" },
    });
  });

  it("shows a stat at the top rank as maxed, with no next rank", async () => {
    await setPoints("Study", { primaryPoints: 400 });
    await app.logActivity({ day: TODAY, slot: "morning", activityId: await activityId("Study") });

    expect(await standingOf("knowledge")).toEqual({
      stat: "knowledge",
      points: 400,
      rank: 5,
      rankName: "Erudite",
      progress: null,
    });
  });

  it("keeps totals as they were when an activity is edited afterwards", async () => {
    await app.logActivity({ day: TODAY, slot: "morning", activityId: await activityId("Cook") });

    await setPoints("Cook", { primaryPoints: 50, secondaryPoints: 40 });

    expect(await pointsByStat()).toMatchObject({ proficiency: 3, kindness: 1 });
  });
});

describe("totals after a slot is changed or cleared", () => {
  it("swaps the old entry's gains for the new one's when a slot is replaced", async () => {
    const slot = { day: TODAY, slot: "morning" } as const;
    await app.logActivity({ ...slot, activityId: await activityId("Cook") });
    await app.logActivity({ day: TODAY, slot: "evening", activityId: await activityId("Run") });

    await app.logActivity({ ...slot, activityId: await activityId("Study") });

    expect(await pointsByStat()).toEqual({
      knowledge: 3,
      guts: 3,
      proficiency: 0,
      kindness: 0,
      charm: 0,
    });
  });

  it("does not count the same activity twice when it is logged to the slot again", async () => {
    const slot = { day: TODAY, slot: "morning" } as const;
    const cook = await activityId("Cook");
    await app.logActivity({ ...slot, activityId: cook });

    await app.logActivity({ ...slot, activityId: cook });

    expect(await pointsByStat()).toMatchObject({ proficiency: 3, kindness: 1 });
  });

  it("takes the gains away when a slot is replaced with a neutral activity", async () => {
    const slot = { day: TODAY, slot: "morning" } as const;
    await app.logActivity({ ...slot, activityId: await activityId("Cook") });

    await app.logActivity({ ...slot, activityId: await activityId("Rest") });

    expect(await pointsByStat()).toMatchObject({ proficiency: 0, kindness: 0 });
  });

  it("takes the gains away when a slot is cleared", async () => {
    const cook = await activityId("Cook");
    await app.logActivity({ day: TODAY, slot: "morning", activityId: cook });
    await app.logActivity({ day: YESTERDAY, slot: "morning", activityId: cook });

    await app.clearSlot({ day: TODAY, slot: "morning" });

    expect(await pointsByStat()).toMatchObject({ proficiency: 3, kindness: 1 });
  });

  it("falls back a rank when clearing takes a total below its threshold", async () => {
    await setPoints("Study", { primaryPoints: 30 });
    const slot = { day: TODAY, slot: "morning" } as const;
    await app.logActivity({ ...slot, activityId: await activityId("Study") });

    await app.clearSlot(slot);

    expect(await standingOf("knowledge")).toMatchObject({
      points: 0,
      rank: 1,
      rankName: "Oblivious",
    });
  });
});

describe("rank-ups reported by logging", () => {
  it("reports none when no threshold is crossed", async () => {
    const logged = await app.logActivity({
      day: TODAY,
      slot: "morning",
      activityId: await activityId("Cook"),
    });

    expect(logged).toMatchObject({
      primary: { stat: "proficiency", points: 3 },
      secondary: { stat: "kindness", points: 1 },
      rankUps: [],
    });
  });

  it("reports none for a neutral activity", async () => {
    const logged = await app.logActivity({
      day: TODAY,
      slot: "morning",
      activityId: await activityId("Work"),
    });

    expect(logged).toMatchObject({ primary: null, secondary: null, rankUps: [] });
  });

  it("reports none one point short of a threshold", async () => {
    const study = await activityId("Study");
    await setPoints("Study", { primaryPoints: 26 });
    await app.logActivity({ day: YESTERDAY, slot: "morning", activityId: study });
    await setPoints("Study", { primaryPoints: 3 });

    const logged = await app.logActivity({ day: TODAY, slot: "morning", activityId: study });

    expect(logged.rankUps).toEqual([]);
    expect(await standingOf("knowledge")).toMatchObject({ points: 29, rank: 1 });
  });

  it("reports the new rank when a log reaches a threshold exactly", async () => {
    const study = await activityId("Study");
    await setPoints("Study", { primaryPoints: 27 });
    await app.logActivity({ day: YESTERDAY, slot: "morning", activityId: study });
    await setPoints("Study", { primaryPoints: 3 });

    const logged = await app.logActivity({ day: TODAY, slot: "morning", activityId: study });

    expect(logged.rankUps).toEqual([
      { stat: "knowledge", rank: 2, rankName: "Learned" },
    ]);
    expect(await standingOf("knowledge")).toMatchObject({ points: 30, rank: 2 });
  });

  it("reports a rank-up caused by the secondary stat", async () => {
    await setPoints("Cook", { secondaryPoints: 30 });

    const logged = await app.logActivity({
      day: TODAY,
      slot: "morning",
      activityId: await activityId("Cook"),
    });

    expect(logged.rankUps).toEqual([
      { stat: "kindness", rank: 2, rankName: "Considerate" },
    ]);
  });

  it("reports both stats when one log ranks up two", async () => {
    await setPoints("Cook", { primaryPoints: 90, secondaryPoints: 30 });

    const logged = await app.logActivity({
      day: TODAY,
      slot: "morning",
      activityId: await activityId("Cook"),
    });

    expect(logged.rankUps).toEqual([
      { stat: "proficiency", rank: 3, rankName: "Skilled" },
      { stat: "kindness", rank: 2, rankName: "Considerate" },
    ]);
  });

  it("reports the top rank when a log reaches it", async () => {
    await setPoints("Study", { primaryPoints: 360 });

    const logged = await app.logActivity({
      day: TODAY,
      slot: "morning",
      activityId: await activityId("Study"),
    });

    expect(logged.rankUps).toEqual([
      { stat: "knowledge", rank: 5, rankName: "Erudite" },
    ]);
    expect(await standingOf("knowledge")).toMatchObject({ progress: null });
  });

  it("reports none when the same activity is logged to the slot again", async () => {
    await setPoints("Study", { primaryPoints: 30 });
    const slot = { day: TODAY, slot: "morning" } as const;
    const study = await activityId("Study");
    await app.logActivity({ ...slot, activityId: study });

    const logged = await app.logActivity({ ...slot, activityId: study });

    expect(logged.rankUps).toEqual([]);
  });

  it("reports none for a stat that the replaced entry had already ranked up", async () => {
    await setPoints("Study", { primaryPoints: 30 });
    await setPoints("Read a book", { primaryPoints: 40 });
    const slot = { day: TODAY, slot: "morning" } as const;
    await app.logActivity({ ...slot, activityId: await activityId("Study") });

    const logged = await app.logActivity({
      ...slot,
      activityId: await activityId("Read a book"),
    });

    expect(logged.rankUps).toEqual([]);
    expect(await standingOf("knowledge")).toMatchObject({ points: 40, rank: 2 });
  });

  it("reports none when replacing an entry lowers a rank", async () => {
    await setPoints("Study", { primaryPoints: 30 });
    const slot = { day: TODAY, slot: "morning" } as const;
    await app.logActivity({ ...slot, activityId: await activityId("Study") });

    const logged = await app.logActivity({ ...slot, activityId: await activityId("Gym") });

    expect(logged.rankUps).toEqual([]);
    expect(await standingOf("knowledge")).toMatchObject({ points: 0, rank: 1 });
  });
});
