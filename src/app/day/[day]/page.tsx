import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { isDay, monthOf } from "@/rules/time";
import { getApplication } from "@/server/application";
import { DayScreen } from "../../day-screen";
import { calendarHref } from "../../hrefs";
import { ScreenShell } from "../../screen-shell";

export default function DayPage(props: PageProps<"/day/[day]">) {
  return (
    // A day is opened from the Calendar, so that is where the menu says we are.
    <ScreenShell active="calendar">
      <Suspense fallback={<p>Loading day…</p>}>
        <OpenedDay {...props} />
      </Suspense>
    </ScreenShell>
  );
}

async function OpenedDay({ params, searchParams }: PageProps<"/day/[day]">) {
  const application = await getApplication();
  const [{ day }, resolvedSearchParams] = await Promise.all([params, searchParams]);
  if (!isDay(day)) notFound();

  return (
    <>
      <DayScreen
        application={application}
        view={await application.getDay(day)}
        screen="day"
        searchParams={resolvedSearchParams}
      />

      <p className="mt-10">
        <Link href={calendarHref(monthOf(day))} className="action">
          Back to calendar
        </Link>
      </p>
    </>
  );
}
