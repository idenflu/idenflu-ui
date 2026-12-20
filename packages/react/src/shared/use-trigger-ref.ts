import * as React from "react";

/**
 * Callback ref for a cloned trigger. It fills the component's own ref and still
 * calls or fills the ref the consumer put on the trigger element.
 */
export function useTriggerRef<T>(
  trigger: React.ReactElement<React.RefAttributes<T>>,
  ref: React.RefObject<T | null>
) {
  // React 18 stores ref on the element; React 19 exposes it as a prop.
  const triggerRef =
    Number.parseInt(React.version, 10) >= 19
      ? trigger.props.ref
      : (trigger as unknown as { ref?: React.Ref<T> }).ref;
  const cleanup = React.useRef<(() => void) | void>(undefined);
  return React.useCallback(
    (node: T | null) => {
      (ref as React.RefObject<T | null>).current = node;
      if (typeof triggerRef === "function") {
        if (node) cleanup.current = triggerRef(node);
        else if (cleanup.current) {
          cleanup.current();
          cleanup.current = undefined;
        } else triggerRef(null);
      } else if (triggerRef)
        (triggerRef as React.RefObject<T | null>).current = node;
    },
    [ref, triggerRef]
  );
}
