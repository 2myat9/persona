import { Suspense } from "react";
import { getApplication } from "@/server/application";
import { DayScreen } from "./day-screen";
import { SiteNav } from "./site-nav";

export default function TodayPage({ searchParams }: PageProps<"/">) {
  return (
    <main className="p-8">
      <SiteNav />

      <Suspense fallback={<p>Loading today…</p>}>
        <Today searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Today({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const application = await getApplication();
  const [today, resolvedSearchParams] = await Promise.all([
    application.getDay(),
    searchParams,
  ]);

  return (
    <DayScreen
      application={application}
      view={today}
      screen="today"
      searchParams={resolvedSearchParams}
    />
  );
}
