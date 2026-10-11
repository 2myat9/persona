import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
} from "drizzle-orm/pg-core";
import { SLOTS } from "../domain/slots";
import { STATS } from "../domain/stats";

export const stat = pgEnum("stat", STATS);
export const slot = pgEnum("slot", SLOTS);

export const activities = pgTable(
  "activities",
  {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    name: text().notNull(),
    icon: text().notNull(),
    primaryStat: stat("primary_stat"),
    primaryPoints: integer("primary_points"),
    secondaryStat: stat("secondary_stat"),
    secondaryPoints: integer("secondary_points"),
    archived: boolean().notNull().default(false),
  },
  (table) => [
    check(
      "activities_primary_stat_has_points",
      sql`(${table.primaryStat} is null) = (${table.primaryPoints} is null)`,
    ),
    check(
      "activities_secondary_stat_has_points",
      sql`(${table.secondaryStat} is null) = (${table.secondaryPoints} is null)`,
    ),
    // A neutral activity awards nothing, so it cannot have a secondary stat.
    check(
      "activities_neutral_has_no_secondary",
      sql`${table.primaryStat} is not null or ${table.secondaryStat} is null`,
    ),
  ],
);

export const logEntries = pgTable(
  "log_entries",
  {
    day: date({ mode: "string" }).notNull(),
    slot: slot().notNull(),
    activityId: integer("activity_id")
      .notNull()
      .references(() => activities.id),
    // The snapshot: the stats and points awarded at the moment of logging,
    // which later edits to the activity never change.
    primaryStat: stat("primary_stat"),
    primaryPoints: integer("primary_points"),
    secondaryStat: stat("secondary_stat"),
    secondaryPoints: integer("secondary_points"),
  },
  (table) => [
    primaryKey({ columns: [table.day, table.slot] }),
    check(
      "log_entries_primary_stat_has_points",
      sql`(${table.primaryStat} is null) = (${table.primaryPoints} is null)`,
    ),
    check(
      "log_entries_secondary_stat_has_points",
      sql`(${table.secondaryStat} is null) = (${table.secondaryPoints} is null)`,
    ),
    check(
      "log_entries_neutral_has_no_secondary",
      sql`${table.primaryStat} is not null or ${table.secondaryStat} is null`,
    ),
  ],
);
