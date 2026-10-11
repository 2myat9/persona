import Link from "next/link";
import type {
  ActivityGroup,
  Application,
  DayView,
  LogEntry,
  StatGain,
} from "@/application";
import { SLOT_NAMES, type Slot } from "@/domain/slots";
import { STAT_NAMES } from "@/domain/stats";
import type { Day } from "@/rules/time";
import { clearSlot, logActivity } from "./actions";
import { formatDay } from "./format";
import { screenHref, type Screen } from "./hrefs";
import { readLogNotice, type LogNotice } from "./log-notice";

type SearchParams = Awaited<PageProps<"/">["searchParams"]>;

/**
 * The Today layout: a day's header and its three slot cards, with the
 * activity picker for the slot being logged. A future day is view-only.
 */
export async function DayScreen({
  application,
  view,
  screen,
  searchParams,
}: {
  application: Application;
  view: DayView;
  screen: Screen;
  searchParams: SearchParams;
}) {
  const href = screenHref(screen, view.day);
  const picked = view.writable
    ? view.slots.find(({ slot }) => slot === searchParams.slot)
    : undefined;
  const notice = readLogNotice(searchParams);
  // A notice for another day, such as one from before the day rolled over,
  // says nothing about the slots shown here.
  const logged =
    notice?.day === view.day
      ? view.slots.find(({ slot }) => slot === notice.slot)?.entry
      : null;

  return (
    <>
      <header className="mt-6">
        <p className="text-xl font-bold">{formatDay(view.day, "weekday")}</p>
        <p>{formatDay(view.day, "date")}</p>
        {!view.writable && (
          <p className="text-gray-500 italic">
            This day is in the future, so it is view-only.
          </p>
        )}
      </header>

      {notice && logged && (
        <LoggedNotice entry={logged} rankUps={notice.rankUps} href={href} />
      )}

      <ol className="mt-4 flex gap-4">
        {view.slots.map(({ slot, entry }) => (
          <SlotCard
            key={slot}
            day={view.day}
            screen={screen}
            slot={slot}
            entry={entry}
            current={slot === view.currentSlot}
            writable={view.writable}
            picking={slot === picked?.slot}
          />
        ))}
      </ol>

      {picked && (
        <ActivityPicker
          day={view.day}
          screen={screen}
          slot={picked.slot}
          changing={picked.entry !== null}
          groups={await application.listPickerActivities()}
        />
      )}
    </>
  );
}

/** The hidden fields that tell a server action which slot to write to. */
function SlotFields({ day, screen, slot }: { day: Day; screen: Screen; slot: Slot }) {
  return (
    <>
      <input type="hidden" name="day" value={day} />
      <input type="hidden" name="slot" value={slot} />
      <input type="hidden" name="screen" value={screen} />
    </>
  );
}

function LoggedNotice({
  entry,
  rankUps,
  href,
}: {
  entry: LogEntry;
  rankUps: LogNotice["rankUps"];
  /** The screen showing the notice, without the notice. */
  href: string;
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
      <Link href={href} className="underline">
        Dismiss
      </Link>
    </section>
  );
}

function SlotCard({
  day,
  screen,
  slot,
  entry,
  current,
  writable,
  picking,
}: DayView["slots"][number] & {
  day: Day;
  screen: Screen;
  current: boolean;
  /** Whether the slot can be logged, changed or cleared. */
  writable: boolean;
  picking: boolean;
}) {
  const pickHref = `${screenHref(screen, day)}?slot=${slot}`;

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
          {writable && (
            <>
              {picking ? (
                <p>Pick another activity below</p>
              ) : (
                <Link href={pickHref} className="underline">
                  Change
                </Link>
              )}
              <form action={clearSlot}>
                <SlotFields day={day} screen={screen} slot={slot} />
                <button type="submit" className="underline">
                  Clear
                </button>
              </form>
            </>
          )}
        </>
      ) : (
        <>
          <p className="text-gray-500 italic">Empty</p>
          {writable &&
            (picking ? (
              <p>Pick an activity below</p>
            ) : (
              <Link href={pickHref} className="underline">
                Log an activity
              </Link>
            ))}
        </>
      )}
    </li>
  );
}

function ActivityPicker({
  day,
  screen,
  slot,
  changing,
  groups,
}: {
  day: Day;
  screen: Screen;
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
      <Link href={screenHref(screen, day)} className="underline">
        Cancel
      </Link>

      {groups.length === 0 && (
        <p>No activities yet. Run the seed to create the defaults.</p>
      )}

      <form action={logActivity}>
        <SlotFields day={day} screen={screen} slot={slot} />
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
