import type * as React from "react";

/**
 * An error renders a message unless it is null, undefined, a boolean or "". It is
 * not native validity: a field reports only its own format, limits and required
 * state, so an error returned by a server never blocks submitting again.
 */
export const hasFieldError = (error: React.ReactNode) =>
  error != null && typeof error !== "boolean" && error !== "";
