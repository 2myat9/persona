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

export function isStat(value: unknown): value is Stat {
  return STATS.some((stat) => stat === value);
}

/** Each stat's rank names, from rank 1 up. */
export const RANK_NAMES: Record<Stat, readonly string[]> = {
  knowledge: ["Oblivious", "Learned", "Scholarly", "Encyclopedic", "Erudite"],
  guts: ["Milquetoast", "Bold", "Staunch", "Dauntless", "Lionhearted"],
  proficiency: ["Bumbling", "Decent", "Skilled", "Masterful", "Transcendent"],
  kindness: ["Inoffensive", "Considerate", "Empathetic", "Selfless", "Angelic"],
  charm: ["Existent", "Head-turning", "Suave", "Charismatic", "Debonair"],
};
