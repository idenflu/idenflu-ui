import * as React from "react";
import { Badge } from "@idenflu/idf-ui-react";
import { statusDefinitions, type DemoStatus } from "../../../status-definitions";

/**
 * Text Badge as documented before read-only Chip. Kept only for the
 * compatibility examples on the Badge page; new status labels use StatusChip.
 */
export function LegacyStatusBadge({
  status,
  variant = "default",
  size,
  children,
}: {
  status: DemoStatus;
  variant?: "default" | "fill";
  size?: "sm" | "md" | "lg";
  children?: React.ReactNode;
}) {
  const definition = statusDefinitions[status];
  return (
    <Badge color={definition.color} variant={variant} size={size}>
      {definition.icon}
      {children ?? definition.label}
    </Badge>
  );
}
