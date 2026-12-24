/**
 * Calls back after a form reset that no listener cancelled. Returns a cleanup.
 *
 * A real click runs microtasks between listeners, so a microtask alone would run
 * before React's onReset or a document listener can call preventDefault.
 * eventPhase returns to NONE only after every listener has run.
 */
export function onFormReset(form: HTMLFormElement, reset: () => void) {
  let active = true;
  const settle = (event: Event) => {
    if (active && !event.defaultPrevented) reset();
  };
  const handler = (event: Event) => {
    queueMicrotask(() => {
      if (event.eventPhase === 0) settle(event);
      else setTimeout(settle, 0, event);
    });
  };
  form.addEventListener("reset", handler);
  return () => {
    active = false;
    form.removeEventListener("reset", handler);
  };
}
