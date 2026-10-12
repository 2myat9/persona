/**
 * The icons an activity can be given. The owner picks one of these rather
 * than typing one in.
 */
export const ACTIVITY_ICONS = [
  "📚",
  "📖",
  "🎓",
  "🧠",
  "✍️",
  "🔬",
  "🏋️",
  "🏃",
  "🔥",
  "💪",
  "🧗",
  "🧘",
  "🛠️",
  "🎯",
  "🍳",
  "💻",
  "🎸",
  "🎨",
  "🏠",
  "🤝",
  "📞",
  "❤️",
  "🎁",
  "🌱",
  "🥂",
  "💈",
  "🎤",
  "👔",
  "💃",
  "🎭",
  "💼",
  "🛋️",
  "🧺",
  "🚌",
  "😴",
  "🎮",
] as const;

export type ActivityIcon = (typeof ACTIVITY_ICONS)[number];

export function isActivityIcon(value: unknown): value is ActivityIcon {
  return ACTIVITY_ICONS.some((icon) => icon === value);
}
