export type BookingStatus =
  | "confirmed"
  | "cancelled"
  | "completed"
  | "no_show";

export type BookingSource = "dashboard" | "website";

export interface Customer {
  createdAt: string;
  id: string;
  name: string;
  organizationId: string;
  phoneE164: string;
  updatedAt: string;
}

export interface Booking {
  cancellationReason: string | null;
  cancelledAt: string | null;
  createdAt: string;
  currencySnapshot: "KZT";
  customerComment: string | null;
  customerId: string;
  customerNameSnapshot: string;
  customerPhoneSnapshot: string;
  durationMinutesSnapshot: number;
  endAt: string;
  id: string;
  organizationId: string;
  priceMinorSnapshot: number;
  serviceId: string;
  serviceNameKkSnapshot: string;
  serviceNameRuSnapshot: string;
  source: BookingSource;
  staffMemberId: string;
  startAt: string;
  status: BookingStatus;
  timeZoneSnapshot: "Asia/Almaty";
  updatedAt: string;
}

export interface CreateConfirmedBookingInput {
  customerComment?: string | null;
  customerName: string;
  customerPhone: string;
  idempotencyKey: string;
  serviceId: string;
  staffMemberId: string;
  startAt: string;
}
