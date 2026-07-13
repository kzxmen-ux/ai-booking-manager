# Payments

Payments are not part of the first MVP implementation.

This document defines only the intended billing boundary and unresolved
questions.

## Kazakhstan-First Billing

The first intended market is Kazakhstan. Pricing should be represented in KZT.

The intended first payment provider is Freedom, subject to official
documentation, merchant agreement, and technical review.

## MVP Subscription Handling

Early customer subscriptions may be activated manually by the product owner.

The application may later store internal subscription state, but it should not
attempt to charge customers in the MVP.

## Provider-Independent Boundary

Future billing should separate internal subscription state from payment provider
details.

Potential boundary:

- `PaymentProvider`
- `FreedomPaymentProvider`
- Future international provider

Do not implement speculative adapters now.

## Internal Subscription Model

Future internal subscription records should support:

- Organization relationship
- Plan code
- Status
- Billing currency, initially KZT
- Current period start and end
- Manual activation marker
- Provider name when payments are implemented
- Provider customer ID
- Provider subscription ID

## Future Requirements

Future payment implementation must include:

- Webhook verification
- Idempotency
- Failed payment states
- Refund states
- Cancellation state
- Manual override path
- Safe logs without raw sensitive provider payloads

## Freedom Questions Requiring Official Documentation

- Does Freedom support recurring subscriptions for the intended merchant type?
- What currencies and settlement rules apply?
- What webhook events are available?
- How are webhook signatures verified?
- What idempotency guarantees or keys are supported?
- How are refunds represented?
- How are failed payments represented?
- What test environment exists?
- What are the merchant approval requirements?
- What fees and payout timelines apply?

No Freedom capability should be claimed until verified.
