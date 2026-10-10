import { Suspense } from "react";
import type { Activity, StatGain } from "@/application";
import { logout } from "@/auth/actions";
import { STAT_NAMES } from "@/domain/stats";
import { getApplication } from "@/server/application";

export default function HomePage() {
  return (
    <main className="p-8">
      <h1 className="text-2xl font-bold">Persona</h1>
      <form action={logout}>
        <button type="submit" className="underline">
          Log out
        </button>
      </form>

      <h2 className="mt-6 text-xl font-bold">Activities</h2>
      <Suspense fallback={<p>Loading activities…</p>}>
        <ActivityList />
      </Suspense>
    </main>
  );
}

async function ActivityList() {
  const application = await getApplication();
  const activities = await application.listActivities();

  if (activities.length === 0) {
    return <p>No activities yet. Run the seed to create the defaults.</p>;
  }

  return (
    <ul>
      {activities.map((activity) => (
        <li key={activity.id}>
          {activity.icon} {activity.name} ({describeGains(activity)})
        </li>
      ))}
    </ul>
  );
}

function describeGains({ primary, secondary }: Activity): string {
  const gains = [primary, secondary].filter((gain) => gain !== null);
  return gains.length > 0 ? gains.map(describeGain).join(", ") : "Neutral";
}

function describeGain({ stat, points }: StatGain): string {
  return `${STAT_NAMES[stat]} +${points}`;
}
