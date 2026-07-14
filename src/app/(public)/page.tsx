"use client";

import Link from "next/link";
import { CheckCircle2 } from "lucide-react";

import { buttonStyles } from "@/components/ui/button";
import { BookingPreview } from "@/features/landing/components/booking-preview";
import { useLocale } from "@/i18n/locale-provider";

export default function LandingPage() {
  const { translations } = useLocale();

  return (
    <section className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-12 lg:items-center lg:gap-10 lg:px-8 lg:py-16 xl:gap-14">
      <div className="max-w-2xl lg:col-span-5">
        <p className="text-sm font-medium text-[var(--color-primary-700)]">{translations.landing.category}</p>
        <h1 className="mt-4 text-4xl font-bold leading-12 text-[var(--text-primary)] sm:text-5xl sm:leading-14">
          {translations.landing.title}
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-7 text-[var(--text-secondary)]">
          {translations.landing.description}
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <Link className={buttonStyles({ size: "lg" })} href="/sign-in">
            {translations.landing.primaryAction}
          </Link>
          <a className={buttonStyles({ size: "lg", variant: "outline" })} href="#preview">
            {translations.landing.secondaryAction}
          </a>
        </div>
        <ul className="mt-8 grid gap-3 text-sm text-[var(--text-secondary)] sm:grid-cols-3">
          {translations.landing.valuePoints.map((point) => (
            <li className="flex items-start gap-2" key={point}>
              <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-[var(--color-primary-700)]" />
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="min-w-0 lg:col-span-7" id="preview">
        <BookingPreview preview={translations.landing.preview} />
      </div>
    </section>
  );
}
