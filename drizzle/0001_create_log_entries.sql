CREATE TYPE "public"."slot" AS ENUM('morning', 'afternoon', 'evening');--> statement-breakpoint
CREATE TABLE "log_entries" (
	"day" date NOT NULL,
	"slot" "slot" NOT NULL,
	"activity_id" integer NOT NULL,
	"primary_stat" "stat",
	"primary_points" integer,
	"secondary_stat" "stat",
	"secondary_points" integer,
	CONSTRAINT "log_entries_day_slot_pk" PRIMARY KEY("day","slot"),
	CONSTRAINT "log_entries_primary_stat_has_points" CHECK (("log_entries"."primary_stat" is null) = ("log_entries"."primary_points" is null)),
	CONSTRAINT "log_entries_secondary_stat_has_points" CHECK (("log_entries"."secondary_stat" is null) = ("log_entries"."secondary_points" is null)),
	CONSTRAINT "log_entries_neutral_has_no_secondary" CHECK ("log_entries"."primary_stat" is not null or "log_entries"."secondary_stat" is null)
);
--> statement-breakpoint
ALTER TABLE "log_entries" ADD CONSTRAINT "log_entries_activity_id_activities_id_fk" FOREIGN KEY ("activity_id") REFERENCES "public"."activities"("id") ON DELETE no action ON UPDATE no action;