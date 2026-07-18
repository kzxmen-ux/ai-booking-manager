import type { Locale } from "@/i18n/config";

import type { Service, ServiceTranslation } from "./types";

export function getServiceTranslation(
  service: Service,
  locale: Locale,
): ServiceTranslation | undefined {
  return (
    service.translations.find((translation) => translation.locale === locale) ??
    service.translations.find((translation) => translation.locale === "ru") ??
    service.translations[0]
  );
}

export function formatKztPrice(priceMinor: number, locale: Locale) {
  return new Intl.NumberFormat(locale === "kk" ? "kk-KZ" : "ru-KZ", {
    currency: "KZT",
    maximumFractionDigits: 0,
    style: "currency",
  }).format(priceMinor);
}
