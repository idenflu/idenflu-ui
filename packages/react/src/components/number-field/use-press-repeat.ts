import * as React from "react";
import { flushSync } from "react-dom";
import { useClientLayoutEffect } from "../../shared/use-client-layout-effect";

// The pause before a held step button repeats.
const repeatDelay = 400;
// Steps come faster the longer the button has been held, up to 20 a second.
const repeatInterval = (held: number) =>
  held < 1000 ? 120 : held < 2000 ? 80 : 50;

type Hold = {
  button: HTMLButtonElement;
  pointerId: number;
  end: () => void;
};

/**
 * Repeats a step while a pointer holds a button down. A press released before the delay is
 * left to the button's click, so a tap, a keyboard and a screen reader still step once.
 * `step` returns false when nothing more can be stepped.
 */
export function usePressRepeat(
  step: (button: HTMLButtonElement, direction: number) => boolean
) {
  const latestStep = React.useRef(step);
  const hold = React.useRef<Hold | null>(null);
  const repeated = React.useRef(false);
  const lastPointer = React.useRef("");

  useClientLayoutEffect(() => {
    latestStep.current = step;
    // A bound, disabled and readOnly all disable the button under the pointer.
    if (hold.current?.button.disabled) hold.current.end();
  });
  // Also runs when Suspense hides the field, which sends no pointer event.
  useClientLayoutEffect(() => () => hold.current?.end(), []);

  const start = (
    event: React.PointerEvent<HTMLButtonElement>,
    direction: number
  ) => {
    lastPointer.current = event.pointerType;
    if (!event.isPrimary || event.button !== 0) return;
    hold.current?.end();
    repeated.current = false;
    const button = event.currentTarget;
    const view = button.ownerDocument.defaultView;
    if (button.disabled || !view) return;
    const { pointerId, pointerType } = event;
    const shown = button.getClientRects().length > 0;
    let timer: ReturnType<typeof setTimeout>;
    const pressed = performance.now();

    const release = (event: PointerEvent) => {
      if (event.pointerId === pointerId) current.end();
    };
    // A touch stays captured by the button, so moving away sends no leave event.
    const move = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      const { left, right, top, bottom } = button.getBoundingClientRect();
      const { clientX: x, clientY: y } = event;
      if (!(event.buttons & 1) || x < left || x > right || y < top || y > bottom)
        current.end();
    };
    // A context menu opened by another mouse button can swallow the release.
    const menu = () => {
      if (pointerType === "mouse") current.end();
    };
    const current: Hold = {
      button,
      pointerId,
      end: () => {
        clearTimeout(timer);
        view.removeEventListener("pointerup", release, true);
        view.removeEventListener("pointercancel", release, true);
        view.removeEventListener("pointermove", move, true);
        view.removeEventListener("contextmenu", menu, true);
        view.removeEventListener("blur", current.end);
        if (hold.current === current) hold.current = null;
      },
    };
    const repeat = () => {
      const began = performance.now();
      // The field or an ancestor was hidden without unmounting.
      if (button.disabled || (shown && !button.getClientRects().length))
        return current.end();
      let stepped = false;
      // The next step reads what this one renders, as with a held arrow key.
      flushSync(() => {
        stepped = latestStep.current(button, direction);
      });
      if (!stepped) return current.end();
      repeated.current = true;
      // Rendering the step may already have ended the hold.
      // Time spent rendering counts toward the interval, and a stall is never caught up.
      if (hold.current === current)
        timer = setTimeout(
          repeat,
          repeatInterval(Math.round(began - pressed)) -
            (performance.now() - began)
        );
    };

    hold.current = current;
    view.addEventListener("pointerup", release, true);
    view.addEventListener("pointercancel", release, true);
    view.addEventListener("pointermove", move, true);
    view.addEventListener("contextmenu", menu, true);
    // Without capture, so only the window losing focus ends the hold.
    view.addEventListener("blur", current.end);
    timer = setTimeout(repeat, repeatDelay);
  };

  return {
    start,
    leave: (event: React.PointerEvent<HTMLButtonElement>) => {
      const current = hold.current;
      if (
        current?.pointerId === event.pointerId &&
        current.button === event.currentTarget
      )
        current.end();
    },
    /** True for the click that releases a press which already repeated. */
    isRepeatRelease: (event: React.MouseEvent) => {
      // A click from a keyboard or a screen reader has no click count.
      if (!event.detail || !repeated.current) return false;
      repeated.current = false;
      return true;
    },
    /** Keeps a long press from opening a menu; a right click still opens one. */
    preventTouchMenu: (event: React.MouseEvent) => {
      const type =
        (event.nativeEvent as Partial<PointerEvent>).pointerType ??
        lastPointer.current;
      if (type === "touch" || type === "pen") event.preventDefault();
    },
  };
}
