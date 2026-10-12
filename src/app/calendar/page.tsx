import Link from "next/link";
import { Suspense, type CSSProperties } from "react";
import type { DaySlots, LogEntry } from "@/application";
import { SLOT_NAMES } from "@/domain/slots";
import { STAT_NAMES, STATS } from "@/domain/stats";
import { isMonth, type Day } from "@/rules/time";
import { getApplication } from "@/server/application";
import { formatDay, formatMonth } from "../format";
import { calendarHref, dayHref } from "../hrefs";
import { RansomHeading } from "../ransom-heading";
import { ScreenShell } from "../screen-shell";
import { accentStyle } from "../stat-colours";

// Weeks run Sunday to Saturday.
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  return (
    <ScreenShell active="calendar">
      <RansomHeading as="h1" text="Calendar" className="origin-left -rotate-3 text-8xl" />

      <Suspense fallback={<p className="mt-12">Loading calendar…</p>}>
        <Calendar searchParams={searchParams} />
      </Suspense>
    </ScreenShell>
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

  // Today takes the keyboard's selection, or the 1st of a month without it.
  const startDay = days.some(({ day }) => day === today) ? today : days[0].day;

  return (
    <>
      <header className="mt-12 flex flex-wrap items-center gap-4">
        <Link href={calendarHref(previousMonth)} className="action">
          Previous<span className="sr-only">: {formatMonth(previousMonth)}</span>
        </Link>
        <RansomHeading as="h2" text={formatMonth(month)} className="mx-2 text-4xl" />
        <Link href={calendarHref(nextMonth)} className="action">
          Next<span className="sr-only">: {formatMonth(nextMonth)}</span>
        </Link>
        <Link href="/calendar" className="action">
          This month
        </Link>
      </header>

      {/*
        One grid, so that the weekday names share the days' columns. The
        columns narrow with the screen rather than run off it, up to the width
        that makes a day 8rem across.
      */}
      <ol className="mt-6 grid max-w-236 grid-cols-7 gap-2">
        {WEEKDAYS.map((weekday) => (
          <li key={weekday} className="text-center font-display uppercase" aria-hidden>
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
            start={day === startDay}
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
  start,
}: DaySlots & { column?: number; today: boolean; future: boolean; start: boolean }) {
  return (
    <li style={{ gridColumnStart: column }}>
      <Link
        href={dayHref(day)}
        aria-current={today ? "date" : undefined}
        data-nav-start={start || undefined}
        aria-label={`${formatDay(day, "weekday")} ${formatDay(day, "date")}${
          today ? " (today)" : ""
        }: ${slots
          .map(({ slot, entry }) => `${SLOT_NAMES[slot]} ${describeMarker(entry)}`)
          .join(", ")}`}
        className={`block h-full min-h-24 -skew-x-6 border-4 px-2 py-1 hover:-translate-y-1 hover:shadow-[6px_6px_0_var(--color-paper)] focus:-translate-y-1 focus:border-paper focus:bg-crimson focus:text-paper focus:opacity-100 focus:shadow-[6px_6px_0_var(--color-paper)] focus:outline-none ${
          today
            ? "border-ink bg-paper text-ink shadow-[6px_6px_0_var(--color-ink)]"
            : "border-paper bg-ink text-paper"
        } ${future ? "opacity-50" : ""}`}
      >
        <span className="block font-display text-3xl">{Number(day.slice(8))}</span>
        <span className="mt-1 flex flex-wrap gap-1 xl:gap-2">
          {slots.map(({ slot, entry }) => (
            <Marker
              key={slot}
              accent={markerAccent(entry)}
              title={`${SLOT_NAMES[slot]}: ${describeMarker(entry)}`}
            />
          ))}
        </span>
      </Link>
    </li>
  );
}

function Legend() {
  return (
    <ul
      className="mt-8 flex w-fit flex-wrap items-center gap-x-6 gap-y-1 border-4 border-paper bg-ink px-5 py-2"
      aria-label="What the slot markers mean"
    >
      {STATS.map((stat) => (
        <li key={stat} className="flex items-center gap-2">
          <Marker accent={accentStyle(stat)} /> {STAT_NAMES[stat]}
        </li>
      ))}
      <li className="flex items-center gap-2">
        <Marker accent={accentStyle(null)} /> Neutral
      </li>
      <li className="flex items-center gap-2">
        <Marker /> Empty
      </li>
    </ul>
  );
}

/** A slot's marker: filled with an accent colour, or an outline with none. */
function Marker({ accent, title }: { accent?: CSSProperties; title?: string }) {
  return (
    <span
      title={title}
      style={accent}
      className={`inline-block size-5 -skew-x-12 border-2 ${
        accent ? "border-ink bg-(--accent)" : "border-dashed border-current opacity-50"
      }`}
    />
  );
}

/** A marker takes the colour of the stat its entry raised most: the primary one. */
function markerAccent(entry: LogEntry | null): CSSProperties | undefined {
  return entry ? accentStyle(entry.primary?.stat ?? null) : undefined;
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
