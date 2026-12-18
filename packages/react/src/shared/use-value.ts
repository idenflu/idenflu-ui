import * as React from 'react';

export function useValue<T>(value: T | undefined, fallback: T, onChange?: (value: T) => void) {
  const initial = React.useRef(fallback);
  const [internal, setInternal] = React.useState(fallback);
  const current = value === undefined ? internal : value;
  const update = (next: T) => { if (value === undefined) setInternal(next); onChange?.(next); };
  // Restores the first fallback, or `next`, while uncontrolled and returns the value in effect.
  const reset = (next: T = initial.current) => {
    if (value === undefined) setInternal(next);
    return value === undefined ? next : value;
  };
  return [current, update, reset] as const;
}
