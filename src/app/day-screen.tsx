import Link from "next/link";
import type { ActivityGroup, Application, DayView } from "@/application";
import { SLOT_NAMES, type Slot } from "@/domain/slots";
import { STAT_NAMES } from "@/domain/stats";
import type { Day } from "@/rules/time";
import { clearSlot, logActivity } from "./actions";
import { describeGain, describeGains, formatDay, gainsOf } from "./format";
import { screenHref, type Screen } from "./hrefs";
import { ForgetLogNotice, RankUpSplash, StatNotes } from "./log-feedback";
import { readLogNotice } from "./log-notice";
import { RansomHeading } from "./ransom-heading";
import { Starburst } from "./starburst";
import { accentStyle } from "./stat-colours";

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
  // says nothing about the slots shown here. Nor does one for an empty slot.
  const loggedEntry =
    notice?.day === view.day
      ? view.slots.find(({ slot }) => slot === notice.slot)?.entry
      : null;
  const logged = notice && loggedEntry ? notice : null;
  // The slot the keyboard starts on: the current one, or a past day's first.
  const startSlot = view.currentSlot ?? view.slots[0].slot;

  return (
    <>
      <header className="origin-left -rotate-3">
        <RansomHeading as="h1" text={formatDay(view.day, "weekday")} className="text-8xl" />
        <p className="mt-3 ml-10 inline-block -skew-x-12 border-4 border-paper bg-ink px-5 font-display text-5xl uppercase">
          {formatDay(view.day, "date")}
        </p>
        {!view.writable && (
          <p className="mt-3 ml-10 italic">
            This day is in the future, so it is view-only.
          </p>
        )}
      </header>

      {/* The notes and the splash are for the eye. This says the same aloud. */}
      {loggedEntry && (
        <p role="status" className="sr-only">
          Logged {loggedEntry.activity.name}: {describeGains(loggedEntry)}
        </p>
      )}
      {logged && <ForgetLogNotice href={href} />}
      {logged && logged.rankUps.length > 0 && <RankUpSplash rankUps={logged.rankUps} />}

      <ol className="mt-12 flex flex-wrap items-stretch gap-x-8 gap-y-12">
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
            start={slot === startSlot}
            justLogged={slot === logged?.slot}
          />
        ))}
      </ol>

      {picked && (
        <ActivityPicker
          day={view.day}
          screen={screen}
          slot={picked.slot}
          loggedActivityId={picked.entry?.activity.id ?? null}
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

function SlotCard({
  day,
  screen,
  slot,
  entry,
  current,
  writable,
  picking,
  start,
  justLogged,
}: DayView["slots"][number] & {
  day: Day;
  screen: Screen;
  current: boolean;
  /** Whether the slot can be logged, changed or cleared. */
  writable: boolean;
  picking: boolean;
  /** Whether the keyboard's selection starts on this slot. */
  start: boolean;
  /** Whether the entry was logged just now, so that its gains play their notes. */
  justLogged: boolean;
}) {
  const pickHref = `${screenHref(screen, day)}?slot=${slot}`;

  return (
    <li
      aria-current={current ? "time" : undefined}
      style={entry ? accentStyle(entry.primary?.stat ?? null) : undefined}
      className={`relative w-72 -skew-x-6 px-6 py-5 has-focus:-translate-y-2 has-focus:outline-8 has-focus:outline-paper ${
        entry
          ? "border-4 border-ink bg-(--accent) text-ink"
          : "border-4 border-dashed border-paper bg-ink/60 text-paper"
      } ${current ? "shadow-[12px_12px_0_var(--color-paper)]" : "shadow-[8px_8px_0_var(--color-ink)]"}`}
    >
      {/* Raised, so that the slot's name banner cannot cover it. */}
      {current && (
        <span className="absolute -top-9 -right-9 z-10 grid size-24 place-items-center">
          <Starburst className="absolute inset-0 text-paper" />
          <span className="relative -rotate-12 font-display text-2xl text-crimson uppercase">
            Now
          </span>
        </span>
      )}

      <div className="flex h-full skew-x-6 flex-col items-start gap-2">
        <RansomHeading as="h2" text={SLOT_NAMES[slot]} className="text-3xl" />

        {entry ? (
          <>
            <p className="mt-2 text-6xl leading-none">{entry.activity.icon}</p>
            <p className="font-display text-3xl leading-tight uppercase">
              {entry.activity.name}
            </p>
            {justLogged && entry.primary ? (
              <p className="flex flex-wrap gap-x-[0.25em] font-bold">
                {gainsOf(entry).map((gain, index, gains) => (
                  <span key={gain.stat} className="relative">
                    {describeGain(gain)}
                    {index < gains.length - 1 && ","}
                    <StatNotes {...gain} />
                  </span>
                ))}
              </p>
            ) : (
              <p className="font-bold">{describeGains(entry)}</p>
            )}
            {writable && (
              <div className="mt-auto flex flex-wrap items-center gap-3 pt-3">
                {picking ? (
                  <p className="italic">Pick another activity below</p>
                ) : (
                  <Link href={pickHref} data-nav-start={start || undefined} className="action">
                    Change
                  </Link>
                )}
                <form action={clearSlot}>
                  <SlotFields day={day} screen={screen} slot={slot} />
                  <button type="submit" className="action">
                    Clear
                  </button>
                </form>
              </div>
            )}
          </>
        ) : (
          <>
            <p className="mt-2 font-display text-5xl text-paper/60 uppercase">Empty</p>
            {writable && (
              <div className="mt-auto pt-3">
                {picking ? (
                  <p className="italic">Pick an activity below</p>
                ) : (
                  <Link href={pickHref} data-nav-start={start || undefined} className="action">
                    Log an activity
                  </Link>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </li>
  );
}

function ActivityPicker({
  day,
  screen,
  slot,
  loggedActivityId,
  groups,
}: {
  day: Day;
  screen: Screen;
  slot: Slot;
  /** The activity the slot already holds, which picking replaces, or null for an empty slot. */
  loggedActivityId: number | null;
  groups: ActivityGroup[];
}) {
  const activities = groups.flatMap((group) => group.activities);
  const startId = (
    activities.find((activity) => activity.id === loggedActivityId) ?? activities[0]
  )?.id;

  return (
    <section data-nav-panel className="mt-12 border-4 border-paper bg-ink px-8 py-6">
      <div className="flex flex-wrap items-center gap-6">
        <RansomHeading
          as="h2"
          text={`${loggedActivityId !== null ? "What did you do instead" : "What did you do"} in the ${SLOT_NAMES[
            slot
          ].toLowerCase()}?`}
          className="text-4xl"
        />
        <Link href={screenHref(screen, day)} data-nav-back="panel" className="action">
          Cancel
        </Link>
      </div>

      {groups.length === 0 && (
        <p className="mt-4">No activities yet. Run the seed to create the defaults.</p>
      )}

      <form action={logActivity} className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(16rem,1fr))] gap-x-8 gap-y-6">
        <SlotFields day={day} screen={screen} slot={slot} />
        {groups.map(({ stat, activities }) => (
          <section key={stat ?? "neutral"} style={accentStyle(stat)}>
            <RansomHeading
              as="h3"
              text={stat ? STAT_NAMES[stat] : "Neutral"}
              className="border-b-8 border-(--accent) pb-2 text-2xl"
            />
            <ul className="mt-2 flex flex-col gap-1">
              {activities.map((activity) => (
                <li key={activity.id}>
                  <button
                    type="submit"
                    name="activityId"
                    value={activity.id}
                    // The selection opens on what the slot holds, or else on
                    // the first activity.
                    data-nav-start={activity.id === startId || undefined}
                    className="flex w-full cursor-pointer items-baseline gap-2 border-l-8 border-(--accent) px-3 py-1 text-left hover:bg-(--accent) hover:text-ink focus:bg-(--accent) focus:text-ink focus:outline-none"
                  >
                    <span>{activity.icon}</span>{" "}
                    <span className="font-bold">{activity.name}</span>{" "}
                    <span className="ml-auto text-base whitespace-nowrap">({describeGains(activity)})</span>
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
