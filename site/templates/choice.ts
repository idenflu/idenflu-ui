import * as React from "react";

/** Which theme the templates use. Like the theme being edited, the choice stays in this tab. */
export type TemplateTheme = "default" | "edited";
const storageKey = "idenflu-ui-template-theme";
const listeners = new Set<() => void>();

function restore(): TemplateTheme {
  try {
    return sessionStorage.getItem(storageKey) === "edited" ? "edited" : "default";
  } catch {
    return "default";
  }
}

let choice = restore();

export function setTemplateTheme(next: TemplateTheme) {
  choice = next;
  try {
    sessionStorage.setItem(storageKey, next);
  } catch {
    // Without storage the choice lasts until the page is reloaded.
  }
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export const useTemplateTheme = () => React.useSyncExternalStore(subscribe, () => choice);
