import type { CSSProperties } from "react";
import type { Stat } from "@/domain/stats";

/** Each stat's accent colour. Every screen takes its stat colours from here. */
export const STAT_COLOURS: Record<Stat, string> = {
  knowledge: "#3da5ff",
  guts: "#ff8a1f",
  proficiency: "#ffd60a",
  kindness: "#3ddc84",
  charm: "#ff5fb0",
};

/** The muted colour of a neutral activity, which raises no stat. */
const NEUTRAL_COLOUR = "#8f8a85";

/**
 * Sets the accent colour for an element and everything inside it, to be used
 * as `var(--accent)`: a stat's colour, or the neutral colour for no stat.
 */
export function accentStyle(stat: Stat | null): CSSProperties {
  return { "--accent": stat ? STAT_COLOURS[stat] : NEUTRAL_COLOUR } as CSSProperties;
}
