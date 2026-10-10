import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Persona",
  description: "A Persona 5-style life dashboard.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
