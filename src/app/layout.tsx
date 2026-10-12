import type { Metadata } from "next";
import { Suspense } from "react";
import { FONT_VARIABLES } from "./fonts";
import { KeyboardNavigation } from "./keyboard-navigation";
import { RESTORE_MENU_SCRIPT } from "./menu-state";
import { ScreenWipe } from "./screen-wipe";
import { Sounds } from "./sounds";
import "./globals.css";

export const metadata: Metadata = {
  title: "Persona",
  description: "A Persona 5-style life dashboard.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The script marks this element before React hydrates it.
    <html lang="en" className={FONT_VARIABLES} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: RESTORE_MENU_SCRIPT }} />
      </head>
      <body>
        <div aria-hidden className="halftone fixed inset-0 -z-10" />
        {children}
        {/* Both read the path, which a day's screen only has at request time. */}
        <Suspense>
          <ScreenWipe />
          <KeyboardNavigation />
        </Suspense>
        <Sounds />
      </body>
    </html>
  );
}
