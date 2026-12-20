import * as React from "react";

/**
 * Props that make an element inert: it cannot take focus and leaves the
 * accessibility tree. React 19 treats `inert` as a boolean and reads "" as
 * false. React 18 does not know the attribute and forwards only strings.
 */
export const inertProps = (
  Number.parseInt(React.version, 10) >= 19 ? { inert: true } : { inert: "" }
) as unknown as { inert?: boolean };
