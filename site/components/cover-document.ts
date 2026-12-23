import { holdInert } from "../inert";

/** Applied to the root element while an example covers the document. */
export const expandedExampleClass = "site-example-expanded";

/**
 * Lets a panel cover the document: everything outside the frame becomes inert, the page
 * stops scrolling, the panel takes focus and Escape calls close. Returns the cleanup.
 */
export function coverDocument(
  frame: HTMLElement,
  panel: HTMLElement,
  close: () => void
) {
  // Make everything outside the example inert, from the frame up to the body.
  const releases: Array<() => void> = [];
  for (
    let node: HTMLElement | null = frame;
    node && node !== document.body;
    node = node.parentElement
  ) {
    for (const sibling of node.parentElement?.children || []) {
      if (sibling !== node && sibling instanceof HTMLElement)
        releases.push(holdInert(sibling));
    }
  }
  const root = document.documentElement;
  root.classList.add(expandedExampleClass);
  panel.focus({ preventScroll: true });

  // Listen after the document so popups, cell editors and tooltips close first.
  let searchTimer = 0;
  const escape = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || event.defaultPrevented || event.isComposing)
      return;
    const target = event.target;
    // A filled search box clears its text with the first Escape. Browsers that
    // keep the text close the wide view instead, so Escape always does something.
    if (
      target instanceof HTMLInputElement &&
      target.type === "search" &&
      target.value
    ) {
      const value = target.value;
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(() => {
        if (target.value === value) close();
      });
      return;
    }
    event.preventDefault();
    close();
  };
  window.addEventListener("keydown", escape);
  return () => {
    window.clearTimeout(searchTimer);
    window.removeEventListener("keydown", escape);
    root.classList.remove(expandedExampleClass);
    for (const release of releases) release();
  };
}
