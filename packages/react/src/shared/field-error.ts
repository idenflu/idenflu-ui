import * as React from "react";

/** An error renders a message unless it is null, undefined, a boolean or "". */
export const hasFieldError = (error: React.ReactNode) =>
  error != null && typeof error !== "boolean" && error !== "";

const textOf = (node: React.ReactNode): string => {
  if (node == null || typeof node === "boolean") return "";
  if (
    typeof node === "string" ||
    typeof node === "number" ||
    typeof node === "bigint"
  )
    return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node))
    return textOf(node.props.children);
  return "";
};

/**
 * Text for setCustomValidity, which only accepts strings. A text error is used
 * as is, an element contributes the text of its children, and an error without
 * readable text falls back to a generic message so the form still blocks it.
 */
export const fieldValidityMessage = (error: React.ReactNode) =>
  hasFieldError(error)
    ? textOf(error).replace(/\s+/g, " ").trim() || "입력값을 확인해주세요."
    : "";
