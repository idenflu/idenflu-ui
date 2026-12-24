/**
 * Keeps the toast region off the action buttons of the modal it is shown in, so
 * a toast that stays open never blocks saving or closing. The region keeps its
 * own position otherwise. Returns a function that restores that position.
 */
export function clearActions(region: HTMLElement, dialog: HTMLElement) {
  const view = dialog.ownerDocument.defaultView;
  let lift = 0;
  const update = () => {
    const panel = dialog.getBoundingClientRect();
    // Measure where an opening panel ends up, so the region does not follow it.
    const [x = 0, y = 0] = dialog.getAnimations?.().length
      ? getComputedStyle(dialog).translate.split(" ").map((value) => parseFloat(value) || 0)
      : [];
    const box = region.getBoundingClientRect();
    const top = box.top + lift;
    const bottom = box.bottom + lift;
    let next = 0;
    dialog.querySelectorAll("[data-ids-dialog-actions]").forEach((actions) => {
      const row = actions.getBoundingClientRect();
      const start = Math.max(row.top, panel.top) - y;
      const end = Math.min(row.bottom, panel.bottom) - y;
      if (
        start < end &&
        top < end &&
        bottom > start &&
        box.left < row.right - x &&
        box.right > row.left - x
      )
        next = Math.max(next, bottom - start);
    });
    next = Math.min(next, Math.max(0, top));
    if (next === lift) return;
    lift = next;
    region.style.translate = lift ? `0 ${-lift}px` : "";
  };
  update();
  const observer =
    typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
  observer?.observe(region);
  observer?.observe(dialog);
  dialog.querySelectorAll("[data-ids-dialog-actions]").forEach((row) => observer?.observe(row));
  view?.addEventListener("resize", update);
  dialog.addEventListener("scroll", update, true);
  return () => {
    observer?.disconnect();
    view?.removeEventListener("resize", update);
    dialog.removeEventListener("scroll", update, true);
    region.style.translate = "";
  };
}
