import { describe, expect, it } from "vitest";
import type { StatStanding } from "@/application";
import type { Stat } from "@/domain/stats";
import { splitLeading } from "./leading-stat";

// Only the stat and its points matter to the split; the rest is filler.
function standings(points: Record<Stat, number>): StatStanding[] {
  return (Object.entries(points) as [Stat, number][]).map(([stat, total]) => ({
    stat,
    points: total,
    rank: 1,
    rankName: "Rank one",
    progress: { earned: total, needed: 30, nextRankName: "Rank two" },
  }));
}

function statsOf(split: ReturnType<typeof splitLeading>) {
  return { leading: split.leading.stat, others: split.others.map(({ stat }) => stat) };
}

describe("the leading stat", () => {
  it("is the stat with the most points, the others keeping their order", () => {
    const split = splitLeading(
      standings({ knowledge: 6, guts: 3, proficiency: 9, kindness: 0, charm: 4 }),
    );

    expect(statsOf(split)).toEqual({
      leading: "proficiency",
      others: ["knowledge", "guts", "kindness", "charm"],
    });
  });

  it("goes to the first of the tied stats when several share the most points", () => {
    const split = splitLeading(
      standings({ knowledge: 2, guts: 7, proficiency: 0, kindness: 7, charm: 7 }),
    );

    expect(statsOf(split)).toEqual({
      leading: "guts",
      others: ["knowledge", "proficiency", "kindness", "charm"],
    });
  });

  it("goes to the first stat when none has any points", () => {
    const split = splitLeading(
      standings({ knowledge: 0, guts: 0, proficiency: 0, kindness: 0, charm: 0 }),
    );

    expect(statsOf(split)).toEqual({
      leading: "knowledge",
      others: ["guts", "proficiency", "kindness", "charm"],
    });
  });
});
