import * as React from "react";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";

// Minimum content widths in rem. The order also defines responsive inheritance.
const minimum = { xs: 0, sm: 26, md: 40, lg: 60, xl: 80 } as const;
export type GridBreakpoint = keyof typeof minimum;
export const breakpoints = Object.keys(minimum) as GridBreakpoint[];

function breakpointAt(width: number, rem: number, overrides: string): GridBreakpoint {
  const defaults = breakpoints.map(key => minimum[key] * rem);
  const custom = overrides.split(",");
  const widths = defaults.map((fallback, index) => {
    const value = custom[index - 1]?.trim();
    const match = /^(\d+(?:\.\d+)?|\.\d+)(px|rem)$/.exec(value ?? "");
    if (!match) return fallback;
    const length = Number(match[1]) * (match[2] === "rem" ? rem : 1);
    return Number.isFinite(length) && length > 0 ? length : fallback;
  });
  // An inverted range would make at least one breakpoint unreachable.
  const limits = widths.every((n, i) => i === 0 || n > widths[i - 1]) ? widths : defaults;
  let result: GridBreakpoint = "xs";
  for (let i = 1; i < breakpoints.length; i++) {
    if (width < limits[i]) break;
    result = breakpoints[i];
  }
  return result;
}

// The root font can change without changing a fixed-size grid. Share one
// measurement box per document, outside the children that CSS Grid places.
const probes = new WeakMap<Document, { element: HTMLElement; users: number }>();
function watchRem(doc: Document, observer: ResizeObserver) {
  let probe = probes.get(doc);
  if (!probe) {
    const element = doc.createElement("div");
    element.setAttribute("aria-hidden", "true");
    element.style.cssText =
      "position:fixed;top:0;left:0;box-sizing:content-box;width:1rem;height:0;margin:0;padding:0;border:0;visibility:hidden;pointer-events:none";
    (doc.body ?? doc.documentElement).append(element);
    probe = { element, users: 0 };
    probes.set(doc, probe);
  }
  const shared = probe;
  shared.users++;
  observer.observe(shared.element);
  return () => {
    if (--shared.users === 0) {
      shared.element.remove();
      probes.delete(doc);
    }
  };
}

// Read the used content width before first paint. The observer subsequently
// supplies fractional CSS pixels directly, independent of transforms.
function contentWidth(element: HTMLDivElement, view: Window) {
  const style = view.getComputedStyle(element);
  if (!style.width.endsWith("px")) return null;
  const width = parseFloat(style.width);
  if (style.boxSizing !== "border-box") return width;
  const edges = [
    style.paddingLeft, style.paddingRight,
    style.borderLeftWidth, style.borderRightWidth,
  ];
  return Math.max(0, edges.reduce((rest, edge) => rest - (parseFloat(edge) || 0), width));
}

export function useGridBreakpoint(
  root: React.RefObject<HTMLDivElement | null>,
  container: boolean
) {
  const [breakpoint, setBreakpoint] = React.useState<GridBreakpoint>("xs");
  useClientLayoutEffect(() => {
    const element = root.current;
    const doc = element?.ownerDocument;
    const view = doc?.defaultView;
    if (!container || !element || !doc || !view) return;

    let width = contentWidth(element, view);
    let last = breakpoint;
    const update = () => {
      if (width == null) return;
      const rem = parseFloat(view.getComputedStyle(doc.documentElement).fontSize);
      const overrides = view.getComputedStyle(element).getPropertyValue("--_ids-grid-breakpoints");
      const next = breakpointAt(width, Number.isFinite(rem) ? rem : 16, overrides);
      if (next === last) return;
      last = next;
      setBreakpoint(next);
    };
    update();
    if (!view.ResizeObserver) return;
    const observer = new view.ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: next, height } = entry.contentRect;
        // Ignore display:none until the grid has a box again.
        if (entry.target === element && (next || height)) width = next;
      }
      update();
    });
    observer.observe(element);
    const release = watchRem(doc, observer);
    // A class or custom property can change without resizing the container.
    const changes = new view.MutationObserver(update);
    for (let node: Element | null = element; node; node = node.parentElement) {
      changes.observe(node, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
    }
    view.addEventListener("resize", update);
    return () => {
      view.removeEventListener("resize", update);
      changes.disconnect();
      observer.disconnect();
      release();
    };
  }, [container]);
  return breakpoint;
}
