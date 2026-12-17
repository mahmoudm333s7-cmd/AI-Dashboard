import React from "react";

import DemoBanner from "@/components/DemoBanner";
import { LanguageProvider } from "@/lib/LanguageContext";

import "./globals.css";

export const metadata = {
  title: "AI Dashboard",
  description: "AI content dashboard for YouTube creators – لوحة تحكم المحتوى بالذكاء الاصطناعي",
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
