import * as React from "react";

type Presses = {
  fields: number;
  active: boolean;
  waiting: Set<() => void>;
  stop: () => void;
};

const documents = new WeakMap<Document, Presses>();
// A release can be missed, for example after a context menu, so any later pointer or
// key event without a held button also ends the press.
const endings = ["pointerup", "pointercancel", "mouseup", "pointermove", "keydown"];

/** Follows presses anywhere in the document while at least one field is mounted. */
function watchPresses(document: Document) {
  let presses = documents.get(document);
  if (!presses) {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const finish = () => {
      for (const type of endings) document.removeEventListener(type, end, true);
      const waiting = [...created.waiting];
      created.waiting.clear();
      created.active = false;
      waiting.forEach((show) => show());
    };
    const end = (event: Event) => {
      if ((event as PointerEvent).buttons) return;
      clearTimeout(timer);
      // The click is dispatched in the same task as the release.
      timer = setTimeout(finish, 0);
    };
    const start = () => {
      clearTimeout(timer);
      created.active = true;
      for (const type of endings) document.addEventListener(type, end, true);
    };
    const created: Presses = {
      fields: 0,
      active: false,
      waiting: new Set(),
      stop: () => {
        clearTimeout(timer);
        for (const type of endings) document.removeEventListener(type, end, true);
        document.removeEventListener("pointerdown", start, true);
        document.removeEventListener("mousedown", start, true);
        documents.delete(document);
      },
    };
    // Touch screens send the mousedown that moves focus after the pointer was released.
    document.addEventListener("pointerdown", start, true);
    document.addEventListener("mousedown", start, true);
    documents.set(document, (presses = created));
  }
  return presses;
}

/**
 * Error state of a field that checks its value when focus leaves.
 *
 * A press moves focus before the click. Drawing an error at that moment pushes the
 * pressed button away from the pointer and the browser drops the click, so
 * `showAfterPress` waits until the press is over. `show` is immediate and replaces an
 * error that is still waiting.
 */
export function useFieldError<T extends string>(
  control: React.RefObject<HTMLElement | null>
) {
  const [error, setError] = React.useState<T | "">("");
  const presses = React.useRef<Presses | null>(null);
  const waiting = React.useRef<(() => void) | null>(null);
  const cancel = () => {
    if (waiting.current) presses.current?.waiting.delete(waiting.current);
    waiting.current = null;
  };
  React.useEffect(() => {
    const document = control.current?.ownerDocument;
    if (!document) return;
    const current = watchPresses(document);
    current.fields++;
    presses.current = current;
    return () => {
      cancel();
      presses.current = null;
      if (!--current.fields) current.stop();
    };
  }, [control]);
  const show = (next: T | "") => {
    cancel();
    setError(next);
  };
  const showAfterPress = (next: T | "") => {
    if (!presses.current?.active) return show(next);
    cancel();
    waiting.current = () => {
      waiting.current = null;
      setError(next);
    };
    presses.current.waiting.add(waiting.current);
  };
  return [error, show, showAfterPress] as const;
}
