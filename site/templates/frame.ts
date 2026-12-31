import type { SurfaceStyle } from "../surface";
import type { ScreenChange } from "./shared/hooks";

/** What the document and a template in its preview frame tell each other. */
export type FrameUpdate = {
  /** The template is on screen and can take updates. */
  ready?: true;
  /** themeAddressText of the theme to show, or null for the package default. */
  theme?: string | null;
  /** Sent with the theme: the surface style that replaces the one it has. */
  surface?: SurfaceStyle | null;
  enhanced?: boolean;
  /** A menu or an example situation the reader chose in the other screen, or in this one. */
  change?: ScreenChange;
};
const key = "idenfluTemplate";

export const sendUpdate = (target: Window, update: FrameUpdate) => target.postMessage({ [key]: update }, location.origin);

/** Listens for updates of windows on this site. The caller checks which window sent them. */
export function onUpdate(listener: (update: FrameUpdate, source: MessageEventSource | null) => void): () => void {
  const receive = ({ data, origin, source }: MessageEvent<Record<string, FrameUpdate> | null>) => {
    if (origin === location.origin && data?.[key]) listener(data[key], source);
  };
  window.addEventListener("message", receive);
  return () => window.removeEventListener("message", receive);
}

/** A template with unsaved input cancels beforeunload (useUnloadGuard), so asking is enough to know. */
const hasUnsavedInput = () => !window.dispatchEvent(new Event("beforeunload", { cancelable: true }));

/** The frame side: the link its screen uses and the updates it takes. Null outside a frame. */
export function connectFrame() {
  const { parent } = window;
  if (parent === window) return null;
  const listeners = new Set<(change: ScreenChange) => void>();
  // The menu this frame was told to open is not reported back; two frames would answer each other forever.
  let followed: string | undefined;
  return {
    link: {
      send: (change: ScreenChange) => {
        const echo = "view" in change && change.view === followed;
        if ("view" in change) followed = undefined;
        if (!echo) sendUpdate(parent, { change });
      },
      receive: (listener: (change: ScreenChange) => void) => {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
    },
    /** Started once the screen is mounted, so nothing arrives before it listens. */
    start: (onTheme: (theme: string | null, surface: SurfaceStyle | null, enhanced: boolean) => void) => {
      const stop = onUpdate(({ theme, surface = null, enhanced, change }, source) => {
        if (source !== parent) return;
        if (theme !== undefined) onTheme(theme, surface, enhanced === true);
        if (!change) return;
        // Leaving would ask about the input here and take the keyboard from the screen in use.
        if (!("situation" in change && change.situation === "failWrite") && hasUnsavedInput()) return;
        if ("view" in change) followed = change.view;
        for (const listener of listeners) listener(change);
      });
      sendUpdate(parent, { ready: true });
      return stop;
    },
  };
}
