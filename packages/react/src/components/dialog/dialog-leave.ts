/** Where the dialog is on screen, or undefined while it has no box. */
export const readPlace = (dialog: HTMLElement) =>
  dialog.getClientRects().length ? dialog.getBoundingClientRect() : undefined;

/**
 * Ending the scroll lock brings the page scrollbar back and narrows the viewport, which
 * would move a dialog that is still fading out. Keeps it where it was until it is gone.
 * The offset is added to the closing motion and to any transform from the app.
 * Returns a function that ends it, for a dialog opened again while it closes.
 */
export const holdPlace = (dialog: HTMLElement, x: number, y: number) => {
  if ((!x && !y) || !dialog.getAnimations) return;
  const leaving = dialog
    .getAnimations()
    .filter((animation) => "transitionProperty" in animation);
  // Without a closing motion the dialog is already gone.
  if (!leaving.length) return;
  // Not translate: an animation on it would replace the closing motion's transition.
  const offset = `translate(${x}px, ${y}px)`;
  const hold = dialog.animate(
    { transform: [offset, offset] },
    { duration: 0, fill: "forwards", composite: "add" }
  );
  const release = () => hold.cancel();
  void Promise.all(
    leaving.map((animation) => animation.finished.catch(() => undefined))
  ).then(release);
  return release;
};
