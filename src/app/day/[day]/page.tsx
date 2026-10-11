import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { isDay, monthOf } from "@/rules/time";
import { getApplication } from "@/server/application";
import { DayScreen } from "../../day-screen";
import { calendarHref } from "../../hrefs";
import { SiteNav } from "../../site-nav";

export default function DayPage(props: PageProps<"/day/[day]">) {
  return (
    <main className="p-8">
      <SiteNav />

      <Suspense fallback={<p>Loading day…</p>}>
        <OpenedDay {...props} />
      </Suspense>
    </main>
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

      <p className="mt-6">
        <Link href={calendarHref(monthOf(day))} className="underline">
          Back to calendar
        </Link>
      </p>
    </>
  );
}
