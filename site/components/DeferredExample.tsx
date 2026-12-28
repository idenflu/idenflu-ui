import * as React from "react";
import { flushSync } from "react-dom";
import { parseDocumentHash } from "../document-routes";
import { expandedExampleClass } from "./cover-document";

type Queue = {
  /** Whether the document opened at a section instead of its start. */
  opensSection: boolean;
  add: (placeholder: Element, mount: () => void) => () => void;
  start: () => () => void;
};

const currentSection = () => parseDocumentHash(location.hash).section;

/** Runs once the browser is idle. Safari has no requestIdleCallback. */
function whenIdle(run: () => void) {
  const request = window.requestIdleCallback as typeof window.requestIdleCallback | undefined;
  if (request) {
    const id = request(run, { timeout: 1000 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(run, 32);
  return () => window.clearTimeout(id);
}

function createQueue(): Queue {
  // In document order, because the examples register in the order they render.
  const waiting = new Map<Element, () => void>();
  let observer: IntersectionObserver | null = null;
  let cancel: (() => void) | null = null;

  const mount = (placeholder: Element) => {
    const show = waiting.get(placeholder);
    if (!show) return;
    waiting.delete(placeholder);
    observer?.unobserve(placeholder);
    // Scroll anchoring keeps the reader's place when an example above it changes height.
    // Browsers without it get the same correction here.
    const section = CSS.supports("overflow-anchor", "auto") || placeholder.getBoundingClientRect().bottom > 0
      ? null
      : placeholder.closest("section");
    const before = section?.getBoundingClientRect().height ?? 0;
    flushSync(show);
    if (section) window.scrollBy({ top: section.getBoundingClientRect().height - before, behavior: "instant" });
  };
  const mountAll = () => {
    for (const placeholder of [...waiting.keys()]) mount(placeholder);
  };
  const schedule = () => {
    if (cancel || !observer || !waiting.size) return;
    cancel = whenIdle(() => {
      cancel = null;
      // The page must not move behind an example that covers it.
      if (document.documentElement.classList.contains(expandedExampleClass)) {
        const id = window.setTimeout(() => {
          cancel = null;
          schedule();
        }, 200);
        cancel = () => window.clearTimeout(id);
        return;
      }
      // One example at a time, so input and scrolling get a turn in between.
      const [next] = waiting.keys();
      if (next) mount(next);
      schedule();
    });
  };
  const showSection = () => {
    const id = currentSection();
    const target = id ? document.getElementById(id) : null;
    const section = target?.closest("section");
    if (!section) return;
    for (const [placeholder, show] of [...waiting]) {
      if (!section.contains(placeholder)) continue;
      waiting.delete(placeholder);
      observer?.unobserve(placeholder);
      show();
    }
  };
  const find = (event: KeyboardEvent) => {
    // event.code also matches with a Korean keyboard layout.
    if ((event.ctrlKey || event.metaKey) && !event.altKey && event.code === "KeyF") mountAll();
  };

  return {
    opensSection: !!currentSection(),
    add(placeholder, show) {
      waiting.set(placeholder, show);
      observer?.observe(placeholder);
      schedule();
      return () => {
        waiting.delete(placeholder);
        observer?.unobserve(placeholder);
      };
    },
    start() {
      // Mount one screen ahead, so ordinary scrolling does not reach an empty place.
      observer = new IntersectionObserver((entries) => {
        for (const entry of entries) if (entry.isIntersecting) mount(entry.target);
      }, { rootMargin: "100% 0px" });
      showSection();
      for (const placeholder of waiting.keys()) observer.observe(placeholder);
      schedule();
      window.addEventListener("hashchange", showSection);
      window.addEventListener("keydown", find, { capture: true });
      window.addEventListener("beforeprint", mountAll);
      return () => {
        cancel?.();
        cancel = null;
        observer?.disconnect();
        observer = null;
        window.removeEventListener("hashchange", showSection);
        window.removeEventListener("keydown", find, { capture: true });
        window.removeEventListener("beforeprint", mountAll);
      };
    },
  };
}

const DeferredExamplesContext = React.createContext<Queue | null>(null);

/**
 * Spreads out the cost of a document with many heavy examples. Headings, descriptions and code
 * render at once. Each DeferredExample inside mounts when it is near the viewport or in the
 * section the address opens, and the rest follow one by one while the browser is idle. An
 * example never unmounts again, so it keeps its state and the browser's find reaches all of
 * them. Ctrl/Cmd+F and printing mount whatever is left.
 */
export function DeferredExamples({ children }: { children: React.ReactNode }) {
  const [queue] = React.useState(createQueue);
  React.useEffect(() => queue.start(), [queue]);
  return <DeferredExamplesContext.Provider value={queue}>{children}</DeferredExamplesContext.Provider>;
}

/**
 * One example that may mount later. Without DeferredExamples around it, it renders at once.
 * Keep headings the contents list outside, because the contents are read only once.
 */
export function DeferredExample({
  height,
  eager = false,
  children,
}: {
  /** Approximate height in pixels, reserved until the example mounts. */
  height: number;
  /** Renders with the document, for the example at its start. A link to a section goes first. */
  eager?: boolean;
  children: React.ReactNode;
}) {
  const queue = React.useContext(DeferredExamplesContext);
  const [shown, setShown] = React.useState(() => !queue || (eager && !queue.opensSection));
  const placeholder = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    if (shown || !queue || !placeholder.current) return;
    return queue.add(placeholder.current, () => setShown(true));
  }, [queue, shown]);
  // The placeholder is replaced, not wrapped around the example, so layout and selectors match.
  return shown ? <>{children}</> : <div ref={placeholder} data-deferred-example="" aria-hidden="true" style={{ height }} />;
}
