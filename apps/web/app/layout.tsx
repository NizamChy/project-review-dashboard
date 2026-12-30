import "@fontsource-variable/source-sans-3";
import "@fontsource/zilla-slab/600.css";
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Project Review",
  description: "Students hand in a project. A mentor reviews it and leaves a note.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
