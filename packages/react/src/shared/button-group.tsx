import * as React from "react";
import type { Size } from "./types";

/** A group owns the trigger button, including one wrapped in a tooltip, but not popup actions. */
export const ButtonGroupContext = React.createContext<{
  size?: Size;
  wrapped?: boolean;
} | null>(null);

export function ButtonGroupTrigger({ children }: { children: React.ReactElement }) {
  const group = React.useContext(ButtonGroupContext);
  if (!group || group.wrapped) return children;
  return (
    <ButtonGroupContext.Provider value={{ ...group, wrapped: true }}>
      {children}
    </ButtonGroupContext.Provider>
  );
}
