import * as React from "react";

/**
 * requiredMark of the closest LocaleProvider that sets it; undefined falls back
 * to the field.required text. It stays apart from the locale context so that a
 * new mark element does not re-render every component that reads messages.
 */
export const RequiredMarkContext = React.createContext<React.ReactNode>(undefined);
