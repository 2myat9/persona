import Link from "next/link";
import { Suspense } from "react";
import type { ActivityGroup, DayView, LogEntry, StatGain } from "@/application";
import { SLOT_NAMES, type Slot } from "@/domain/slots";
import { STAT_NAMES } from "@/domain/stats";
import type { Day } from "@/rules/time";
import { getApplication } from "@/server/application";
import { clearSlot, logActivity } from "./actions";
import { readLogNotice, type LogNotice } from "./log-notice";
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
  const [today, params] = await Promise.all([application.getDay(), searchParams]);
  const picked = today.slots.find(({ slot }) => slot === params.slot);
  const notice = readLogNotice(params);
  // A notice for another day, such as one from before the day rolled over,
  // says nothing about the slots shown here.
  const logged =
    notice?.day === today.day
      ? today.slots.find(({ slot }) => slot === notice.slot)?.entry
      : null;

  return (
    <>
      <header className="mt-6">
        <p className="text-xl font-bold">{formatDay(today.day, "weekday")}</p>
        <p>{formatDay(today.day, "date")}</p>
      </header>

      {notice && logged && <LoggedNotice entry={logged} rankUps={notice.rankUps} />}

      <ol className="mt-4 flex gap-4">
        {today.slots.map(({ slot, entry }) => (
          <SlotCard
            key={slot}
            day={today.day}
            slot={slot}
            entry={entry}
            current={slot === today.currentSlot}
            picking={slot === picked?.slot}
          />
        ))}
      </ol>

      {picked && (
        <ActivityPicker
          day={today.day}
          slot={picked.slot}
          changing={picked.entry !== null}
          groups={await application.listPickerActivities()}
        />
      )}
    </>
  );
}

function LoggedNotice({
  entry,
  rankUps,
}: {
  entry: LogEntry;
  rankUps: LogNotice["rankUps"];
}) {
  return (
    <section role="status" className="mt-4 border p-4">
      <p>
        Logged {entry.activity.icon} {entry.activity.name}:{" "}
        {entry.primary ? describeGains(entry) : "no stat gains"}
      </p>
      {rankUps.map(({ stat, rank, rankName }, index) => (
        <p key={index} className="font-bold">
          Rank up! {STAT_NAMES[stat]} is now {rankName} (rank {rank})
        </p>
      ))}
      <Link href="/" className="underline">
        Dismiss
      </Link>
    </section>
  );
}

function SlotCard({
  day,
  slot,
  entry,
  current,
  picking,
}: DayView["slots"][number] & {
  day: Day;
  current: boolean;
  picking: boolean;
}) {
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
          {picking ? (
            <p>Pick another activity below</p>
          ) : (
            <Link href={`/?slot=${slot}`} className="underline">
              Change
            </Link>
          )}
          <form action={clearSlot}>
            <input type="hidden" name="day" value={day} />
            <input type="hidden" name="slot" value={slot} />
            <button type="submit" className="underline">
              Clear
            </button>
          </form>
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
  changing,
  groups,
}: {
  day: Day;
  slot: Slot;
  /** Whether the slot is already filled, so that picking replaces its entry. */
  changing: boolean;
  groups: ActivityGroup[];
}) {
  return (
    <section className="mt-6">
      <h2 className="text-xl font-bold">
        {changing ? "What did you do instead" : "What did you do"} in the{" "}
        {SLOT_NAMES[slot].toLowerCase()}?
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
