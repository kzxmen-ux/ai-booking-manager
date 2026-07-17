export type BusinessSetupFailureKind =
  | "configuration-error"
  | "unauthenticated"
  | "onboarding-required"
  | "resolution-required"
  | "forbidden"
  | "invalid-input"
  | "not-found"
  | "conflict"
  | "unavailable";

export type BusinessSetupResult<T> =
  | { data: T; kind: "success" }
  | { kind: BusinessSetupFailureKind };
