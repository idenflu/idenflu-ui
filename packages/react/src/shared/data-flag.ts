/** Keep imperative flags consistent with JSX data-*={active || undefined}. */
export function setDataFlag(
  element: Element | null | undefined,
  name: `data-${string}`,
  active: boolean
) {
  if (!element) return;
  if (active) {
    if (element.getAttribute(name) !== "true") element.setAttribute(name, "true");
  } else {
    element.removeAttribute(name);
  }
}
