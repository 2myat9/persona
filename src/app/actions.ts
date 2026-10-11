"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isSlot, type Slot } from "@/domain/slots";
import { getApplication } from "@/server/application";
import { screenHref } from "./hrefs";
import { logNoticeHref } from "./log-notice";

function readDayAndSlot(formData: FormData): { day: string; slot: Slot } | null {
  const day = formData.get("day");
  const slot = formData.get("slot");
  return typeof day === "string" && isSlot(slot) ? { day, slot } : null;
}

/** Back to the screen the form was on: the day's own, or else Today. */
function readScreenHref(formData: FormData, day: string): string {
  return screenHref(formData.get("screen") === "day" ? "day" : "today", day);
}

// A write shows on every screen that draws from the log.
function revalidateLogScreens(): void {
  revalidatePath("/");
  revalidatePath("/stats");
  revalidatePath("/calendar");
  revalidatePath("/day/[day]", "page");
}

export async function logActivity(formData: FormData): Promise<void> {
  const application = await getApplication();

  const target = readDayAndSlot(formData);
  const activityId = Number(formData.get("activityId"));
  if (!target || !Number.isInteger(activityId)) {
    throw new Error("Logging needs a day, a slot and an activity.");
  }

  const logged = await application.logActivity({ ...target, activityId });

  revalidateLogScreens();
  redirect(logNoticeHref(readScreenHref(formData, target.day), target, logged));
}

export async function clearSlot(formData: FormData): Promise<void> {
  const application = await getApplication();

  const target = readDayAndSlot(formData);
  if (!target) {
    throw new Error("Clearing needs a day and a slot.");
  }

  await application.clearSlot(target);

  revalidateLogScreens();
  redirect(readScreenHref(formData, target.day));
}
