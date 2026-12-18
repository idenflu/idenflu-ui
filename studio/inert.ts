// The mobile menu and a wide example can both disable the sidebar across a resize.
// Restore the previous state only after the last owner releases it.
const holds = new WeakMap<HTMLElement, { count: number; initial: boolean }>();

export function holdInert(element: HTMLElement) {
  const hold = holds.get(element) ?? { count: 0, initial: element.inert };
  holds.set(element, hold);
  hold.count++;
  element.inert = true;
  return () => {
    if (--hold.count > 0) return;
    element.inert = hold.initial;
    holds.delete(element);
  };
}
