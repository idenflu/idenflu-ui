import * as React from "react";
import { Button, Icon } from "@idenflu/idf-ui-react";
import { holdInert } from "../inert";

/** Applied to the root element while an example covers the document. */
export const expandedExampleClass = "studio-example-expanded";

type ScrollMemory = {
  /** Horizontal positions before the example widened. */
  before: Map<Element, number>;
  /** The same elements once the wide layout settled, before any reader input. */
  settled: Map<Element, number>;
};

const horizontalPositions = (root: Element) => {
  const positions = new Map<Element, number>();
  for (const element of root.querySelectorAll("*"))
    if (element.scrollLeft) positions.set(element, element.scrollLeft);
  return positions;
};

/**
 * Shows a wide example over the document without remounting it. The example keeps
 * its search, sort, selection, page and column state, and returns to the same
 * horizontal scroll position unless the reader scrolled while it was wide.
 *
 * The rest of the document is inert while the example is wide. Escape or the toggle
 * returns focus to the toggle in its original place. Below 901px the content already
 * spans the viewport, so the toggle is hidden there; an example closed after the
 * window narrowed returns focus to its section heading.
 */
export function ExpandableExample({
  label,
  children,
}: {
  /** Names the example, for example the DataGrid label. */
  label: string;
  children: React.ReactNode;
}) {
  const [expanded, setExpanded] = React.useState(false);
  // The in-flow frame keeps the example's height so the page does not move.
  const [placeholder, setPlaceholder] = React.useState<number>();
  const frame = React.useRef<HTMLDivElement>(null);
  const panel = React.useRef<HTMLDivElement>(null);
  const toggle = React.useRef<HTMLButtonElement>(null);
  const scroll = React.useRef<ScrollMemory>({
    before: new Map(),
    settled: new Map(),
  });
  const restore = React.useRef<Map<Element, number> | null>(null);

  const open = () => {
    if (!frame.current || !panel.current) return;
    setPlaceholder(frame.current.getBoundingClientRect().height);
    scroll.current = {
      before: horizontalPositions(panel.current),
      settled: new Map(),
    };
    restore.current = null;
    setExpanded(true);
  };
  const close = React.useCallback(() => {
    // Read the wide layout before it changes: positions the reader did not move
    // return to where they were before the example widened.
    const positions = new Map<Element, number>();
    for (const [element, value] of scroll.current.before) {
      const moved =
        element.scrollWidth > element.clientWidth &&
        element.scrollLeft !== scroll.current.settled.get(element);
      if (!moved) positions.set(element, value);
    }
    restore.current = positions;
    setExpanded(false);
    setPlaceholder(undefined);
  }, []);

  React.useLayoutEffect(() => {
    if (!expanded) {
      const positions = restore.current;
      if (!positions) return;
      restore.current = null;
      for (const [element, value] of positions)
        if (element.isConnected) element.scrollLeft = value;
      const button = toggle.current;
      if (button?.getClientRects().length) {
        button.focus({ preventScroll: true });
        return;
      }
      // The window narrowed while the example was wide and the toggle is hidden now.
      // Return to the example's section heading and bring it into view instead.
      const fallback =
        frame.current?.closest("section")?.querySelector<HTMLElement>("h2") ??
        panel.current?.querySelector<HTMLElement>(
          "input:not([disabled]), button:not([disabled]), [href], [tabindex]:not([tabindex='-1'])"
        );
      if (!fallback) return;
      if (fallback.matches("h2")) fallback.tabIndex = -1;
      fallback.focus({ preventScroll: true });
      fallback.scrollIntoView({ block: "start" });
      return;
    }
    const container = panel.current,
      wrapper = frame.current;
    if (!container || !wrapper) return;
    const settle = () => {
      for (const element of scroll.current.before.keys())
        scroll.current.settled.set(element, element.scrollLeft);
    };
    settle();
    // Components that measure their width can re-render in the next frame.
    const frameId = requestAnimationFrame(settle);

    // Make everything outside the example inert, from the frame up to the body.
    const releases: Array<() => void> = [];
    for (
      let node: HTMLElement | null = wrapper;
      node && node !== document.body;
      node = node.parentElement
    ) {
      for (const sibling of node.parentElement?.children || []) {
        if (sibling !== node && sibling instanceof HTMLElement)
          releases.push(holdInert(sibling));
      }
    }
    const root = document.documentElement;
    root.classList.add(expandedExampleClass);
    container.focus({ preventScroll: true });

    // Listen after the document so popups, cell editors and tooltips close first.
    let searchTimer = 0;
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || event.isComposing)
        return;
      const target = event.target;
      // A filled search box clears its text with the first Escape. Browsers that
      // keep the text close the wide view instead, so Escape always does something.
      if (
        target instanceof HTMLInputElement &&
        target.type === "search" &&
        target.value
      ) {
        const value = target.value;
        window.clearTimeout(searchTimer);
        searchTimer = window.setTimeout(() => {
          if (target.value === value) close();
        });
        return;
      }
      event.preventDefault();
      close();
    };
    window.addEventListener("keydown", escape);
    return () => {
      window.clearTimeout(searchTimer);
      cancelAnimationFrame(frameId);
      window.removeEventListener("keydown", escape);
      root.classList.remove(expandedExampleClass);
      for (const release of releases) release();
    };
  }, [expanded, close]);

  return (
    <div
      className="studio-expandable"
      ref={frame}
      data-expanded={expanded ? "" : undefined}
      style={placeholder === undefined ? undefined : { height: placeholder }}
    >
      <div
        className="studio-expandable-panel"
        ref={panel}
        role={expanded ? "dialog" : undefined}
        aria-modal={expanded ? true : undefined}
        aria-label={expanded ? `${label} 넓게 보기` : undefined}
        tabIndex={expanded ? -1 : undefined}
      >
        <div className="studio-expandable-bar">
          {expanded && (
            <span className="studio-expandable-hint" aria-hidden="true">
              <kbd>Esc</kbd> 키로 닫기
            </span>
          )}
          <Button
            ref={toggle}
            type="button"
            className="studio-expandable-toggle"
            variant="outline"
            color="secondary"
            size="sm"
            aria-haspopup={expanded ? undefined : "dialog"}
            aria-label={expanded ? `${label} 넓게 보기 닫기` : `${label} 넓게 보기`}
            onClick={expanded ? close : open}
          >
            <Icon name={expanded ? "minimize" : "maximize"} />
            {expanded ? "닫기" : "넓게 보기"}
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
}
