import Link from "next/link";
import { Suspense } from "react";
import type { ActivityGroup, DayView, LogEntry, StatGain } from "@/application";
import { logout } from "@/auth/actions";
import { SLOT_NAMES, type Slot } from "@/domain/slots";
import { STAT_NAMES } from "@/domain/stats";
import type { Day } from "@/rules/time";
import { getApplication } from "@/server/application";
import { logActivity } from "./actions";

export default function TodayPage({ searchParams }: PageProps<"/">) {
  return (
    <main className="p-8">
      <h1 className="text-2xl font-bold">Persona</h1>
      <form action={logout}>
        <button type="submit" className="underline">
          Log out
        </button>
      </form>

      <Suspense fallback={<p>Loading today…</p>}>
        <Today searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Today({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const application = await getApplication();
  const [today, { slot: selected }] = await Promise.all([
    application.getDay(),
    searchParams,
  ]);
  // The picker opens only on an empty slot; changing a filled one comes later.
  const pickingFor = today.slots.find(
    ({ slot, entry }) => slot === selected && entry === null,
  )?.slot;

  return (
    <>
      <header className="mt-6">
        <p className="text-xl font-bold">{formatDay(today.day, "weekday")}</p>
        <p>{formatDay(today.day, "date")}</p>
      </header>

      <ol className="mt-4 flex gap-4">
        {today.slots.map(({ slot, entry }) => (
          <SlotCard
            key={slot}
            slot={slot}
            entry={entry}
            current={slot === today.currentSlot}
            picking={slot === pickingFor}
          />
        ))}
      </ol>

      {pickingFor && (
        <ActivityPicker
          day={today.day}
          slot={pickingFor}
          groups={await application.listPickerActivities()}
        />
      )}
    </>
  );
}

function SlotCard({
  slot,
  entry,
  current,
  picking,
}: DayView["slots"][number] & { current: boolean; picking: boolean }) {
  return (
    <li
      aria-current={current ? "time" : undefined}
      className={`w-56 p-4 ${current ? "border-4 border-black" : "border"}`}
    >
      <h2 className="font-bold">
        {SLOT_NAMES[slot]}
        {current && " (now)"}
      </h2>
      {entry ? (
        <>
          <p>
            {entry.activity.icon} {entry.activity.name}
          </p>
          <p>{describeGains(entry)}</p>
        </>
      ) : (
        <>
          <p className="text-gray-500 italic">Empty</p>
          {picking ? (
            <p>Pick an activity below</p>
          ) : (
            <Link href={`/?slot=${slot}`} className="underline">
              Log an activity
            </Link>
          )}
        </>
      )}
    </li>
  );
}

function ActivityPicker({
  day,
  slot,
  groups,
}: {
  day: Day;
  slot: Slot;
  groups: ActivityGroup[];
}) {
  return (
    <section className="mt-6">
      <h2 className="text-xl font-bold">
        What did you do in the {SLOT_NAMES[slot].toLowerCase()}?
      </h2>
      <Link href="/" className="underline">
        Cancel
      </Link>

      {groups.length === 0 && (
        <p>No activities yet. Run the seed to create the defaults.</p>
      )}

      <form action={logActivity}>
        <input type="hidden" name="day" value={day} />
        <input type="hidden" name="slot" value={slot} />
        {groups.map(({ stat, activities }) => (
          <section key={stat ?? "neutral"} className="mt-4">
            <h3 className="font-bold">{stat ? STAT_NAMES[stat] : "Neutral"}</h3>
            <ul>
              {activities.map((activity) => (
                <li key={activity.id}>
                  <button
                    type="submit"
                    name="activityId"
                    value={activity.id}
                    className="underline"
                  >
                    {activity.icon} {activity.name} ({describeGains(activity)})
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </form>
    </section>
  );
}

function describeGains({
  primary,
  secondary,
}: Pick<LogEntry, "primary" | "secondary">): string {
  const gains = [primary, secondary].filter((gain) => gain !== null);
  return gains.length > 0 ? gains.map(describeGain).join(", ") : "Neutral";
}

function describeGain({ stat, points }: StatGain): string {
  return `${STAT_NAMES[stat]} +${points}`;
}

function formatDay(day: Day, part: "weekday" | "date"): string {
  // A day has no time zone of its own, so it is formatted as UTC midnight.
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    ...(part === "weekday"
      ? { weekday: "long" }
      : { day: "numeric", month: "long", year: "numeric" }),
  }).format(new Date(`${day}T00:00:00Z`));
}
