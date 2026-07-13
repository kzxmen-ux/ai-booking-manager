# User Flows

All private actions require an active Organization membership and role. All
public actions run through server routes with a validated conversation token.

## 1. Business Owner Registration

Success: Supabase Auth creates the owner, then redirects to Organization
creation. Validation: invalid or duplicate credentials return a localized error;
no tenant record is created first. Fallback: Auth outage returns a safe retry
message.

## 2. Organization Creation

Success: an authenticated user creates an Organization and their active `owner`
membership atomically. Validation: name is required. Fallback: failure leaves no
partial onboarding state.

## 3. Business Onboarding

Success: owner stores public business details, `ru` or `kk` default locale, KZT,
and `Asia/Almaty`. Validation: locale, currency, timezone, and +7 phone format
are checked. Fallback: optional profile fields remain editable later.

## 4. Adding Services

Success: owner/admin creates duration, non-negative KZT price, and Russian plus
Kazakh service translations. Validation: active public services require both
names. Fallback: inactive services are private to the dashboard.

## 5. Adding Staff

Success: owner/admin creates active Staff and links eligible Services through
Staff Service assignments. Validation: all referenced records must belong to the
Organization. Fallback: automatic mode cannot be enabled without eligible staff.

## 6. Configuring Working Hours

Success: owner/admin defines non-overlapping weekly staff availability and
optional date closures. Validation: ranges must be valid and tenant-consistent.
Fallback: use request mode until automatic-booking prerequisites are complete.

## 7. Choosing Booking Mode

Success: owner/admin selects `request` or `automatic`. Validation: automatic
mode requires active public services, eligible staff, and working hours.
Fallback: invalid setup retains request mode.

## 8. Starting A Public Conversation

Success: a visitor opens an enabled Organization public URL; the server creates
a `website` Conversation, hashes a high-entropy token, and sets its raw value in
a secure HttpOnly cookie. Validation: unknown or disabled public ID returns a
safe unavailable state. Fallback: AI unavailability keeps the Conversation
available for owner follow-up.

## 9. Answering A Common Question

Success: AI uses only configured Organization facts and replies in `ru` or `kk`.
Validation: missing knowledge is never invented. Fallback: set handoff and pause
automation.

## 10. Collecting Booking Information

Success: AI requests only missing name, normalized phone, service, eligible
staff, time, and optional comment; it returns versioned JSON. Validation:
application rejects invalid JSON, IDs, date/time, or phone. Fallback: correction
request or handoff.

## 11. Checking Availability

Success: the application checks service duration, Staff-Service assignment,
weekly hours, closures, and confirmed Bookings. Validation: all relationships
must share the Organization. Fallback: provide server-calculated alternatives or
handoff.

## 12. Creating A Pending Booking

Success: in request mode, validated data creates one `Booking(status=pending)`;
the visitor is told it awaits confirmation. Validation: duplicate message/action
returns the existing Booking. Fallback: safe failure message and handoff.

## 13. Automatic Booking

Success: in automatic mode, current availability is checked and one atomic
`Booking(status=confirmed)` is attempted. The customer is told it is confirmed
only after success. Validation: the exclusion constraint rejects concurrent
overlap. Fallback: unavailable alternatives or handoff.

## 14. Owner Decision On A Pending Booking

Success: owner/admin confirms or rejects an Organization `pending` Booking.
Confirmation changes it to `confirmed` only if the constraint accepts the slot.
Validation: staff cannot approve another staff member's booking. Fallback: on
conflict, choose another time or reject.

## 15. Customer Rescheduling

Success: the token-bound visitor selects a new time for their Conversation's
Booking. Request mode keeps it `pending`; automatic mode applies the constrained
confirmation update. Validation: token, relationship, duration, and availability
are checked. Fallback: handoff for ambiguity or unavailable alternatives.

## 16. Customer Cancellation

Success: the token-bound visitor cancels only their Conversation's Booking.
Validation: arbitrary Booking IDs or another Conversation's Booking fail safely.
Fallback: policy-sensitive or ambiguous cases go to handoff.

## 17. Human Handoff

Success: trigger or owner/admin action moves the Conversation to `handoff` and
pauses automation; owner/admin replies, resumes, or resolves. Validation: staff
cannot access conversations. Fallback: handoff state remains even when an
external notification is unavailable.

## 18. AI Failure

Success: invalid AI output or provider failure creates a safe localized fallback
and moves the Conversation to handoff. Validation: raw provider errors are not
exposed. Fallback: the stored customer message is visible to owner/admin.

## 19. Duplicate Booking Prevention

Success: concurrent attempts for one staff time range result in at most one
confirmed Booking due to the database exclusion constraint. Validation:
`pending` does not reserve a slot; confirmation rechecks the constraint.
Fallback: the losing attempt gets an unavailable result, never a confirmation.

## 20. Tenant Authorization Failure

Success: a cross-tenant private request fails in service authorization and RLS;
a public request with an invalid token fails before data access. Validation:
composite foreign keys reject cross-tenant relationships. Fallback: return safe
`not_found` or `forbidden` with minimal security logging.
