import {
  normalizeOptionalText,
  normalizeRequiredText,
  validateUuid,
} from "@/lib/business-setup/validation";

import type { CreateConfirmedBookingInput } from "./types";

const PHONE_INPUT_PATTERN = /^[+\d\s()-]+$/;

export interface NormalizedCreateConfirmedBookingInput {
  customerComment: string | null;
  customerName: string;
  customerPhone: string;
  idempotencyKey: string;
  serviceId: string;
  staffMemberId: string;
  startAt: string;
}

export function normalizeRequiredKazakhstanPhone(value: unknown) {
  if (typeof value !== "string") return null;

  const trimmed = value.trim();
  if (!trimmed || !PHONE_INPUT_PATTERN.test(trimmed)) return null;

  let digits = trimmed.replace(/\D/g, "");
  if (digits.length === 10) digits = `7${digits}`;
  if (digits.length === 11 && digits.startsWith("8")) {
    digits = `7${digits.slice(1)}`;
  }

  return digits.length === 11 && digits.startsWith("7")
    ? `+${digits}`
    : null;
}

export function validateIsoInstant(value: unknown) {
  if (typeof value !== "string" || !value.trim()) return null;

  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString() : null;
}

export function validateCreateConfirmedBookingInput(
  input: CreateConfirmedBookingInput | unknown,
): NormalizedCreateConfirmedBookingInput | null {
  if (typeof input !== "object" || input === null) return null;

  const candidate = input as Partial<CreateConfirmedBookingInput>;
  const serviceId = validateUuid(candidate.serviceId);
  const staffMemberId = validateUuid(candidate.staffMemberId);
  const idempotencyKey = validateUuid(candidate.idempotencyKey);
  const customerName = normalizeRequiredText(candidate.customerName, 120);
  const customerComment = normalizeOptionalText(candidate.customerComment, 1000);
  const customerPhone = normalizeRequiredKazakhstanPhone(candidate.customerPhone);
  const startAt = validateIsoInstant(candidate.startAt);

  if (
    !serviceId.valid ||
    !staffMemberId.valid ||
    !idempotencyKey.valid ||
    !customerName.valid ||
    !customerComment.valid ||
    !customerPhone ||
    !startAt
  ) {
    return null;
  }

  return {
    customerComment: customerComment.value,
    customerName: customerName.value,
    customerPhone,
    idempotencyKey: idempotencyKey.value,
    serviceId: serviceId.value,
    staffMemberId: staffMemberId.value,
    startAt,
  };
}

export function validateCancellationReason(value: unknown) {
  const normalized = normalizeOptionalText(value, 500);
  return normalized.valid ? normalized.value : undefined;
}
