import * as React from "react";
import type { Point } from "./image-view";

const SWIPE_DISTANCE = 48;

type Gestures = {
  /** Whether dragging moves the image. Otherwise a finger swipes to the next one. */
  pannable: boolean;
  swipeable: boolean;
  onPan: (delta: Point) => void;
  /**
   * factor multiplies the current scale and the image point under `at` moves to `to`. Points
   * are measured from the center of the stage.
   */
  onZoom: (factor: number, at: Point, to?: Point) => void;
  onSwipe: (step: 1 | -1) => void;
  onToggleZoom: (at: Point) => void;
};

const middle = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const onButton = (target: EventTarget) => !!(target as Element).closest("button");

/** Mouse drag and wheel, touch drag, pinch and swipe on the image area. */
export function useStageGestures(
  stage: React.RefObject<HTMLDivElement | null>,
  gestures: Gestures
) {
  const latest = React.useRef(gestures);
  latest.current = gestures;
  const points = React.useRef(new Map<number, Point>());
  /** Where a finger started, until a second finger or a pannable image rules a swipe out. */
  const swipeStart = React.useRef<Point | null>(null);
  const [swipe, setSwipe] = React.useState(0);
  const [dragging, setDragging] = React.useState(false);

  const fromCenter = (point: Point) => {
    const bounds = stage.current!.getBoundingClientRect();
    return {
      x: point.x - bounds.left - bounds.width / 2,
      y: point.y - bounds.top - bounds.height / 2,
    };
  };

  React.useEffect(() => {
    const element = stage.current;
    if (!element) return;
    // React listens to wheel passively, which would let the browser zoom or go back a page.
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const pixels = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1);
      // A trackpad pinch arrives as small steps with ctrlKey set.
      const amount = pixels * (event.ctrlKey ? 0.01 : 0.002);
      if (!amount) return;
      latest.current.onZoom(
        Math.exp(-Math.min(Math.max(amount, -0.25), 0.25)),
        fromCenter({ x: event.clientX, y: event.clientY })
      );
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [stage]);

  const stopSwipe = () => {
    swipeStart.current = null;
    setSwipe(0);
  };
  const release = (event: React.PointerEvent, cancelled: boolean) => {
    if (!points.current.delete(event.pointerId)) return;
    const start = swipeStart.current;
    stopSwipe();
    if (points.current.size) return;
    setDragging(false);
    if (cancelled || !start) return;
    const x = event.clientX - start.x;
    const y = event.clientY - start.y;
    if (Math.abs(x) >= SWIPE_DISTANCE && Math.abs(x) > Math.abs(y) * 1.5)
      latest.current.onSwipe(x < 0 ? 1 : -1);
  };

  const handlers = {
    onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
      if (event.button !== 0 || points.current.size > 1 || onButton(event.target)) return;
      const point = { x: event.clientX, y: event.clientY };
      points.current.set(event.pointerId, point);
      event.currentTarget.setPointerCapture?.(event.pointerId);
      const { pannable, swipeable } = latest.current;
      if (points.current.size > 1) stopSwipe();
      else if (!pannable && swipeable && event.pointerType !== "mouse")
        swipeStart.current = point;
      setDragging(true);
    },
    onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
      const from = points.current.get(event.pointerId);
      if (!from) return;
      const to = { x: event.clientX, y: event.clientY };
      points.current.set(event.pointerId, to);
      const other = [...points.current].find(([id]) => id !== event.pointerId)?.[1];
      if (other) {
        // Moving and zooming in one step keeps the image under both fingers. Apart, the move
        // would be lost while the image still fits.
        latest.current.onZoom(
          distance(to, other) / Math.max(1, distance(from, other)),
          fromCenter(middle(from, other)),
          fromCenter(middle(to, other))
        );
      } else if (swipeStart.current) setSwipe(to.x - swipeStart.current.x);
      else if (latest.current.pannable)
        latest.current.onPan({ x: to.x - from.x, y: to.y - from.y });
    },
    onPointerUp: (event: React.PointerEvent) => release(event, false),
    onPointerCancel: (event: React.PointerEvent) => release(event, true),
    onDoubleClick(event: React.MouseEvent) {
      if (!onButton(event.target))
        latest.current.onToggleZoom(fromCenter({ x: event.clientX, y: event.clientY }));
    },
  };
  return { handlers, swipe, dragging };
}
