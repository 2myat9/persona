import type { Stat } from "@/domain/stats";

/** Each stat's accent colour, as a background. */
export const STAT_BACKGROUNDS: Record<Stat, string> = {
  knowledge: "bg-blue-600",
  guts: "bg-red-600",
  proficiency: "bg-amber-500",
  kindness: "bg-green-600",
  charm: "bg-fuchsia-600",
};

/** The muted colour of a neutral activity, which raises no stat. */
export const NEUTRAL_BACKGROUND = "bg-gray-400";
