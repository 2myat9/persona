export const SLOTS = ["morning", "afternoon", "evening"] as const;

export type Slot = (typeof SLOTS)[number];

export function isSlot(value: unknown): value is Slot {
  return SLOTS.some((slot) => slot === value);
}

export const SLOT_NAMES: Record<Slot, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
};
