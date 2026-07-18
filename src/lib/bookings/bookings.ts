import "server-only";

import { mapBusinessSetupDatabaseError } from "@/lib/business-setup/database-errors";
import { getBusinessSetupContext } from "@/lib/business-setup/organization-access";
import type { BusinessSetupResult } from "@/lib/business-setup/types";
import { validateUuid } from "@/lib/business-setup/validation";
import { createClient } from "@/lib/supabase/server";

import type {
  Booking,
  BookingSource,
  BookingStatus,
  CreateConfirmedBookingInput,
} from "./types";
import {
  validateCancellationReason,
  validateCreateConfirmedBookingInput,
  validateIsoInstant,
} from "./validation";

const BOOKING_SELECT =
  "id, organization_id, customer_id, service_id, staff_member_id, start_at, end_at, timezone_snapshot, status, source, price_minor_snapshot, duration_minutes_snapshot, currency_snapshot, service_name_ru_snapshot, service_name_kk_snapshot, customer_name_snapshot, customer_phone_snapshot, customer_comment, cancelled_at, cancellation_reason, created_at, updated_at";

interface BookingRow {
  cancellation_reason: string | null;
  cancelled_at: string | null;
  created_at: string;
  currency_snapshot: string;
  customer_comment: string | null;
  customer_id: string;
  customer_name_snapshot: string;
  customer_phone_snapshot: string;
  duration_minutes_snapshot: number;
  end_at: string;
  id: string;
  organization_id: string;
  price_minor_snapshot: number | string;
  service_id: string;
  service_name_kk_snapshot: string;
  service_name_ru_snapshot: string;
  source: string;
  staff_member_id: string;
  start_at: string;
  status: string;
  timezone_snapshot: string;
  updated_at: string;
}

function isStatus(value: string): value is BookingStatus {
  return ["confirmed", "cancelled", "completed", "no_show"].includes(value);
}

function isSource(value: string): value is BookingSource {
  return value === "dashboard" || value === "website";
}

function mapBookingRows(rows: unknown): Booking[] | null {
  if (!Array.isArray(rows)) return null;

  const bookings: Booking[] = [];
  for (const value of rows) {
    const row = value as Partial<BookingRow>;
    const priceMinor = Number(row.price_minor_snapshot);

    if (
      typeof row.id !== "string" ||
      typeof row.organization_id !== "string" ||
      typeof row.customer_id !== "string" ||
      typeof row.service_id !== "string" ||
      typeof row.staff_member_id !== "string" ||
      typeof row.start_at !== "string" ||
      typeof row.end_at !== "string" ||
      row.timezone_snapshot !== "Asia/Almaty" ||
      typeof row.status !== "string" ||
      !isStatus(row.status) ||
      typeof row.source !== "string" ||
      !isSource(row.source) ||
      !Number.isSafeInteger(priceMinor) ||
      typeof row.duration_minutes_snapshot !== "number" ||
      row.currency_snapshot !== "KZT" ||
      typeof row.service_name_ru_snapshot !== "string" ||
      typeof row.service_name_kk_snapshot !== "string" ||
      typeof row.customer_name_snapshot !== "string" ||
      typeof row.customer_phone_snapshot !== "string" ||
      (row.customer_comment !== null && typeof row.customer_comment !== "string") ||
      (row.cancelled_at !== null && typeof row.cancelled_at !== "string") ||
      (row.cancellation_reason !== null && typeof row.cancellation_reason !== "string") ||
      typeof row.created_at !== "string" ||
      typeof row.updated_at !== "string"
    ) {
      return null;
    }

    bookings.push({
      cancellationReason: row.cancellation_reason,
      cancelledAt: row.cancelled_at,
      createdAt: row.created_at,
      currencySnapshot: "KZT",
      customerComment: row.customer_comment,
      customerId: row.customer_id,
      customerNameSnapshot: row.customer_name_snapshot,
      customerPhoneSnapshot: row.customer_phone_snapshot,
      durationMinutesSnapshot: row.duration_minutes_snapshot,
      endAt: row.end_at,
      id: row.id,
      organizationId: row.organization_id,
      priceMinorSnapshot: priceMinor,
      serviceId: row.service_id,
      serviceNameKkSnapshot: row.service_name_kk_snapshot,
      serviceNameRuSnapshot: row.service_name_ru_snapshot,
      source: row.source,
      staffMemberId: row.staff_member_id,
      startAt: row.start_at,
      status: row.status,
      timeZoneSnapshot: "Asia/Almaty",
      updatedAt: row.updated_at,
    });
  }

  return bookings;
}

function mapSingleBooking(data: unknown): BusinessSetupResult<Booking> {
  const bookings = mapBookingRows(data ? [data] : []);
  return bookings?.[0]
    ? { data: bookings[0], kind: "success" }
    : { kind: "unavailable" };
}

export async function listBookings(): Promise<BusinessSetupResult<Booking[]>> {
  const access = await getBusinessSetupContext();
  if (access.kind !== "success") return access;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookings")
    .select(BOOKING_SELECT)
    .eq("organization_id", access.data.organization.id)
    .order("start_at", { ascending: true })
    .order("id", { ascending: true })
    .limit(200);

  if (error) return { kind: mapBusinessSetupDatabaseError(error) };
  const bookings = mapBookingRows(data);
  return bookings ? { data: bookings, kind: "success" } : { kind: "unavailable" };
}

export async function getBookingById(
  bookingId: string,
): Promise<BusinessSetupResult<Booking>> {
  const id = validateUuid(bookingId);
  if (!id.valid) return { kind: "invalid-input" };

  const access = await getBusinessSetupContext();
  if (access.kind !== "success") return access;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("bookings")
    .select(BOOKING_SELECT)
    .eq("organization_id", access.data.organization.id)
    .eq("id", id.value)
    .maybeSingle();

  if (error) return { kind: mapBusinessSetupDatabaseError(error) };
  if (!data) return { kind: "not-found" };
  return mapSingleBooking(data);
}

export async function createConfirmedBooking(
  input: CreateConfirmedBookingInput,
): Promise<BusinessSetupResult<Booking>> {
  const validated = validateCreateConfirmedBookingInput(input);
  if (!validated) return { kind: "invalid-input" };

  const access = await getBusinessSetupContext(true);
  if (access.kind !== "success") return access;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_confirmed_booking", {
    p_customer_comment: validated.customerComment,
    p_customer_name: validated.customerName,
    p_customer_phone: validated.customerPhone,
    p_idempotency_key: validated.idempotencyKey,
    p_service_id: validated.serviceId,
    p_staff_member_id: validated.staffMemberId,
    p_start_at: validated.startAt,
  });

  if (error) return { kind: mapBusinessSetupDatabaseError(error) };
  return mapSingleBooking(data);
}

export async function rescheduleBooking(
  bookingId: string,
  startAt: string,
): Promise<BusinessSetupResult<Booking>> {
  const id = validateUuid(bookingId);
  const normalizedStartAt = validateIsoInstant(startAt);
  if (!id.valid || !normalizedStartAt) return { kind: "invalid-input" };

  const access = await getBusinessSetupContext(true);
  if (access.kind !== "success") return access;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("reschedule_booking", {
    p_booking_id: id.value,
    p_start_at: normalizedStartAt,
  });

  if (error) return { kind: mapBusinessSetupDatabaseError(error) };
  return mapSingleBooking(data);
}

async function transitionBooking(
  bookingId: string,
  operation: "cancel_booking" | "complete_booking" | "mark_booking_no_show",
  cancellationReason?: string | null,
): Promise<BusinessSetupResult<Booking>> {
  const id = validateUuid(bookingId);
  const reason = validateCancellationReason(cancellationReason);
  if (!id.valid || reason === undefined) return { kind: "invalid-input" };

  const access = await getBusinessSetupContext(true);
  if (access.kind !== "success") return access;

  const supabase = await createClient();
  const args =
    operation === "cancel_booking"
      ? { p_booking_id: id.value, p_cancellation_reason: reason }
      : { p_booking_id: id.value };
  const { data, error } = await supabase.rpc(operation, args);

  if (error) return { kind: mapBusinessSetupDatabaseError(error) };
  return mapSingleBooking(data);
}

export function cancelBooking(bookingId: string, reason?: string | null) {
  return transitionBooking(bookingId, "cancel_booking", reason);
}

export function completeBooking(bookingId: string) {
  return transitionBooking(bookingId, "complete_booking");
}

export function markBookingNoShow(bookingId: string) {
  return transitionBooking(bookingId, "mark_booking_no_show");
}
