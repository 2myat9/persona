import { Suspense } from "react";
import { getApplication } from "@/server/application";
import { DayScreen } from "./day-screen";
import { ScreenShell } from "./screen-shell";

export default function TodayPage({ searchParams }: PageProps<"/">) {
  return (
    <ScreenShell active="today">
      <Suspense fallback={<p>Loading today…</p>}>
        <Today searchParams={searchParams} />
      </Suspense>
    </ScreenShell>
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
