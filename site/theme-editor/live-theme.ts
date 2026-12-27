import { parseThemeSettings, themeAddressText, type ThemeSettings } from "./settings";

/**
 * Screens opened in another tab with the edited theme follow the editor they came from. Their
 * address names that tab, so a second editor with another theme does not repaint them.
 */
const channelName = "idenflu-ui-theme-editor";
const storageKey = "idenflu-ui-theme-editor-tab";
type Notice = { tab: string; theme: string };

let tab = "";
/** Stays the same when the page reloads, so an open screen keeps following it. */
export function editorTab(): string {
  if (tab) return tab;
  try {
    tab = sessionStorage.getItem(storageKey) ?? "";
  } catch {
    // Without storage the name lasts until the page is reloaded.
  }
  if (!tab) {
    tab = Math.random().toString(36).slice(2, 10);
    try {
      sessionStorage.setItem(storageKey, tab);
    } catch {
      // As above.
    }
  }
  return tab;
}

/** null where the browser has no channels or refuses them. Every tab then keeps the theme it opened with. */
function openChannel(): BroadcastChannel | null {
  try {
    return new BroadcastChannel(channelName);
  } catch {
    return null;
  }
}

let channel: BroadcastChannel | null | undefined;
export function announceTheme(settings: ThemeSettings) {
  if (channel === undefined) channel = openChannel();
  channel?.postMessage({ tab: editorTab(), theme: themeAddressText(settings) } satisfies Notice);
}

/** Calls onChange with every later edit of the editor in the named tab. Returns the cleanup. */
export function followTheme(from: string, onChange: (settings: ThemeSettings) => void): () => void {
  const source = openChannel();
  if (!source) return () => {};
  source.onmessage = ({ data }: MessageEvent<Partial<Notice> | null>) => {
    if (data?.tab !== from || typeof data.theme !== "string") return;
    const result = parseThemeSettings(data.theme);
    if ("settings" in result) onChange(result.settings);
  };
  return () => source.close();
}
