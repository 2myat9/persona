export const STATS = [
  "knowledge",
  "guts",
  "proficiency",
  "kindness",
  "charm",
] as const;

export type Stat = (typeof STATS)[number];

export const STAT_NAMES: Record<Stat, string> = {
  knowledge: "Knowledge",
  guts: "Guts",
  proficiency: "Proficiency",
  kindness: "Kindness",
  charm: "Charm",
};
