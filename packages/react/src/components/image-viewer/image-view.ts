export type Box = { width: number; height: number };
export type Point = { x: number; y: number };

/** How the current image is shown. The offset runs from the center of the stage to the center of the image. */
export type View = Point & {
  /** Scale against the original pixels. null follows the stage, so the image keeps fitting after a resize or a turn. */
  zoom: number | null;
  /** Quarter turns clockwise. Keeps counting past a full turn so the image never spins back. */
  turns: number;
};

export const initialView: View = { zoom: null, x: 0, y: 0, turns: 0 };

const MAX_ZOOM = 4;
const STEP = 1.25;

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/**
 * What a view looks like on this stage. The offset stops where the image edge meets the
 * stage edge, so no resize, turn or drag can move the image out of sight.
 */
export function layoutView(view: View, image: Box, stage: Box) {
  const sideways = view.turns % 2 !== 0;
  const width = sideways ? image.height : image.width;
  const height = sideways ? image.width : image.height;
  const contain = Math.min(stage.width / width, stage.height / height);
  // Small images stay at their own size instead of being blown up.
  const fit = Math.min(1, contain);
  const max = Math.max(MAX_ZOOM, contain);
  const scale = view.zoom === null ? fit : clamp(view.zoom, fit, max);
  const limitX = Math.max(0, (width * scale - stage.width) / 2);
  const limitY = Math.max(0, (height * scale - stage.height) / 2);
  return {
    scale,
    fit,
    max,
    pannable: limitX > 0.5 || limitY > 0.5,
    x: clamp(view.x, -limitX, limitX),
    y: clamp(view.y, -limitY, limitY),
  };
}

export function panBy(view: View, delta: Point, image: Box, stage: Box): View {
  const from = layoutView(view, image, stage);
  const next = { ...view, x: from.x + delta.x, y: from.y + delta.y };
  const { x, y } = layoutView(next, image, stage);
  return { ...next, x, y };
}

/**
 * Changes the scale and brings the image point under `at` to `to`, both measured from the stage
 * center. Without `to` the point stays where it is.
 */
export function zoomTo(
  view: View,
  scale: number,
  image: Box,
  stage: Box,
  at: Point = { x: 0, y: 0 },
  to: Point = at
): View {
  const from = layoutView(view, image, stage);
  const next = clamp(scale, from.fit, from.max);
  const ratio = next / from.scale;
  const moved = {
    ...view,
    zoom: next <= from.fit ? null : next,
    x: to.x - (at.x - from.x) * ratio,
    y: to.y - (at.y - from.y) * ratio,
  };
  const { x, y } = layoutView(moved, image, stage);
  return { ...moved, x, y };
}

/** The next step of the zoom buttons. Always stops at the original size on the way. */
export function stepScale(scale: number, direction: 1 | -1) {
  const next = direction > 0 ? scale * STEP : scale / STEP;
  const crosses = direction > 0 ? scale < 0.995 && next > 0.995 : scale > 1.005 && next < 1.005;
  return crosses ? 1 : next;
}

/** Turns clockwise around the center of the stage, so the part in view stays in view. */
export const turnView = (view: View): View => ({
  ...view,
  turns: view.turns + 1,
  x: -view.y,
  y: view.x,
});

/** Back to the first view by the shorter way round. */
export const resetView = (view: View): View => ({
  ...initialView,
  turns: Math.round(view.turns / 4) * 4,
});
