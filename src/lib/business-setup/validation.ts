import type { ServiceInput } from "@/lib/services/types";
import type {
  StaffMemberInput,
  StaffMemberUpdateInput,
} from "@/lib/staff/types";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const PHONE_INPUT_PATTERN = /^[+\d\s()-]+$/;

export type ValidationResult<T> =
  | { valid: false }
  | { valid: true; value: T };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function validateUuid(value: unknown): ValidationResult<string> {
  return typeof value === "string" && UUID_PATTERN.test(value)
    ? { valid: true, value: value.toLowerCase() }
    : { valid: false };
}

export function normalizeRequiredText(
  value: unknown,
  maximumLength: number,
): ValidationResult<string> {
  if (typeof value !== "string") {
    return { valid: false };
  }

  const normalized = value.trim();

  if (normalized.length === 0 || normalized.length > maximumLength) {
    return { valid: false };
  }

  return { valid: true, value: normalized };
}

export function normalizeOptionalText(
  value: unknown,
  maximumLength: number,
): ValidationResult<string | null> {
  if (value === undefined || value === null || value === "") {
    return { valid: true, value: null };
  }

  if (typeof value !== "string") {
    return { valid: false };
  }

  const normalized = value.trim();

  if (normalized.length === 0) {
    return { valid: true, value: null };
  }

  if (normalized.length > maximumLength) {
    return { valid: false };
  }

  return { valid: true, value: normalized };
}

export function normalizeKazakhstanPhone(
  value: unknown,
): ValidationResult<string | null> {
  if (value === undefined || value === null || value === "") {
    return { valid: true, value: null };
  }

  if (typeof value !== "string") {
    return { valid: false };
  }

  const trimmed = value.trim();

  if (trimmed.length === 0) {
    return { valid: true, value: null };
  }

  if (!PHONE_INPUT_PATTERN.test(trimmed)) {
    return { valid: false };
  }

  let digits = trimmed.replace(/\D/g, "");

  if (digits.length === 11 && digits.startsWith("8")) {
    digits = `7${digits.slice(1)}`;
  }

  if (digits.length !== 11 || !digits.startsWith("7")) {
    return { valid: false };
  }

  return { valid: true, value: `+${digits}` };
}

export function validateSafeNonNegativeInteger(
  value: unknown,
): ValidationResult<number> {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0
    ? { valid: true, value }
    : { valid: false };
}

export function validateIntegerRange(
  value: unknown,
  minimum: number,
  maximum: number,
): ValidationResult<number> {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= minimum &&
    value <= maximum
  )
    ? { valid: true, value }
    : { valid: false };
}

export interface NormalizedServiceInput {
  durationMinutes: number;
  isActive: boolean;
  priceMinor: number;
  translations: {
    kk: { description: string | null; name: string };
    ru: { description: string | null; name: string };
  };
}

export function validateServiceInput(
  input: ServiceInput | unknown,
): ValidationResult<NormalizedServiceInput> {
  if (
    !isRecord(input) ||
    !isRecord(input.translations) ||
    !isRecord(input.translations.ru) ||
    !isRecord(input.translations.kk)
  ) {
    return { valid: false };
  }

  const duration = validateIntegerRange(input.durationMinutes, 5, 720);
  const price = validateSafeNonNegativeInteger(input.priceMinor);
  const nameRu = normalizeRequiredText(input.translations.ru.name, 160);
  const nameKk = normalizeRequiredText(input.translations.kk.name, 160);
  const descriptionRu = normalizeOptionalText(
    input.translations.ru.description,
    2000,
  );
  const descriptionKk = normalizeOptionalText(
    input.translations.kk.description,
    2000,
  );

  if (
    !duration.valid ||
    !price.valid ||
    !nameRu.valid ||
    !nameKk.valid ||
    !descriptionRu.valid ||
    !descriptionKk.valid ||
    typeof input.isActive !== "boolean"
  ) {
    return { valid: false };
  }

  return {
    valid: true,
    value: {
      durationMinutes: duration.value,
      isActive: input.isActive,
      priceMinor: price.value,
      translations: {
        kk: { description: descriptionKk.value, name: nameKk.value },
        ru: { description: descriptionRu.value, name: nameRu.value },
      },
    },
  };
}

export interface NormalizedStaffMemberInput {
  displayName: string;
  isActive: boolean;
  organizationMemberId: string | null;
  phone: string | null;
  roleTitle: string | null;
}

function validateStaffFields(
  input: StaffMemberInput | StaffMemberUpdateInput | unknown,
): ValidationResult<Omit<NormalizedStaffMemberInput, "isActive">> {
  if (!isRecord(input)) {
    return { valid: false };
  }

  const displayName = normalizeRequiredText(input.displayName, 120);
  const roleTitle = normalizeOptionalText(input.roleTitle, 120);
  const phone = normalizeKazakhstanPhone(input.phone);
  const organizationMemberId = input.organizationMemberId
    ? validateUuid(input.organizationMemberId)
    : { valid: true as const, value: null };

  if (
    !displayName.valid ||
    !roleTitle.valid ||
    !phone.valid ||
    !organizationMemberId.valid
  ) {
    return { valid: false };
  }

  return {
    valid: true,
    value: {
      displayName: displayName.value,
      organizationMemberId: organizationMemberId.value,
      phone: phone.value,
      roleTitle: roleTitle.value,
    },
  };
}

export function validateStaffMemberInput(
  input: StaffMemberInput | unknown,
): ValidationResult<NormalizedStaffMemberInput> {
  if (!isRecord(input)) {
    return { valid: false };
  }

  const fields = validateStaffFields(input);

  if (!fields.valid || (input.isActive !== undefined && typeof input.isActive !== "boolean")) {
    return { valid: false };
  }

  return {
    valid: true,
    value: {
      ...fields.value,
      isActive: input.isActive ?? true,
    },
  };
}

export function validateStaffMemberUpdateInput(
  input: StaffMemberUpdateInput | unknown,
): ValidationResult<Omit<NormalizedStaffMemberInput, "isActive">> {
  return validateStaffFields(input);
}
