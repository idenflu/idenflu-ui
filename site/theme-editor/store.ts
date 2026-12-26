import * as React from "react";
import { announceTheme } from "./live-theme";
import { defaultThemeSettings, parseThemeSettings, themeJsonFile, type ThemeMode, type ThemeSettings } from "./settings";

/**
 * The theme being edited, shared by the theme editor, the playground and the templates. It stays in this tab:
 * the site's own theme and 화면 조정 values, which localStorage keeps, are never read or written.
 */
export type PlaygroundTheme = "site" | ThemeMode;
type State = Readonly<{ settings: ThemeSettings; playground: PlaygroundTheme }>;

const storageKey = "idenflu-ui-theme-editor";
const listeners = new Set<() => void>();

function restore(): ThemeSettings {
  try {
    const saved = parseThemeSettings(sessionStorage.getItem(storageKey) ?? "");
    return "settings" in saved ? saved.settings : defaultThemeSettings;
  } catch {
    return defaultThemeSettings;
  }
}

let state: State = { settings: restore(), playground: "site" };

function update(next: Partial<State>) {
  state = { ...state, ...next };
  if (next.settings) {
    try {
      sessionStorage.setItem(storageKey, themeJsonFile(next.settings));
    } catch {
      // Without storage the theme lasts until the page is reloaded.
    }
    announceTheme(next.settings);
  }
  for (const listener of listeners) listener();
}

export const setThemeSettings = (change: Partial<ThemeSettings>) => update({ settings: { ...state.settings, ...change } });
/** Which theme the playground preview uses: the site's, or the edited one in light or dark. */
export const setPlaygroundTheme = (playground: PlaygroundTheme) => update({ playground });

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
const current = () => state;
export const useThemeEditor = () => React.useSyncExternalStore(subscribe, current);
