import * as React from "react";
import { libraryKey, readLibrary, type LibraryResult, type ThemeLibrary } from "./library";

/** The saved themes, read again when another tab changes them and after every attempt to write. */
export function useThemeLibrary() {
  const [library, setLibrary] = React.useState<ThemeLibrary>(readLibrary);
  React.useEffect(() => {
    // A null key means the whole store was cleared.
    const update = (event: StorageEvent) => {
      if (event.key === libraryKey || event.key === null) setLibrary(readLibrary());
    };
    window.addEventListener("storage", update);
    return () => window.removeEventListener("storage", update);
  }, []);
  /** A refused write may mean the list here is old, so it is read again either way. */
  const settle = React.useCallback((result: LibraryResult) => {
    setLibrary(result.ok ? result.library : readLibrary());
    return result;
  }, []);
  return { library, settle };
}
export type LibraryControl = ReturnType<typeof useThemeLibrary>;
