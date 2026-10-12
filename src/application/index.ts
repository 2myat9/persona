import { and, asc, between, eq, isNotNull, sum } from "drizzle-orm";
import {
  DEFAULT_PRIMARY_POINTS,
  DEFAULT_SECONDARY_POINTS,
  MAX_ACTIVITY_POINTS,
} from "@/config";
import type { Db } from "@/db/client";
import { activities, logEntries } from "@/db/schema";
import { isActivityIcon } from "@/domain/icons";
import { SLOTS, type Slot } from "@/domain/slots";
import { RANK_NAMES, STATS, type Stat } from "@/domain/stats";
import { standingAt } from "@/rules/ranks";
import {
  addMonths,
  dayAndSlotAt,
  daysOfMonth,
  isDay,
  isMonth,
  monthOf,
  type Day,
  type Month,
} from "@/rules/time";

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

/** What the owner sets on an activity: everything but its id and whether it is archived. */
export type ActivityDetails = Pick<Activity, "name" | "icon" | "primary" | "secondary">;

/** The picker's activities for one stat, or its neutral ones when stat is null. */
export type ActivityGroup = { stat: Stat | null; activities: Activity[] };

export type LogEntry = {
  activity: Pick<Activity, "id" | "name" | "icon">;
  /** The snapshot: what was awarded when the entry was logged. */
  primary: StatGain | null;
  secondary: StatGain | null;
};

export type StatStanding = {
  stat: Stat;
  /** The stat total: the sum of its gains across all log entries. */
  points: number;
  /** Counted from 1. */
  rank: number;
  rankName: string;
  /** Null at the top rank, which is maxed and has no next rank. */
  progress: { earned: number; needed: number; nextRankName: string } | null;
};

/** A stat reaching a higher rank than it held before. */
export type RankUp = Pick<StatStanding, "stat" | "rank" | "rankName">;

/** What logging reports: the entry with its gains, and the rank-ups it caused. */
export type Logged = LogEntry & { rankUps: RankUp[] };

export type DaySlots = {
  day: Day;
  slots: { slot: Slot; entry: LogEntry | null }[];
};

export type DayView = DaySlots & {
  /** Null on any day other than today. */
  currentSlot: Slot | null;
  /** False for a future day, which is view-only. */
  writable: boolean;
};

export type MonthView = {
  month: Month;
  previousMonth: Month;
  nextMonth: Month;
  /** Today, which may fall outside the month shown. */
  today: Day;
  /** Every day of the month, in order. */
  days: DaySlots[];
};

export class InvalidDayError extends Error {
  constructor(day: string) {
    super(`"${day}" is not a calendar day in the form YYYY-MM-DD.`);
    this.name = "InvalidDayError";
  }
}

export class InvalidMonthError extends Error {
  constructor(month: string) {
    super(`"${month}" is not a calendar month in the form YYYY-MM.`);
    this.name = "InvalidMonthError";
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

export class InvalidActivityError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InvalidActivityError";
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

function requirePoints(gain: StatGain, which: "primary" | "secondary"): void {
  if (
    !Number.isInteger(gain.points) ||
    gain.points < 1 ||
    gain.points > MAX_ACTIVITY_POINTS
  ) {
    throw new InvalidActivityError(
      `The ${which} points must be a whole number from 1 to ${MAX_ACTIVITY_POINTS}.`,
    );
  }
}

/** The columns for an activity's details, once they are known to be valid. */
function toActivityColumns({ name, icon, primary, secondary }: ActivityDetails) {
  const trimmedName = name.trim();
  if (trimmedName === "") {
    throw new InvalidActivityError("An activity needs a name.");
  }
  if (!isActivityIcon(icon)) {
    throw new InvalidActivityError("Pick one of the icons on offer.");
  }
  if (primary) requirePoints(primary, "primary");
  if (secondary) {
    if (!primary) {
      throw new InvalidActivityError(
        "A neutral activity awards nothing, so it cannot have a secondary stat.",
      );
    }
    if (secondary.stat === primary.stat) {
      throw new InvalidActivityError(
        "The secondary stat must be a different stat from the primary one.",
      );
    }
    requirePoints(secondary, "secondary");
  }

  return {
    name: trimmedName,
    icon,
    primaryStat: primary?.stat ?? null,
    primaryPoints: primary?.points ?? null,
    secondaryStat: secondary?.stat ?? null,
    secondaryPoints: secondary?.points ?? null,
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

function toStatStanding(stat: Stat, points: number): StatStanding {
  const { rank, progress } = standingAt(points);
  return {
    stat,
    points,
    rank,
    rankName: RANK_NAMES[stat][rank - 1],
    progress: progress && { ...progress, nextRankName: RANK_NAMES[stat][rank] },
  };
}

/**
 * Stat totals are never stored: they are always the sum of the snapshots
 * across all log entries.
 */
async function statTotals(db: Pick<Db, "select">): Promise<Record<Stat, number>> {
  const totals = Object.fromEntries(STATS.map((stat) => [stat, 0])) as Record<
    Stat,
    number
  >;

  // One query at a time: inside a transaction they share a single connection.
  for (const [stat, points] of [
    [logEntries.primaryStat, logEntries.primaryPoints],
    [logEntries.secondaryStat, logEntries.secondaryPoints],
  ] as const) {
    const rows = await db
      .select({ stat, points: sum(points).mapWith(Number) })
      .from(logEntries)
      .where(isNotNull(stat))
      .groupBy(stat);
    for (const row of rows) {
      if (row.stat !== null) totals[row.stat] += row.points;
    }
  }
  return totals;
}

function requireDay(day: string): Day {
  if (!isDay(day)) throw new InvalidDayError(day);
  return day;
}

function requireMonth(month: string): Month {
  if (!isMonth(month)) throw new InvalidMonthError(month);
  return month;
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

  /**
   * The three slots of each of a run of consecutive days. An entry keeps its
   * activity's name and icon after the activity is archived.
   */
  async function daySlots(days: Day[]): Promise<DaySlots[]> {
    const rows = await db
      .select({ entry: logEntries, activity: activities })
      .from(logEntries)
      .innerJoin(activities, eq(logEntries.activityId, activities.id))
      .where(between(logEntries.day, days[0], days[days.length - 1]));

    return days.map((day) => ({
      day,
      slots: SLOTS.map((slot) => {
        const row = rows.find((r) => r.entry.day === day && r.entry.slot === slot);
        return { slot, entry: row ? toLogEntry(row.activity, row.entry) : null };
      }),
    }));
  }

  async function setArchived(activityId: number, archived: boolean): Promise<void> {
    const updated = await db
      .update(activities)
      .set({ archived })
      .where(eq(activities.id, activityId))
      .returning({ id: activities.id });
    if (updated.length === 0) throw new UnknownActivityError(activityId);
  }

  return {
    listActivities,

    /**
     * Adds an activity to the picker, awarding the default points to the
     * stats chosen. With no primary stat it is a neutral activity.
     */
    async createActivity(input: {
      name: string;
      icon: string;
      primaryStat: Stat | null;
      secondaryStat: Stat | null;
    }): Promise<Activity> {
      const [created] = await db
        .insert(activities)
        .values(
          toActivityColumns({
            name: input.name,
            icon: input.icon,
            primary: input.primaryStat && {
              stat: input.primaryStat,
              points: DEFAULT_PRIMARY_POINTS,
            },
            secondary: input.secondaryStat && {
              stat: input.secondaryStat,
              points: DEFAULT_SECONDARY_POINTS,
            },
          }),
        )
        .returning();
      return toActivity(created);
    },

    /**
     * Replaces an activity's name, icon, stats and points. Only future logs
     * award the new stats and points: existing log entries keep their
     * snapshots.
     */
    async editActivity(
      activityId: number,
      details: ActivityDetails,
    ): Promise<Activity> {
      const [edited] = await db
        .update(activities)
        .set(toActivityColumns(details))
        .where(eq(activities.id, activityId))
        .returning();
      if (!edited) throw new UnknownActivityError(activityId);
      return toActivity(edited);
    },

    /**
     * Takes an activity out of the picker. It is never deleted, so the days
     * it was logged on still show it.
     */
    async archiveActivity(activityId: number): Promise<void> {
      await setArchived(activityId, true);
    },

    /** Returns an archived activity to the picker. */
    async restoreActivity(activityId: number): Promise<void> {
      await setArchived(activityId, false);
    },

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
      const [{ slots }] = await daySlots([day]);

      return {
        day,
        slots,
        currentSlot: day === current.day ? current.slot : null,
        writable: day <= current.day,
      };
    },

    /**
     * Every day of a calendar month with its three slots. With no month
     * given, the month today is in.
     */
    async getMonth(requestedMonth?: string): Promise<MonthView> {
      const today = dayAndSlotAt(clock()).day;
      const month =
        requestedMonth === undefined ? monthOf(today) : requireMonth(requestedMonth);

      return {
        month,
        previousMonth: addMonths(month, -1),
        nextMonth: addMonths(month, 1),
        today,
        days: await daySlots(daysOfMonth(month)),
      };
    },

    /** Every stat's total, with the rank and progress derived from it. */
    async getStats(): Promise<StatStanding[]> {
      const totals = await statTotals(db);
      return STATS.map((stat) => toStatStanding(stat, totals[stat]));
    },

    /**
     * Logs an activity to a slot of today or a past day, replacing whatever
     * the slot held, and reports the entry with the gains it awarded and any
     * rank-up it caused.
     */
    async logActivity(input: {
      day: string;
      slot: Slot;
      activityId: number;
    }): Promise<Logged> {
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
      // Ranks are compared across the whole write, so that replacing an entry
      // only reports a stat that ends up at a higher rank than it started.
      const [before, after] = await db.transaction(async (tx) => {
        const before = await statTotals(tx);
        await tx
          .insert(logEntries)
          .values({ day, slot: input.slot, ...snapshot })
          .onConflictDoUpdate({
            target: [logEntries.day, logEntries.slot],
            set: snapshot,
          });
        return [before, await statTotals(tx)];
      });

      const rankUps = STATS.flatMap((stat) => {
        const { rank, rankName } = toStatStanding(stat, after[stat]);
        return rank > standingAt(before[stat]).rank ? [{ stat, rank, rankName }] : [];
      });

      return { ...toLogEntry(activity, snapshot), rankUps };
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
