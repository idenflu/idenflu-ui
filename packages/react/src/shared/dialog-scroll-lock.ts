type ScrollLock = { count: number; restore: () => void; restorePosition: () => void };
const locks = new WeakMap<Document, ScrollLock>();

function preserveStyles(
  element: HTMLElement,
  properties: readonly string[],
  declarationOrder: readonly string[] = []
) {
  const read = (property: string) => ({
    value: element.style.getPropertyValue(property),
    priority: element.style.getPropertyPriority(property),
  });
  const original = new Map(properties.map(property => [property, read(property)]));
  const order = [...new Set([...declarationOrder, ...properties])];

  return () => {
    const values = order.map(property => original.get(property) ?? read(property));
    order.forEach(property => element.style.removeProperty(property));
    order.forEach((property, index) => {
      const { value, priority } = values[index];
      if (value) element.style.setProperty(property, value, priority);
    });
  };
}

/** Share a document lock across modal instances and restore only the styles we own. */
export function lockDialogScroll(document: Document) {
  let lock = locks.get(document);
  if (!lock) {
    const root = document.documentElement;
    const body = document.body;
    const win = document.defaultView;
    const x = win?.scrollX ?? 0, y = win?.scrollY ?? 0;
    const restorePosition = () => {
      if (win && (win.scrollX !== x || win.scrollY !== y)) win.scrollTo({left:x, top:y, behavior:'instant'});
    };
    const before = root.getBoundingClientRect();
    const computed = win?.getComputedStyle(root);
    const padding = { left: computed?.paddingLeft || '0px', right: computed?.paddingRight || '0px' };
    const overflow = ['overflow', 'overflow-x', 'overflow-y'];
    const restoreRoot = preserveStyles(root, [...overflow, 'scrollbar-gutter']);
    const restoreBody = body ? preserveStyles(body, overflow) : () => {};

    root.style.setProperty('scrollbar-gutter', 'auto', 'important');
    root.style.setProperty('overflow', 'hidden', 'important');
    body?.style.setProperty('overflow', 'hidden', 'important');

    // Keep the background's content edges in place while the top layer spans the viewport.
    const after = root.getBoundingClientRect();
    const expansion = { left: before.left - after.left, right: after.right - before.right };
    const sides = (['left', 'right'] as const).filter(side => expansion[side] > 0);
    // Logical and physical padding properties can overlap, so keep their original cascade order.
    const paddingOrder = sides.length ? Array.from(root.style).filter(property => property.startsWith('padding-')) : [];
    const restorePadding = preserveStyles(
      root,
      sides.flatMap(side => [`padding-${side}`, `--ids-scroll-lock-${side}`]),
      paddingOrder
    );
    for (const side of sides) {
      root.style.setProperty(`padding-${side}`, `calc(${padding[side]} + ${expansion[side]}px)`, 'important');
      root.style.setProperty(`--ids-scroll-lock-${side}`, `${expansion[side]}px`);
    }

    lock = {
      count: 0,
      restore: () => {
        restorePadding();
        restoreRoot();
        restoreBody();
        restorePosition();
      },
      restorePosition,
    };
    locks.set(document, lock);
  }
  lock.count++;
  const current = lock;
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    if (--current.count === 0) {
      current.restore();
      locks.delete(document);
    }
  };
  return {release, restorePosition:current.restorePosition};
}
