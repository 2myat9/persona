import { describe, expect, it } from "vitest";
import { standingAt } from "./ranks";

const THRESHOLDS = [0, 30, 90, 200, 360];

describe("rank and progress of a stat total", () => {
  it.each([
    [0, 1, { earned: 0, needed: 30 }],
    [1, 1, { earned: 1, needed: 30 }],
    [29, 1, { earned: 29, needed: 30 }],
    [30, 2, { earned: 0, needed: 60 }],
    [31, 2, { earned: 1, needed: 60 }],
    [89, 2, { earned: 59, needed: 60 }],
    [90, 3, { earned: 0, needed: 110 }],
    [91, 3, { earned: 1, needed: 110 }],
    [199, 3, { earned: 109, needed: 110 }],
    [200, 4, { earned: 0, needed: 160 }],
    [201, 4, { earned: 1, needed: 160 }],
    [359, 4, { earned: 159, needed: 160 }],
  ])("%i points is rank %i", (points, rank, progress) => {
    expect(standingAt(points, THRESHOLDS)).toEqual({ rank, progress });
  });

  it.each([360, 361, 5000])("%i points is rank 5, maxed", (points) => {
    expect(standingAt(points, THRESHOLDS)).toEqual({ rank: 5, progress: null });
  });

  it("uses the configured thresholds by default", () => {
    expect(standingAt(29)).toMatchObject({ rank: 1 });
    expect(standingAt(30)).toMatchObject({ rank: 2 });
    expect(standingAt(360)).toEqual({ rank: 5, progress: null });
  });
});
