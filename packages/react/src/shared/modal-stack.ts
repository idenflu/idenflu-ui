import type * as React from "react";

type Modal = {
  element: HTMLDialogElement;
  /** Keeps Tab inside the dialog, for content placed in it from another React tree. */
  wrapTab: (event: React.KeyboardEvent<HTMLElement>) => void;
};
type Stack = { modals: Modal[]; listeners: Set<() => void> };
const stacks = new WeakMap<Document, Stack>();

function stackOf(document: Document) {
  let stack = stacks.get(document);
  if (!stack) stacks.set(document, (stack = { modals: [], listeners: new Set() }));
  return stack;
}

/**
 * Registers a shown modal Dialog or Drawer. Listeners run synchronously, so call
 * the returned function before the dialog closes or leaves the document: content
 * placed in it can move out while it is still rendered.
 */
export function enterModal(modal: Modal) {
  const { modals, listeners } = stackOf(modal.element.ownerDocument);
  modals.push(modal);
  listeners.forEach((listener) => listener());
  return () => {
    modals.splice(modals.indexOf(modal), 1);
    listeners.forEach((listener) => listener());
  };
}

/** The last shown modal. Everything outside it is inert. */
export const topModal = (document: Document): Modal | undefined =>
  stackOf(document).modals.slice(-1)[0];

export function subscribeModals(document: Document, listener: () => void) {
  const { listeners } = stackOf(document);
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
