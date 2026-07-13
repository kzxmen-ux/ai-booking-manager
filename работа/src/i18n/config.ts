export const supportedLocales = ["ru", "kk"] as const;

export type Locale = (typeof supportedLocales)[number];

export const defaultLocale: Locale = "ru";
