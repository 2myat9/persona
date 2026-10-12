import { Suspense } from "react";
import { requireSession } from "@/auth/session";
import { RansomHeading } from "../ransom-heading";
import { ScreenShell } from "../screen-shell";

// A placeholder, so that the menu's Settings item has somewhere to go.
export default function SettingsPage() {
  return (
    <ScreenShell active="settings">
      <RansomHeading as="h1" text="Settings" className="origin-left -rotate-3 text-8xl" />

      <Suspense fallback={<p className="mt-12">Loading settings…</p>}>
        <Settings />
      </Suspense>
    </ScreenShell>
  );
}

async function Settings() {
  await requireSession();

  return (
    <p className="mt-12 w-fit -skew-x-6 border-4 border-paper bg-ink px-6 py-3">
      Nothing to set yet.
    </p>
  );
}
