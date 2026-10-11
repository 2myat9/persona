import { beforeEach, describe, expect, it } from "vitest";
import { createApplication } from "@/application";
import { resetDatabase, testDb } from "@/test/database";
import { seedActivities } from "./seed";

const app = createApplication({ db: testDb(), clock: () => new Date() });

beforeEach(resetDatabase);

async function seededGains() {
  const activities = await app.listActivities();
  return activities.map(({ name, primary, secondary }) => [
    name,
    primary && `${primary.stat} +${primary.points}`,
    secondary && `${secondary.stat} +${secondary.points}`,
  ]);
}

describe("seed", () => {
  it("creates the 18 default activities on a fresh database", async () => {
    await seedActivities(testDb());

    expect(await seededGains()).toEqual([
      ["Study", "knowledge +3", null],
      ["Read a book", "knowledge +3", null],
      ["Take a course", "knowledge +3", null],
      ["Gym", "guts +3", null],
      ["Run", "guts +3", null],
      ["Try something scary", "guts +3", null],
      ["Side project", "proficiency +3", null],
      ["Practise a skill", "proficiency +3", null],
      ["Cook", "proficiency +3", "kindness +1"],
      ["Time with family", "kindness +3", null],
      ["Help someone", "kindness +3", null],
      ["Call a friend", "kindness +3", null],
      ["Social outing", "charm +3", null],
      ["Grooming and style", "charm +3", null],
      ["Public speaking", "charm +3", "guts +1"],
      ["Work", null, null],
      ["Rest", null, null],
      ["Errands", null, null],
    ]);
  });

  it("gives every default activity an icon and leaves none archived", async () => {
    await seedActivities(testDb());

    for (const activity of await app.listActivities()) {
      expect(activity.icon).not.toBe("");
      expect(activity.archived).toBe(false);
    }
  });

  it("does not duplicate activities when run again", async () => {
    await seedActivities(testDb());
    await seedActivities(testDb());

    expect(await app.listActivities()).toHaveLength(18);
  });
});
