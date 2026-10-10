import { asc } from "drizzle-orm";
import type { Db } from "@/db/client";
import { activities } from "@/db/schema";
import type { Stat } from "@/domain/stats";

export type StatGain = { stat: Stat; points: number };

export type Activity = {
  id: number;
  name: string;
  icon: string;
  /** Null for a neutral activity, which awards nothing. */
  primary: StatGain | null;
  secondary: StatGain | null;
  archived: boolean;
};

function toStatGain(stat: Stat | null, points: number | null): StatGain | null {
  return stat !== null && points !== null ? { stat, points } : null;
}

/** The single interface the screens call. */
export function createApplication({ db }: { db: Db }) {
  return {
    async listActivities(): Promise<Activity[]> {
      const rows = await db
        .select()
        .from(activities)
        .orderBy(asc(activities.id));

      return rows.map((row) => ({
        id: row.id,
        name: row.name,
        icon: row.icon,
        primary: toStatGain(row.primaryStat, row.primaryPoints),
        secondary: toStatGain(row.secondaryStat, row.secondaryPoints),
        archived: row.archived,
      }));
    },
  };
}

export type Application = ReturnType<typeof createApplication>;
