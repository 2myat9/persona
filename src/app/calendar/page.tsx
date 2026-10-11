import Link from "next/link";
import { Suspense } from "react";
import type { DaySlots, LogEntry } from "@/application";
import { SLOT_NAMES } from "@/domain/slots";
import { STAT_NAMES, STATS } from "@/domain/stats";
import { isMonth, type Day } from "@/rules/time";
import { getApplication } from "@/server/application";
import { formatDay, formatMonth } from "../format";
import { calendarHref, dayHref } from "../hrefs";
import { SiteNav } from "../site-nav";
import { NEUTRAL_BACKGROUND, STAT_BACKGROUNDS } from "../stat-colours";

// Weeks run Sunday to Saturday.
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const MARKER = "inline-block h-3 w-3";
const EMPTY_MARKER = "border border-dashed border-gray-400";

export default function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  return (
    <main className="p-8">
      <SiteNav />

      <Suspense fallback={<p>Loading calendar…</p>}>
        <Calendar searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Calendar({
  searchParams,
}: Pick<PageProps<"/calendar">, "searchParams">) {
  const application = await getApplication();
  const { month: requested } = await searchParams;
  // Anything that is not a month shows the month today is in.
  const { month, previousMonth, nextMonth, today, days } =
    await application.getMonth(
      typeof requested === "string" && isMonth(requested) ? requested : undefined,
    );

  return (
    <>
      <header className="mt-6 flex items-baseline gap-4">
        <Link href={calendarHref(previousMonth)} className="underline">
          Previous<span className="sr-only">: {formatMonth(previousMonth)}</span>
        </Link>
        <h2 className="text-xl font-bold">{formatMonth(month)}</h2>
        <Link href={calendarHref(nextMonth)} className="underline">
          Next<span className="sr-only">: {formatMonth(nextMonth)}</span>
        </Link>
        <Link href="/calendar" className="underline">
          This month
        </Link>
      </header>

      {/* One grid, so that the weekday names share the days' columns. */}
      <ol className="mt-4 grid w-fit grid-cols-7 gap-1">
        {WEEKDAYS.map((weekday) => (
          <li key={weekday} className="text-center font-bold" aria-hidden>
            {weekday}
          </li>
        ))}
        {days.map(({ day, slots }, index) => (
          <DayCell
            key={day}
            day={day}
            slots={slots}
            // The first day sits under its weekday, and the rest follow it.
            column={index === 0 ? weekdayOf(day) + 1 : undefined}
            today={day === today}
            future={day > today}
          />
        ))}
      </ol>

      <Legend />
    </>
  );
}

function DayCell({
  day,
  slots,
  column,
  today,
  future,
}: DaySlots & { column?: number; today: boolean; future: boolean }) {
  return (
    <li style={{ gridColumnStart: column }}>
      <Link
        href={dayHref(day)}
        aria-current={today ? "date" : undefined}
        aria-label={`${formatDay(day, "weekday")} ${formatDay(day, "date")}${
          today ? " (today)" : ""
        }: ${slots
          .map(({ slot, entry }) => `${SLOT_NAMES[slot]} ${describeMarker(entry)}`)
          .join(", ")}`}
        className={`block h-16 w-20 p-1 ${
          today ? "border-4 border-black font-bold" : "border"
        } ${future ? "text-gray-400" : ""}`}
      >
        <span className="block">{Number(day.slice(8))}</span>
        <span className="flex gap-1">
          {slots.map(({ slot, entry }) => (
            <span
              key={slot}
              title={`${SLOT_NAMES[slot]}: ${describeMarker(entry)}`}
              className={`${MARKER} ${markerColour(entry)}`}
            />
          ))}
        </span>
      </Link>
    </li>
  );
}

function Legend() {
  return (
    <ul className="mt-4 flex gap-4" aria-label="What the slot markers mean">
      {STATS.map((stat) => (
        <li key={stat}>
          <span className={`${MARKER} ${STAT_BACKGROUNDS[stat]}`} /> {STAT_NAMES[stat]}
        </li>
      ))}
      <li>
        <span className={`${MARKER} ${NEUTRAL_BACKGROUND}`} /> Neutral
      </li>
      <li>
        <span className={`${MARKER} ${EMPTY_MARKER}`} /> Empty
      </li>
    </ul>
  );
}

/** A marker takes the colour of the stat its entry raised most: the primary one. */
function markerColour(entry: LogEntry | null): string {
  if (!entry) return EMPTY_MARKER;
  return entry.primary ? STAT_BACKGROUNDS[entry.primary.stat] : NEUTRAL_BACKGROUND;
}

function describeMarker(entry: LogEntry | null): string {
  if (!entry) return "empty";
  const kind = entry.primary ? STAT_NAMES[entry.primary.stat] : "Neutral";
  return `${entry.activity.name} (${kind})`;
}

/** The day of the week, counted from Sunday as 0. */
function weekdayOf(day: Day): number {
  return new Date(`${day}T00:00:00Z`).getUTCDay();
}
