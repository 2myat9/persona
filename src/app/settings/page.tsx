import Link from "next/link";
import { Suspense } from "react";
import type { Activity, ActivityGroup } from "@/application";
import { STAT_NAMES } from "@/domain/stats";
import { getApplication } from "@/server/application";
import { describeGains } from "../format";
import { RansomHeading } from "../ransom-heading";
import { ScreenShell } from "../screen-shell";
import { accentStyle } from "../stat-colours";
import { archiveActivity, restoreActivity } from "./actions";
import { ActivityForm } from "./activity-form";

// An action that shows an icon rather than words, to keep a row compact.
const ICON_ACTION = "action px-1.5 py-1";

const ICON_DRAWING = "block size-5 fill-none stroke-current stroke-2";

export default function SettingsPage({ searchParams }: PageProps<"/settings">) {
  return (
    <ScreenShell active="settings">
      <RansomHeading as="h1" text="Settings" className="origin-left -rotate-3 text-8xl" />

      <Suspense fallback={<p className="mt-12">Loading settings…</p>}>
        <Settings searchParams={searchParams} />
      </Suspense>
    </ScreenShell>
  );
}

async function Settings({
  searchParams,
}: Pick<PageProps<"/settings">, "searchParams">) {
  const application = await getApplication();
  const [activities, groups, { add, edit }] = await Promise.all([
    application.listActivities(),
    application.listPickerActivities(),
    searchParams,
  ]);
  const archived = activities.filter((activity) => activity.archived);
  const editing = activities.find((activity) => String(activity.id) === edit);
  const adding = !editing && add !== undefined;

  return (
    <>
      {(editing || adding) && (
        <section data-nav-panel className="mt-12 border-4 border-paper bg-ink px-8 py-6">
          <RansomHeading
            as="h2"
            text={editing ? `Edit ${editing.name}` : "Add an activity"}
            className="text-4xl"
          />
          {/* Keyed so that going from one activity to another starts a fresh form. */}
          <ActivityForm key={editing?.id ?? "new"} activity={editing ?? null} />
        </section>
      )}

      <section className="mt-12">
        <div className="flex flex-wrap items-center gap-6">
          <RansomHeading as="h2" text="Activities" className="text-5xl" />
          {!adding && (
            <Link href="/settings?add" data-nav-start className="action">
              Add an activity
            </Link>
          )}
        </div>

        {groups.length === 0 && (
          <p className="mt-4">No activities in the picker. Add one to start logging.</p>
        )}

        <div className="mt-6 grid grid-cols-[repeat(auto-fit,minmax(22rem,1fr))] gap-x-10 gap-y-8">
          {groups.map((group) => (
            <ActivityGroupList
              key={group.stat ?? "neutral"}
              {...group}
              editingId={editing?.id}
            />
          ))}
        </div>
      </section>

      <section className="mt-14">
        <RansomHeading as="h2" text="Archived" className="text-5xl" />
        <p className="mt-3 italic">
          Archived activities are left out of the picker. The days they were logged on
          still show them.
        </p>

        {archived.length === 0 ? (
          <p className="mt-4 w-fit -skew-x-6 border-4 border-paper bg-ink px-6 py-3">
            Nothing archived.
          </p>
        ) : (
          <ul className="mt-4 flex max-w-3xl flex-col gap-1 bg-ink/60 px-4 py-3">
            {archived.map((activity) => (
              <ActivityRow key={activity.id} activity={activity}>
                <ActivityButton action={restoreActivity} activity={activity} label="Restore" />
              </ActivityRow>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function ActivityGroupList({
  stat,
  activities,
  editingId,
}: ActivityGroup & { editingId: number | undefined }) {
  return (
    <section style={accentStyle(stat)} className="bg-ink px-5 py-4">
      <RansomHeading
        as="h3"
        text={stat ? STAT_NAMES[stat] : "Neutral"}
        className="border-b-8 border-(--accent) pb-2 text-2xl"
      />
      <ul className="mt-2 flex flex-col gap-1">
        {activities.map((activity) => (
          <ActivityRow key={activity.id} activity={activity}>
            {activity.id === editingId ? (
              <span className="italic">Editing above</span>
            ) : (
              <Link
                href={`/settings?edit=${activity.id}`}
                aria-label={`Edit ${activity.name}`}
                title="Edit"
                className={ICON_ACTION}
              >
                <EditIcon />
              </Link>
            )}
            <ActivityButton
              action={archiveActivity}
              activity={activity}
              label="Archive"
              icon={<ArchiveIcon />}
            />
          </ActivityRow>
        ))}
      </ul>
    </section>
  );
}

/** One activity with what it awards, and the things that can be done to it. */
function ActivityRow({
  activity,
  children,
}: {
  activity: Activity;
  children: React.ReactNode;
}) {
  return (
    <li
      style={accentStyle(activity.primary?.stat ?? null)}
      className="flex items-center gap-3 border-l-8 border-(--accent) px-3 py-1"
    >
      <span>{activity.icon}</span>
      <span className="min-w-0">
        <span className="font-bold">{activity.name}</span>{" "}
        <span className="text-base">({describeGains(activity)})</span>
      </span>
      <span className="ml-auto flex shrink-0 items-center gap-2 pl-3 text-base">
        {children}
      </span>
    </li>
  );
}

/** A one-click button that archives or restores an activity. */
function ActivityButton({
  action,
  activity,
  label,
  icon,
}: {
  action: (formData: FormData) => Promise<void>;
  activity: Activity;
  label: string;
  /** Shown in place of the label, which is then the button's tooltip. */
  icon?: React.ReactNode;
}) {
  return (
    <form action={action} className="flex">
      <input type="hidden" name="activityId" value={activity.id} />
      <button
        type="submit"
        aria-label={`${label} ${activity.name}`}
        title={icon ? label : undefined}
        className={icon ? ICON_ACTION : "action"}
      >
        {icon ?? label}
      </button>
    </form>
  );
}

/** A pencil. */
function EditIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={ICON_DRAWING}>
      <path d="M4 20l1-5L16 4l4 4L9 19zM13.5 6.5l4 4" strokeLinejoin="round" />
    </svg>
  );
}

/** A storage box. */
function ArchiveIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={ICON_DRAWING}>
      <path d="M3 4h18v5H3zM5 9v11h14V9M10 13h4" strokeLinejoin="round" />
    </svg>
  );
}
