import { and, asc, eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { activities, logEntries } from "@/db/schema";
import { SLOTS, type Slot } from "@/domain/slots";
import { STATS, type Stat } from "@/domain/stats";
import { dayAndSlotAt, isDay, type Day } from "@/rules/time";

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

/** The picker's activities for one stat, or its neutral ones when stat is null. */
export type ActivityGroup = { stat: Stat | null; activities: Activity[] };

export type LogEntry = {
  activity: Pick<Activity, "id" | "name" | "icon">;
  /** The snapshot: what was awarded when the entry was logged. */
  primary: StatGain | null;
  secondary: StatGain | null;
};

export type DayView = {
  day: Day;
  slots: { slot: Slot; entry: LogEntry | null }[];
  /** Null on any day other than today. */
  currentSlot: Slot | null;
};

export class InvalidDayError extends Error {
  constructor(day: string) {
    super(`"${day}" is not a calendar day in the form YYYY-MM-DD.`);
    this.name = "InvalidDayError";
  }
}

export class FutureDayError extends Error {
  constructor(day: Day) {
    super(`${day} is in the future, so its slots cannot be changed yet.`);
    this.name = "FutureDayError";
  }
}

export class UnknownActivityError extends Error {
  constructor(activityId: number) {
    super(`There is no activity with id ${activityId}.`);
    this.name = "UnknownActivityError";
  }
}

function toStatGain(stat: Stat | null, points: number | null): StatGain | null {
  return stat !== null && points !== null ? { stat, points } : null;
}

function toActivity(row: typeof activities.$inferSelect): Activity {
  return {
    id: row.id,
    name: row.name,
    icon: row.icon,
    primary: toStatGain(row.primaryStat, row.primaryPoints),
    secondary: toStatGain(row.secondaryStat, row.secondaryPoints),
    archived: row.archived,
  };
}

function toLogEntry(
  activity: Pick<Activity, "id" | "name" | "icon">,
  snapshot: Pick<
    typeof logEntries.$inferSelect,
    "primaryStat" | "primaryPoints" | "secondaryStat" | "secondaryPoints"
  >,
): LogEntry {
  return {
    activity: { id: activity.id, name: activity.name, icon: activity.icon },
    primary: toStatGain(snapshot.primaryStat, snapshot.primaryPoints),
    secondary: toStatGain(snapshot.secondaryStat, snapshot.secondaryPoints),
  };
}

function requireDay(day: string): Day {
  if (!isDay(day)) throw new InvalidDayError(day);
  return day;
}

/** The single interface the screens call. */
export function createApplication({
  db,
  clock,
}: {
  db: Db;
  clock: () => Date;
}) {
  async function listActivities(): Promise<Activity[]> {
    const rows = await db.select().from(activities).orderBy(asc(activities.id));
    return rows.map(toActivity);
  }

  /** A day that can be written to: today or a past day, never a future one. */
  function requireWritableDay(requestedDay: string): Day {
    const day = requireDay(requestedDay);
    if (day > dayAndSlotAt(clock()).day) throw new FutureDayError(day);
    return day;
  }

  return {
    listActivities,

    /** The non-archived activities, grouped by primary stat, neutral ones last. */
    async listPickerActivities(): Promise<ActivityGroup[]> {
      const pickable = (await listActivities()).filter((a) => !a.archived);

      return [...STATS, null]
        .map((stat) => ({
          stat,
          activities: pickable.filter(
            (activity) => (activity.primary?.stat ?? null) === stat,
          ),
        }))
        .filter((group) => group.activities.length > 0);
    },

    /** A day's three slots. With no day given, today's. */
    async getDay(requestedDay?: string): Promise<DayView> {
      const current = dayAndSlotAt(clock());
      const day =
        requestedDay === undefined ? current.day : requireDay(requestedDay);

      const rows = await db
        .select({ entry: logEntries, activity: activities })
        .from(logEntries)
        .innerJoin(activities, eq(logEntries.activityId, activities.id))
        .where(eq(logEntries.day, day));

      return {
        day,
        currentSlot: day === current.day ? current.slot : null,
        slots: SLOTS.map((slot) => {
          const row = rows.find((r) => r.entry.slot === slot);
          return {
            slot,
            entry: row ? toLogEntry(row.activity, row.entry) : null,
          };
        }),
      };
    },

    /**
     * Logs an activity to a slot of today or a past day, replacing whatever
     * the slot held, and reports the entry with the gains it awarded.
     */
    async logActivity(input: {
      day: string;
      slot: Slot;
      activityId: number;
    }): Promise<LogEntry> {
      const day = requireWritableDay(input.day);

      const [activity] = await db
        .select()
        .from(activities)
        .where(eq(activities.id, input.activityId));
      if (!activity) throw new UnknownActivityError(input.activityId);

      const snapshot = {
        activityId: activity.id,
        primaryStat: activity.primaryStat,
        primaryPoints: activity.primaryPoints,
        secondaryStat: activity.secondaryStat,
        secondaryPoints: activity.secondaryPoints,
      };
      await db
        .insert(logEntries)
        .values({ day, slot: input.slot, ...snapshot })
        .onConflictDoUpdate({
          target: [logEntries.day, logEntries.slot],
          set: snapshot,
        });

      return toLogEntry(activity, snapshot);
    },

    /**
     * Removes the log entry from a slot of today or a past day, leaving the
     * slot empty. Clearing a slot that is already empty does nothing.
     */
    async clearSlot(input: { day: string; slot: Slot }): Promise<void> {
      const day = requireWritableDay(input.day);

      await db
        .delete(logEntries)
        .where(and(eq(logEntries.day, day), eq(logEntries.slot, input.slot)));
    },
  };
}

export type Application = ReturnType<typeof createApplication>;
