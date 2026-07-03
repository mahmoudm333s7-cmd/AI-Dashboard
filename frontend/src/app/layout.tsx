import React from "react";
import { LanguageProvider } from "@/lib/LanguageContext";
import "@/styles/globals.css";
import "@/styles/design.css";

export const metadata = {
  title: "AI Dashboard",
  description: "Premium SaaS AI Dashboard – إدارة المحتوى والذكاء الاصطناعي",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" dir="ltr" className="h-full">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body className="min-h-screen bg-zinc-950 text-zinc-100 font-sans">
        <LanguageProvider>{children}</LanguageProvider>
      </body>
    </html>
  );
}
