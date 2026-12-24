import { hidePressedRing } from "../../shared/press-focus";

const candidates =
  'a[href],button,input:not([type="hidden"]),select,textarea,[tabindex]';
// Node.DOCUMENT_POSITION_* without relying on a global Node.
const PRECEDING = 2,
  FOLLOWING = 4;

/** One sequential focus stop. A radio group is entered on its checked radio, or on its first or last radio. */
type TabStop = { forward: HTMLElement; backward: HTMLElement; members: Element[] };
type Groups<T> = Map<HTMLFormElement | null, Map<string, T>>;

const namedRadio = (element: Element) =>
  element.localName === "input" &&
  (element as HTMLInputElement).type === "radio" &&
  (element as HTMLInputElement).name
    ? (element as HTMLInputElement)
    : null;

const groupOf = <T>(groups: Groups<T>, radio: HTMLInputElement) => {
  let names = groups.get(radio.form);
  if (!names) groups.set(radio.form, (names = new Map()));
  return names;
};

function getTabStops(container: HTMLElement) {
  const view = container.ownerDocument.defaultView;
  const tabbable = [
    ...container.querySelectorAll<HTMLElement>(candidates),
  ].filter(
    (element) =>
      element.tabIndex >= 0 &&
      !element.matches(":disabled") &&
      element.getClientRects().length > 0 &&
      view?.getComputedStyle(element).visibility !== "hidden" &&
      !element.closest("[inert]")
  );
  const checked: Groups<HTMLInputElement> = new Map();
  const seen: Groups<TabStop> = new Map();
  const stops: TabStop[] = [];
  let radios = false;
  for (const element of tabbable) {
    const radio = namedRadio(element);
    if (!radio) {
      stops.push({ forward: element, backward: element, members: [element] });
      continue;
    }
    if (!radios) {
      radios = true;
      for (const item of container.querySelectorAll<HTMLInputElement>(
        'input[type="radio"]:checked'
      ))
        if (item.name) groupOf(checked, item).set(item.name, item);
    }
    const group = groupOf(seen, radio).get(radio.name);
    if (group) {
      group.members.push(radio);
      if (!groupOf(checked, radio).has(radio.name)) group.backward = radio;
      continue;
    }
    const selected = groupOf(checked, radio).get(radio.name);
    const stop: TabStop = {
      forward: selected ?? radio,
      backward: selected ?? radio,
      members: [radio],
    };
    groupOf(seen, radio).set(radio.name, stop);
    stops.push(stop);
  }
  // Browsers skip a group whose checked radio cannot take focus.
  return {
    stops: stops.filter((stop) => stop.members.includes(stop.forward)),
    radios,
  };
}

/**
 * Elements to try, in order, for Tab or Shift+Tab from `from`, or null to let
 * the browser move focus. Without radio groups only the wrap at either end of
 * the modal is handled. With them every move is handled, because a radio
 * group is one stop and WebKit skips radios and buttons by default.
 */
export function tabSequence(
  container: HTMLElement,
  from: Element,
  backward: boolean
): HTMLElement[] | null {
  const { stops, radios } = getTabStops(container);
  if (backward) stops.reverse();
  const entry = (stop: TabStop) => (backward ? stop.backward : stop.forward);
  let start = stops.findIndex((stop) => stop.members.includes(from)) + 1;
  if (!start && from !== container) {
    // An element outside the sequence, such as a heading focused through
    // tabindex="-1": continue from its position.
    const ahead = backward ? PRECEDING : FOLLOWING;
    start = stops.findIndex((stop) => from.compareDocumentPosition(entry(stop)) & ahead);
    if (start < 0) start = stops.length;
    else if (!radios) return null;
  } else if (!radios && from !== container && start < stops.length) return null;
  start %= stops.length || 1;
  return stops.slice(start).concat(stops.slice(0, start)).map(entry);
}

/** Elements to focus when each shown dialog closes, nearest first. */
const openers = new WeakMap<HTMLElement, HTMLElement[]>();

/** Trigger of the Popover or DropdownMenu whose panel is `popup`. */
const triggerOf = (popup: Element) =>
  [
    ...popup.ownerDocument.querySelectorAll<HTMLElement>("[aria-controls]"),
  ].find((element) => element.getAttribute("aria-controls") === popup.id);

/**
 * Call before showing the dialog. Remembers the focused element, then the
 * triggers of the popups and the openers of the dialogs around it, because
 * those can close while the dialog is open.
 */
export function rememberOpener(dialog: HTMLElement) {
  const found: HTMLElement[] = [];
  const { activeElement, body } = dialog.ownerDocument;
  let element = activeElement as HTMLElement | null | undefined;
  while (element && element !== body && !found.includes(element)) {
    found.push(element);
    const layer = element.closest<HTMLElement>(
      'dialog, [role="dialog"][id], [role="menu"][id]'
    );
    if (layer?.localName === "dialog") {
      found.push(...(openers.get(layer) ?? []));
      break;
    }
    element = layer && triggerOf(layer);
  }
  openers.set(dialog, found);
}

/**
 * Call after the dialog closed or left the document. Browsers return focus only
 * on close() and only to an opener that is still rendered. Focus that already
 * moved elsewhere stays there, and so does the body if every opener is gone.
 * `last` had focus in the dialog; a toast that moves out of it can keep that focus.
 */
export function restoreOpenerFocus(
  dialog: HTMLElement,
  last?: Element | null
) {
  const found = openers.get(dialog);
  if (!found) return;
  openers.delete(dialog);
  const doc = dialog.ownerDocument;
  const moved = () => {
    const active = doc.activeElement;
    return (
      active &&
      active !== doc.body &&
      active !== last &&
      !dialog.contains(active)
    );
  };
  for (const element of found) {
    if (moved()) break;
    element.focus({ preventScroll: true });
  }
  hidePressedRing(doc);
}
