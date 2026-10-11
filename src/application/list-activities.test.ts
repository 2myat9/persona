import { beforeEach, describe, expect, it } from "vitest";
import { seedActivities } from "@/db/seed";
import { resetDatabase, testDb } from "@/test/database";
import { createApplication } from "./index";

const app = createApplication({ db: testDb(), clock: () => new Date() });

beforeEach(resetDatabase);

describe("list activities", () => {
  it("lists nothing when there are no activities", async () => {
    expect(await app.listActivities()).toEqual([]);
  });

  it("lists an activity with the stat and points it awards", async () => {
    await seedActivities(testDb());

    const activities = await app.listActivities();

    expect(activities).toContainEqual({
      id: expect.any(Number),
      name: "Study",
      icon: expect.any(String),
      primary: { stat: "knowledge", points: 3 },
      secondary: null,
      archived: false,
    });
  });

  it("lists a secondary stat alongside the primary one", async () => {
    await seedActivities(testDb());

    const cook = (await app.listActivities()).find((a) => a.name === "Cook");

    expect(cook).toMatchObject({
      primary: { stat: "proficiency", points: 3 },
      secondary: { stat: "kindness", points: 1 },
    });
  });

  it("lists a neutral activity as awarding nothing", async () => {
    await seedActivities(testDb());

    const work = (await app.listActivities()).find((a) => a.name === "Work");

    expect(work).toMatchObject({ primary: null, secondary: null });
  });
});
