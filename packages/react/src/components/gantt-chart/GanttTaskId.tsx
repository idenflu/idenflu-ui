import * as React from "react";
import { WarningFillIcon } from "../../icons";
import type { GanttChartMessages } from "../locale/gantt-chart-messages";
import { useTooltipPosition } from "../tooltip/tooltip-position";
import { tooltipClasses, tooltipContent } from "../tooltip/tooltip-styles";

/** Time in ms to read whether an ID was copied. */
const noticeTime = 2000;

interface Notice { key: string; message: string; failed: boolean }

/** The ID of a row, which copies itself. On the keyboard the row takes Ctrl or Command with C instead. */
export function GanttTaskId({ id, label, onCopy }: { id: string; label: string; onCopy: () => void }) {
  return (
    <button
      type="button"
      tabIndex={-1}
      className="idsGanttChart-taskId"
      aria-label={label}
      onClick={(event) => {
        // Copying does not select the row.
        event.stopPropagation();
        onCopy();
      }}
    >
      {id}
    </button>
  );
}

/** Writes to the clipboard and tells how it went. Only the last request reports. */
export function useTaskIdCopy({ root, text, say }: {
  root: React.RefObject<HTMLElement | null>;
  text: Required<GanttChartMessages>;
  say: (message: string) => void;
}) {
  const [notice, setNotice] = React.useState<Notice | null>(null);
  const request = React.useRef(0), pending = React.useRef<string | null>(null);
  React.useEffect(() => () => { request.current += 1; }, []);
  React.useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), noticeTime);
    return () => clearTimeout(timer);
  }, [notice]);
  return {
    notice,
    hide: () => setNotice(null),
    async copy(key: string, id: string) {
      const asked = `${key} ${id}`;
      // A second press while the first one is written changes nothing.
      if (pending.current === asked) return;
      pending.current = asked;
      request.current += 1;
      const own = request.current;
      let failed = false;
      try {
        // Pages without https have no clipboard.
        await root.current!.ownerDocument.defaultView!.navigator.clipboard.writeText(id);
      } catch {
        failed = true;
      }
      if (own !== request.current) return;
      pending.current = null;
      const message = failed ? text.taskIdNotCopied : text.taskIdCopied(id);
      setNotice({ key, message, failed });
      say(message);
    },
  };
}

/** The result beside the ID. The live region of the chart reads it out. */
export function GanttCopyNotice({ notice: { message, failed }, row }: { notice: Notice; row: () => HTMLElement | null }) {
  const anchor = React.useRef<HTMLElement | null>(null), bubble = React.useRef<HTMLSpanElement>(null);
  anchor.current = row()?.querySelector<HTMLElement>(".idsGanttChart-taskId") ?? null;
  // The hint of the row stands above it.
  useTooltipPosition(true, "bottom", anchor, bubble);
  return (
    <div aria-hidden="true" className="idsGanttChart-details">
      <span className={tooltipClasses()} data-open="true">
        <span ref={bubble} className={tooltipContent()}>
          <span className="idsGanttChart-detail" data-copy="true" data-invalid={failed || undefined}>
            {failed && <WarningFillIcon />}
            <span>{message}</span>
          </span>
        </span>
      </span>
    </div>
  );
}
