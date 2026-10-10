import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  integer,
  pgEnum,
  pgTable,
  text,
} from "drizzle-orm/pg-core";
import { STATS } from "../domain/stats";

export const stat = pgEnum("stat", STATS);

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
