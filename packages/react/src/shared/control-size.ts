import * as React from "react";
import type { Size } from "./types";

/** Inherit a container's control size without overriding an explicit size prop. */
export const ControlSizeContext = React.createContext<Size | undefined>(undefined);

export function useInheritedControlSize(size?: Size): Size | undefined {
  const inherited = React.useContext(ControlSizeContext);
  return size ?? inherited;
}

export function useControlSize(size?: Size): Size {
  return useInheritedControlSize(size) ?? "md";
}
