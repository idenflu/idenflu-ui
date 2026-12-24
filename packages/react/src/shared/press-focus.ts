type Press = {
  /** The last input was a press, not a key. */
  last: boolean;
  /** The control that press landed on. */
  control: HTMLElement | null;
};
const presses = new WeakMap<Document, Press>();

const controls = "a[href],button,input,select,textarea,summary,[tabindex]";
/** Browsers always mark these while they have focus, so the mark says nothing about the input. */
const textEntry =
  'textarea,[contenteditable]:not([contenteditable="false"]),input:not([type="button"],[type="checkbox"],[type="color"],[type="file"],[type="image"],[type="radio"],[type="range"],[type="reset"],[type="submit"])';

/** Focus without the ring. The DOM types do not list focusVisible yet. */
const quietly: FocusOptions & { focusVisible: boolean } = {
  preventScroll: true,
  focusVisible: false,
};

/**
 * Follows how the user operates the page. The two listeners stay for the life of the
 * document, so a dialog that mounts later still knows how it was opened.
 */
export function trackPress(document: Document) {
  if (presses.has(document)) return;
  const press: Press = { last: false, control: null };
  presses.set(document, press);
  const pressed = (event: Event) => {
    press.last = true;
    press.control =
      (event.target as Element | null)?.closest?.<HTMLElement>(controls) ?? null;
  };
  // The first dialog of the page can mount because of a press these listeners missed.
  // React renders it while the click is still being handled.
  const event = document.defaultView?.event;
  if (event?.type === "click" && (event as MouseEvent).detail > 0)
    pressed(event);
  document.addEventListener("pointerdown", pressed, true);
  document.addEventListener("keydown", () => void (press.last = false), true);
}

/**
 * Safari does not focus a pressed button, so closing a dialog would return focus to the
 * area around it. Call before the dialog opens to focus the button as other browsers do.
 */
export function focusPressedControl(document: Document) {
  const press = presses.get(document);
  const { activeElement: active, body } = document;
  const control = press?.control;
  if (!press?.last || !control || active === control) return;
  if (active && active !== body && !active.contains(control)) return;
  control.focus(quietly);
}

/**
 * Safari draws the keyboard focus ring wherever a script or a dialog moves focus, even
 * after a press. Focuses the same element again without it. Nothing else changes, so the
 * page does not hear about it: an onBlur would report a field the user has not left.
 */
export function hidePressedRing(document: Document) {
  const active = document.activeElement as HTMLElement | null;
  const view = document.defaultView;
  if (
    !view ||
    !presses.get(document)?.last ||
    !active ||
    active === document.body ||
    active.matches(textEntry) ||
    !active.matches(":focus-visible")
  )
    return;
  const types = ["blur", "focusout", "focus", "focusin"];
  const mute = (event: Event) => event.stopImmediatePropagation();
  for (const type of types) view.addEventListener(type, mute, true);
  try {
    active.blur();
    active.focus(quietly);
  } finally {
    for (const type of types) view.removeEventListener(type, mute, true);
  }
}
