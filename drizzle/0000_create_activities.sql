CREATE TYPE "public"."stat" AS ENUM('knowledge', 'guts', 'proficiency', 'kindness', 'charm');--> statement-breakpoint
CREATE TABLE "activities" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "activities_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"icon" text NOT NULL,
	"primary_stat" "stat",
	"primary_points" integer,
	"secondary_stat" "stat",
	"secondary_points" integer,
	"archived" boolean DEFAULT false NOT NULL,
	CONSTRAINT "activities_primary_stat_has_points" CHECK (("activities"."primary_stat" is null) = ("activities"."primary_points" is null)),
	CONSTRAINT "activities_secondary_stat_has_points" CHECK (("activities"."secondary_stat" is null) = ("activities"."secondary_points" is null)),
	CONSTRAINT "activities_neutral_has_no_secondary" CHECK ("activities"."primary_stat" is not null or "activities"."secondary_stat" is null)
);
