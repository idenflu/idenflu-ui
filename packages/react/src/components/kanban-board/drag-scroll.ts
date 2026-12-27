/** Distance from an edge where a drag keeps scrolling, and the travel of one frame. */
const edge = 40;
const speed = 8;

/** -1 or 1 once the pointer has moved toward an edge and is close to it, otherwise 0. */
const direction = (at: number, start: number, low: number, high: number) =>
  at < low + edge && at < start ? -1 : at > high - edge && at > start ? 1 : 0;

/**
 * Scrolls every scroll area around `from` that has the pointer near its edge: the column,
 * the board, an app panel and the page. A card picked up near an edge does not scroll until
 * it moves toward that edge. Returns whether anything moved.
 */
export function scrollTowardPointer(
  from: Element,
  pointer: { x: number; y: number; startX: number; startY: number }
): boolean {
  const { x, y, startX, startY } = pointer;
  const page = from.ownerDocument.scrollingElement;
  const view = from.ownerDocument.defaultView!;
  let moved = false;
  for (let element: Element | null = from; element; element = element.parentElement) {
    const isPage = element === page;
    const style = view.getComputedStyle(element);
    const scrolls = (overflow: string) => isPage || /auto|scroll/.test(overflow);
    const box = isPage
      ? { left: 0, top: 0, right: element.clientWidth, bottom: view.innerHeight }
      : element.getBoundingClientRect();
    const { scrollLeft, scrollTop } = element;
    if (scrolls(style.overflowX))
      element.scrollLeft += speed * direction(x, startX, box.left, box.right);
    if (scrolls(style.overflowY))
      element.scrollTop += speed * direction(y, startY, box.top, box.bottom);
    if (element.scrollLeft !== scrollLeft || element.scrollTop !== scrollTop) moved = true;
  }
  return moved;
}

/**
 * Brings an element into view. A long column measures its cards after they appear, which moves
 * them for a few frames, so `frames` repeats it. Returns a function that ends it.
 */
export function followIntoView(find: () => Element | null | undefined, frames: number) {
  let frame = 0;
  let view: Window | null | undefined;
  const step = (left: number) => {
    const element = find();
    element?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    view = element?.ownerDocument.defaultView;
    frame = (left > 0 && view?.requestAnimationFrame(() => step(left - 1))) || 0;
  };
  step(frames);
  return () => view?.cancelAnimationFrame(frame);
}
/** Enough for the cards to appear, to be measured and to be placed again. */
export const measureFrames = 6;
