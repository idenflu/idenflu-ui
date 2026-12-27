import * as React from "react";
import { flushSync } from "react-dom";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";
import type { ChartValue } from "./chart-math";

interface Run {
  ids: string;
  values: readonly ChartValue[];
  /** Where each value starts, as a part of the scale. */
  from: readonly ChartValue[];
  /** How much of the chart was already shown when this motion started. */
  reveal: number;
  /** null at rest. */
  progress: number | null;
}

/** Where the final shapes are drawn at once. */
const still = "print, (prefers-reduced-motion: reduce)";

const same = (a: readonly ChartValue[], b: readonly ChartValue[]) => a.length === b.length && a.every((value, index) => value === b[index]);

/**
 * Draws the shapes of a chart on their way to its values. Everything else in the chart uses the values
 * themselves. Only this part renders for each frame, always with the latest size, colors and selection.
 */
export function ChartShapes({ motion, seen, ids, values, scale, reveal, children }: {
  motion: boolean;
  /** Kept by the chart, so shapes that come back after it had no width do not appear a second time. */
  seen: React.MutableRefObject<boolean>;
  /** One id per value. Values only move while the ids and their order stay the same. */
  ids: readonly string[];
  values: readonly ChartValue[];
  /** Range the values are drawn in. A value moves from its old place in the plot, also when the axis changes. */
  scale: { min: number; max: number };
  /** Outline of what is visible while the chart first appears, for shapes that use `clip`. */
  reveal?: (shown: number) => string;
  /** `shown` runs from 0 to 1 while the chart first appears. */
  children: (values: readonly ChartValue[], clip: string | undefined, shown: number) => React.ReactNode;
}) {
  const id = `${React.useId().replace(/[^\w-]/g, "")}-reveal`;
  const root = React.useRef<SVGGElement>(null);
  const key = JSON.stringify(ids), size = scale.max - scale.min;
  const partsOf = (list: readonly ChartValue[]) => list.map((value) => (value === null ? null : (value - scale.min) / size));
  const [run, setRun] = React.useState<Run>(() => ({
    ids: key, values, from: partsOf(values), reveal: 0, progress: motion && !seen.current ? 0 : null,
  }));
  const painted = React.useRef<Pick<Run, "from" | "reveal">>(run);

  let now = run;
  if (run.ids !== key || !same(run.values, values)) {
    const follows = motion && run.ids === key && new Set(ids).size === ids.length;
    now = { ...painted.current, ids: key, values, progress: follows ? 0 : null };
  } else if (!motion && run.progress !== null) {
    now = { ...run, progress: null };
  }
  if (now !== run) setRun(now);

  const { from, progress } = now, moving = progress !== null;
  const shown = moving ? now.reveal + (1 - now.reveal) * progress : 1;
  // A missing value has no place to move from or to.
  const drawn = moving ? values.map((value, index) => {
    const part = from[index];
    if (value === null || part === null) return value;
    const start = scale.min + part * size;
    return start + (value - start) * progress;
  }) : values;

  useClientLayoutEffect(() => {
    seen.current = true;
    painted.current = { from: partsOf(drawn), reveal: shown };
  });
  useClientLayoutEffect(() => {
    const element = root.current, view = element?.ownerDocument.defaultView;
    if (!moving || !element || !view) return;
    const move = (next: number | null) => setRun((run) => (run.from === from ? { ...run, progress: next } : run));
    const quiet = view.matchMedia?.(still);
    const { animationDuration, animationTimingFunction } = view.getComputedStyle(element);
    // Engines write computed times in s or ms.
    const duration = parseFloat(animationDuration) * (animationDuration.endsWith("ms") ? 1 : 1000);
    if (!quiet || quiet.matches || !duration || !element.animate) { move(null); return; }
    // An animation without keyframes is the clock, so the browser reads the easing of the motion scale.
    const clock = element.animate([], { duration, easing: animationTimingFunction });
    let frame = 0;
    const tick = () => {
      const next = clock.effect?.getComputedTiming().progress ?? null;
      move(next);
      if (next !== null) frame = view.requestAnimationFrame(tick);
    };
    frame = view.requestAnimationFrame(tick);
    // Paper takes what is drawn when the event ends.
    const finish = () => flushSync(() => move(null));
    quiet.addEventListener("change", finish);
    view.addEventListener("beforeprint", finish);
    return () => {
      view.cancelAnimationFrame(frame);
      clock.cancel();
      quiet.removeEventListener("change", finish);
      view.removeEventListener("beforeprint", finish);
    };
  }, [from, moving]);

  const clips = reveal && shown < 1;
  return (
    <g ref={root} className="idsChart-shapes" data-enter={(moving && now.reveal === 0) || undefined}>
      {clips && <clipPath id={id}><path d={reveal(shown)} /></clipPath>}
      {children(drawn, clips ? `url(#${id})` : undefined, shown)}
    </g>
  );
}
