import { sql } from "drizzle-orm";
import {
  DEFAULT_PRIMARY_POINTS,
  DEFAULT_SECONDARY_POINTS,
} from "@/config";
import type { Stat } from "@/domain/stats";
import type { Db } from "./client";
import { activities } from "./schema";

type DefaultActivity = {
  name: string;
  icon: string;
  primary?: Stat;
  secondary?: Stat;
};

const DEFAULT_ACTIVITIES: DefaultActivity[] = [
  { name: "Study", icon: "📚", primary: "knowledge" },
  { name: "Read a book", icon: "📖", primary: "knowledge" },
  { name: "Take a course", icon: "🎓", primary: "knowledge" },
  { name: "Gym", icon: "🏋️", primary: "guts" },
  { name: "Run", icon: "🏃", primary: "guts" },
  { name: "Try something scary", icon: "🔥", primary: "guts" },
  { name: "Side project", icon: "🛠️", primary: "proficiency" },
  { name: "Practise a skill", icon: "🎯", primary: "proficiency" },
  { name: "Cook", icon: "🍳", primary: "proficiency", secondary: "kindness" },
  { name: "Time with family", icon: "🏠", primary: "kindness" },
  { name: "Help someone", icon: "🤝", primary: "kindness" },
  { name: "Call a friend", icon: "📞", primary: "kindness" },
  { name: "Social outing", icon: "🥂", primary: "charm" },
  { name: "Grooming and style", icon: "💈", primary: "charm" },
  { name: "Public speaking", icon: "🎤", primary: "charm", secondary: "guts" },
  { name: "Work", icon: "💼" },
  { name: "Rest", icon: "🛋️" },
  { name: "Errands", icon: "🧺" },
];

/**
 * Populates the default activities on a fresh database. A database that
 * already holds activities is left alone, so re-running never duplicates the
 * defaults or brings back ones the owner has since renamed.
 *
 * Returns the number of activities created.
 */
export async function seedActivities(db: Db): Promise<number> {
  return db.transaction(async (tx) => {
    // Two seeds running at once must not both see an empty table.
    await tx.execute(sql`lock table ${activities} in exclusive mode`);
    if ((await tx.$count(activities)) > 0) return 0;

    const created = await tx
      .insert(activities)
      .values(
        DEFAULT_ACTIVITIES.map(({ name, icon, primary, secondary }) => ({
          name,
          icon,
          primaryStat: primary ?? null,
          primaryPoints: primary ? DEFAULT_PRIMARY_POINTS : null,
          secondaryStat: secondary ?? null,
          secondaryPoints: secondary ? DEFAULT_SECONDARY_POINTS : null,
        })),
      )
      .returning({ id: activities.id });

    return created.length;
  });
}
