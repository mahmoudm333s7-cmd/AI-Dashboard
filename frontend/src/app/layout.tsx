import React from "react";

import DemoBanner from "@/components/DemoBanner";
import { LanguageProvider } from "@/lib/LanguageContext";

import "./globals.css";

export const metadata = {
  title: "NextTake",
  description: "YouTube analytics and creator insights grounded in your channel data.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" className="h-full">
      <body className="min-h-screen bg-zinc-950 text-zinc-100 font-sans">
        <LanguageProvider>
          <DemoBanner />
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
