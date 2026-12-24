/**
 * Slides a decorative indicator from one item to another and hides it once it arrives, so the
 * item's own style marks the selection at rest. The indicator's CSS transition decides the timing;
 * without one, as with reduced motion, it stays hidden. Returns a cleanup for the next change.
 */
export function slideIndicator<Item extends HTMLElement>(
  bar: HTMLElement,
  from: Item,
  to: Item,
  place: (bar: HTMLElement, item: Item) => void
): (() => void) | undefined {
  // On rapid changes, let the running transition retarget from its current position.
  if (bar.hidden) {
    place(bar, from);
    bar.hidden = false;
    void bar.offsetWidth; // Establish the starting position before setting the target.
  }
  place(bar, to);
  const transitions = bar.getAnimations();
  if (!transitions.length) {
    bar.hidden = true;
    return;
  }
  let active = true;
  Promise.allSettled(transitions.map((animation) => animation.finished)).then(() => {
    if (active) bar.hidden = true;
  });
  return () => {
    active = false;
  };
}
