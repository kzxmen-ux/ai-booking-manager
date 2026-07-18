import "server-only";

import type { BusinessSetupFailureKind } from "./types";

interface DatabaseErrorLike {
  code?: string;
}

export function mapBusinessSetupDatabaseError(
  error: DatabaseErrorLike,
): BusinessSetupFailureKind {
  switch (error.code) {
    case "22023":
    case "23502":
    case "23514":
      return "invalid-input";
    case "23503":
    case "P0002":
      return "not-found";
    case "23505":
    case "23P01":
      return "conflict";
    case "42501":
      return "forbidden";
    default:
      return "unavailable";
  }
}
