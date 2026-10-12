import type { Metadata } from "next";
import { FONT_VARIABLES } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: "Persona",
  description: "A Persona 5-style life dashboard.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={FONT_VARIABLES}>
      <body>
        <div aria-hidden className="halftone fixed inset-0 -z-10" />
        {children}
      </body>
    </html>
  );
}
