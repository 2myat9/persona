"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isSlot, type Slot } from "@/domain/slots";
import { getApplication } from "@/server/application";

function readDayAndSlot(formData: FormData): { day: string; slot: Slot } | null {
  const day = formData.get("day");
  const slot = formData.get("slot");
  return typeof day === "string" && isSlot(slot) ? { day, slot } : null;
}

export async function logActivity(formData: FormData): Promise<void> {
  const application = await getApplication();

  const target = readDayAndSlot(formData);
  const activityId = Number(formData.get("activityId"));
  if (!target || !Number.isInteger(activityId)) {
    throw new Error("Logging needs a day, a slot and an activity.");
  }

  await application.logActivity({ ...target, activityId });

  revalidatePath("/");
  redirect("/");
}

export async function clearSlot(formData: FormData): Promise<void> {
  const application = await getApplication();

  const target = readDayAndSlot(formData);
  if (!target) {
    throw new Error("Clearing needs a day and a slot.");
  }

  await application.clearSlot(target);

  revalidatePath("/");
  redirect("/");
}
