import type { Metadata, Viewport } from "next";
import { preload } from "react-dom";

import { LanguageProvider } from "@/components/Language";
import { OfflineProvider } from "@/components/OfflineStatus";
import { ExperienceShell } from "@/components/ExperienceShell";
import "lenis/dist/lenis.css";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Midnight Arcana — A Moment with the Cards",
    template: "%s · Midnight Arcana",
  },
  description:
    "Find a different perspective with three-card, five-card, Celtic Cross and annual tarot spreads. Discover all 78 cards, upright and reversed meanings, and the threads connecting them. Available offline.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Midnight Arcana",
    statusBarStyle: "black-translucent",
  },
  icons: { icon: "/icon.svg", apple: { url: "/icons/apple-touch-icon.png", sizes: "180x180" } },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#10100f",
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  for (const font of ["cormorant-garamond-latin", "manrope-latin"]) {
    preload(`/fonts/${font}.woff2`, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }
  return (
    <html lang="en">
      <body className="relative isolate min-h-dvh">
        <LanguageProvider>
          <OfflineProvider><ExperienceShell>{children}</ExperienceShell></OfflineProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
