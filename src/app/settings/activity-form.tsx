"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import type { Activity } from "@/application";
import {
  DEFAULT_PRIMARY_POINTS,
  DEFAULT_SECONDARY_POINTS,
  MAX_ACTIVITY_POINTS,
} from "@/config";
import { ACTIVITY_ICONS } from "@/domain/icons";
import { STAT_NAMES, STATS, type Stat } from "@/domain/stats";
import { accentStyle } from "../stat-colours";
import { saveActivity, type ActivityFormValues } from "./actions";

// A choice to click: a hidden radio button inside a label that shows it.
const CHOICE =
  "cursor-pointer border-2 border-paper has-checked:border-(--accent) has-checked:bg-(--accent) has-checked:text-ink has-focus-visible:outline-4 has-focus-visible:outline-crimson has-disabled:cursor-not-allowed has-disabled:opacity-40";

const LEGEND = "font-display text-2xl uppercase";

function initialValues(activity: Activity | null): ActivityFormValues {
  return {
    name: activity?.name ?? "",
    icon: activity?.icon ?? ACTIVITY_ICONS[0],
    primaryStat: activity?.primary?.stat ?? "",
    primaryPoints: String(activity?.primary?.points ?? DEFAULT_PRIMARY_POINTS),
    secondaryStat: activity?.secondary?.stat ?? "",
    secondaryPoints: String(activity?.secondary?.points ?? DEFAULT_SECONDARY_POINTS),
  };
}

/**
 * The form that adds an activity, or edits the one given. Everything but the
 * name is picked rather than typed, and only an edit asks for points.
 */
export function ActivityForm({ activity }: { activity: Activity | null }) {
  const [state, action, pending] = useActionState(saveActivity, undefined);

  return (
    <form action={action} className="mt-6 flex flex-col items-start gap-6">
      {activity && <input type="hidden" name="activityId" value={activity.id} />}

      {/*
        A rejected form comes back with what was submitted. The browser resets
        a form once its action is done, so the fields start afresh from those
        values rather than keep state the reset has left behind.
      */}
      <ActivityFields
        key={state?.attempt ?? 0}
        values={state?.values ?? initialValues(activity)}
        editing={activity !== null}
      />

      {state?.error && (
        <p role="alert" className="bg-crimson px-3 font-bold text-paper">
          {state.error}
        </p>
      )}

      <div className="flex items-center gap-4">
        <button type="submit" disabled={pending} className="action">
          {activity ? "Save changes" : "Add activity"}
        </button>
        <Link href="/settings" data-nav-back="panel" className="action">
          Cancel
        </Link>
      </div>
    </form>
  );
}

function ActivityFields({
  values,
  editing,
}: {
  values: ActivityFormValues;
  /** Whether an activity is being edited, which is when points are asked for. */
  editing: boolean;
}) {
  // The stats are tracked so that a choice can rule out others as it is made.
  const [primaryStat, setPrimaryStat] = useState(values.primaryStat);
  const [secondaryStat, setSecondaryStat] = useState(values.secondaryStat);
  const neutral = primaryStat === "";
  // A neutral activity awards nothing, and one stat cannot be awarded twice.
  const secondaryInEffect =
    neutral || secondaryStat === primaryStat ? "" : secondaryStat;

  return (
    <>
      <div className="flex flex-col items-start gap-1">
        <label htmlFor="activity-name" className={LEGEND}>
          Name
        </label>
        <input
          id="activity-name"
          name="name"
          type="text"
          defaultValue={values.name}
          maxLength={40}
          autoComplete="off"
          data-1p-ignore
          autoFocus
          required
          className="w-96 max-w-full border-4 border-paper bg-ink px-3 py-1 focus-visible:border-crimson focus-visible:outline-none"
        />
      </div>

      <fieldset>
        <legend className={LEGEND}>Icon</legend>
        <div className="mt-1 flex max-w-155 flex-wrap gap-1">
          {ACTIVITY_ICONS.map((icon) => (
            <label
              key={icon}
              style={accentStyle(null)}
              className={`grid size-12 place-items-center text-3xl ${CHOICE}`}
            >
              <input
                type="radio"
                name="icon"
                value={icon}
                defaultChecked={icon === values.icon}
                required
                className="sr-only"
              />
              {icon}
            </label>
          ))}
        </div>
      </fieldset>

      <StatChoice
        legend="Primary stat"
        name="primaryStat"
        noneLabel="None (neutral)"
        value={primaryStat}
        onChange={setPrimaryStat}
        points={
          editing && {
            name: "primaryPoints",
            // A disabled field is not submitted, so a rejected form can come
            // back without points.
            defaultValue: values.primaryPoints || String(DEFAULT_PRIMARY_POINTS),
            disabled: neutral,
          }
        }
      />

      <StatChoice
        legend="Secondary stat"
        name="secondaryStat"
        noneLabel="None"
        value={secondaryInEffect}
        onChange={setSecondaryStat}
        disabled={neutral}
        unavailable={primaryStat}
        points={
          editing && {
            name: "secondaryPoints",
            defaultValue: values.secondaryPoints || String(DEFAULT_SECONDARY_POINTS),
            disabled: secondaryInEffect === "",
          }
        }
      />

      {!editing && (
        <p className="italic">
          A new activity awards +{DEFAULT_PRIMARY_POINTS} to its primary stat and +
          {DEFAULT_SECONDARY_POINTS} to its secondary stat. Edit it afterwards to change
          the points.
        </p>
      )}
    </>
  );
}

/** A choice of one stat or none and, when editing, the points it awards. */
function StatChoice({
  legend,
  name,
  noneLabel,
  value,
  onChange,
  disabled = false,
  unavailable,
  points,
}: {
  legend: string;
  name: string;
  noneLabel: string;
  /** The stat picked, or empty for none. */
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  /** A stat that cannot be picked here, because the other choice holds it. */
  unavailable?: string;
  points: { name: string; defaultValue: string; disabled: boolean } | false;
}) {
  const choices: { value: Stat | ""; label: string }[] = [
    { value: "", label: noneLabel },
    ...STATS.map((stat) => ({ value: stat, label: STAT_NAMES[stat] })),
  ];

  return (
    <fieldset disabled={disabled}>
      <legend className={LEGEND}>{legend}</legend>
      <div className="mt-1 flex flex-wrap items-center gap-2">
        {choices.map((choice) => (
          <label
            key={choice.value}
            style={accentStyle(choice.value === "" ? null : choice.value)}
            className={`-skew-x-12 px-3 font-bold ${CHOICE}`}
          >
            <input
              type="radio"
              name={name}
              value={choice.value}
              checked={choice.value === value}
              onChange={() => onChange(choice.value)}
              disabled={choice.value !== "" && choice.value === unavailable}
              className="sr-only"
            />
            {choice.label}
          </label>
        ))}

        {points && (
          <label className="ml-4 flex items-center gap-2">
            Points
            <input
              type="number"
              name={points.name}
              defaultValue={points.defaultValue}
              min={1}
              max={MAX_ACTIVITY_POINTS}
              step={1}
              required
              disabled={points.disabled}
              className="w-20 border-4 border-paper bg-ink px-2 py-0.5 focus-visible:border-crimson focus-visible:outline-none disabled:opacity-40"
            />
          </label>
        )}
      </div>
    </fieldset>
  );
}
