/** Runs once the browser is idle. Safari has no requestIdleCallback. */
export function whenIdle(run: () => void) {
  const request = window.requestIdleCallback as typeof window.requestIdleCallback | undefined;
  if (request) {
    const id = request(run, { timeout: 1000 });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(run, 32);
  return () => window.clearTimeout(id);
}
