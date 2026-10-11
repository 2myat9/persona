"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isSlot } from "@/domain/slots";
import { getApplication } from "@/server/application";

export async function logActivity(formData: FormData): Promise<void> {
  const application = await getApplication();

  const day = formData.get("day");
  const slot = formData.get("slot");
  const activityId = Number(formData.get("activityId"));
  if (
    typeof day !== "string" ||
    !isSlot(slot) ||
    !Number.isInteger(activityId)
  ) {
    throw new Error("Logging needs a day, a slot and an activity.");
  }

  await application.logActivity({ day, slot, activityId });

  revalidatePath("/");
  redirect("/");
}
