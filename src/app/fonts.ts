import {
  Abril_Fatface,
  Anton,
  Bangers,
  Barlow_Condensed,
  Special_Elite,
} from "next/font/google";

// Every font here is freely licensed (SIL Open Font License or Apache 2.0)
// and self-hosted by next/font at build time. None comes from the game.

const body = Barlow_Condensed({
  weight: ["500", "700"],
  subsets: ["latin"],
  variable: "--font-barlow-condensed",
});

// The four faces a ransom-note heading cuts its letters from.
const display = Anton({ weight: "400", subsets: ["latin"], variable: "--font-anton" });
const poster = Abril_Fatface({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-abril-fatface",
});
const comic = Bangers({ weight: "400", subsets: ["latin"], variable: "--font-bangers" });
const typewriter = Special_Elite({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-special-elite",
});

/** The class names that make every font's CSS variable available. */
export const FONT_VARIABLES = [body, display, poster, comic, typewriter]
  .map((font) => font.variable)
  .join(" ");
