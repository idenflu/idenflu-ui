import * as React from "react";
import { Button, Chip } from "@idenflu/idf-ui-react";

// Range names only. Their widths are not repeated here: each Grid container reports the range it
// applies in data-ids-grid-breakpoint, after its root font size and CSS overrides.
const ranges = ["xs", "sm", "md", "lg", "xl"] as const;

type Reading = { width: number; breakpoint: string; columns: number; rem: number };

/** Used width without padding and border: the content width a Grid chooses its range by. */
function contentWidth(element: HTMLElement) {
  const style = getComputedStyle(element);
  const width = parseFloat(style.width) || 0;
  if (style.boxSizing !== "border-box") return width;
  const edges = [style.paddingLeft, style.paddingRight, style.borderLeftWidth, style.borderRightWidth];
  return Math.max(0, edges.reduce((rest, edge) => rest - (parseFloat(edge) || 0), width));
}

const px = (value: number) => `${Math.round(value * 100) / 100}px`;
const sameReading = (a: Reading | null, b: Reading | null) =>
  a === b || (!!a && !!b && a.width === b.width && a.breakpoint === b.breakpoint && a.columns === b.columns && a.rem === b.rem);

export type PreviewStage = { className?: string } & { [attribute: `data-${string}`]: string | undefined };

/**
 * Documentation-only frame that resizes an example by pointer or keyboard and shows the width it
 * gives the example. When the example has a Grid container, it also reports what the first one
 * measured; without one it names no range. The example's own code stays unchanged, so copied code
 * never includes this tool. Resizing only changes the frame's width: fields keep their
 * values and the focused element keeps focus.
 */
export function PreviewWidth({ label, limit, minWidth = 160, region, className, areaClassName, stage: stageProps, children }: {
  /** Names the resize handle, such as "Grid 예제 너비". */
  label: string;
  /** The max width the example applies to its Grid, such as "640px" or "100%". */
  limit?: string;
  /** Stop dragging before fixed-width controls in the example would overflow. */
  minWidth?: number;
  /** Names the example's area as a region. The width tools stay outside it. */
  region?: string;
  className?: string;
  areaClassName?: string;
  /** Attributes of the box around the example and the handle, such as the theme they are shown in. */
  stage?: PreviewStage;
  children: React.ReactNode;
}) {
  const stage = React.useRef<HTMLDivElement>(null);
  const area = React.useRef<HTMLDivElement>(null);
  const handle = React.useRef<HTMLDivElement>(null);
  const unit = React.useRef<HTMLSpanElement>(null);
  const drag = React.useRef<{ pointer: number; x: number; width: number } | null>(null);
  const areaId = React.useId();
  // null keeps the natural width: the space the document gives the example.
  const [width, setWidth] = React.useState<number | null>(null);
  const [available, setAvailable] = React.useState(0);
  const [areaWidth, setAreaWidth] = React.useState(0);
  const [reading, setReading] = React.useState<Reading | null>(null);

  // Before paint, so the first frame already shows the measured width.
  React.useLayoutEffect(() => {
    const frame = stage.current, box = area.current, bar = handle.current, rem = unit.current;
    const view = frame?.ownerDocument.defaultView;
    if (!frame || !box || !bar || !rem || !view?.ResizeObserver) return;
    let observed: HTMLElement | null = null;
    const sizes = new view.ResizeObserver(() => update());
    const update = () => {
      setAvailable(Math.max(0, Math.round(contentWidth(frame) - bar.offsetWidth)));
      setAreaWidth(box.getBoundingClientRect().width);
      const grid = box.querySelector<HTMLElement>("[data-ids-grid-breakpoint]");
      if (grid !== observed) {
        if (observed) sizes.unobserve(observed);
        if (grid) sizes.observe(grid);
        observed = grid;
      }
      const next = grid ? {
        width: contentWidth(grid),
        breakpoint: grid.dataset.idsGridBreakpoint ?? "",
        columns: getComputedStyle(grid).gridTemplateColumns.split(" ").filter(Boolean).length,
        rem: parseFloat(getComputedStyle(frame.ownerDocument.documentElement).fontSize),
      } : null;
      setReading((current) => (sameReading(current, next) ? current : next));
    };
    update();
    sizes.observe(frame);
    sizes.observe(box);
    // A 1rem box resizes when the root font size changes, even if no Grid does.
    sizes.observe(rem);
    // Grid reports its own range changes. A replacement grid may have the same dimensions.
    const changes = new view.MutationObserver(update);
    changes.observe(box, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-ids-grid-breakpoint", "style"] });
    return () => { sizes.disconnect(); changes.disconnect(); };
  }, []);

  const minimumWidth = Math.min(minWidth, available);
  const resize = (next: number) => setWidth(Math.round(Math.min(available, Math.max(minimumWidth, next))));
  // The width on screen: a requested width larger than the space is shown narrower.
  const shown = Math.round(areaWidth);
  // Keys start from the requested width right away, so quick presses do not wait for a measurement.
  const current = () => Math.min(width ?? shown, available);
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? 10 : 1;
    const moves: Record<string, () => number> = {
      ArrowLeft: () => current() - step, ArrowDown: () => current() - step,
      ArrowRight: () => current() + step, ArrowUp: () => current() + step,
      PageDown: () => current() - 50, PageUp: () => current() + 50,
      Home: () => minimumWidth, End: () => available,
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    resize(move());
  };

  const limitPx = limit?.endsWith("px") ? parseFloat(limit) : null;
  const narrower = reading != null && limitPx != null && reading.width + 0.5 < limitPx;
  const valueText = [
    `영역 ${px(shown)}`,
    ...(reading ? [`Grid 콘텐츠 ${px(reading.width)}`, `${reading.breakpoint} 구간`, `${reading.columns}열`] : []),
  ].join(" · ");

  return (
    <div className={["preview-width", className].filter(Boolean).join(" ")} data-preview-width={reading ? reading.width : undefined} data-preview-breakpoint={reading?.breakpoint}>
      <div className="preview-width-bar">
        {reading && (
          <div className="preview-width-reading">
            <p className="preview-width-summary">
              <span>Grid 콘텐츠 <strong>{px(reading.width)}</strong></span>
              <span>{reading.columns}열</span>
              <span>루트 글꼴 {px(reading.rem)}</span>
              {limit && <span>최대 너비 {limitPx == null ? "제한 없음" : px(limitPx)}{narrower ? " · 가용 공간이 더 좁아 실제 너비로 배치" : ""}</span>}
            </p>
            <ol className="preview-width-ranges" aria-label="Grid 구간">
              {ranges.map((range) => (
                <li key={range} aria-current={reading.breakpoint === range ? "true" : undefined}>
                  <Chip size="sm" color={reading.breakpoint === range ? "primary" : "neutral"} variant={reading.breakpoint === range ? "fill" : "outline"}>
                    {range}{reading.breakpoint === range ? " · 적용 중" : ""}
                  </Chip>
                </li>
              ))}
            </ol>
          </div>
        )}
        <div className="preview-width-actions">
          <span className="preview-width-size">영역 {px(shown)}{width == null ? " · 원래 너비" : ""}</span>
          <Button size="sm" variant="outline" onClick={() => setWidth(null)}>원래 너비로</Button>
        </div>
      </div>
      <div ref={stage} {...stageProps} className={["preview-width-stage", stageProps?.className].filter(Boolean).join(" ")}>
        <div ref={area} id={areaId} role={region ? "region" : undefined} aria-label={region}
          className={["preview-width-area", areaClassName].filter(Boolean).join(" ")} data-resized={width == null ? undefined : ""}
          style={width == null ? undefined : { width: `${width}px` }}>
          {children}
        </div>
        <div
          ref={handle}
          role="separator"
          tabIndex={0}
          aria-orientation="vertical"
          aria-label={label}
          aria-controls={areaId}
          aria-valuemin={minimumWidth}
          aria-valuemax={available}
          aria-valuenow={shown}
          aria-valuetext={valueText}
          className="preview-width-handle"
          onKeyDown={onKeyDown}
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            // Keeps focus where it was, so a field being edited stays focused while dragging.
            event.preventDefault();
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = { pointer: event.pointerId, x: event.clientX, width: current() };
          }}
          onPointerMove={(event) => {
            const start = drag.current;
            if (start?.pointer === event.pointerId) resize(start.width + event.clientX - start.x);
          }}
          onPointerUp={() => { drag.current = null; }}
          onPointerCancel={() => { drag.current = null; }}
          onLostPointerCapture={() => { drag.current = null; }}
        />
        <span ref={unit} className="preview-width-unit" aria-hidden="true" />
      </div>
    </div>
  );
}
