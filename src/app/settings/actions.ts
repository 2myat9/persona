"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { InvalidActivityError, type StatGain } from "@/application";
import { isStat, type Stat } from "@/domain/stats";
import { getApplication } from "@/server/application";

/** The activity form's fields as submitted, so that a rejected form keeps them. */
export type ActivityFormValues = {
  name: string;
  icon: string;
  /** Empty for no stat. */
  primaryStat: string;
  primaryPoints: string;
  secondaryStat: string;
  secondaryPoints: string;
};

export type ActivityFormState =
  | {
      error: string;
      values: ActivityFormValues;
      /** How many times the form has been rejected, counted from 1. */
      attempt: number;
    }
  | undefined;

function readText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

function readActivityId(formData: FormData): number {
  const activityId = Number(formData.get("activityId"));
  if (!Number.isInteger(activityId)) {
    throw new Error("The form needs an activity.");
  }
  return activityId;
}

/** A stat picked in the form, or null where "none" was picked. */
function readStat(value: string): Stat | null {
  if (value === "") return null;
  if (!isStat(value)) throw new InvalidActivityError(`"${value}" is not a stat.`);
  return value;
}

function readStatGain(stat: Stat | null, points: string): StatGain | null {
  // Blank points are left for the application layer to reject, as Number
  // would read them as zero.
  return stat && { stat, points: points.trim() === "" ? NaN : Number(points) };
}

// An activity's name and icon show wherever it was logged, and the picker
// lists it, so a change shows on every screen.
function revalidateEveryScreen(): void {
  revalidatePath("/", "layout");
}

/**
 * Adds an activity, or edits the one the form names. A new activity awards the
 * default points, so the form only asks for points when editing.
 */
export async function saveActivity(
  previous: ActivityFormState,
  formData: FormData,
): Promise<ActivityFormState> {
  const application = await getApplication();

  const values: ActivityFormValues = {
    name: readText(formData, "name"),
    icon: readText(formData, "icon"),
    primaryStat: readText(formData, "primaryStat"),
    primaryPoints: readText(formData, "primaryPoints"),
    secondaryStat: readText(formData, "secondaryStat"),
    secondaryPoints: readText(formData, "secondaryPoints"),
  };

  try {
    const primaryStat = readStat(values.primaryStat);
    const secondaryStat = readStat(values.secondaryStat);

    if (formData.has("activityId")) {
      await application.editActivity(readActivityId(formData), {
        name: values.name,
        icon: values.icon,
        primary: readStatGain(primaryStat, values.primaryPoints),
        secondary: readStatGain(secondaryStat, values.secondaryPoints),
      });
    } else {
      await application.createActivity({
        name: values.name,
        icon: values.icon,
        primaryStat,
        secondaryStat,
      });
    }
  } catch (error) {
    if (error instanceof InvalidActivityError) {
      return { error: error.message, values, attempt: (previous?.attempt ?? 0) + 1 };
    }
    throw error;
  }

  revalidateEveryScreen();
  redirect("/settings");
}

export async function archiveActivity(formData: FormData): Promise<void> {
  const application = await getApplication();

  await application.archiveActivity(readActivityId(formData));

  revalidateEveryScreen();
  redirect("/settings");
}

export async function restoreActivity(formData: FormData): Promise<void> {
  const application = await getApplication();

  await application.restoreActivity(readActivityId(formData));

  revalidateEveryScreen();
  redirect("/settings");
}
