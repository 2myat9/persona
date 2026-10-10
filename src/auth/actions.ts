"use server";

import { redirect } from "next/navigation";
import { requireEnv } from "@/env";
import { passphraseMatches } from "./passphrase";
import { endSession, requireSession, startSession } from "./session";

export type LoginState = { error: string } | undefined;

export async function login(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const submitted = formData.get("passphrase");
  if (
    typeof submitted !== "string" ||
    !passphraseMatches(submitted, requireEnv("PASSPHRASE"))
  ) {
    return { error: "Wrong passphrase. Try again." };
  }

  await startSession();
  redirect("/");
}

export async function logout(): Promise<void> {
  await requireSession();
  await endSession();
  redirect("/login");
}
