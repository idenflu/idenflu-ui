import { composite, parseColor, type Rgba } from "./contrast";

/** The background painted behind an element: its own color over its ancestors' until an opaque one. */
export function paintedBackground(element: Element | null): Rgba | null {
  const layers: (Rgba | null)[] = [];
  for (let node = element; node; node = node.parentElement) {
    const layer = parseColor(getComputedStyle(node).backgroundColor);
    layers.push(layer);
    if (!layer || layer[3] >= 1) break;
  }
  return composite(layers);
}
