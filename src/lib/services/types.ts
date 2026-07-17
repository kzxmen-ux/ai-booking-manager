export type ServiceLocale = "ru" | "kk";

export interface ServiceTranslationInput {
  description?: string | null;
  name: string;
}

export interface ServiceInput {
  durationMinutes: number;
  isActive: boolean;
  priceMinor: number;
  translations: Record<ServiceLocale, ServiceTranslationInput>;
}

export interface ServiceTranslation {
  description: string | null;
  locale: ServiceLocale;
  name: string;
}

export interface Service {
  createdAt: string;
  currency: "KZT";
  durationMinutes: number;
  id: string;
  isActive: boolean;
  organizationId: string;
  priceMinor: number;
  translations: ServiceTranslation[];
  updatedAt: string;
}
