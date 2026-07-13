import type { Metadata } from "next";

import { PageShell } from "@/components/layout/page-shell";
import { LocaleProvider } from "@/i18n/locale-provider";

import "./globals.css";

export const metadata: Metadata = {
  title: "AI Booking Manager",
  description: "Kazakhstan-first AI Booking Manager MVP.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body>
        <LocaleProvider>
          <PageShell>{children}</PageShell>
        </LocaleProvider>
      </body>
    </html>
  );
}
