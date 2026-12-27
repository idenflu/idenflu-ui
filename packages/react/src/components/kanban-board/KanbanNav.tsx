import * as React from "react";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import { columnElements } from "./use-kanban-move";

export interface NavColumn {
  id: string;
  title: string;
  color?: string;
  count: string;
}

/** Buttons that bring a column into view. Shown only while the columns are wider than the board. */
export function KanbanNav({
  board,
  columns,
  layout,
  label,
  onSelect,
}: {
  board: React.RefObject<HTMLDivElement | null>;
  columns: readonly NavColumn[];
  /** Changes with everything that changes the width of the columns. */
  layout: string;
  label: string;
  onSelect: (columnId: string) => void;
}) {
  // The indexes of the columns in view, or null while all of them fit.
  const [view, setView] = React.useState<string | null>(null);
  // The board comes after this in the document, so its ref is still empty in the first effect.
  const [mounted, setMounted] = React.useState(false);
  useClientLayoutEffect(() => setMounted(true), []);
  useClientLayoutEffect(() => {
    const element = board.current;
    const win = element?.ownerDocument.defaultView;
    if (!element || !win) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      if (element.scrollWidth <= element.clientWidth + 1) {
        setView(null);
        return;
      }
      const area = element.getBoundingClientRect();
      const visible = columnElements(element).flatMap((column, index) => {
        const box = column.getBoundingClientRect();
        const width = Math.min(box.right, area.right) - Math.max(box.left, area.left);
        return width > box.width / 2 ? [index] : [];
      });
      setView(visible.join(" "));
    };
    const later = () => {
      frame ||= win.requestAnimationFrame(measure);
    };
    measure();
    const observer = win.ResizeObserver && new win.ResizeObserver(later);
    observer?.observe(element);
    element.addEventListener("scroll", later, { passive: true });
    return () => {
      win.cancelAnimationFrame(frame);
      observer?.disconnect();
      element.removeEventListener("scroll", later);
    };
  }, [layout, mounted]);
  if (view === null) return null;
  const current = new Set(view.split(" "));
  return (
    <div role="group" aria-label={label} className="idsKanbanBoard-nav">
      {columns.map(({ id, title, color, count }, index) => (
        <button
          key={id}
          type="button"
          className="idsKanbanBoard-navItem"
          aria-current={current.has(String(index)) ? "true" : undefined}
          onClick={() => onSelect(id)}
        >
          {color && (
            <span className="idsKanbanBoard-dot" data-color={color} aria-hidden="true" />
          )}
          {title}
          <span className="idsKanbanBoard-navCount">{count}</span>
        </button>
      ))}
    </div>
  );
}
