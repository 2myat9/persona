// The single place for values the owner is expected to retune.

export const DEFAULT_PRIMARY_POINTS = 3;
export const DEFAULT_SECONDARY_POINTS = 1;

/** The most points an activity can award to one stat. */
export const MAX_ACTIVITY_POINTS = 99;

/** The one time zone every day and slot is worked out in. */
export const TIME_ZONE = "Asia/Bangkok";

/**
 * The hour each slot starts, on a 24-hour clock. Evening runs past midnight
 * until Morning starts again, and those small hours count as the previous day.
 */
export const SLOT_START_HOURS = { morning: 5, afternoon: 12, evening: 18 };

/**
 * The cumulative points at which a stat reaches each rank, from rank 1 up.
 * The last entry is the top rank.
 */
export const RANK_THRESHOLDS = [0, 30, 90, 200, 360];
