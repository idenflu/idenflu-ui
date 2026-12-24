import * as React from "react";
import { useTriggerRef } from "./use-trigger-ref";

export type LinkProps = React.AnchorHTMLAttributes<HTMLAnchorElement>;
type LinkElement = React.ReactElement<
  LinkProps & React.RefAttributes<HTMLAnchorElement>
>;

/**
 * Renders the app's router link, or a plain anchor, with a component's props.
 * Class names are joined and both click handlers run; props left out keep the
 * value on the router link. The router link must pass them on to its anchor.
 */
export function useLinkElement(
  render: React.ReactElement | undefined,
  { children, ...props }: LinkProps & { "data-size"?: string; "data-ids-link-base"?: boolean },
  forwardedRef: React.ForwardedRef<HTMLAnchorElement>
) {
  const element = (render ?? React.createElement("a")) as LinkElement;
  const ref = React.useRef<HTMLAnchorElement>(null);
  const setRef = useTriggerRef(element, ref);
  // A new element type brings a new anchor.
  React.useImperativeHandle(forwardedRef, () => ref.current!, [element.type]);
  const own = element.props as Record<string, unknown>;
  const merged: Record<string, unknown> = { ref: setRef };
  for (const [name, value] of Object.entries(props)) {
    const before = own[name];
    if (value === undefined) continue;
    if (name === "className" && before) merged[name] = `${value} ${before}`;
    else if (typeof value === "function" && typeof before === "function")
      merged[name] = (...args: unknown[]) => {
        value(...args);
        before(...args);
      };
    else merged[name] = value;
  }
  return children === undefined
    ? React.cloneElement(element, merged)
    : React.cloneElement(element, merged, children);
}
